/* Paperitonttu motion, spikes S2 and S4.

   Every move is a Web Animation on transform and opacity, and nothing else
   (rule 9 of the plan). No script loop moves a piece. A piece's shadow is its
   own canvas, so a lifted piece shows its shadow apart from it, and a landing
   closes the gap. Nothing is painted while a piece moves.

   Motion.mode picks how a move is shown:
     12     stop motion on twos, 12 poses a second, one pose every 83 ms (the plan's choice)
     24     24 poses a second
      0     smooth
     'mix'  12 poses a second, except that a piece sliding to a new place slides smoothly
            (the plan's way out if 12 poses looks like a slow computer)
   The same move, with the same length and the same path, is used for all of them,
   so the only thing that differs is how many poses are shown. */
const Motion = (() => {
'use strict';
const STEP = 1000 / 12;
let mode = 12;
const still = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches && !Paper.QUERY.has('motion');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const live = new Set();

/* Keyframes for a move of n steps that begins after `lead` steps of waiting.
   at(p) is the pose when the fraction p of the move's time has passed. */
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
  if (!el || !el.animate) return Promise.resolve();
  const a = el.animate(made.kf, { duration: made.duration, fill: 'both' });
  live.add(a);
  return a.finished.then(() => { a.cancel(); live.delete(a); }, () => { live.delete(a); });
}
function stopAll() { for (const a of [...live]) { try { a.cancel(); } catch { /* already over */ } } live.clear(); }

const restOf = (el) => { const r = el.rest ? el.rest() : (el.style.transform || 'none'); return r === 'none' || !r ? '' : r + ' '; };
// The shadow canvases that belong to this piece itself, not to pieces glued onto it.
const shadowsOf = (el) => el.querySelectorAll(':scope > .p-shadow, :scope > .p-letter > .p-shadow, :scope > .p-seg:not(.p-off) > .p-shadow');
// A lifted piece: its shadow moves away along the light and gets fainter.
const lifted = (sh, u) => { const [lx, ly] = sh._light || [0.7, 0.6]; return { transform: `translate(${(lx * u * 2.3).toFixed(1)}px, ${(ly * u * 2.3).toFixed(1)}px)`, opacity: +(1 - 0.045 * Math.min(u, 12)).toFixed(3) }; };

/* A piece drops in, from 10 units up and 6 degrees off, in 5 steps. */
function drop(el, lead = 0, o = {}) {
  if (still()) return Promise.resolve();
  const base = restOf(el), n = o.steps ?? 5, height = o.height ?? 10, turn = (o.turn ?? 6) * ((el._seed || 0) % 2 ? 1 : -1);
  const up = (p) => height * (1 - p * p);   // it falls faster as it goes
  const jobs = [play(el, frames(n, (p) => ({ transform: `${base}rotate(${(turn * up(p) / height).toFixed(2)}deg) scale(${(1 + 0.012 * up(p)).toFixed(4)})`, opacity: 1 }), lead))];
  for (const sh of shadowsOf(el)) jobs.push(play(sh, frames(n, (p) => lifted(sh, up(p)), lead, false)));
  return Promise.all(jobs);
}
/* Something painted on the table has no fall. It is simply there from its step on. */
function appear(el, lead = 0) {
  if (still() || lead <= 0) return Promise.resolve();
  return play(el, { kf: [{ offset: 0, opacity: 0, easing: 'step-end' }, { offset: 1, opacity: 1 }], duration: lead * STEP });
}
/* What a scene is made of, in document order. A cord is not one piece: its twine is laid, then each tag drops. */
function dropList(root) {
  const out = [];
  const walk = (el) => {
    for (const c of el.children) {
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
   closer together when there are many, so the last one has landed within 1.6 s. */
function scene(root, o = {}) {
  const items = dropList(root), n = items.length, steps = o.steps ?? 5;
  if (!n || still()) return Promise.resolve({ pieces: n, ms: 0 });
  const lastStart = Math.max(0, Math.floor((o.max ?? 1600) / STEP) - steps);
  const gap = Math.min(o.gap ?? 2, n > 1 ? lastStart / (n - 1) : 0);
  const jobs = items.map((it, i) => { const lead = Math.round(i * gap); return it.kind === 'drop' ? drop(it.el, lead, { steps }) : appear(it.el, lead); });
  root.style.opacity = '';   // a scene that was cut out of sight (Scenes.show with veil) is seen from this frame on
  const ms = (Math.round((n - 1) * gap) + steps) * STEP;
  return Promise.all(jobs).then(() => ({ pieces: n, ms }));
}

/* A piece that is already in its new place is shown coming from where it was: dx, dy away.
   lift raises it on the way, for a piece that is carried rather than slid. */
function from(el, dx, dy, n = 9, o = {}) {
  if (still()) return Promise.resolve();
  const base = restOf(el), lift = o.lift || 0, lead = o.lead || 0;
  const ease = (p) => (p < 0.5 ? 2 * p * p : 1 - 2 * (1 - p) * (1 - p));
  const up = (p) => lift * Math.sin(Math.PI * p);
  const jobs = [play(el, frames(n, (p) => { const q = 1 - ease(p); return { transform: `translate(${(dx * q).toFixed(1)}px, ${(dy * q).toFixed(1)}px) ${base}scale(${(1 + 0.012 * up(p)).toFixed(4)})`, opacity: 1 }; }, lead, false, true))];
  if (lift) for (const sh of shadowsOf(el)) jobs.push(play(sh, frames(n, (p) => lifted(sh, up(p)), lead, false, true)));
  return Promise.all(jobs);
}

/* A hat lands on its owner, in 3 steps: up from where it lay, over, and down. */
function land(hat, lead = 0, n = 3) {
  if (still() || !hat || !hat.restFor) return Promise.resolve();
  const cs = getComputedStyle(hat), px = (name, d) => { const v = parseFloat(cs.getPropertyValue(name)); return Number.isNaN(v) ? d : v; };
  const lx = px('--lie-x', 0), ly = px('--lie-y', 0), lk = px('--lie-k', 0.75), hop = px('--hop', 14);
  const jobs = [play(hat, frames(n, (p) => {
    const air = Math.sin(Math.PI * p);
    return { transform: `translate(${(lx * (1 - p)).toFixed(1)}px, ${(ly * (1 - p) - hop * air).toFixed(1)}px) rotate(${(hat._down + (hat._up - hat._down) * p).toFixed(1)}deg) scale(${(lk + (1 - lk) * p + 0.08 * air).toFixed(3)})`, opacity: 1 };
  }, lead, false))];
  for (const sh of shadowsOf(hat)) jobs.push(play(sh, frames(n, (p) => lifted(sh, 5 * Math.sin(Math.PI * p)), lead, false)));
  return Promise.all(jobs);
}
/* A piece that is already in place is picked up a little and put down again, in 3 steps. */
function hop(el, lead = 0, o = {}) {
  if (still() || !el) return Promise.resolve();
  const base = restOf(el), n = o.steps ?? 3, turn = (o.turn ?? 7) * ((el._seed || 0) % 2 ? 1 : -1), up = (p) => Math.sin(Math.PI * p);
  const jobs = [play(el, frames(n, (p) => ({ transform: `${base}rotate(${(turn * up(p)).toFixed(1)}deg) scale(${(1 + 0.14 * up(p)).toFixed(3)})`, opacity: 1 }), lead, false))];
  for (const sh of shadowsOf(el)) jobs.push(play(sh, frames(n, (p) => lifted(sh, 5 * up(p)), lead, false)));
  return Promise.all(jobs);
}
/* A sticker is put down: a short drop, in 3 steps. */
const stick = (el, lead = 0) => drop(el, lead, { steps: 3, height: 5, turn: 4 });

/* A tap answers within one step: the piece presses down and its shadow tightens. */
function press(el) {
  if (still()) return Promise.resolve();
  const base = restOf(el);
  const jobs = [play(el, frames(2, (p) => ({ transform: `${base}scale(${p < 0.5 ? 0.975 : 1})`, opacity: 1 })))];
  for (const sh of shadowsOf(el)) { const [lx, ly] = sh._light || [0.7, 0.6]; jobs.push(play(sh, frames(2, (p) => ({ transform: p < 0.5 ? `translate(${(-lx * 2.2).toFixed(1)}px, ${(-ly * 2.2).toFixed(1)}px)` : 'none', opacity: 1 }), 0, false))); }
  return Promise.all(jobs);
}

/* A piece that has been cut off falls to where it will lie, in 3 steps. */
function fall(el, to) {
  if (still()) { el.style.transform = to; return Promise.resolve(); }
  const easing = mode === 24 ? 'steps(6, end)' : mode === 0 ? 'ease-in' : 'steps(3, end)';
  el.style.transform = to;
  const a = el.animate([{ transform: 'translate(0px, 0px) rotate(0deg)' }, { transform: to }], { duration: 3 * STEP, easing, fill: 'both' });
  live.add(a);
  return a.finished.then(() => { a.cancel(); live.delete(a); }, () => live.delete(a));
}
/* A piece is taken away after `lead` steps. No fade. */
function vanish(el, lead = 0) {
  el.style.opacity = '0';
  if (still() || lead <= 0) return Promise.resolve();
  return play(el, { kf: [{ offset: 0, opacity: 1, easing: 'step-end' }, { offset: 1, opacity: 0 }], duration: lead * STEP });
}

/* A number counts up. This is the one thing here that is not a transform: the text itself changes,
   once a pose (7 times in 0.6 s), or every frame when motion is smooth. */
function count(el, a, b, write, steps = 7) {
  if (still() || a === b) { write(el, b); return Promise.resolve(); }
  return new Promise((resolve) => {
    const t0 = performance.now(), dur = steps * STEP;
    if (mode === 0) {   // smooth: a new figure every frame
      const tick = (t) => { const p = Math.min(1, (t - t0) / dur); write(el, Math.round(a + (b - a) * p)); if (p < 1) requestAnimationFrame(tick); else resolve(); };
      requestAnimationFrame(tick);
    } else {
      const per = mode === 24 ? 2 : 1, total = steps * per;
      let i = 0;
      const tick = () => { i++; write(el, Math.round(a + (b - a) * i / total)); if (i < total) setTimeout(tick, t0 + (i + 1) * STEP / per - performance.now()); else resolve(); };
      setTimeout(tick, STEP / per);
    }
  });
}

return {
  STEP, wait, frames, play, stopAll, drop, appear, scene, dropList, from, land, hop, stick, press, fall, vanish, count,
  get label() { return mode === 0 ? 'smooth' : mode === 'mix' ? '12 poses a second with smooth slides' : `${mode} poses a second`; },
  get mode() { return mode; }, set mode(v) { mode = v === 24 || v === '24' ? 24 : v === 0 || v === '0' ? 0 : v === 'mix' ? 'mix' : 12; },
  steps: (n) => wait(n * STEP),
};
})();
