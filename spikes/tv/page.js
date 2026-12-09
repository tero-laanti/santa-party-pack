/* Spike S3: the slides for the real TV.

   Every slide is cut from the S2 parts when it is stepped to. The label in the
   top left corner gives its number, so a report can say "slide 5 is muddy".

   Keys:  Right, Down, Space, Enter   next slide        Left, Up, Backspace   the one before
          Home, End                   first and last    F   full screen
          P   the hats: the plan's 8 colours and stripes, today's 16 colours, or 16 colours and stripes
          L   label on and off
   A click or tap on the right half of the picture steps on, on the left half steps back.
   In the address: #5 opens slide 5.  ?hats=now or ?hats=both.  ?fallback for the shipped fonts.

   The QR codes hold made-up addresses, one for each test. A phone that shows the address
   printed next to the code has read it: nothing has to load. */
(async () => {
'use strict';
const Q = Paper.QUERY, table = document.querySelector('.p-table'), label = document.getElementById('label');
const LOBBY = { count: 16, qr: 'plan' };
const SLIDES = [
  { id: 'lobby', name: 'Lobby for 16. QR test A: 15 px modules, 36 px of quiet paper (the plan)', scene: 'lobby', opts: LOBBY },
  { id: 'scoreboard', name: 'Scoreboard for 16', scene: 'scoreboard', opts: { stage: 'after' } },
  { id: 'answering-tags', name: 'While phones answer. Who is in: name tags', scene: 'answering', opts: { who: 'tags' } },
  { id: 'answering-tokens', name: 'While phones answer. Who is in: faces with initials', scene: 'answering', opts: { who: 'tokens' } },
  { id: 'grain-0', name: 'Grain 0 %: plain paper colours', scene: 'lobby', opts: LOBBY, grain: 0 },
  { id: 'grain-50', name: 'Grain 50 %', scene: 'lobby', opts: LOBBY, grain: 0.5 },
  { id: 'grain-100', name: 'Grain 100 %: as designed', scene: 'lobby', opts: LOBBY, grain: 1 },
  { id: 'grain-150', name: 'Grain 150 %', scene: 'lobby', opts: LOBBY, grain: 1.5 },
  { id: 'qr-b', name: 'QR test B: 16 px modules, 36 px of quiet paper, sheet 29 px taller. Lobby for 12', scene: 'lobby', opts: { count: 12, qr: 'm16' } },
  { id: 'qr-c', name: 'QR test C: 16 px modules, 21 px of quiet paper, the plan\'s sheet', scene: 'lobby', opts: { count: 16, qr: 'tight' } },
  { id: 'qr-d', name: 'QR test D: the slip for late joiners, 7 px modules. Scoreboard for 8', scene: 'scoreboard', opts: { count: 8, late: 1, stage: 'after' } },
];
const HATS = { plan: '', now: 'Hats: today\'s 16 colours', both: 'Hats: 16 colours and stripes' };
let hats = Q.get('hats') in HATS ? Q.get('hats') : 'plan';
let at = 0, run = 0;
const Spike = window.Spike = { ready: false, slides: SLIDES.map((s) => s.id), at: 1, shown: null };

function write(i, note) {
  label.textContent = '';
  const n = document.createElement('b'), t = document.createElement('span'), x = document.createElement('i');
  n.textContent = `${i + 1} / ${SLIDES.length}`;
  t.textContent = SLIDES[i].name;
  x.textContent = [HATS[hats], note].filter(Boolean).join(' · ');
  label.append(n, t, x);
}
/* Shows slide n (1 is the first). A newer call ends an older one. */
Spike.go = async (n) => {
  const i = Math.max(0, Math.min(SLIDES.length - 1, Math.round(n) - 1)), s = SLIDES[i], mine = ++run;
  at = i; Spike.at = i + 1;
  try { history.replaceState(null, '', '#' + (i + 1)); } catch (e) { /* a file: page may not */ }
  write(i, 'cutting …');
  const grain = s.grain ?? 1;
  if (Paper.grain !== grain) { Paper.setGrain(grain); table.style.setProperty('--table-image', Paper.tableImage()); }
  const r = await Scenes.show(table, s.scene, s.opts);
  if (mine !== run) return null;
  const ms = Math.round(r.glass ?? r.shown);
  // In the saved pictures the label says nothing about speed: that number belongs to the computer that made them.
  write(i, Q.has('shots') ? '' : `cut and shown in ${ms} ms`);
  Spike.shown = { slide: i + 1, id: s.id, ms, pieces: r.pieces, misfits: r.misfits };
  return Spike.shown;
};

Cast.use(hats);
Parts.define();
Scenes.fitStage(table);
await Parts.start({ kind: 'tv', table, tiles: '../parts/tiles/' });

addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key;
  if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(k)) Spike.go(at + 2);
  else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(k)) Spike.go(at);
  else if (k === 'Home') Spike.go(1);
  else if (k === 'End') Spike.go(SLIDES.length);
  else if (k === 'f' || k === 'F') { if (document.fullscreenElement) document.exitFullscreen(); else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {}); }
  else if (k === 'p' || k === 'P') { const keys = Object.keys(HATS); hats = keys[(keys.indexOf(hats) + 1) % keys.length]; Cast.use(hats); Spike.go(at + 1); }
  else if (k === 'l' || k === 'L') label.hidden = !label.hidden;
  else return;
  e.preventDefault();
});
addEventListener('click', (e) => { Spike.go(e.clientX > innerWidth / 2 ? at + 2 : at); });

await Spike.go(Number((location.hash || '#1').slice(1)) || 1);
Spike.ready = true;
})();
