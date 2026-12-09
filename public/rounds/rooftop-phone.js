// Rooftop Run: the round's own paper shapes, and the phone view.
//
// The shapes (RtShapes, and the piece <rt-shape name size>) are the ones Rooftop Run needs
// that paper/shapes.js lacks or cuts in a colour this round can't use: red is for losses
// here, straw for points and winners. The TV loads this file too (rooftop.js), so both
// cut the same sleigh. The phone doesn't load paper/shapes.js at all.
//   sleigh       a long, low sleigh, cut from birch, with snow runners
//   deer         a running reindeer, as in the library but without the red nose
//   box, box-b   two presents of the pile: birch with straw ribbons, because they are points
//   chute        a parachute: a snow canopy with a birch gore, on twine lines
//   rosette      the award: a straw disc with straw tails
//   calendar, tally, ruler, deer, weight, thermometer: the six symbols that say what a
//                roof's question compares (when, how many, how long, how fast, how heavy,
//                how cold or how far north)
//   snowflake    the snowbank on the phone
//   roof         cut to any box: a roof with its snow and its chimney
//
// The phone view (kind 'pair'): the question on its strip with its symbol, the two
// options as two birch halves, and for a rider with presents a key to jump off with a
// paper parachute. One tap sends, as before. (The view is inside a function, so no names
// clash with phone.js.)
'use strict';

