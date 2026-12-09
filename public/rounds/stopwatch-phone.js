// Santa's Stopwatch on the phone (kind 'pad'): the phone times you itself, so
// the network makes no difference.
//   candle: hold, and let go at 7.00 s   star: three reaction times
// Everything under the prompt is one pad, a real button for the thumb (plan, section 4).
// In Hold the Candle it is a paper candle, and its tissue flame burns while you hold.
// In Catch the Falling Star the straw star lands on the night table itself, the sky, and
// your three tries are logged on three birch slips under it: the one that counts turns
// straw. The flame and the star are cut before they are needed and lie out of sight
// (opacity 0.001: a hidden piece is not cut), so showing one costs nothing: the star is
// there in the frame it is shown.
// The timing is as it has always been, to the line.
'use strict';

// The two cut shapes of paper/shapes.js the pad needs, the flame and the straw star, in
// the same paths and papers. phone.html doesn't load shapes.js, so they are copied here.
const SW_SHAPES = (() => {
  const circle = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
  const rays = (x, y, r, n, from = 0) => { let d = ''; for (let i = 0; i < n; i++) { const a = from + i * Math.PI / n; d += `M${(x - Math.cos(a) * r).toFixed(1)} ${(y - Math.sin(a) * r).toFixed(1)}L${(x + Math.cos(a) * r).toFixed(1)} ${(y + Math.sin(a) * r).toFixed(1)}`; } return d; };
  return {
    flame: { w: 44, h: 60, parts: [
      ['straw', 'M22 3C38 24 40 40 22 56C4 40 6 24 22 3Z'],
      ['lingon', 'M22 26C30 37 30 46 22 54C14 46 14 37 22 26Z', { lift: 0.8 }],
    ] },
    'straw-star': { w: 100, h: 100, parts: [
      ['straw', rays(50, 50, 46, 4), { s: 5 }],
      ['straw', rays(50, 50, 30, 4, Math.PI / 8), { s: 3.4, lift: 1 }],
      ['lingon', circle(50, 50, 5.5), { lift: 0.9 }],
    ] },
  };
})();

// <sw-shape name seed> One of those shapes, cut as a p-shape is (paper/shapes.js, layers):
// as wide as CSS makes it, and its height follows.
if (typeof Parts !== 'undefined' && typeof Paper !== 'undefined' && !customElements.get('sw-shape')) {
  const traced = new Map();
  const draw = (g, part) => {
    const [, d, o = {}] = part;
    const path = new Path2D(d);
    if (o.s) { g.lineWidth = o.s; g.lineCap = 'butt'; g.lineJoin = 'round'; g.stroke(path); } else g.fill(path, 'nonzero');
  };
  customElements.define('sw-shape', class extends Parts.Piece {
    build() {
      const sh = SW_SHAPES[this.getAttribute('name')];
      this.setAttribute('aria-hidden', 'true');
      this.tiltFrom(1.5);
      if (sh) this.style.aspectRatio = `${sh.w} / ${sh.h}`;
    }
    paint() {
      const name = this.getAttribute('name');
      const sh = SW_SHAPES[name];
      if (!sh) return;
      const k = this._w / sh.w;
      const seed = this._seed + 6100;
      const R = Paper.RNG(seed);
      const edge = Math.min(Paper.env.edge, Math.max(0.35, k) * Paper.env.edge);
      const jit = Math.min(0.6, 0.6 * k);
      const layers = [];
      sh.parts.forEach((part, i) => {
        const key = `${name}|${i}|${k.toFixed(3)}`;
        if (!traced.has(key)) {
          traced.set(key, Paper.trace((g) => { g.scale(k, k); draw(g, part); }, sh.w * k, sh.h * k, { scale: k < 0.8 ? 4 : 2, eps: k < 0.8 ? 0.55 : 1.05 }));
        }
        const polys = traced.get(key).map((p) => p.map((q) => [q[0] + R.sym(jit), q[1] + R.sym(jit)]));
        if (!polys.length) return;
        const opt = part[2] || {};
        const first = layers.length === 0;
        layers.push({
          polys, paper: part[0],
          lift: (opt.lift ?? (first ? 2 : 1.3)) * Math.max(0.5, Math.min(1.3, k)), ao: first ? 0.13 : 0.08, aoBlur: first ? 6 * Math.min(1, k) : 3,
          seed: seed + i * 13, wave: 0.05, edge,
        });
      });
      this.put(Paper.paintPiece(layers, this.light()));
    }
  });
}

