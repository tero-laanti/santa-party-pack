/* What every S2 scene page does: start the parts, show the scene named on
   <body>, time it, move it, and write the numbers in the corner readout.

   Switches in the address:
     ?fallback     the shipped fonts only (D-DIN Bold and Besley)
     ?hats=now     today's 16 hat colours (plan: 8 colours and stripes; both: 16 and stripes)
     ?flat         plain paper colours, no grain.  ?grain=50  grain at 50 %
     ?shadows=1    one shadow for each piece in place of three
     ?dpr=1        phone canvases at 1 device pixel (2 is the cap)
     ?motion=24    24 poses a second.  ?motion=0  smooth.  ?motion=mix  12 poses with smooth slides
     ?auto=0       show the scene and stop: no second showing, no moves
     ?bare         no readout */
(async () => {
'use strict';
const Q = Paper.QUERY, body = document.body, kind = body.dataset.kind, name = body.dataset.scene;
const table = document.querySelector('.p-table');
const opts = JSON.parse(body.dataset.opts || '{}');
for (const [k, v] of Q) if (['who', 'count', 'qr', 'stage', 'me', 'guess', 'timing', 'late'].includes(k)) opts[k] = /^\d+$/.test(v) ? Number(v) : v;
const round = (n) => Math.round(n);
const numbers = { scene: name, kind, opts, view: `${innerWidth}x${innerHeight} @${devicePixelRatio}` };
const Spike = window.Spike = { ready: false, numbers };

Cast.use(Q.get('hats') || 'plan');
Parts.define();
if (kind === 'tv') Scenes.fitStage(table);
if (Q.has('motion')) Motion.mode = Q.get('motion');
if (!Q.has('bare')) Perf.mount(kind === 'phone');

/* The lines of the corner box are kept short: on a phone the box lies over the screen it describes. */
function census() {
  const c = Parts.census(table);
  // The sheets the pieces are cut from are canvases too: one copy of each paper this page has used.
  const sheets = Object.values(Paper.tiles).filter(Boolean);
  const sheetMB = sheets.reduce((sum, s) => sum + s.width * s.height * 4, 0) / 1048576;
  numbers.canvas = { pieces: c.pieces, canvases: c.canvases, megapixels: Math.round(c.megapixels * 100) / 100, megabytes: Math.round(c.megabytes * 10) / 10, sheets: sheets.length, sheetMB: Math.round(sheetMB * 10) / 10 };
  Perf.set('canvas', `${c.canvases} canvases, ${c.megapixels.toFixed(2)} megapixels, ${c.megabytes.toFixed(1)} MB${kind === 'phone' ? ' (limit 4 MP)' : ''}. And ${sheets.length} sheets to cut from, ${Math.round(sheetMB)} MB`, kind === 'phone' && c.megapixels > 4);
  const h = Perf.heap();
  numbers.heapMB = h;
  Perf.set('heap', h === null ? 'not told by this browser' : `${h} MB of script memory`);
}
// How long a showing took: until it was on the glass where the browser says so, else until two frames after the last cut.
const took = (r) => (r.glass == null ? r.shown : r.glass);
function showLine() {
  const f = numbers.first, a = numbers.again;
  const until = f.glass == null ? 'to two frames after the last cut' : 'to the glass';
  Perf.set('show', `first ${round(took(f))} ms${a ? `, again ${round(took(a))} ms` : ''} ${until} (limit 300). Script ${round(f.cut)}${a ? ` and ${round(a.cut)}` : ''} ms for ${f.pieces} pieces. Sheets and fonts ${round(numbers.start)} ms`, took(a || f) > 300);
  if (f.misfits.length) Perf.set('fit', f.misfits.join('; '), true);
}
const startOpts = () => (name === 'scoreboard' && !opts.stage ? { ...opts, stage: 'after' } : opts);

/* Shows the scene again from nothing, as a change of scene in the game would. */
Spike.again = async (o) => {
  const r = await Scenes.show(table, name, o || startOpts());
  numbers.again = { shown: r.shown, glass: r.glass, cut: r.cut, pieces: r.pieces };
  Spike.scene = r.scene;
  showLine(); census();
  return numbers.again;
};
/* The scene drops in piece by piece, and then makes its own moves. Frames are watched all the way. */
Spike.move = async (o = {}) => {
  const start = { ...opts, veil: true, ...(name === 'scoreboard' ? { stage: 'before' } : {}) };
  const r = await Scenes.show(table, name, start);
  Spike.scene = r.scene;
  let w = Perf.watch();
  const drop = await Motion.scene(r.scene);
  const dropFrames = w.stop();
  w = Perf.watch();
  const t0 = performance.now();
  const did = Scenes.MOVES[name] ? await Scenes.MOVES[name](r.scene, { hold: 1000, ...o }) : {};
  const moveFrames = w.stop();
  numbers.move = { mode: Motion.mode, dropMs: round(drop.ms), dropPieces: drop.pieces, drop: dropFrames, own: moveFrames, ownMs: round(performance.now() - t0), did };
  const worst = Math.max(dropFrames.max, moveFrames.max);
  Perf.set('frames', `longest ${dropFrames.max} ms while ${drop.pieces} pieces dropped in, ${moveFrames.max} ms in the scene's own moves (limit 50). ${Motion.label}`, worst > 50);
  census();
  return numbers.move;
};

const t0 = performance.now();
await Parts.start({ kind, table });
numbers.start = performance.now() - t0;
const first = await Scenes.show(table, name, startOpts());
Spike.scene = first.scene;
numbers.first = { shown: first.shown, glass: first.glass, cut: first.cut, pieces: first.pieces, misfits: first.misfits };
numbers.env = { scale: Paper.env.scale, grain: Paper.grain, shadows: Paper.env.shadows, hats: Cast.palette, failed: Parts.stats.failed };
Perf.set('page', `${name}${opts.who ? ' (' + opts.who + ')' : ''}, ${numbers.view}, canvases ${Paper.env.scale}x, grain ${round(Paper.grain * 100)} %, ${Paper.env.shadows} shadows, hats ${Cast.palette}`);
showLine(); census();
Perf.fonts().then((f) => { numbers.fonts = f; Perf.set('fonts', f); });
Perf.button('show again', () => Spike.again());
Perf.button('move', () => Spike.move());
Spike.ready = true;

if (Q.get('auto') !== '0') {
  await Motion.wait(700);
  await Spike.again();
  await Motion.wait(500);
  await Spike.move();
}
Spike.done = true;
})();
