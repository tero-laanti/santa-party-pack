// Merry Merge Conflict: the paper cut-outs of the round, and the phone view.
//
// 1. MergeCut and <mg-cut>: the presents and the special boxes, cut from paper the way
//    paper/shapes.js cuts its shapes, with real twine for the ribbons and the bows. The
//    shape library has no birch present, no sack tied with twine and no Krampus box, and
//    its star, gem and bell carry red where plan 2.2 keeps red for losses, so the round
//    cuts its own (named in the round's report for the wave review):
//      cube, tall, flat   a present, birch, in three cuts. print 0 to 3 prints a small
//                         pattern on it in kraft brown: none, dots, stripes or stars
//      mystery            a birch box with a big ink ?
//      sack               a birch sack tied at the neck with twine
//      krampus            a birch box with a horned kraft-brown mask glued on its front
//      star               the straw star of the library without its red knot
//      gem                a folded gem cut from straw, not lingonberry
//      bell               the library's bell with an ink clapper, not a red one
//    half="left" or half="right" cuts one half of a shape torn down the middle, the twine
//    torn with it, so two halves laid in one place come apart with Motion.tear.
//    The TV loads this file too (merge.js), for the cut-outs.
// 2. VIEWS.grab, the phone view: the same presents as on the TV, in the same order and
//    cut. Tap one to grab it, tap another to switch. The last grab before the bell
//    counts. The TV confirms each grab, and until it does the phone sends it again every
//    1.5 s.
'use strict';