VIEWS.pad = (view) => {
  // The pad: the picture (the candle, or the place the star lands) and one painted line,
  // which says what to do and, once you're done, your time.
  const stage = el('span', { class: 'sw-stage', 'aria-hidden': 'true' });
  const say = el('b', { class: 'sw-say p-paint' });
  const pad = el('button', { class: `pad ${view.mode}`, type: 'button' }, stage, say);
  const status = el('p', { class: 'ph-text p-paint sw-status', 'aria-live': 'polite' });
  let sent = false;
  // The class names are the pad's states, as they always were (the shots tool reads them).
  const state = (cls) => { pad.className = `${cls} sw-pad`; };
  const words = (text, face = false) => { say.textContent = text; say.classList.toggle('sw-face', face); };
  const finish = (value, text, mine) => {
    sent = true;
    pad.classList.add('out');
    status.textContent = text;
    answer(view.id, value, { label: 'Your time', text: mine });
  };
  pad.addEventListener('contextmenu', (e) => e.preventDefault());
  let onEnd = null;
  let triesLog = null;   // Catch the Falling Star: the slips of the three tries

  if (view.mode === 'candle') {
    // A birch candle with its wick, and the tissue flame over it, cut out of sight. Snow is
    // for small trims only (plan, 2.2), and this candle fills the pad.
    const flame = el('span', { class: 'sw-flame' }, el('sw-shape', { name: 'flame', seed: '402' }));
    stage.append(flame, el('i', { class: 'sw-wick' }), el('p-sheet', { class: 'sw-wax', paper: 'birch', cut: '4', tilt: '0.4', seed: '401' }));
    let start = null;
    let retried = false;
    const idle = () => { state('pad candle'); words('Press and hold'); };
    const up = (e) => {
      if (sent || start === null) return;
      const held = touchTime(e) - start;
      start = null;
      live(view.id, { up: 1 });
      // A slip of the finger in the first second gets one more go.
      if (held < 1000 && !retried) { retried = true; idle(); status.textContent = 'Too quick! One more go.'; return; }
      state('pad candle');
      const face = `${(held / 1000).toFixed(2)} s`;
      words(face, true);
      finish({ ms: Math.round(held) }, 'Look at the TV.', face);
    };
    pad.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (sent || start !== null) return;
      try { pad.setPointerCapture(e.pointerId); } catch {}
      start = touchTime(e);
      state('pad candle lit');
      words('Let go at 7.00 s');
      status.textContent = '';
      live(view.id, { down: 1 });
    });
    pad.addEventListener('pointerup', up);
    pad.addEventListener('pointercancel', up);
    // Still holding when time is up: the candle burnt out. That is no result,
    // since the moment it went out was not yours.
    onEnd = () => {
      if (sent || start === null) return;
      start = null;
      sent = true;
      live(view.id, { up: 1 });
      state('pad candle out');
      words('Burnt out');
      status.textContent = 'Time ran out before you let go.';
    };
    idle();
  } else if (view.mode === 'star') {
    // The straw star, cut out of sight where it will land.
    stage.append(el('span', { class: 'sw-star' }, el('sw-shape', { name: 'straw-star', seed: '411' })));
    // A birch slip for each try, which shows its time once it is made. (A slip's first
    // children are its canvases, so its words are kept here.)
    const labels = [0, 1, 2].map((k) => el('span', { class: 'ph-soft', text: `Try ${k + 1}` }));
    const slips = labels.map((label, k) => el('p-sheet', { class: 'sw-try', seed: String(421 + k * 3), tilt: ['-0.8', '0.5', '-0.3'][k] }, label));
    triesLog = el('div', { class: 'sw-tries' }, ...slips);
    const tries = [];
    const logged = () => tries.forEach((ms, k) => { if (labels[k]) { labels[k].className = ''; labels[k].textContent = `${ms} ms`; } });
    let mode = 'idle';
    let shownAt = 0;
    let timer = null;
    const arm = () => {
      mode = 'waiting';
      shownAt = 0; // a tap before the star is painted must not use the last try's time
      state('pad star dark');
      words('Wait for the star…');
      timer = setTimeout(() => {
        mode = 'shown';
        state('pad star shown');
        words('');
        requestAnimationFrame(() => { shownAt = performance.now(); });
      }, 1500 + Math.random() * 2500);
    };
    // The middle of the three tries is the score, so one slip doesn't spoil it.
    const done = () => {
      const sorted = [...tries].sort((a, b) => a - b);
      logged();
      const counts = slips[tries.indexOf(sorted[1])];
      if (counts) counts.setAttribute('paper', 'straw');
      state('pad star');
      words(`${sorted[1]} ms`, true);
      finish({ ms: sorted[1], tries }, `Your tries were ${joinAnd(sorted)} ms, so ${sorted[1]} ms counts.`, `${sorted[1]} ms`);
    };
    const record = (ms, text) => {
      tries.push(Math.round(ms));
      logged();
      if (tries.length >= 3) { done(); return; }
      mode = 'pause';
      state('pad star');
      words(text);
      setTimeout(arm, 1400);
    };
    pad.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (sent) return;
      if (mode === 'idle') arm();
      else if (mode === 'waiting') { clearTimeout(timer); record(999, 'Too early! 999 ms'); }
      else if (mode === 'shown' && shownAt) record(Math.max(0, touchTime(e) - shownAt), `${Math.round(touchTime(e) - shownAt)} ms`);
    });
    onEnd = () => {
      if (sent || !tries.length) return;
      clearTimeout(timer);
      while (tries.length < 3) tries.push(999);
      done();
    };
    state('pad star');
    words('Tap to start');
    status.textContent = 'You get three tries, and the middle one counts.';
  }
  paperScreen(el('div', { class: `ph-screen sw-screen sw-is-${view.mode}` },
    paint('p', 'ph-prompt sw-prompt', view.prompt),
    pad,
    triesLog,
    status));
  countdown(view, () => {}, () => { if (onEnd) onEnd(); });
};