const RtShapes = (() => {
  if (typeof Paper === 'undefined') return null;
  // ink and twine are no papers: their colours are read when a shape is cut, once the tokens are in
  const INK = 'ink';
  const TWINE = 'twine';
  const colour = (paper) => (paper === INK ? Paper.token('--ink') : paper === TWINE ? Paper.token('--twine-dark') : paper);
  const circle = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
  const star = (x, y, r1, r2, n) => { let d = ''; for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / n; const r = i % 2 ? r2 : r1; d += `${i ? 'L' : 'M'}${(x + Math.cos(a) * r).toFixed(1)} ${(y + Math.sin(a) * r).toFixed(1)}`; } return `${d}Z`; };
  const rays = (x, y, r, n, from = 0) => { let d = ''; for (let i = 0; i < n; i++) { const a = from + i * Math.PI / n; d += `M${(x - Math.cos(a) * r).toFixed(1)} ${(y - Math.sin(a) * r).toFixed(1)}L${(x + Math.cos(a) * r).toFixed(1)} ${(y + Math.sin(a) * r).toFixed(1)}`; } return d; };
  // the marks of a ruler and the days of a calendar leaf are holes: the table shows through
  const marks = () => { let d = ''; for (let i = 1; i < 10; i++) d += `M${i * 10 - 1} 36h2v${i % 2 ? 9 : 15}h-2Z`; return d; };
  const days = () => { let d = ''; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) d += `M${17 + c * 15} ${46 + r * 15}h9v8h-9Z`; return d; };
  const snowflake = () => { let d = rays(50, 50, 46, 3, Math.PI / 2); for (let i = 0; i < 6; i++) { const a = Math.PI / 2 + i * Math.PI / 3; const bx = 50 + Math.cos(a) * 30; const by = 50 + Math.sin(a) * 30; for (const t of [-1, 1]) { const b = a + t * Math.PI / 3.2; d += `M${bx.toFixed(1)} ${by.toFixed(1)}L${(bx + Math.cos(b) * 13).toFixed(1)} ${(by + Math.sin(b) * 13).toFixed(1)}`; } } return d; };

  // A roof cut to a box W by H px: the face from its top edge (26 px down) to the bottom,
  // its snow along the top edge and a chimney. Straight cuts, so no tracing: the corners are
  // given, and the scissors bite along them.
  function roof(W, H) {
    const t = 26;
    const s = Math.min(42, W * 0.12);
    const c = Math.round(W * 0.74);
    const snow = [[s - 9, t + 3], [s + 3, t - 8]];
    for (let x = s + 3; x < W - s - 3; x += 70) snow.push([x + 35, t - 10 + (x % 3)]);
    snow.push([W - s - 3, t - 8], [W - s + 9, t + 3]);
    let down = true;
    for (let x = W - s + 9; x > s - 9; x -= 24) { snow.push([x, down ? t + 10 : t + 4]); down = !down; }
    return [
      ['birch', [[[c, 3], [c + 30, 2], [c + 31, t + 6], [c - 1, t + 6]]], { lift: 1.4, tone: 0.1 }],
      ['snow', [[[c - 4, 0], [c + 34, -1], [c + 34, 7], [c - 4, 8]]], { lift: 0.8 }],
      ['birch', [[[0, H], [s, t], [W - s, t], [W, H]]], { lift: 1.8, tone: 0.1 }],
      ['snow', [snow], { lift: 0.9 }],
    ];
  }

  // name: { w, h, parts } as in paper/shapes.js: [paper, path, options], bottom first.
  // Or { make(W, H) }: parts in px for a box of any size, as lists of corners.
  const LIB = {
    sleigh: { w: 300, h: 66, parts: [
      ['snow', 'M292 58L44 58C26 58 14 52 14 44C14 38 22 36 26 41M110 48L110 58M250 47L250 58', { s: 3.5, cap: 'round', lift: 1.1 }],
      ['birch', 'M66 18L262 16L266 4L296 3L294 46L78 48C50 48 30 40 20 26C14 17 15 8 23 6C30 4 35 10 31 15C42 20 54 19 66 18Z', { lift: 2.2 }],
      ['snow', 'M78 40L292 39L292 44L80 45Z', { lift: 0.8 }],
    ] },
    deer: { w: 124, h: 92, parts: [
      ['birch', 'M42 44L90 38L103 43L110 34L112 45L106 54L102 60L118 78L113 83L94 66L86 64L98 86L92 89L76 66L58 66L40 86L34 82L48 62L42 60L20 80L15 75L34 54L30 46L24 44L13 40L10 34L18 27L26 23L35 28Z'],
      ['birch', 'M25 23L21 10L14 3M21 10L27 2M30 24L35 10L43 4M35 10L31 1', { s: 4, cap: 'round' }],
    ] },
    box: { w: 100, h: 64, parts: [
      ['birch', 'M4 14L96 12L97 62L3 63Z'],
      ['straw', 'M44 13L56 13L57 62L43 63Z', { lift: 0.9 }],
      ['straw', 'M50 14L33 2L28 12ZM50 14L67 2L72 12Z', { lift: 1.2 }],
    ] },
    'box-b': { w: 100, h: 80, parts: [
      ['birch', 'M6 15L94 14L95 78L5 79Z'],
      ['straw', 'M5 41L95 40L95 51L5 52Z', { lift: 0.9 }],
      ['straw', 'M50 15L36 2L31 13ZM50 15L64 2L69 13Z', { lift: 1.2 }],
    ] },
    chute: { w: 100, h: 100, parts: [
      [TWINE, 'M8 42L47 97M36 42L49 97M64 42L51 97M92 42L53 97', { s: 1.8, lift: 0.8 }],
      ['snow', 'M5 43C9 6 91 6 95 43L79 38L64 43L50 38L36 43L21 38Z', { lift: 2.2 }],
      ['birch', 'M36 43C36 22 42 12 50 12C58 12 64 22 64 43L50 38Z', { lift: 0.8 }],
    ] },
    rosette: { w: 100, h: 124, parts: [
      ['straw', 'M34 66L20 120L35 110L44 121L52 70ZM66 66L82 119L67 110L58 121L48 70Z'],
      ['straw', star(50, 44, 42, 34, 14), { lift: 1.8 }],
      ['birch', circle(50, 44, 19), { lift: 1 }],
    ] },
    calendar: { w: 90, h: 100, parts: [
      ['birch', `M9 14L81 13L82 95L8 96Z${days()}`, { eo: true }],
      ['birch', 'M8 13L82 12L82 33L8 34Z', { lift: 1 }],
      [INK, 'M28 4L28 21M62 4L62 21', { s: 5, cap: 'round', lift: 1.2 }],
    ] },
    tally: { w: 100, h: 80, parts: [
      ['birch', 'M18 10L20 70M36 9L38 70M54 10L55 71M72 9L74 70', { s: 6, cap: 'round' }],
      ['birch', 'M6 58L90 20', { s: 6, cap: 'round', lift: 1.2 }],
    ] },
    ruler: { w: 104, h: 104, parts: [['birch', `M2 34L100 32L101 68L3 70Z${marks()}`, { eo: true }]] },
    weight: { w: 100, h: 100, parts: [
      ['birch', `${circle(50, 20, 15)}${circle(50, 20, 7)}`, { eo: true }],
      ['birch', 'M38 32L62 32L66 44L80 44L94 96L6 96L20 44L34 44Z', { lift: 2 }],
      ['snow', 'M35 62L65 61L66 80L34 81Z', { lift: 0.8 }],
    ] },
    thermometer: { w: 60, h: 110, parts: [
      ['birch', 'M21 6L39 6L39 64C50 70 53 88 43 98C35 106 21 105 14 96C6 86 10 70 21 64Z'],
      [INK, `${circle(30, 84, 10)}M27.5 26L32.5 26L32.5 78L27.5 78Z`, { lift: 0.6 }],
    ] },
    snowflake: { w: 100, h: 100, parts: [['snow', snowflake(), { s: 7 }]] },
    roof: { make: roof },
  };

  const get = (name) => LIB[name] || null;
  // One drawn part, as it will be traced.
  function draw(g, part) {
    const [, d, o = {}] = part;
    const path = new Path2D(d);
    if (o.s) { g.lineWidth = o.s; g.lineCap = o.cap || 'butt'; g.lineJoin = 'round'; g.stroke(path); } else g.fill(path, o.eo ? 'evenodd' : 'nonzero');
  }
  const traced = new Map();
  function outline(name, sh, i, k) {
    const key = `${name}|${i}|${k.toFixed(3)}`;
    let polys = traced.get(key);
    if (polys) return polys;
    polys = Paper.trace((g) => { g.scale(k, k); draw(g, sh.parts[i]); }, sh.w * k, sh.h * k, { scale: k < 0.8 ? 4 : 2, eps: k < 0.8 ? 0.55 : 1.05 });
    traced.set(key, polys);
    return polys;
  }
  // The layers of a shape W px wide (and, for a shape cut to its box, H px high), for Paper.paintPiece.
  function layers(name, W, H, seed) {
    const sh = get(name);
    if (!sh) return [];
    const R = Paper.RNG(seed);
    const k = sh.make ? 1 : W / sh.w;
    const parts = sh.make ? sh.make(W, H) : sh.parts;
    const edge = Math.min(Paper.env.edge, Math.max(0.35, k) * Paper.env.edge);
    const jit = Math.min(0.6, 0.6 * k);
    const out = [];
    parts.forEach((part, i) => {
      const o = part[2] || {};
      const cut = Array.isArray(part[1])
        ? part[1].map((p) => Paper.snip(p, R, { bite: 130, wob: 0.7, jit: 0.7 }))
        : outline(name, sh, i, k).map((p) => p.map((q) => [q[0] + R.sym(jit), q[1] + R.sym(jit)]));
      if (!cut.length) return;
      const first = out.length === 0;
      out.push({
        polys: cut, paper: colour(part[0]),
        lift: (o.lift ?? (first ? 2 : 1.3)) * Math.max(0.5, Math.min(1.3, k)), ao: first ? 0.13 : 0.08, aoBlur: first ? 6 * Math.min(1, k) : 3,
        seed: seed + i * 13, wave: 0.05, edge, tone: o.tone ? Paper.rgba('--shade-rgb', o.tone) : null,
      });
    });
    return out;
  }
  // Traces the shapes it is given at these widths now, while nothing waits for them.
  function warm(list) { for (const [name, W] of list) { const sh = get(name); if (sh && !sh.make) sh.parts.forEach((_, i) => outline(name, sh, i, W / sh.w)); } }
  return { LIB, get, layers, warm };
})();