const MergeCut = (() => {
  if (typeof Paper === 'undefined') return null;
  const { RNG, hash } = Paper;
  const circle = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
  const starPath = (x, y, r1, r2, n) => { let d = ''; for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / n, r = i % 2 ? r2 : r1; d += `${i ? 'L' : 'M'}${(x + Math.cos(a) * r).toFixed(1)} ${(y + Math.sin(a) * r).toFixed(1)}`; } return `${d}Z`; };
  const rays = (x, y, r, n, from = 0) => { let d = ''; for (let i = 0; i < n; i++) { const a = from + i * Math.PI / n; d += `M${(x - Math.cos(a) * r).toFixed(1)} ${(y - Math.sin(a) * r).toFixed(1)}L${(x + Math.cos(a) * r).toFixed(1)} ${(y + Math.sin(a) * r).toFixed(1)}`; } return d; };
  // A paper is a name of paper.js, or @token for a colour of tokens.css, read when it is cut.
  const colour = (p) => (p[0] === '@' ? Paper.token(`--${p.slice(1)}`) : p);

  // A present: its body, then the lid, lying a little higher. Ribbons run where tie says,
  // and the bow sits on the lid at bow.
  const box = (w, h, top, lidH, o = {}) => ({
    w, h,
    body: `M8 ${top + lidH - 3}L${w - 8} ${top + lidH - 4}L${w - 7} ${h - 2}L7 ${h - 1}Z`,
    lid: `M3 ${top}L${w - 3} ${top - 1}L${w - 2} ${top + lidH}L2 ${top + lidH + 1}Z`,
    ...o,
  });
  const CUBE = box(100, 100, 22, 16);
  const TALL = box(80, 110, 18, 16);
  const FLAT = box(120, 80, 27, 15);
  const present = (b, tie, bow) => ({ w: b.w, h: b.h, print: true, parts: [['birch', b.body], ['birch', b.lid, { lift: 1.5 }]], ties: tie, bow });
  const LIB = {
    cube: present(CUBE, [[[50, 21], [50, 99]]], [50, 21]),
    tall: present(TALL, [[[40, 17], [40, 109]], [[8, 72], [72, 71]]], [40, 17]),
    flat: present(FLAT, [[[60, 26], [60, 79]], [[8, 60], [112, 59]]], [60, 26]),
    mystery: { w: 100, h: 100, parts: [
      ['birch', CUBE.body], ['birch', CUBE.lid, { lift: 1.5 }],
      ['@ink', 'M37 55C36 43 64 42 63 55C63 64 51 66 50 76', { s: 8, cap: 'round', lift: 0.5 }],
      ['@ink', circle(50, 88, 4.8), { lift: 0.5 }],
    ] },
    sack: { w: 100, h: 104, parts: [
      ['birch', 'M32 34C10 52 7 94 28 99L72 99C93 94 90 52 68 34Z'],
      ['birch', 'M33 36L25 12L40 19L50 8L60 19L75 12L67 36Z', { lift: 1.4 }],
    ], ties: [[[27, 34], [73, 33]], [[52, 34], [45, 50]], [[52, 34], [59, 49]]], knot: [52, 34] },
    krampus: { w: 100, h: 110, parts: [
      ['@twine-dark', 'M30 42C14 30 12 12 22 2C25 16 33 25 42 34ZM70 42C86 30 88 12 78 2C75 16 67 25 58 34Z'],
      ['birch', 'M8 48L92 47L93 108L7 109Z'],
      ['birch', 'M3 35L97 34L98 51L2 52Z', { lift: 1.5 }],
      ['@twine-dark', 'M27 56L73 56L79 75L66 99L50 105L34 99L21 75ZM32 67L45 71L43 77L32 73ZM68 67L55 71L57 77L68 73ZM36 88L41 84L45 90L50 84L55 90L59 84L64 88L50 97Z', { eo: true, lift: 1.2 }],
    ] },
    star: { w: 100, h: 100, parts: [
      ['straw', rays(50, 50, 46, 4), { s: 5 }],
      ['straw', rays(50, 50, 30, 4, Math.PI / 8), { s: 3.4, lift: 1 }],
      ['straw', circle(50, 50, 5.5), { lift: 0.9 }],
    ] },
    gem: { w: 100, h: 92, parts: [
      ['straw', 'M9 34L91 33L50 88Z'],
      ['@straw-dark', 'M50 34L91 33L50 88Z', { lift: 0.4 }],
      ['straw', 'M27 6L73 6L93 30L7 31Z', { lift: 1.6 }],
      ['@straw-dark', 'M50 6L73 6L93 30L50 31Z', { lift: 0.4 }],
      ['snow', 'M33 11L46 11L39 24Z', { lift: 0.7 }],
    ] },
    bell: { w: 100, h: 100, parts: [
      ['@ink', circle(50, 86, 8.5)],
      ['straw', 'M50 6C56 6 59 11 58 16C75 22 77 45 79 63L90 78L10 78L21 63C23 45 25 22 42 16C41 11 44 6 50 6Z', { lift: 2 }],
    ] },
  };
  const FORMS = ['cube', 'tall', 'flat'];
  // A small print in kraft brown on the body of a present, cut to the body's outline.
  function printPart(sh, kind) {
    let d = '';
    if (kind === 1) { for (let y = 14; y < sh.h; y += 13) for (let x = 10 + (y % 26 ? 6 : 0); x < sh.w; x += 13) d += circle(x, y, 2.6); }
    else if (kind === 2) { for (let x = -sh.h; x < sh.w + 10; x += 15) d += `M${x} ${sh.h + 2}L${x + 4} ${sh.h + 2}L${x + 4 + sh.h} 0L${x + sh.h} 0Z`; }
    else if (kind === 3) { for (let y = 20; y < sh.h; y += 22) for (let x = 14 + (y % 44 ? 11 : 0); x < sh.w; x += 22) d += starPath(x, y, 5.5, 2.4, 5); }
    return d ? ['@twine', d, { lift: 0.35, clip: sh.parts[0][1] }] : null;
  }
  const get = (name) => LIB[name] || null;
  const partsOf = (name, print) => {
    const sh = LIB[name];
    const extra = sh.print && print ? printPart(sh, print) : null;
    return extra ? [sh.parts[0], extra, ...sh.parts.slice(1)] : sh.parts;
  };

  // Where a shape tears in two: a ragged line down its middle, the same for both halves.
  function tearLine(name, w, h) {
    const R = RNG(hash(`mg-tear|${name}`));
    const pts = [];
    let drift = 0;
    for (let y = -4; y < h + 8; y += R.range(4, 9)) { drift = drift * 0.75 + R.sym(3.2); pts.push([w / 2 + drift + Math.sin(y / 14) * 3, y]); }
    return pts;
  }
  const halfClip = (g, line, half, w, h) => {
    const x = half === 'left' ? -12 : w + 12;
    g.beginPath(); g.moveTo(x, -12); for (const p of line) g.lineTo(p[0], p[1]); g.lineTo(x, h + 12); g.closePath(); g.clip();
  };
  function draw(g, part) {
    const [, d, o = {}] = part;
    const path = new Path2D(d);
    if (o.clip) g.clip(new Path2D(o.clip));
    if (o.s) {
      g.lineWidth = o.s; g.lineCap = o.cap || 'butt'; g.lineJoin = 'round';
      g.stroke(path);
    } else g.fill(path, o.eo ? 'evenodd' : 'nonzero');
  }
  const traced = new Map();
  function outline(name, print, part, i, k, half) {
    const sh = LIB[name];
    const key = `${name}|${print}|${i}|${k.toFixed(3)}|${half || ''}`;
    let polys = traced.get(key);
    if (polys) return polys;
    const w = sh.w * k;
    const h = sh.h * k;
    const line = half ? tearLine(name, w, h) : null;
    polys = Paper.trace((g) => {
      if (line) halfClip(g, line, half, w, h);
      g.scale(k, k);
      draw(g, part);
    }, w, h, { scale: k < 0.8 ? 4 : 2, eps: k < 0.8 ? 0.55 : 1.05 });
    traced.set(key, polys);
    return polys;
  }
  // The layers of a cut, for Paper.paintPiece, as Shapes.layers makes them.
  function layers(name, o) {
    const sh = LIB[name];
    if (!sh) return [];
    const k = o.width / sh.w;
    const seed = o.seed || hash(name);
    const R = RNG(seed);
    const env = Paper.env;
    const edge = Math.min(env.edge, Math.max(0.35, k) * env.edge);
    const jit = Math.min(0.6, 0.6 * k);
    const out = [];
    partsOf(name, o.print).forEach((part, i) => {
      const polys = outline(name, o.print, part, i, k, o.half).map((p) => p.map((q) => [q[0] + R.sym(jit), q[1] + R.sym(jit)]));
      if (!polys.length) return;
      const opt = part[2] || {};
      const first = out.length === 0;
      out.push({
        polys, paper: colour(part[0]),
        lift: (opt.lift ?? (first ? 2 : 1.3)) * Math.max(0.5, Math.min(1.3, k)), ao: first ? 0.13 : 0.08, aoBlur: first ? 6 * Math.min(1, k) : 3,
        seed: seed + i * 13, wave: 0.05, edge,
      });
    });
    return out;
  }
  // The twine of a present or the sack, tied on its face, and torn with it when it is a half.
  function tie(face, name, o, light) {
    const sh = LIB[name];
    if (!sh || (!sh.ties && !sh.bow)) return;
    const k = o.width / sh.w;
    const scale = face.width / (parseFloat(face.style.width) || face.width);
    const x = parseFloat(face.style.left) || 0;
    const y = parseFloat(face.style.top) || 0;
    const g = face.getContext('2d');
    g.setTransform(scale, 0, 0, scale, -x * scale, -y * scale);
    const s = { c: face, g, scale, x, y, far: face.width + 256 };
    const R = RNG((o.seed || 1) + 4500);
    const w = Math.max(1.4, Math.min(4.6, 1.9 * k));
    const P = (pts) => Paper.wire(pts.map(([px, py]) => [px * k, py * k]), R, Math.max(2, 3 * k), 0.6 * k);
    g.save();
    if (o.half) halfClip(g, tearLine(name, sh.w * k, sh.h * k), o.half, sh.w * k, sh.h * k);
    for (const run of sh.ties || []) Paper.twine(s, P(run), { seed: 1 + Math.floor(R() * 999), light, lift: 1.5, w });
    const at = sh.bow || sh.knot;
    if (sh.bow) {
      const [bx, by] = sh.bow;
      for (const side of [-1, 1]) {
        Paper.twine(s, P([[bx, by], [bx + side * 7, by - 9], [bx + side * 15, by - 11], [bx + side * 17, by - 5], [bx + side * 9, by - 1], [bx, by]]), { seed: 31 + side, light, lift: 2.2, w });
        Paper.twine(s, P([[bx, by], [bx + side * 6, by + 8], [bx + side * 8, by + 13]]), { seed: 41 + side, light, lift: 1.8, w });
      }
    }
    if (at) Paper.knot(s, at[0] * k, at[1] * k, R, Math.max(0.3, w / 4.6));
    g.restore();
  }

  // <mg-cut name print half size seed tilt> One cut-out of this round. size: its width in px
  // (or a width from CSS), and its height follows.
  if (typeof Parts !== 'undefined' && !customElements.get('mg-cut')) {
    customElements.define('mg-cut', class extends Parts.Piece {
      static get observedAttributes() { return ['name', 'half']; }
      attributeChangedCallback() { if (this._built) { this.frame(); Parts.request(this); } }
      build() { if (!this.hasAttribute('role')) this.setAttribute('role', 'img'); this.tiltFrom(1.2); this.frame(); }
      frame() {
        const sh = get(this.getAttribute('name'));
        if (this.hasAttribute('size')) this.style.width = `${Number(this.getAttribute('size')) || 100}px`;
        if (sh) this.style.aspectRatio = `${sh.w} / ${sh.h}`;
      }
      paint() {
        const name = this.getAttribute('name');
        if (!get(name)) return;
        const o = { width: this._w, seed: this._seed + 6100, print: Number(this.getAttribute('print')) || 0, half: this.getAttribute('half') };
        const light = this.light();
        const made = Paper.paintPiece(layers(name, o), light);
        tie(made.face, name, o, light);
        this.put(made);
      }
    });
  }

  // The cut of a present by its paper colour number c (0 to 10): its form and its print.
  // No two of the eleven are alike.
  const look = (it) => (it.k === 'gift' ? { name: FORMS[(Number(it.c) || 0) % 3], print: (Number(it.c) || 0) % 4 } : { name: it.k, print: 0 });
  return { LIB, get, layers, look, FORMS };
})();

