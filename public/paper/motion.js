/* Paperitonttu motion: how the paper pieces move.

   Every move is a Web Animation on transform and opacity, and nothing else.
   No script loop moves a piece. A piece's shadow is its own canvas, so a lifted
   piece shows its shadow apart from it, and a landing closes the gap. Nothing
   is painted while a piece moves. When a move is over the piece is back on its
   own resting style.

   The moves were planned as stop motion on twos, 12 poses a second, one pose every
   83 ms, and their lengths are still counted in those steps. They play smooth now.
   Motion.mode says how a move is shown (tokens.css, --motion, or ?motion=):
     'mix'  12 poses a second for landings, stamps and drops, and smooth slides
     12     everything in 12 poses a second
     24     everything in 24 poses a second
     0      smooth
   The same move, with the same length and the same path, is used for all of
   them, so the only thing that differs is how many poses are shown.

   Someone who has asked their device for less motion gets no moves: every
   piece simply appears in place.

   When a move starts, its piece sends a p-move event that bubbles, with
   detail { move, ms }. That is where sound can listen. Nothing here plays a sound.

   Needs: tokens.css, paper.js, parts.js. */
const Motion = (() => {
'use strict';
const T = (name, or) => Paper.num(name, or);
const STEP = Paper.ms('--step', 1000 / 12);
const STEPS = {
  drop: T('--drop-steps', 5), gap: T('--drop-gap-steps', 2), land: T('--land-steps', 3), stamp: T('--stamp-steps', 2), jump: T('--jump-steps', 1),
  slide: T('--slide-steps', 9), short: T('--slide-steps-short', 6), tear: T('--tear-steps', 6), unfold: T('--unfold-steps', 4), elf: T('--elf-steps', 3), fall: T('--fall-steps', 3),
};
const HEIGHT = T('--drop-height', 10), TURN = T('--drop-turn', 6), AIR = T('--lift-air', 8), SCENE_MAX = Paper.ms('--scene-max', 1600);
const MODES = ['mix', '12', '24', 'smooth'];
const asMode = (v) => (v === 24 || v === '24' ? 24 : v === 0 || v === '0' || v === 'smooth' ? 0 : v === 12 || v === '12' ? 12 : 'mix');
let mode = asMode(Paper.choice('motion', '--motion', MODES));
// ?motion in the address plays the moves even on a device that asked for less motion, for testing.
const still = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches && !Paper.QUERY.has('motion');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const done = Promise.resolve();
const live = new Set();
const zoomOf = () => { const t = Paper.env.table; return t && t.offsetWidth ? t.getBoundingClientRect().width / t.offsetWidth : 1; };

/* Keyframes for a move of n steps that begins after `lead` steps of waiting.
   at(p) is the pose when the fraction p of the move's time has passed.
   hidden: the piece is not seen while it waits. slide: this move is a slide, which 'mix' shows smoothly. */
function frames(n, at, lead = 0, hidden = true, slide = false) {
  const m = mode === 'mix' ? (slide ? 0 : 12) : mode;
  const total = lead + n, per = m === 12 ? 1 : m === 24 ? 2 : 6, hold = m !== 0, kf = [];
  if (lead > 0) kf.push({ offset: 0, ...at(0), ...(hidden ? { opacity: 0 } : {}), easing: 'step-end' });
  for (let i = 0; i < n * per; i++) kf.push({ offset: (lead + i / per) / total, ...at(i / (n * per)), easing: hold ? 'step-end' : 'linear' });
  kf.push({ offset: 1, ...at(1) });
  return { kf, duration: total * STEP };
}
// Plays keyframes, then lets go, so the piece is back on its own resting style and off the compositor.
function play(el, made) {
  if (!el || !el.animate) return done;
  const a = el.animate(made.kf, { duration: made.duration, fill: 'both' });
  live.add(a);
  return a.finished.then(() => { a.cancel(); live.delete(a); }, () => { live.delete(a); });
}
// Stops every move, or every move inside root. Each piece is at rest at once.
function stopAll(root) {
  for (const a of [...live]) {
    const el = a.effect && a.effect.target;
    if (root && el && !root.contains(el)) continue;
    try { a.cancel(); } catch { /* already over */ }
    live.delete(a);
  }
}
// Tells whoever listens that a move starts now, or after `lead` steps: sound, mostly.
function cue(el, move, lead = 0, n = 0) {
  if (!el) return;
  const fire = () => { if (el.isConnected) el.dispatchEvent(new CustomEvent('p-move', { bubbles: true, detail: { move, ms: n * STEP } })); };
  if (lead > 0 && !still()) setTimeout(fire, lead * STEP); else fire();
}

const restOf = (el) => { const r = el.rest ? el.rest() : (el.style.transform || 'none'); return r === 'none' || !r ? '' : r + ' '; };
// The shadow canvases that belong to this piece itself, not to pieces glued onto it.
const shadowsOf = (el) => el.querySelectorAll(':scope > .p-shadow, :scope > .p-letter > .p-shadow, :scope > .p-seg:not(.p-off) > .p-shadow');
// A lifted piece: its shadow moves away along the light and gets fainter.
const lifted = (sh, u) => { const [lx, ly] = sh._light || [0.7, 0.6]; return { transform: `translate(${(lx * u * 2.3).toFixed(1)}px, ${(ly * u * 2.3).toFixed(1)}px)`, opacity: +(1 - 0.045 * Math.min(u, 12)).toFixed(3) }; };

/* ---------- pieces arrive ---------- */
/* A piece drops in, from 10 units up and 6 degrees off, in 5 steps. */
function drop(el, lead = 0, o = {}) {
  cue(el, o.cue || 'drop', lead, o.steps ?? STEPS.drop);
  if (still()) return done;
  const base = restOf(el), n = o.steps ?? STEPS.drop, height = o.height ?? HEIGHT, turn = (o.turn ?? TURN) * ((el._seed || 0) % 2 ? 1 : -1);
  const up = (p) => height * (1 - p * p);   // it falls faster as it goes
  const jobs = [play(el, frames(n, (p) => ({ transform: `${base}rotate(${(turn * up(p) / height).toFixed(2)}deg) scale(${(1 + 0.012 * up(p)).toFixed(4)})`, opacity: 1 }), lead))];
  for (const sh of shadowsOf(el)) jobs.push(play(sh, frames(n, (p) => lifted(sh, up(p)), lead, false)));
  return Promise.all(jobs);
}
/* Something painted on the table has no fall. It is simply there from its step on. */
function appear(el, lead = 0) {
  if (still() || lead <= 0) return done;
  return play(el, { kf: [{ offset: 0, opacity: 0, easing: 'step-end' }, { offset: 1, opacity: 1 }], duration: lead * STEP });
}
/* What a scene is made of, in document order. A cord is not one piece: its twine is laid, then each tag drops. */
function dropList(root, skip) {
  const out = [];
  const walk = (el) => {
    for (const c of el.children) {
      if (skip && c.matches(skip)) continue;
      if (c.localName === 'p-cord') { for (const tw of c.querySelectorAll(':scope > .p-twine')) out.push({ el: tw, kind: 'appear' }); walk(c); }
      else if (c.classList.contains('p-piece')) out.push({ el: c, kind: 'drop' });
      else if (c.classList.contains('p-paint')) out.push({ el: c, kind: 'appear' });
      else if (c.localName !== 'canvas') walk(c);
    }
  };
  walk(root);
  return out;
}
/* A whole scene drops in: the bare table first, then the pieces in document order, 2 steps apart,
   closer together when there are many, so the last one has landed within 1.6 s.
   o: { max, gap, steps, skip }. skip: a selector for pieces (and what is inside them) left as they
   are, such as one that starts hidden and is brought in later on its own. */
function scene(root, o = {}) {
  const items = dropList(root, o.skip), n = items.length, steps = o.steps ?? STEPS.drop;
  root.style.opacity = '';   // a scene that was cut out of sight (Parts.show with veil) is seen from this frame on
  if (!n || still()) return Promise.resolve({ pieces: n, ms: 0 });
  const lastStart = Math.max(0, Math.floor((o.max ?? SCENE_MAX) / STEP) - steps);
  const gap = Math.min(o.gap ?? STEPS.gap, n > 1 ? lastStart / (n - 1) : 0);
  const jobs = items.map((it, i) => { const lead = Math.round(i * gap); return it.kind === 'drop' ? drop(it.el, lead, { steps }) : appear(it.el, lead); });
  const ms = (Math.round((n - 1) * gap) + steps) * STEP;
  return Promise.all(jobs).then(() => ({ pieces: n, ms }));
}
/* A change of scene: a cut to the bare table, and then the new pieces drop in. Nothing fades.
   html: the markup of the new scene, as Parts.show takes it. Resolves with what Parts.show found,
   and with laid: the ms from the call until the first piece could move.
   The new scene lies out of sight for two frames before anything moves, so its canvases are on the
   glass by then. In WebKit the first frame with new canvases is the long one of a scene change, and
   it would otherwise swallow the first poses of the drop. */
const oneFrame = () => new Promise((r) => { const t = setTimeout(r, 50); requestAnimationFrame(() => { clearTimeout(t); r(); }); });   // a page that is not shown gets no frames
async function change(table, html, o = {}) {
  const t0 = performance.now();
  const shown = await Parts.show(table, html, { ...o, veil: true });
  if (!o.measure && !still()) { await oneFrame(); await oneFrame(); }   // with measure, Parts.show has waited already
  const laid = performance.now() - t0;
  const dropped = await scene(shown.scene, o);
  return { ...shown, ...dropped, laid };
}
/* The scene is swept off the table in one move, like a hand clearing it from the left. The pieces the
   hand reaches first leave first. The scene is taken off the page when it is gone, unless o.keep. */
function sweep(root, o = {}) {
  const items = dropList(root), table = Paper.env.table, W = table ? table.offsetWidth : 1920, zoom = zoomOf();
  const finish = () => { if (!o.keep) root.remove(); return { pieces: items.length }; };
  cue(root, 'sweep', 0, 5);
  if (!items.length || still()) return Promise.resolve(finish());
  const tr = table ? table.getBoundingClientRect() : { left: 0 };
  const n = o.steps ?? 4, jobs = items.map((it) => {
    const r = it.el.getBoundingClientRect(), x = (r.left - tr.left) / zoom, lead = Math.round(2 * x / W);
    const far = W - x + 80, turn = ((it.el._seed || 1) % 2 ? 1 : -1) * (6 + ((it.el._seed || 0) % 9)), base = restOf(it.el);
    const made = frames(n, (p) => ({ transform: `translate(${(far * p * p).toFixed(1)}px, ${(18 * p).toFixed(1)}px) ${base}rotate(${(turn * p).toFixed(1)}deg)`, opacity: 1 }), lead, false, true);
    made.kf[made.kf.length - 1].opacity = 0;   // off the table, and not back when the move lets go
    it.el.style.opacity = '0';
    return play(it.el, made);
  });
  return Promise.all(jobs).then(finish);
}

/* ---------- pieces move from place to place ---------- */
/* A piece that is already in its new place is shown coming from where it was: dx, dy away.
   lift raises it on the way, for a piece that is carried rather than slid. */
function from(el, dx, dy, n = STEPS.slide, o = {}) {
  if (still()) return done;
  const base = restOf(el), lift = o.lift || 0, lead = o.lead || 0;
  const ease = (p) => (p < 0.5 ? 2 * p * p : 1 - 2 * (1 - p) * (1 - p));
  const up = (p) => lift * Math.sin(Math.PI * p);
  const jobs = [play(el, frames(n, (p) => { const q = 1 - ease(p); return { transform: `translate(${(dx * q).toFixed(1)}px, ${(dy * q).toFixed(1)}px) ${base}scale(${(1 + 0.012 * up(p)).toFixed(4)})`, opacity: 1 }; }, lead, false, true))];
  if (lift) for (const sh of shadowsOf(el)) jobs.push(play(sh, frames(n, (p) => lifted(sh, up(p)), lead, false, true)));
  return Promise.all(jobs);
}
// A slide takes 6 to 9 steps, by how far the piece goes.
const stepsFor = (d) => Math.round(Math.max(STEPS.short, Math.min(STEPS.slide, STEPS.short + (d / 500) * (STEPS.slide - STEPS.short))));
/* A piece slides to a new place, as a tag does along its cord.
   place: a function that puts the piece where it belongs (it moves the element in the page),
   or { dx, dy }: how far away the piece was, when it is already in its new place.
   o.steps: 6 to 9 if left out. o.lift: raise it on the way. */
function slide(el, place, o = {}) {
  let dx, dy;
  if (typeof place === 'function') {
    const zoom = zoomOf(), a = el.getBoundingClientRect();
    place();
    const b = el.getBoundingClientRect();
    dx = (a.left - b.left) / zoom; dy = (a.top - b.top) / zoom;
  } else { dx = (place && place.dx) || 0; dy = (place && place.dy) || 0; }
  if (Math.abs(dx) + Math.abs(dy) < 1) return done;
  const n = o.steps ?? stepsFor(Math.hypot(dx, dy));
  cue(el, 'slide', o.lead || 0, n);
  return from(el, dx, dy, n, o);
}
/* Many pieces change places at once: the tags of a scoreboard. place() puts every piece where it now
   belongs. A piece that changes cord is carried over the others. When all are at rest, the pieces that
   changed cord and the cords themselves are cut again, a few a frame, because the twine and the
   candle are somewhere else from where they now lie. Resolves with { moved, crossed }. */
async function reorder(pieces, place, o = {}) {
  const zoom = zoomOf(), was = new Map(pieces.map((el) => [el, el.getBoundingClientRect()])), home = new Map(pieces.map((el) => [el, el.parentElement]));
  place();
  const jobs = [], crossed = [], cords = new Set();
  let moved = 0;
  for (const el of pieces) {
    const a = was.get(el), b = el.getBoundingClientRect(), dx = (a.left - b.left) / zoom, dy = (a.top - b.top) / zoom;
    for (const c of [home.get(el), el.parentElement]) if (c && c.localName === 'p-cord') cords.add(c);
    if (Math.abs(dx) + Math.abs(dy) < 1) continue;
    const far = home.get(el) !== el.parentElement;
    if (far) crossed.push(el);
    moved++;
    el.style.zIndex = far ? '6' : '5';
    jobs.push(slide(el, { dx, dy }, { steps: o.steps, lift: far ? 6 : 2.5 }).then(() => { el.style.zIndex = ''; }));
  }
  await Promise.all(jobs);
  if (o.after) o.after();
  await Parts.painted();
  if (moved) await Parts.recut([...crossed.flatMap((el) => [el, ...el.querySelectorAll('.p-piece')]), ...cords]);
  return { moved, crossed: crossed.length };
}

/* ---------- pieces land on other pieces ---------- */
/* A hat lands on its owner, in 3 steps: up from where it lay, over, and down. */
function land(hat, lead = 0, n = STEPS.land) {
  cue(hat, 'land', lead, n);
  if (still() || !hat || !hat.restFor) return done;
  const cs = getComputedStyle(hat), px = (name, d) => { const v = parseFloat(cs.getPropertyValue(name)); return Number.isNaN(v) ? d : v; };
  const lx = px('--lie-x', 0), ly = px('--lie-y', 0), lk = px('--lie-k', 0.75), hopBy = px('--hop', 14);
  const jobs = [play(hat, frames(n, (p) => {
    const air = Math.sin(Math.PI * p);
    return { transform: `translate(${(lx * (1 - p)).toFixed(1)}px, ${(ly * (1 - p) - hopBy * air).toFixed(1)}px) rotate(${(hat._down + (hat._up - hat._down) * p).toFixed(1)}deg) scale(${(lk + (1 - lk) * p + 0.08 * air).toFixed(3)})`, opacity: 1 };
  }, lead, false))];
  for (const sh of shadowsOf(hat)) jobs.push(play(sh, frames(n, (p) => lifted(sh, 5 * Math.sin(Math.PI * p)), lead, false)));
  return Promise.all(jobs);
}
/* A piece that is already in place is picked up a little and put down again, in 3 steps. */
function hop(el, lead = 0, o = {}) {
  if (still() || !el) return done;
  const base = restOf(el), n = o.steps ?? STEPS.land, turn = (o.turn ?? 7) * ((el._seed || 0) % 2 ? 1 : -1), up = (p) => Math.sin(Math.PI * p);
  const jobs = [play(el, frames(n, (p) => ({ transform: `${base}rotate(${(turn * up(p)).toFixed(1)}deg) scale(${(1 + 0.14 * up(p)).toFixed(3)})`, opacity: 1 }), lead, false))];
  for (const sh of shadowsOf(el)) jobs.push(play(sh, frames(n, (p) => lifted(sh, 5 * up(p)), lead, false)));
  return Promise.all(jobs);
}
/* A sticker is put down: a short drop, in 3 steps. */
const stick = (el, lead = 0) => drop(el, lead, { steps: STEPS.land, height: 5, turn: 4, cue: 'stick' });

/* A stamp hits, and the sheet under it jumps: 2 steps and 1 step. The stamp is seen above the paper
   for one pose, then pressed hard for one, and the sheet it is printed on jumps as it is pressed. */
function stamp(el, lead = 0, o = {}) {
  const n = o.steps ?? STEPS.stamp, jump = STEPS.jump;
  cue(el, 'stamp', lead + n / 2, jump);
  if (still() || !el) return done;
  const base = restOf(el);
  const jobs = [play(el, frames(n, (p) => (p < 0.5 ? { transform: `${base}scale(1.32)`, opacity: 0.4 } : p < 1 ? { transform: `${base}scale(0.95)`, opacity: 1 } : { transform: `${base}scale(1)`, opacity: 1 }), lead))];
  const under = el.parentElement && el.parentElement.closest('.p-piece');
  if (under) {
    const ub = restOf(under);
    jobs.push(play(under, frames(jump, (p) => ({ transform: p < 1 ? `translate(1.5px, 2.5px) ${ub}rotate(0.4deg)` : (ub.trim() || 'none') }), lead + n / 2, false)));
    for (const sh of shadowsOf(under)) jobs.push(play(sh, frames(jump, (p) => ({ transform: p < 1 ? 'translate(-1.5px, -2px)' : 'none', opacity: 1 }), lead + n / 2, false)));
  }
  return Promise.all(jobs);
}

/* ---------- pieces change ---------- */
/* A strip tears in two, in 6 steps. a and b are the two halves, lying as one piece: the left half and
   the right. They strain for two steps and then come apart. They stay apart: each half rests where the
   tear left it. o.apart: how far apart, in px. o.turn: degrees each half turns. */
function tear(a, b, o = {}) {
  const n = o.steps ?? STEPS.tear, apart = o.apart ?? 44, turn = o.turn ?? 5;
  const ends = [[a, -apart / 2, 3, -turn], [b, apart / 2, -4, turn * 0.6]];
  cue(a, 'tear', o.lead || 0, n);
  const rest = () => { for (const [el, dx, dy, r] of ends) if (el && el.at) el.at(dx, dy, r); };
  if (still() || !a || !b) { rest(); return done; }
  const jobs = [];
  for (const [el, dx, dy, r] of ends) {
    const tilt = el._tilt ? `rotate(${el._tilt.toFixed(2)}deg)` : '', side = Math.sign(dx);
    const pose = (p) => {
      if (p < 1 / 3) { const s = p * 3; return { transform: `translate(${(side * 1.5 * s).toFixed(1)}px, 0px) rotate(${(side * 0.9 * s).toFixed(2)}deg) ${tilt}`, opacity: 1 }; }
      const q = 1 - (1 - (p - 1 / 3) * 1.5) ** 2;
      return { transform: `translate(${(side * 1.5 + (dx - side * 1.5) * q).toFixed(1)}px, ${(dy * q).toFixed(1)}px) rotate(${(side * 0.9 + (r - side * 0.9) * q).toFixed(2)}deg) ${tilt}`, opacity: 1 };
    };
    jobs.push(play(el, frames(n, pose, o.lead || 0, false)));
    for (const sh of shadowsOf(el)) jobs.push(play(sh, frames(n, (p) => lifted(sh, p < 1 / 3 ? 0 : 3 * Math.sin(Math.PI * (p - 1 / 3) * 1.5)), o.lead || 0, false)));
  }
  rest();
  return Promise.all(jobs);
}
/* A folded note unfolds, in 4 steps: it opens downwards from its top edge.
   o.from: how much of its height shows while it is folded, 0.5 if left out. */
function unfold(el, lead = 0, o = {}) {
  const n = o.steps ?? STEPS.unfold;
  cue(el, 'unfold', lead, n);
  if (still() || !el) return done;
  const base = restOf(el), h = el.offsetHeight, shut = o.from ?? 0.5;
  const open = (p) => shut + (1 - shut) * (1 - (1 - p) ** 2) + (p > 0.5 && p < 1 ? 0.04 : 0);
  return play(el, frames(n, (p) => { const s = open(p); return { transform: `${base}translate(0px, ${(-(1 - s) * h / 2).toFixed(1)}px) scale(1, ${s.toFixed(3)})`, opacity: 1 }; }, lead));
}
/* One elf unfolds from the chain, in 3 steps: it opens out from the fold it shares with the elf before it.
   el: a <p-elf> at the end of a row of them. o.side: 'right' if the fold is on its right.
   o.smooth: shown smoothly, as a slide is in 'mix', for an elf seen up close, such as your own
   tonttu on your phone, where 3 poses look like the screen stuttering. */
function elf(el, lead = 0, o = {}) {
  const n = o.steps ?? STEPS.elf, smooth = !!o.smooth;
  cue(el, 'unfold', lead, n);
  if (still() || !el) return done;
  const base = restOf(el), w = el.offsetWidth, dir = o.side === 'right' ? -1 : 1;
  const open = (p) => 0.1 + 0.9 * (1 - (1 - p) ** 2) + (p > 0.6 && p < 1 ? 0.05 : 0);
  const jobs = [play(el, frames(n, (p) => { const s = open(p); return { transform: `${base}translate(${(-dir * (1 - s) * w / 2).toFixed(1)}px, 0px) scale(${s.toFixed(3)}, 1)`, opacity: 1 }; }, lead, true, smooth))];
  for (const sh of shadowsOf(el)) jobs.push(play(sh, frames(n, (p) => lifted(sh, 3 * (1 - p)), lead, false, smooth)));
  return Promise.all(jobs);
}

/* ---------- pieces are held ---------- */
const heldUp = new WeakMap();
/* A piece is picked up and held above the table, until Motion.settle(el) puts it down. */
function lift(el, o = {}) {
  if (still() || !el || heldUp.has(el)) return done;
  const base = restOf(el), n = o.steps ?? 2, height = o.height ?? AIR, anims = [];
  const hold = (target, made) => { const a = target.animate(made.kf, { duration: made.duration, fill: 'both' }); live.add(a); anims.push(a); return a.finished.catch(() => {}); };
  const up = (p) => height * (1 - (1 - p) ** 2);
  const jobs = [hold(el, frames(n, (p) => ({ transform: `${base}scale(${(1 + 0.012 * up(p)).toFixed(4)})`, opacity: 1 }), 0, false))];
  for (const sh of shadowsOf(el)) jobs.push(hold(sh, frames(n, (p) => lifted(sh, up(p)), 0, false)));
  heldUp.set(el, { anims, height });
  cue(el, 'lift', 0, n);
  return Promise.all(jobs);
}
function settle(el, o = {}) {
  const held = heldUp.get(el);
  if (!held) return done;
  heldUp.delete(el);
  for (const a of held.anims) { try { a.cancel(); } catch { /* already over */ } live.delete(a); }
  return drop(el, 0, { steps: o.steps ?? 2, height: held.height, turn: 0 });
}
/* A tap answers within one step: the piece presses down and its shadow tightens. */
function press(el) {
  if (still() || !el) return done;
  const base = restOf(el);
  const jobs = [play(el, frames(2, (p) => ({ transform: `${base}scale(${p < 0.5 ? 0.975 : 1})`, opacity: 1 })))];
  for (const sh of shadowsOf(el)) { const [lx, ly] = sh._light || [0.7, 0.6]; jobs.push(play(sh, frames(2, (p) => ({ transform: p < 0.5 ? `translate(${(-lx * 2.2).toFixed(1)}px, ${(-ly * 2.2).toFixed(1)}px)` : 'none', opacity: 1 }), 0, false))); }
  return Promise.all(jobs);
}

/* ---------- pieces leave ---------- */
/* A piece that has been cut off falls to where it will lie, in 3 steps. to: its transform there.
   o.smooth: shown smoothly in 'mix', as elf() is with o.smooth. */
function fall(el, to, o = {}) {
  cue(el, 'fall', 0, STEPS.fall);
  el.style.transform = to;
  if (still()) return done;
  const m = mode === 'mix' ? (o.smooth ? 0 : 12) : mode;
  const easing = m === 24 ? `steps(${STEPS.fall * 2}, end)` : m === 0 ? 'ease-in' : `steps(${STEPS.fall}, end)`;
  const a = el.animate([{ transform: 'translate(0px, 0px) rotate(0deg)' }, { transform: to }], { duration: STEPS.fall * STEP, easing, fill: 'both' });
  live.add(a);
  return a.finished.then(() => { a.cancel(); live.delete(a); }, () => { live.delete(a); });
}
/* A piece is taken away after `lead` steps. No fade. */
function vanish(el, lead = 0) {
  el.style.opacity = '0';
  if (still() || lead <= 0) return done;
  return play(el, { kf: [{ offset: 0, opacity: 1, easing: 'step-end' }, { offset: 1, opacity: 0 }], duration: lead * STEP });
}

/* ---------- things that run on the clock ---------- */
/* A number counts up. This is the one thing here that is not a transform: the text itself changes,
   once a pose (7 times in 0.6 s), or every frame when motion is smooth.
   write(el, value): how the number is written. Left out, it is written with Parts.digits. */
function count(el, a, b, write, steps) {
  const put = write || ((node, v) => { node.innerHTML = Parts.digits(v); });
  const n = steps ?? Math.max(1, Math.round(Paper.ms('--beat-count', 600) / STEP));
  if (still() || a === b) { put(el, b); return done; }
  return new Promise((resolve) => {
    const t0 = performance.now(), dur = n * STEP, m = mode === 'mix' ? 12 : mode;
    if (m === 0) {   // smooth: a new figure every frame
      const tick = (t) => { const p = Math.min(1, Math.max(0, (t - t0) / dur)); put(el, Math.round(a + (b - a) * p)); if (p < 1) requestAnimationFrame(tick); else resolve(); };
      requestAnimationFrame(tick);
    } else {
      const per = m === 24 ? 2 : 1, total = n * per;
      let i = 0;
      const tick = () => { i++; put(el, Math.round(a + (b - a) * i / total)); if (i < total) setTimeout(tick, Math.max(0, t0 + (i + 1) * STEP / per - performance.now())); else resolve(); };
      setTimeout(tick, STEP / per);
    }
  });
}
/* The timer strip loses one notch a second, and each offcut falls in 3 steps (the strip does that itself
   when its left attribute changes). el: a <p-timer>. o.endAt: when the time is up, as Date.now() counts.
   o.seconds: or how long from now. o.each(left): called at every notch. Returns { stop() }. */
function timer(el, o = {}) {
  const notch = Paper.ms('--notch', 1000);
  const endAt = o.endAt ?? Date.now() + (o.seconds ?? Number(el.getAttribute('left') || el.getAttribute('seconds') || 30)) * notch;
  let id = 0, over = false;
  const tick = () => {
    if (over || !el.isConnected) return;
    const left = Math.max(0, Math.ceil((endAt - Date.now()) / notch - 0.002));
    if (String(left) !== el.getAttribute('left')) { el.setAttribute('left', String(left)); if (o.each) o.each(left); }
    if (left > 0) id = setTimeout(tick, Math.max(10, endAt - (left - 1) * notch - Date.now() + 4));
  };
  tick();
  return { stop() { over = true; clearTimeout(id); } };
}
/* Census hats: hats land on the chain one at a time, one every 220 ms, slowing for the last three.
   chains: one <p-chain> or several, filled in order. n: how many hats there are in the end.
   o.from: how many are on already. o.each(i): called as hat i lands. */
async function census(chains, n, o = {}) {
  const list = [].concat(chains), sizes = list.map((c) => c._n || 0);
  const slow = T('--census-slow', 1.6);
  let gap = Paper.ms('--census-gap', 220);
  for (let i = (o.from || 0) + 1; i <= n; i++) {
    let k = i - 1, ci = 0;
    while (ci < list.length - 1 && k >= sizes[ci]) { k -= sizes[ci]; ci++; }
    list[ci].setAttribute('hats', String(k + 1));
    await Parts.painted();
    drop(list[ci].hat(k), 0, { steps: STEPS.land, height: 5, turn: 9, cue: 'land' });
    if (o.each) o.each(i);
    if (i < n && !still()) { if (n - i <= 3) gap *= slow; await wait(gap); }
  }
  if (!still()) await wait(STEPS.land * STEP);
  return { hats: n };
}

/* ---------- the scoreboard beat ----------
   The old order is held, what the round added lands on each tag, the totals count up, the tags slide
   to their new places, and the board is held. The two choices still open are read here and nowhere
   else: --score-beat (together: the stickers land on both cords at once; plan: down the whole board,
   one cord after the other) and --score-count (on: the totals count up; off: they change at once).

   scene holds one <p-cord dir="column"> for each column, and each cord holds <p-tag> pieces with
   data-total (the old total), data-final (the new one), a .total to write in, and a .plus that holds the
   sticker (it starts with visibility: hidden). A <p-sticker style="visibility:hidden"> straight inside
   the tag works too.
   o.order: the tags in their new order, top of the first cord first. o.perCord: tags to a cord, 8.
   o.after(tags): called when the tags are at rest, to write the places anew.
   o.before, o.hold: how long the old order and the new one are held, in ms. With reduced motion the
   new order is there at once and is held for both times together.
   Resolves with { ms, phases, moved, crossed }. */
async function beat(scene, o = {}) {
  const t0 = performance.now(), phases = {};
  let t = t0;
  const mark = (name) => { const now = performance.now(); phases[name] = Math.round(now - t); t = now; };
  const cords = [...scene.querySelectorAll('p-cord[dir="column"]')];
  const tags = cords.flatMap((c) => [...c.querySelectorAll(':scope > p-tag')]);
  const together = (o.beat || Paper.choice('beat', '--score-beat', ['together', 'plan'])) === 'together';
  const counting = (o.count ?? Paper.choice('count', '--score-count', ['on', 'off'])) !== 'off' && o.count !== false;

  const before = o.before ?? Paper.ms('--beat-before', 1000);
  if (!still()) await wait(before);
  mark('old order held');

  const gap = T('--beat-sticker-gap-steps', 2), jobs = [];
  // the sticker waits out of sight in its .plus column, or as a child of the tag itself
  const lands = (list, first) => { let lead = first; for (const tag of list) { const plus = tag.querySelector(':scope > .plus'), sticker = plus ? plus.firstElementChild : tag.querySelector(':scope > p-sticker'); if (!sticker) continue; if (plus) plus.style.visibility = ''; sticker.style.visibility = ''; jobs.push(stick(sticker, lead)); lead += gap; } };
  if (together) cords.forEach((c) => lands([...c.querySelectorAll(':scope > p-tag')], 0)); else lands(tags, 0);
  await Promise.all(jobs);
  mark('stickers land');

  const totals = tags.map((tag) => [tag.querySelector('.total'), Number(tag.dataset.total), Number(tag.dataset.final)]).filter(([el]) => el);
  if (!counting) for (const [el, , b] of totals) el.innerHTML = Parts.digits(b);
  else await Promise.all(totals.map(([el, a, b]) => count(el, a, b)));
  mark('totals count up');

  const order = o.order || tags, per = o.perCord || 8;
  const moved = await reorder(tags, () => order.forEach((tag, i) => cords[Math.min(cords.length - 1, Math.floor(i / per))].append(tag)), {
    after: () => {
      order.forEach((tag, i) => { if (i === 0) tag.setAttribute('paper', 'straw'); else if (tag.hasAttribute('paper')) tag.removeAttribute('paper'); });
      if (o.after) o.after(order);
    },
  });
  mark('tags slide');

  // With reduced motion nothing moved: the new order is there at once, and it stays as long as the old order would have.
  await wait((o.hold ?? Paper.ms('--beat-hold', 4000)) + (still() ? before : 0));
  mark('board held');
  return { ms: Math.round(performance.now() - t0), phases, ...moved };
}

return {
  STEP, STEPS, MODES, wait, frames, play, stopAll, cue, still,
  drop, appear, scene, dropList, change, sweep, from, slide, reorder, land, hop, stick, stamp, tear, unfold, elf,
  lift, settle, press, fall, vanish, count, timer, census, beat,
  get label() { return mode === 0 ? 'smooth' : mode === 'mix' ? '12 poses a second with smooth slides' : `${mode} poses a second`; },
  get mode() { return mode; }, set mode(v) { mode = asMode(v); },
  steps: (n) => wait(n * STEP),
};
})();
