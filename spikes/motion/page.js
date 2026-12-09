/* Spike S4: two moves, each shown at 12 poses a second, at 24, and smooth.

   The moves themselves live in ../parts (Scenes.beat and Motion.scene), so this
   page shows exactly what the S2 pages and the TV slides show. Only Motion.mode
   changes between the versions: the path and the length of every move stay the same.

   Keys:  S scoreboard changes order   D a scene drops in
          1 12 poses   2 24 poses   3 smooth   4 12 poses with smooth slides
          T stickers one after another, or both cords at once   C count-up on or off
          N next scene for the drop   Space play again   H hide the box
   In the address: ?move=drop&mode=24&timing=cords&count=no&scene=lobby&auto=0 */
(async () => {
'use strict';
const Q = Paper.QUERY, table = document.querySelector('.p-table'), box = document.getElementById('mo'), out = document.getElementById('mo-out');
const state = {
  move: Q.get('move') === 'drop' ? 'drop' : 'beat',
  mode: ['12', '24', '0', 'mix'].includes(Q.get('mode')) ? Q.get('mode') : '12',
  timing: Q.get('timing') === 'cords' ? 'cords' : 'plan',
  count: Q.get('count') === 'no' ? 'no' : 'yes',
  scene: ['scoreboard', 'answering', 'lobby'].includes(Q.get('scene')) ? Q.get('scene') : 'scoreboard',
};
const PLAN_BEAT = 8000;
const Spike = window.Spike = { ready: false, state, last: null };
const sec = (ms) => (ms / 1000).toFixed(1) + ' s';

function buttons() {
  for (const b of box.querySelectorAll('button[data-set]')) b.classList.toggle('on', state[b.dataset.set] === b.dataset.v);
  for (const row of box.querySelectorAll('[data-for]')) row.hidden = row.dataset.for !== state.move;
}
function say(lines) {
  out.textContent = '';
  for (const l of lines) { const d = document.createElement('div'); d.textContent = l.text ?? l; if (l.bad) d.className = 'bad'; out.append(d); }
}

let run = 0;
/* Plays the chosen move once. A newer call ends an older one. */
Spike.play = async (change = {}) => {
  Object.assign(state, change);
  buttons();
  const mine = ++run;
  Motion.mode = state.mode;
  say([`${state.move === 'beat' ? 'The scoreboard changes order' : `The ${state.scene} drops in`}, at ${Motion.label} …`]);
  let res;
  if (state.move === 'beat') {
    // The board hangs in its old order. Nothing drops in: this move starts from a board that is already there.
    const shown = await Scenes.show(table, 'scoreboard', { stage: 'before' });
    if (mine !== run) return null;
    const watch = Perf.watch();
    const beat = await Scenes.beat(shown.scene, { timing: state.timing, count: state.count !== 'no' });
    const frames = watch.stop();
    if (mine !== run) return null;
    res = { move: 'beat', mode: state.mode, timing: state.timing, count: state.count, ms: beat.ms, phases: beat.phases, moved: beat.moved, crossed: beat.crossed, frames };
    const p = beat.phases, over = beat.ms - PLAN_BEAT;
    say([
      { text: `Whole beat ${sec(beat.ms)}. The plan says about ${sec(PLAN_BEAT)}: ${Math.abs(over) < 250 ? 'as planned' : over > 0 ? sec(over) + ' longer' : sec(-over) + ' shorter'}.`, bad: over > 500 },
      `Old order held ${sec(p['old order held'])}, stickers ${sec(p['stickers land'])}, count-up ${sec(p['totals count up'])}, tags slide ${sec(p['tags slide'])}, board held ${sec(p['board held'])}.`,
      `${beat.moved} of 16 tags changed place, ${beat.crossed} of them to the other cord. ${Motion.label}.`,
      { text: `Longest gap between two frames ${frames.max} ms (limit 50).`, bad: frames.max > 50 },
    ]);
  } else {
    // A change of scene: the table is bare while the pieces are cut out of sight, then they drop in.
    const shown = await Scenes.show(table, state.scene, { veil: true, ...(state.scene === 'scoreboard' ? { stage: 'after' } : {}) });
    if (mine !== run) return null;
    const bare = shown.glass ?? shown.shown, watch = Perf.watch();
    const drop = await Motion.scene(shown.scene);
    const frames = watch.stop();
    if (mine !== run) return null;
    res = { move: 'drop', mode: state.mode, scene: state.scene, bareMs: Math.round(bare), cutMs: Math.round(shown.cut), dropMs: Math.round(drop.ms), pieces: drop.pieces, frames };
    say([
      { text: `Bare table for ${Math.round(bare)} ms while ${shown.pieces} pieces were cut (limit 300).`, bad: bare > 300 },
      `Then ${drop.pieces} pieces and lines dropped in over ${sec(drop.ms)}, each in 5 steps. The plan allows 1.6 s. ${Motion.label}.`,
      { text: `Longest gap between two frames ${frames.max} ms (limit 50).`, bad: frames.max > 50 },
    ]);
  }
  Spike.last = res;
  return res;
};

Cast.use(Q.get('hats') || 'plan');
Parts.define();
Scenes.fitStage(table);
await Parts.start({ kind: 'tv', table, tiles: '../parts/tiles/' });

for (const b of box.querySelectorAll('button[data-set]')) b.addEventListener('click', () => Spike.play({ [b.dataset.set]: b.dataset.v }));
document.getElementById('mo-play').addEventListener('click', () => Spike.play());
document.getElementById('mo-hide').addEventListener('click', () => { box.hidden = true; });
const next = (key, list) => list[(list.indexOf(state[key]) + 1) % list.length];
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key.toLowerCase();
  const change = k === 's' ? { move: 'beat' } : k === 'd' ? { move: 'drop' }
    : k === '1' ? { mode: '12' } : k === '2' ? { mode: '24' } : k === '3' ? { mode: '0' } : k === '4' ? { mode: 'mix' }
    : k === 't' ? { timing: next('timing', ['plan', 'cords']) } : k === 'c' ? { count: next('count', ['yes', 'no']) }
    : k === 'n' ? { move: 'drop', scene: next('scene', ['scoreboard', 'answering', 'lobby']) }
    : k === ' ' || k === 'enter' ? {} : null;
  if (k === 'h') { box.hidden = !box.hidden; return; }
  if (!change) return;
  e.preventDefault();
  Spike.play(change);
});
buttons();
Spike.ready = true;
if (Q.get('auto') !== '0') Spike.play();
})();