// <rt-shape name size w h> One of the shapes above, cut from paper. size: its width in px (or
// set width in CSS), and its height follows. A roof is cut to its box instead: give it w and h,
// or a width and a height in CSS.
if (RtShapes && typeof Parts !== 'undefined' && typeof customElements !== 'undefined' && !customElements.get('rt-shape')) {
  customElements.define('rt-shape', class extends Parts.Piece {
    build() {
      if (!this.hasAttribute('role')) this.setAttribute('role', 'img');
      this.tiltFrom(this.hasAttribute('w') ? 0 : 1.2);
      const sh = RtShapes.get(this.getAttribute('name'));
      if (this.hasAttribute('size')) this.style.width = `${Number(this.getAttribute('size')) || 100}px`;
      if (this.hasAttribute('w')) this.style.width = `${Number(this.getAttribute('w'))}px`;
      if (this.hasAttribute('h')) this.style.height = `${Number(this.getAttribute('h'))}px`;
      if (sh && !sh.make) this.style.aspectRatio = `${sh.w} / ${sh.h}`;
    }
    paint() {
      const made = RtShapes.layers(this.getAttribute('name'), this._w, this._h, this._seed + 6100);
      if (made.length) this.put(Paper.paintPiece(made, this.light()));
    }
  });
}