// The TV has VIEWS too, and never shows this one.
if (typeof VIEWS !== 'undefined') {
  VIEWS.grab = (view) => {
    const id = view.id;
    const items = Array.isArray(view.items) ? view.items : [];
    let phase = view.phase || 'open';
    let pick = Number.isInteger(view.pick) ? view.pick : -1;
    let pending = false; // a grab sent that the TV has not confirmed yet
    let retry = null;
    let tries = 0;

    const fmt = (n) => String(Math.abs(Math.round(Number(n) || 0))).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    const label = (it) => (it.k === 'gift' ? fmt(it.v) : it.k === 'mystery' ? '? box' : it.k === 'sack' ? 'Quorum' : 'Krampus');
    const named = (it) => (it.k === 'gift' ? `the ${fmt(it.v)}` : it.k === 'mystery' ? 'the ? box'
      : it.k === 'sack' ? 'the quorum sack' : 'the Krampus box');

    // Sends the grab, and again every 1.5 s until the TV confirms it.
    const push = () => {
      clearTimeout(retry);
      live(id, { pick });
      retry = setTimeout(() => {
        if (shownId === id && pending && phase === 'open' && tries++ < 8) push();
      }, 1500);
    };
    const grab = (i) => {
      if (phase !== 'open') return;
      pick = i;
      pending = true;
      tries = 0;
      if (navigator.vibrate) navigator.vibrate(20);
      push();
      paintState();
    };

    // The clock, and the bell when it has rung.
    const badge = clockBadge(view);
    const bell = el('mg-cut', { class: 'mg-bell', name: 'bell', seed: '52', tilt: '-6', 'aria-label': 'The bell rang' });
    const meta = el('div', { class: 'ph-meta' }, paint('span', '', view.prompt || 'Grab a present'), badge || bell);
    const status = el('p', { class: 'ph-text p-paint mg-status', 'aria-live': 'polite' });

    // A key for each present: the present cut out on it, and its price under it.
    const keys = items.map((it, i) => {
      const lk = MergeCut ? MergeCut.look(it) : { name: 'cube', print: 0 };
      const cut = el('mg-cut', { name: lk.name, print: String(lk.print), seed: String(300 + i * 7), tilt: String([-1.5, 1.2, -0.6, 1.6][i % 4]) });
      const b = key([cut, el('span', { class: 'ph-lab mg-plab', text: label(it) })], { kind: '', seed: 340 + i, cls: 'mg-key', onclick: () => grab(i), aria: `Grab ${named(it)}` });
      b.cut = cut;
      return b;
    });
    const cols = items.length <= 4 ? 2 : items.length <= 9 ? 3 : 4;
    const grid = el('div', { class: 'mg-grid', role: 'group', 'aria-label': 'Presents', style: `--cols:${cols};--rows:${Math.ceil(items.length / cols)}` }, ...keys);

    function paintState() {
      const open = phase === 'open';
      keys.forEach((b, i) => {
        setOff(b, !open, i !== pick);
        const want = i === pick ? 'straw' : null;
        if (b.face.getAttribute('paper') !== want) { if (want) b.face.setAttribute('paper', want); else b.face.removeAttribute('paper'); }
      });
      const it = items[pick];
      if (open) {
        status.textContent = pending ? 'Grabbing…'
          : it ? `You grabbed ${named(it)}. You can switch until the bell.`
            : 'Tap to grab. You can switch until the bell.';
      } else status.textContent = phase === 'closed' ? 'The bell rang. Look at the TV.' : 'Look at the TV.';
      if (!open && badge && badge.isConnected) badge.replaceWith(bell);
    }

    // The presents take the room the rest leaves: each as big as its key allows.
    function fitCuts() {
      if (!grid.isConnected || !keys.length) return;
      const k0 = keys[0].face;
      const kw = k0.clientWidth;
      const kh = k0.clientHeight;
      const lab = keys[0].querySelector('.mg-plab');
      const room = kh - (lab ? lab.offsetHeight : 20) - 14;
      for (const b of keys) {
        const sh = MergeCut && MergeCut.get(b.cut.getAttribute('name'));
        if (!sh) continue;
        const w = Math.max(16, Math.floor(Math.min(kw * 0.74, room * sh.w / sh.h)));
        const want = `${w}px`;
        if (b.cut.style.width !== want) { b.cut.style.width = want; if (b.cut._built) Parts.request(b.cut); }
      }
    }

    const grabScreen = () => {
      const root = el('div', { class: 'ph-screen mg-grab' },
        meta,
        view.peek ? el('p-sheet', { class: 'mg-peek', paper: 'spruce', tilt: '-0.8', seed: '61' }, String(view.peek)) : null,
        view.rule ? paint('p', 'ph-text mg-rule', String(view.rule)) : null,
        grid,
        status);
      paintState();
      paperScreen(root, { after: fitCuts });
      if (window.ResizeObserver) new ResizeObserver(fitCuts).observe(grid);
    };

    // The result: your own sheet, straw for points, a torn lingonberry slip for a conflict
    // or a loss, and a plain one otherwise.
    const resultScreen = () => {
      const h = String(view.head || '');
      const tone = h.startsWith('+') ? 'win' : h.startsWith('−') || h === 'Merge conflict' ? 'loss' : 'plain';
      const sheet = el('p-sheet', { class: 'ph-result mg-result', tone, seed: '71', tilt: '-0.6' },
        el('div', { class: `ph-big${h.length <= 6 ? ' short' : ''}`, text: h }),
        el('div', { class: 'ph-said', text: String(view.line || '') }));
      if (badge && badge.isConnected) badge.replaceWith(bell);
      paperScreen(el('div', { class: 'ph-screen mg-res' }, meta, el('div', { class: 'ph-grow' }), sheet, el('div', { class: 'ph-grow' })));
    };

    onUpdate = (v) => {
      const was = phase;
      view = v;
      phase = v.phase || phase;
      const theirs = Number.isInteger(v.pick) ? v.pick : -1;
      if (phase !== 'open') pending = false;
      if (!pending) pick = theirs;
      else if (theirs === pick) pending = false;
      if (was === 'open' && phase !== 'open' && navigator.vibrate) navigator.vibrate(40);
      if (phase === 'result') { if (was !== 'result') resultScreen(); }
      else paintState();
    };

    if (phase === 'result') resultScreen();
    else grabScreen();
    countdown(view, (s) => { if (phase === 'open' && badge) badge.secs.textContent = `${s} s`; }, null);
  };
}