(() => {
  const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
  const SYMBOLS = ['calendar', 'tally', 'ruler', 'deer', 'weight', 'thermometer'];

  VIEWS.pair = (view) => {
    const rider = view.role === 'rider';
    const sack = Math.max(0, Number(view.sack) || 0);
    const per = Math.max(1, Number(view.per) || 1);
    const riders = Number(view.riders) || 0;
    const more = Number(view.more) || 0;
    const badge = clockBadge(view);
    const status = el('p', { class: 'ph-error', role: 'status' });
    const keys = [];
    let retry = null;

    // Where we are, as the TV's corner says it, and the clock.
    const where = view.eve ? `Christmas Eve, roof ${view.roof} of ${view.roofs || 5}` : `Ride ${view.ride} of ${view.rides || 3}, roof ${view.roof} of ${view.roofs || 5}`;
    const meta = el('div', { class: 'ph-meta' }, paint('span', '', where), badge);

    // The tap is on its way at once. The key tapped turns straw, and if the answer gets lost
    // the keys can be tapped again.
    const lock = (on, which) => keys.forEach((b) => {
      setOff(b, on, false);
      const want = b === which ? 'straw' : null;
      if ((b.face.getAttribute('paper') || null) !== want) { if (want) b.face.setAttribute('paper', want); else b.face.removeAttribute('paper'); }
    });
    const send = (value, b, said) => {
      lock(true, b);
      status.textContent = 'Sending…';
      status.classList.add('calm');
      answer(view.id, value, said);
      clearTimeout(retry);
      retry = setTimeout(() => {
        if (shownId !== view.id) return;
        lock(false, null);
        status.textContent = "That didn't reach the TV. Tap again.";
        status.classList.remove('calm');
      }, 4000);
    };

    const items = Array.isArray(view.items) ? view.items.slice(0, 2) : [];
    const picks = items.map((item, i) => {
      const label = String((item && item.label) || '');
      const b = key(label, { seed: 360 + i, tilt: i ? 0.6 : -0.7, cls: 'rtp-pick', onclick: () => send({ pick: i }, b, { label: 'Your answer', text: label }) });
      keys.push(b);
      return b;
    });

    let jump = null;
    if (rider && sack > 0) {
      jump = key([
        el('rt-shape', { name: 'chute', class: 'rtp-chute', seed: '371', 'aria-hidden': 'true' }),
        el('span', { class: 'rtp-jumpwords' }, el('span', { class: 'ph-lab', text: 'Jump off' }), el('span', { class: 'rtp-keep', text: `and bank ${plural(sack, 'present')}` })),
      ], { seed: 370, tilt: -0.5, cls: 'rtp-jump', aria: `Jump off and bank ${plural(sack, 'present')}`, onclick: () => send({ jump: true }, jump, { label: 'You jumped', text: `${plural(sack, 'present')} banked` }) });
      keys.push(jump);
    }

    // What you have, beside the sleigh or the snowflake: a rider's sack, or the snowbank.
    const said = rider
      ? `${plural(sack, 'present')} in your sack. ${riders === 1
        ? `Alone on the sleigh, a right guess is worth a third of the pile, ${plural(more, 'present')}.`
        : `A right guess is worth at least ${plural(more, 'present')}.`}`
      : `You're in the snowbank. A right guess is worth ${plural(per, 'present')}.`;
    const mine = el('div', { class: 'rtp-mine' },
      el('rt-shape', { name: rider ? 'sleigh' : 'snowflake', class: `rtp-icon ${rider ? 'sleigh' : 'flake'}`, seed: rider ? '372' : '373', 'aria-hidden': 'true' }),
      paint('p', 'ph-text', said));

    const sym = SYMBOLS.includes(view.sym) ? view.sym : 'tally';
    const prompt = String(view.prompt || '');
    paperScreen(el('div', { class: 'ph-screen rtp' },
      meta,
      view.news ? paint('p', 'ph-text rtp-news', String(view.news)) : null,
      mine,
      el('p-sheet', { class: `ph-question rtp-q${prompt.length > 30 ? ' long' : ''}`, torn: true, tilt: '-0.5', seed: '361' },
        el('rt-shape', { name: sym, class: `rtp-sym ${sym}`, seed: '374', 'aria-hidden': 'true' }), el('span', { text: prompt })),
      el('div', { class: 'rtp-halves', role: 'group', 'aria-label': 'Your answer' }, ...picks),
      jump,
      status));
    countdown(view, tickBadge(badge), null);
  };
})();
