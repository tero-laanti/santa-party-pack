// Memory Leak: a Christmas picture is loaded into memory (it lies on the TV for a few
// seconds), the garbage collector sweeps it off the table, and then everyone answers
// questions about it on their phone.
//
// The pictures are made here from random details, so no two games are the same. Each
// picture keeps what it laid down, and its questions ask about exactly that. Every
// countable thing stands well apart from the next, inside a 1400 by 800 frame.
//
// In paper (plan 5.1), built as Santa's Census is (census.js explains how):
// - A picture is a collage of cut paper laid straight on the night table: the table is
//   its sky and its wall. Its pieces come from the shape library (paper/shapes.js) where
//   it has them, and the rest are this round's own cut-outs, added to the library as shapes
//   (Shapes.add, ml- names) and cut by <p-shape> as any other: a few flat parts, each one
//   paper and one outline, cut with scissors. Words in a picture are printed on its pieces as real text.
// - The rules card is the round kit's.
// - Loading: a straw countdown where the picture will lie, then the picture's pieces drop
//   in, top rows first. The garbage collector sweeps them off the table, and a birch slip
//   gets the screen's stamp.
// - A question lies on a torn birch strip, its answers on birch slips down the left.
//   The reveal comes on the same scene: the answer is cut from straw and laid over its
//   slip, each slip gets its votes, and the picture is laid down again on the right with
//   everything but the answer toned down, a straw frame round the answer, and straw
//   stickers counting the things a count question counted.
// - The memory dump: everyone's tag with how many they remembered, the best on straw,
//   and the head tonttu's note. The worst player is not named.
// A picture is cut once, out of sight, during the scene before it shows (the rules card,
// or the questions about the picture before), and the same pieces are carried from scene
// to scene, so nothing is cut while a picture moves. While a picture is shown it fills the
// table from the top edge, the title and corner set aside, down to y 826. While the phones
// answer, everything stays above y 830: the plan's 250 px foot is under it.
// The phones use the frame's own wait, choice and result screens.
// The look is memory.css. Every name of its own starts with ml.
'use strict';

const ML = (() => {
  const W = 1400;
  const H = 800;
  // A picture lies on the table at this many px for each of its units: 1372 by 784 px.
  const K = 0.98;
  // Papers by name, and the colours a question can ask about, by their plain names.
  // A colour is a paper's name, a token (--...) or a hex. The colours are craft papers of this round (memory.css), never the players' hat colours.
  const TWINE = '--twine';
  const WOOD = '--twine-dark';
  const PALE = '--twine-light';
  const BLACK = '--ml-black';
  const HUE = {
    red: 'lingon', green: '--ml-green', blue: '--ml-blue', purple: '--ml-purple', yellow: '--ml-yellow',
    white: 'snow', black: BLACK, orange: '--ml-orange', pink: '--ml-pink', brown: '--ml-brown',
  };
  // Print on a coloured piece: pale on the dark ones, ink on the rest.
  const DARK = new Set(['lingon', BLACK, '--ml-brown', WOOD, 'spruce']);
  const inkOn = (c) => (DARK.has(c) ? 'pale' : 'ink');
  function colour(c) {
    if (typeof c !== 'string') return 'birch';
    if (c.startsWith('--')) return Paper.token(c) || '#888888';
    return c;
  }

  const int = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const any = (list) => list[Math.floor(Math.random() * list.length)];
  const coin = (p = 0.5) => Math.random() < p;
  const mixed = (list) => {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const r1 = (n) => Math.round(n * 10) / 10;
  const px = (v) => `${Math.round(v * 10) / 10}px`;
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  // n numbers spaced `step` apart around `mid`.
  const row = (n, mid, step) => Array.from({ length: n }, (_, i) => r1(mid + (i - (n - 1) / 2) * step));

  // ---------- Outlines, in picture units ----------
  const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  const poly = (s) => s.trim().split(/\s+/).map((p) => p.split(',').map(Number));
  // An ellipse, turned by rot degrees.
  function ell(cx, cy, rx, ry = rx, rot = 0) {
    const n = Math.max(10, Math.min(36, Math.round(Math.max(rx, ry) / 2)));
    const c = Math.cos((rot * Math.PI) / 180);
    const s = Math.sin((rot * Math.PI) / 180);
    return Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2;
      const x = Math.cos(a) * rx;
      const y = Math.sin(a) * ry;
      return [r1(cx + x * c - y * s), r1(cy + x * s + y * c)];
    });
  }
  const circ = (cx, cy, r) => ell(cx, cy, r, r);
  // A straight strip w wide from one point to another.
  function bar(x1, y1, x2, y2, w) {
    const l = Math.hypot(x2 - x1, y2 - y1) || 1;
    const nx = (-(y2 - y1) / l) * (w / 2);
    const ny = ((x2 - x1) / l) * (w / 2);
    return [[x1 + nx, y1 + ny], [x2 + nx, y2 + ny], [x2 - nx, y2 - ny], [x1 - nx, y1 - ny]].map(([x, y]) => [r1(x), r1(y)]);
  }
  // An opening with a round top: x0 to x1, the curve from spring up to top, down to the floor.
  function arch(x0, x1, spring, top, floor) {
    const cx = (x0 + x1) / 2;
    const rx = (x1 - x0) / 2;
    const ry = spring - top;
    const out = [[x0, floor]];
    for (let i = 0; i <= 12; i++) {
      const a = Math.PI - (i / 12) * Math.PI;
      out.push([r1(cx + Math.cos(a) * rx), r1(spring - Math.sin(a) * ry)]);
    }
    out.push([x1, floor]);
    return out;
  }
  // A snowy hill along the bottom: its top edge rolls gently.
  function hill(y0, amp, phase, to = H) {
    const out = [[0, to]];
    for (let x = 0; x <= W; x += 70) out.push([x, r1(y0 + amp * Math.sin((x / W) * Math.PI * 2 + phase))]);
    out.push([W, to]);
    return out;
  }
  function starPts(cx, cy, R, r) {
    return Array.from({ length: 10 }, (_, k) => {
      const a = (Math.PI / 5) * k - Math.PI / 2;
      const d = k % 2 ? r : R;
      return [r1(cx + d * Math.cos(a)), r1(cy + d * Math.sin(a))];
    });
  }
  // A word printed on a piece: its middle at x, y, size in picture units.
  const words = (x, y, size, s, tone = 'ink', o = {}) => ({ x, y, size, s, tone, ...o });

  // ---------- A picture: its pieces, bottom first ----------
  // A piece is one of:
  //   cut:   this round's own cut-out, a shape it adds (shapeOf): parts [paper, outline, options], each
  //          outline a list of points (cut with scissors), a list of such lists (a shape
  //          with holes), or an SVG path (traced, as the shape library's are).
  //          box [x, y, w, h] in picture units; the parts are in picture units too, or in
  //          the library's own units with lib { w, h } (and flip to face the other way).
  //   shape: a <p-shape> from the library, x, y, its width, and paper for its main part.
  //   elf:   a <p-elf>, standing with its feet at y.
  function picture() {
    const list = [];
    const boxOf = (parts) => {
      let x0 = 1e9;
      let y0 = 1e9;
      let x1 = -1e9;
      let y1 = -1e9;
      for (const [, g] of parts) {
        if (typeof g === 'string') throw new Error('a traced part needs a box');
        const loops = Array.isArray(g[0][0]) ? g : [g];
        for (const loop of loops) for (const [x, y] of loop) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
      }
      return [Math.floor(x0) - 1, Math.floor(y0) - 1, Math.ceil(x1 - x0) + 2, Math.ceil(y1 - y0) + 2];
    };
    return {
      list,
      cut(parts, o = {}) { list.push({ kind: 'cut', parts, box: o.box || boxOf(parts), ...o }); },
      lib(name, x, y, w, o = {}) {
        const sh = Shapes.get(name);
        list.push({ kind: 'cut', lib: { w: sh.w, h: sh.h }, box: [x, y, w, (w * sh.h) / sh.w], parts: [...(o.keep || sh.parts.map((_, i) => i)).map((i) => sh.parts[i]), ...(o.extra || [])], ...o });
      },
      shape(name, x, y, w, o = {}) {
        const sh = Shapes.get(name) || { w: 100, h: 100 };
        list.push({ kind: 'shape', name, box: [x, y, w, (w * sh.h) / sh.w], ...o });
      },
      elf(x, feet, w, o = {}) {
        const h = (w * Paper.DOLL_H) / Paper.CW;
        list.push({ kind: 'elf', box: [x - w / 2, feet - h, w, h], ...o });
      },
    };
  }

  // Snowflakes: n small snow discs in the area, apart from each other and clear of the boxes.
  // The tries are capped, so a crowded area just gets fewer.
  function flakes(n, [ax, ay, aw, ah], avoid = [], gap = 48) {
    const dots = [];
    for (let tries = 0; dots.length < n && tries < n * 80; tries++) {
      const x = ax + Math.random() * aw;
      const y = ay + Math.random() * ah;
      if (avoid.some(([bx, by, bw, bh]) => x > bx - 14 && x < bx + bw + 14 && y > by - 14 && y < by + bh + 14)) continue;
      if (dots.some((d) => (d.x - x) ** 2 + (d.y - y) ** 2 < gap * gap)) continue;
      dots.push({ x, y, r: 5 + Math.random() * 3 });
    }
    return dots.map((d) => ['snow', circ(r1(d.x), r1(d.y), r1(d.r)), { lift: 1 }]);
  }
  // The moon: a full birch disc with its seas, half of one, or none.
  function moon(p, kind, cx, cy, r) {
    if (kind === 'full') p.cut([['birch', circ(cx, cy, r)], [PALE, circ(cx - 18, cy - 12, 10), { lift: 0.4 }], [PALE, circ(cx + 16, cy + 16, 13), { lift: 0.4 }], [PALE, circ(cx + 12, cy - 22, 6), { lift: 0.4 }]], { tilt: 0 });
    if (kind === 'half') p.cut([['birch', [[cx, cy - r], ...ell(cx, cy, r).filter(([x]) => x > cx + 0.5).sort((a, b) => a[1] - b[1]), [cx, cy + r]]], [PALE, circ(cx + 20, cy + 12, 9), { lift: 0.4 }]], { tilt: 0 });
  }

  // ---------- Questions ----------
  // { id, group, type, q, options, answer (index), spot, marks, markR, stamp }
  //   spot: what the reveal lights up, { rect: [x, y, w, h] } or { circle: [cx, cy, r] }
  //   marks: numbered stickers on the things a count question counted
  // A picture never gets two questions of the same group.
  function count(id, q, n, lo, hi, spot, marks = null, group = id, markR = 20) {
    // Four numbers in a row around the right one, never below lo - 1 or above hi + 2.
    // Half the time a small count starts at None, as the trick question does, so a None
    // on the phone is not the answer by itself: the trick's None is right, this one wrong.
    const min = Math.max(0, lo - 1);
    const from = n >= 1 && n <= 3 && coin(0.5) ? 0 : int(Math.max(min, n - 3), Math.min(n, hi + 2 - 3));
    return { id, group, type: 'count', q, options: [0, 1, 2, 3].map((k) => (from + k ? String(from + k) : 'None')), answer: n - from, spot, marks, markR };
  }
  function colourQ(id, q, name, palette, spot, group = id) {
    const others = mixed(palette.filter((c) => c !== name)).slice(0, 3);
    const options = palette.filter((c) => c === name || others.includes(c));
    return { id, group, type: 'colour', q, options: options.map(cap), answer: options.indexOf(name), spot };
  }
  function thing(id, q, key, labels, spot, group = id) {
    const keys = Object.keys(labels);
    const options = mixed([key, ...mixed(keys.filter((k) => k !== key)).slice(0, 3)]);
    return { id, group, type: 'thing', q, options: options.map((k) => labels[k]), answer: options.indexOf(key), spot };
  }
  function number(id, q, value, pool, spot) {
    const options = [value, ...mixed(pool.filter((v) => v !== value)).slice(0, 3)].sort((a, b) => a - b);
    return { id, group: id, type: 'thing', q, options: options.map(String), answer: options.indexOf(value), spot };
  }
  function yesNo(id, q, yes, spot) {
    return { id, group: id, type: 'yesno', q, options: ['Yes', 'No'], answer: yes ? 0 : 1, spot };
  }
  function clockTime(hour, spot) {
    const far = (h) => Math.min(Math.abs(h - hour), 12 - Math.abs(h - hour)) >= 2;
    const hours = [hour, ...mixed([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter(far)).slice(0, 3)].sort((a, b) => a - b);
    return { id: 'clock', group: 'clock', type: 'thing', q: 'What time did the clock show?', options: hours.map((h) => `${h}:00`), answer: hours.indexOf(hour), spot };
  }
  // About something that was never there. The last picture may get one.
  const trick = (t) => ({ id: 'trick', group: 'trick', type: 'trick', q: t.q, options: ['None', '1', '2', '3'], answer: 0, spot: null, stamp: t.stamp, at: t.at });

  // ---------- Scene 1: a living room on Christmas Eve ----------
  const BAUBLE_SLOTS = [[655, 298], [745, 298], [700, 352], [605, 428], [700, 420], [795, 428], [700, 495], [565, 572], [655, 566], [745, 566], [835, 572]];
  // Eyes that show on each colour of cat.
  const CATS = { black: [BLACK, '--ml-yellow'], white: ['snow', '--ml-blue'], orange: ['--ml-orange', '--ml-green'], brown: ['--ml-brown', '--ml-yellow'] };

  function livingRoom() {
    const s = {
      candles: int(2, 6), topper: any(['star', 'angel', 'bow', 'flake', 'none']),
      bauble: any(['red', 'blue', 'purple', 'yellow', 'white', 'pink', 'orange']), baubles: int(3, 7),
      presents: int(2, 6), cat: any(['black', 'white', 'orange', 'brown']), hour: int(1, 11),
      stockings: int(2, 5), snowing: coin(), word: any(['JOY', 'HOPE', 'NOEL', 'PEACE', 'MERRY', 'CHEER']),
    };
    const p = picture();
    // The floor: boards, and a skirting board along the wall. The wall is the table.
    p.cut([[TWINE, rect(0, 644, W, 156)], [WOOD, rect(0, 698, W, 5), { lift: 0.5 }], [WOOD, rect(0, 750, W, 5), { lift: 0.5 }], ['birch', rect(0, 628, W, 18), { lift: 1 }]], { lift: 1, tilt: 0 });

    // The window: snow or the moon outside, the frame, and candles on the sill.
    if (s.snowing) p.cut(flakes(14, [104, 154, 272, 150], [], 40), { lift: 0.8, tilt: 0, scatter: true });
    else p.shape('moon', 300, 172, 54, { paper: 'birch', tilt: -8 });
    p.cut([['birch', [rect(80, 130, 320, 290), rect(96, 146, 288, 258)]], ['birch', rect(234, 146, 12, 258), { lift: 1 }], ['birch', rect(96, 262, 288, 12), { lift: 1 }]], { tilt: 0 });
    p.cut([[TWINE, rect(64, 420, 352, 20)]], { tilt: 0 });
    const candleX = row(s.candles, 240, 50);
    for (const x of candleX) p.shape('candle', x - 20, 420 - 73, 40, { tilt: 0 });

    // A word on pennants above the window.
    const T = s.word.length * 56 + (s.word.length - 1) * 8;
    const wx = 240 - T / 2;
    p.cut([[TWINE, `M${wx - 20} 48H${wx + T + 20}`, { s: 4 }]], { box: [wx - 22, 44, T + 44, 8], lift: 0.8, tilt: 0 });
    [...s.word].forEach((ch, i) => {
      const x = wx + i * 64;
      p.cut([[i % 2 ? PALE : 'birch', [[x, 46], [x + 56, 46], [x + 56, 112], [x + 28, 98], [x, 112]]]], { texts: [words(x + 28, 74, 46, ch)], tilt: i % 2 ? 1.5 : -1.5 });
    });

    // The clock, on the hour.
    const ticks = Array.from({ length: 12 }, (_, k) => {
      const a = (k * Math.PI) / 6;
      return [BLACK, bar(1150 + 45 * Math.sin(a), 205 - 45 * Math.cos(a), 1150 + 55 * Math.sin(a), 205 - 55 * Math.cos(a), k % 3 ? 4 : 7), { lift: 0.4 }];
    });
    const ha = (s.hour * Math.PI) / 6;
    p.cut([[WOOD, circ(1150, 205, 70)], ['birch', circ(1150, 205, 59), { lift: 0.9 }], ...ticks,
      [BLACK, bar(1150, 205, 1150 + 33 * Math.sin(ha), 205 - 33 * Math.cos(ha), 11), { lift: 1.1 }],
      [BLACK, bar(1150, 208, 1150, 155, 6), { lift: 1.2 }], [BLACK, circ(1150, 205, 7), { lift: 0.8 }]], { tilt: 0 });

    // The fireplace, with stockings on the mantel. Its opening shows the table.
    const mortar = [[952, 402, 396], [952, 462, 396], [952, 522, 108], [1240, 522, 108], [952, 582, 108], [1240, 582, 108]].map(([x, y, w]) => [WOOD, rect(x, y, w, 4), { lift: 0.4 }]);
    p.cut([[TWINE, [rect(952, 344, 396, 290), arch(1060, 1240, 530, 470, 634)]], ...mortar], { lift: 1.4, tilt: 0 });
    p.shape('flame', 1112, 512, 70, { tilt: 2 });
    p.cut([[WOOD, rect(1088, 602, 124, 18)]], { tilt: -1 });
    p.cut([[WOOD, rect(944, 628, 412, 18)]], { tilt: 0 });
    p.cut([['birch', rect(930, 318, 440, 26)]], { lift: 2, tilt: 0 });
    const stockX = row(s.stockings, 1150, 80);
    const socks = mixed(['lingon', '--ml-green', '--ml-blue', '--ml-orange']);
    stockX.forEach((x, i) => p.shape('sock', x - 26, 340, 68, { paper: socks[i % socks.length], tilt: i % 2 ? 2 : -2 }));

    // The tree: three tiers of spruce, one colour of baubles, and maybe something on top.
    p.cut([[WOOD, rect(682, 596, 36, 48)], ['spruce', poly('500,600 900,600 700,360')], ['spruce', poly('545,455 855,455 700,250'), { lift: 1.6 }], ['spruce', poly('590,330 810,330 700,160'), { lift: 1.6 }]], { lift: 1.8, tilt: 0 });
    if (s.topper === 'star') p.shape('star', 652, 78, 96, { paper: 'birch', tilt: 0 });
    if (s.topper === 'flake') p.shape('snowflake', 656, 78, 88, { tilt: 0 });
    if (s.topper === 'angel') {
      p.cut([['birch', ell(677, 126, 16, 32, -25)], ['birch', ell(723, 126, 16, 32, 25)], ['snow', poly('700,104 726,168 674,168'), { lift: 1.3 }], ['birch', circ(700, 96, 15), { lift: 1.3 }],
        [PALE, [ell(700, 72, 19, 7), ell(700, 72, 12, 3)], { lift: 1 }]], { tilt: 0 });
    }
    if (s.topper === 'bow') {
      p.cut([['lingon', 'M694 144L676 190L690 186L700 150Z M706 144L724 190L710 186L700 150Z'], ['lingon', 'M700 140Q662 104 652 138Q650 166 700 140Z M700 140Q738 104 748 138Q750 166 700 140Z', { lift: 1.3 }], ['lingon', circ(700, 141, 10), { lift: 1.2 }]], { box: [646, 104, 108, 92], tilt: 0 });
    }
    const baubles = mixed(BAUBLE_SLOTS).slice(0, s.baubles);
    for (const [x, y] of baubles) p.shape('ornament', x - 23, y - 33, 46, { paper: HUE[s.bauble], tilt: 0 });

    // Presents under the tree, in a row with gaps, so they are easy to count.
    const gap = 22;
    let widths = Array.from({ length: s.presents }, () => int(62, 82));
    const room = 470 - gap * (s.presents - 1);
    const sum = widths.reduce((a, b) => a + b, 0);
    if (sum > room) widths = widths.map((w) => Math.floor((w * room) / sum));
    const total = widths.reduce((a, b) => a + b, 0) + gap * (s.presents - 1);
    const giftStart = Math.round(700 - total / 2);
    const gifts = mixed([['lingon', 'birch'], ['--ml-blue', 'birch'], ['--ml-purple', 'snow'], ['birch', 'lingon'], ['--ml-green', 'birch'], ['--ml-yellow', 'lingon']]);
    const giftX = [];
    let gx = giftStart;
    widths.forEach((w, i) => {
      const h = int(46, 62);
      const y = 668 - h;
      const [body, rib] = gifts[i];
      const mid = gx + w / 2;
      p.cut([[body, rect(gx, y, w, h)], [rib, rect(mid - 5, y, 10, h), { lift: 0.8 }], [rib, ell(mid - 10, y - 4, 11, 7, -12), { lift: 1 }], [rib, ell(mid + 10, y - 4, 11, 7, 12), { lift: 1 }]], { tilt: i % 2 ? 1 : -1 });
      giftX.push(mid);
      gx += w + gap;
    });

    // The cat, sitting in a spruce armchair under the window, so any colour of cat stands out.
    const [fur, eye] = CATS[s.cat];
    const cx = 236;
    const cy = 712;
    p.cut([['spruce', rect(146, 588, 190, 130)], ['spruce', rect(124, 692, 234, 70), { lift: 1.4 }], ['spruce', rect(112, 652, 36, 112), { lift: 1.7 }], ['spruce', rect(334, 652, 36, 112), { lift: 1.7 }]], { tilt: 0 });
    p.cut([[fur, `M${cx + 30} ${cy + 34}Q${cx + 88} ${cy + 28} ${cx + 70} ${cy - 20}`, { s: 16, cap: 'round' }], [fur, ell(cx, cy, 40, 48), { lift: 1.3 }],
      [fur, ell(cx - 14, cy + 44, 13, 8), { lift: 1 }], [fur, ell(cx + 14, cy + 44, 13, 8), { lift: 1 }],
      [fur, poly(`${cx - 30},${cy - 66} ${cx - 22},${cy - 104} ${cx - 2},${cy - 84}`), { lift: 1.2 }], [fur, poly(`${cx + 30},${cy - 66} ${cx + 22},${cy - 104} ${cx + 2},${cy - 84}`), { lift: 1.2 }],
      [fur, circ(cx, cy - 58, 30), { lift: 1.4 }], [eye, ell(cx - 11, cy - 62, 6, 8), { lift: 0.6 }], [eye, ell(cx + 11, cy - 62, 6, 8), { lift: 0.6 }],
      [s.cat === 'black' ? WOOD : BLACK, ell(cx - 11, cy - 62, 2.2, 6), { lift: 0.4 }], [s.cat === 'black' ? WOOD : BLACK, ell(cx + 11, cy - 62, 2.2, 6), { lift: 0.4 }],
      ['--ml-pink', poly(`${cx - 6},${cy - 50} ${cx + 6},${cy - 50} ${cx},${cy - 43}`), { lift: 0.5 }]], { box: [cx - 48, cy - 110, 162, 172] });

    const qs = [
      count('candles', 'How many candles stood in the window?', s.candles, 2, 6, { rect: [candleX[0] - 36, 300, (s.candles - 1) * 50 + 72, 176] }, candleX.map((x) => [x, 458])),
      thing('topper', 'What was on top of the tree?', s.topper, { star: 'A star', angel: 'An angel', bow: 'A red bow', flake: 'A snowflake', none: 'Nothing' }, { circle: [700, 122, 74] }),
      colourQ('baubleColour', 'What colour were the baubles on the tree?', s.bauble, ['red', 'blue', 'purple', 'yellow', 'white', 'pink', 'orange'], { rect: [490, 236, 420, 370] }, 'baubles'),
      count('baubleCount', 'How many baubles were on the tree?', s.baubles, 3, 7, { rect: [490, 236, 420, 380] }, [...baubles].sort((a, b) => Math.round(a[1] / 40) - Math.round(b[1] / 40) || a[0] - b[0]).map(([x, y]) => [x + 30, y + 26]), 'baubles', 15),
      count('presents', 'How many presents were under the tree?', s.presents, 2, 6, { rect: [giftStart - 20, 584, total + 40, 150] }, giftX.map((x) => [x, 708])),
      colourQ('cat', 'What colour was the cat?', s.cat, ['black', 'white', 'orange', 'brown'], { circle: [cx + 16, cy - 30, 112] }),
      clockTime(s.hour, { circle: [1150, 205, 86] }),
      count('stockings', 'How many stockings hung on the fireplace?', s.stockings, 2, 5, { rect: [stockX[0] - 36, 334, (s.stockings - 1) * 80 + 92, 164] }, stockX.map((x) => [x + 8, 470])),
      yesNo('snow', 'Was it snowing outside?', s.snowing, { rect: [68, 120, 344, 330] }),
      thing('word', 'Which word hung above the window?', s.word, { JOY: 'JOY', HOPE: 'HOPE', NOEL: 'NOEL', PEACE: 'PEACE', MERRY: 'MERRY', CHEER: 'CHEER' }, { rect: [wx - 18, 34, T + 36, 92] }),
    ];
    return { file: 'living_room.svg', pieces: p.list, qs, trick: { q: 'How many dogs were in the room?', stamp: '404: DOG NOT FOUND', at: [1000, 730] }, s };
  }

  // ---------- Scene 2: Santa's sleigh over the rooftops ----------
  // What rides in the back of the sleigh: a shape from the library, left, top and width.
  const CARGO = { sack: ['sack', 98, 222, 98], tree: ['spruce', 96, 212, 102], snowman: ['snowman', 102, 210, 90], presents: ['presents', 94, 222, 106] };

  function sleighRide() {
    const s = {
      reindeer: int(2, 6), hat: any(['red', 'green', 'blue', 'purple']), nose: any(['red', 'blue', 'green', 'yellow']),
      sleigh: any(['red', 'green', 'blue', 'yellow', 'purple']), moon: any(['full', 'half', 'none']), snowing: coin(),
      cargo: any(['sack', 'tree', 'snowman', 'presents']), houses: int(3, 5), label: any(['EXPRESS', 'TURBO', 'SANTA 1', 'HO HO HO']), // voice-ok: painted on the sleigh in the picture
    };
    const p = picture();
    const boxes = [];
    moon(p, s.moon, 130, 105, 56);

    // The town: a snowy hill and a row of houses with gaps between them.
    p.cut([['birch', hill(700, 10, 0.6)]], { lift: 1, tilt: 0 });
    const slot = 1320 / s.houses;
    const hw = Math.min(210, Math.round(slot - 80));
    const walls = mixed([TWINE, 'birch', PALE, '--ml-brown', 'spruce']);
    const houseX = [];
    const roofs = [];
    for (let i = 0; i < s.houses; i++) {
      const cx = Math.round(40 + (i + 0.5) * slot);
      const h = int(118, 158);
      const top = 706 - h;
      const x = cx - hw / 2;
      const chx = cx + hw / 4;
      const half = ((hw / 2 + 18) * 30) / 76;
      p.cut([[WOOD, rect(chx - 13, top - 62, 26, 54)], ['snow', rect(chx - 17, top - 68, 34, 10), { lift: 1 }]], { tilt: 0 });
      p.cut([[walls[i], rect(x, top, hw, h)], [WOOD, poly(`${x - 18},${top + 4} ${x + hw + 18},${top + 4} ${cx},${top - 72}`), { lift: 1.5 }],
        ['snow', poly(`${r1(cx - half)},${top - 42} ${r1(cx + half)},${top - 42} ${cx},${top - 72}`), { lift: 0.8 }],
        [PALE, rect(r1(x + hw * 0.22 - 16), top + 26, 32, 36), { lift: 0.7 }], [PALE, rect(r1(x + hw * 0.78 - 16), top + 26, 32, 36), { lift: 0.7 }],
        [WOOD, rect(cx - 17, top + h - 58, 34, 58), { lift: 0.8 }]], { tilt: 0 });
      houseX.push(cx);
      roofs.push(top - 72);
      boxes.push([x - 18, top - 72, hw + 36, h + 72]);
    }

    // The sleigh: what it carries at the back, Santa, then the sleigh itself in front of them.
    const [cargo, cgx, cgy, cgw] = CARGO[s.cargo];
    p.shape(cargo, cgx, cgy, cgw, { tilt: 0 });
    p.cut([['lingon', 'M196 322Q196 262 236 258Q276 262 276 322Z'], ['lingon', 'M262 286Q298 286 318 300', { s: 16, cap: 'round', lift: 1.2 }], [BLACK, circ(321, 302, 9), { lift: 1 }],
      ['birch', circ(236, 236, 22), { lift: 1.2 }], ['snow', 'M214 238Q214 282 236 286Q258 282 258 238Q248 252 236 252Q224 252 214 238Z', { lift: 1 }],
      [BLACK, circ(244, 230, 3), { lift: 0.4 }], ['--ml-pink', circ(250, 240, 5), { lift: 0.5 }]], { box: [190, 210, 146, 116], tilt: 0 });
    p.cut([[HUE[s.hat], 'M212 222Q216 180 254 174Q278 172 292 198L264 222Z'], ['snow', rect(208, 214, 60, 14), { lift: 1 }], ['snow', circ(294, 200, 10), { lift: 1 }]], { box: [204, 168, 104, 64], tilt: 0 });
    const sleigh = HUE[s.sleigh];
    p.cut([[sleigh, 'M90 318H330Q378 318 392 362L398 404H122Q90 404 90 372Z'], ['birch', rect(108, 332, 244, 7), { lift: 0.8 }]],
      { box: [86, 314, 316, 94], tilt: 0, texts: [words(244, 373, 44, s.label, inkOn(sleigh))] });
    p.cut([['birch', 'M128 404V430M330 404V430', { s: 8 }], ['birch', 'M76 432H352Q402 432 406 396', { s: 9, cap: 'round' }]], { box: [68, 390, 346, 50], tilt: 0 });

    // The team, rising a little towards the front, on twine reins. The front one has the special nose.
    const team = Array.from({ length: s.reindeer }, (_, i) => [470 + i * 150, 330 - i * 14]);
    const reins = [[321, 302], ...team.map(([x, y]) => [x + 32, y - 14])];
    const ry = reins.map(([, y]) => y);
    p.cut([[TWINE, `M${reins.map(([x, y]) => `${x} ${y}`).join('L')}`, { s: 4 }]], { box: [314, Math.min(...ry) - 6, reins[reins.length - 1][0] - 314 + 8, Math.max(...ry) - Math.min(...ry) + 12], lift: 1, tilt: 0 });
    const [lx, ly] = team[team.length - 1];
    // The library's reindeer faces left: turned round, its nose is 101.5 units across, 44 down.
    const RD = 120 / 110;
    const nose = [r1(lx - 50 + 101.5 * RD), r1(ly - 75 + 44 * RD)];
    team.forEach(([x, y], i) => {
      const front = i === team.length - 1;
      p.lib('reindeer', x - 50, y - 75, 120, { flip: true, keep: [0, 1], extra: [[front ? HUE[s.nose] : BLACK, circ(8.5, 44, front ? 10 : 3.6), { lift: 1 }]], tilt: 0 });
    });
    if (s.snowing) {
      p.cut(flakes(34, [20, 20, 1360, 640], [[60, 30, 150, 150], [60, 160, 360, 290], [415, ly - 80, lx + 110 - 415, 330 + 40 - (ly - 80)], ...boxes], 56), { lift: 0.8, tilt: 0, scatter: true });
    }

    const qs = [
      count('reindeer', 'How many reindeer pulled the sleigh?', s.reindeer, 2, 6, { rect: [415, ly - 116, lx + 100 - 415, 370 - (ly - 116)] }, team.map(([x, y]) => [x + 6, y - 96])),
      colourQ('hat', "What colour was Santa's hat?", s.hat, ['red', 'green', 'blue', 'purple'], { circle: [252, 204, 64] }),
      colourQ('nose', 'What colour was the nose of the reindeer at the front?', s.nose, ['red', 'blue', 'green', 'yellow'], { circle: [nose[0], nose[1], 46] }),
      colourQ('sleigh', 'What colour was the sleigh?', s.sleigh, ['red', 'green', 'blue', 'yellow', 'purple'], { rect: [66, 300, 352, 146] }),
      thing('moon', 'What did the moon look like?', s.moon, { full: 'A full moon', half: 'A half moon', none: 'No moon' }, { circle: [130, 105, 80] }),
      yesNo('snow', 'Was it snowing?', s.snowing, null),
      thing('cargo', 'What was in the back of the sleigh?', s.cargo, { sack: 'A sack', tree: 'A Christmas tree', snowman: 'A snowman', presents: 'A pile of presents' }, { circle: [146, 262, 76] }),
      count('houses', 'How many houses were there?', s.houses, 3, 5, { rect: [16, 420, 1368, 300] }, houseX.map((x, i) => [x, roofs[i] - 28])),
      thing('label', 'What was written on the sleigh?', s.label, { EXPRESS: 'EXPRESS', TURBO: 'TURBO', 'SANTA 1': 'SANTA 1', 'HO HO HO': 'HO HO HO' }, { rect: [126, 344, 236, 58] }), // voice-ok: the words painted on the sleigh
    ];
    return { file: 'sleigh_ride.svg', pieces: p.list, qs, trick: { q: 'How many elves rode in the sleigh?', stamp: '404: ELF NOT FOUND', at: [840, 745] }, s };
  }

  // ---------- Scene 3: the elves' workshop ----------
  // A teddy bear sitting, drawn around the middle of the shelf under it.
  const teddy = (x, y) => {
    const B = '--ml-brown';
    const t = ([cx, cy]) => [r1(cx + x), r1(cy + y)];
    const at = (pts) => pts.map(t);
    return [
      [B, at(ell(-24, -38, 8, 13, 20)), {}], [B, at(ell(24, -38, 8, 13, -20)), { lift: 1 }], [B, at(ell(0, -32, 24, 26)), { lift: 1.3 }],
      [PALE, at(ell(0, -28, 13, 15)), { lift: 0.6 }], [B, at(ell(-14, -7, 12, 7)), { lift: 1 }], [B, at(ell(14, -7, 12, 7)), { lift: 1 }],
      [B, at(circ(-16, -86, 9)), { lift: 1 }], [B, at(circ(16, -86, 9)), { lift: 1 }], [B, at(circ(0, -72, 21)), { lift: 1.3 }],
      [PALE, at(ell(0, -65, 10, 8)), { lift: 0.6 }], [BLACK, at(ell(0, -68, 4, 3)), { lift: 0.4 }],
      [BLACK, at(circ(-7, -78, 3)), { lift: 0.4 }], [BLACK, at(circ(7, -78, 3)), { lift: 0.4 }],
      ['lingon', at(poly('-10,-52 0,-56 10,-52 0,-47')), { lift: 0.7 }],
    ];
  };
  // A gingerbread figure, standing on the tray, with dots of snow-white icing.
  const ginger = (x, y) => [
    [TWINE, `M${x - 6} ${y - 22}L${x - 13} ${y - 5}M${x + 6} ${y - 22}L${x + 13} ${y - 5}`, { s: 12, cap: 'round' }],
    [TWINE, `M${x - 19} ${y - 42}H${x + 19}`, { s: 12, cap: 'round', lift: 1 }],
    [TWINE, rect(x - 12, y - 50, 24, 32), { lift: 1 }], [TWINE, circ(x, y - 59, 13), { lift: 1.2 }],
    ['snow', circ(x - 4.5, y - 61, 2.4), { lift: 0.4 }], ['snow', circ(x + 4.5, y - 61, 2.4), { lift: 0.4 }],
    ['snow', circ(x, y - 40, 2.8), { lift: 0.4 }], ['snow', circ(x, y - 30, 2.8), { lift: 0.4 }],
  ];

  function workshop() {
    const s = {
      elves: int(2, 5), hat: any(['red', 'blue', 'yellow', 'purple', 'orange']), teddies: int(2, 5), cookies: int(2, 6),
      days: int(2, 9), sign: any(['ELVES ONLY', 'NO PEEKING', 'TOP SECRET', 'KEEP OUT']), train: any(['red', 'blue', 'yellow', 'purple']), snowing: coin(),
    };
    const p = picture();
    // The floor. The wall is the table.
    p.cut([[WOOD, rect(0, 600, W, 200)], [TWINE, rect(0, 660, W, 4), { lift: 0.4 }], [TWINE, rect(0, 730, W, 4), { lift: 0.4 }]], { lift: 1, tilt: 0 });

    // The window.
    if (s.snowing) p.cut(flakes(12, [72, 72, 216, 156], [], 36), { lift: 0.8, tilt: 0, scatter: true });
    else p.shape('moon', 222, 80, 48, { paper: 'birch', tilt: -8 });
    p.cut([['birch', [rect(50, 50, 260, 200), rect(64, 64, 232, 172)]], ['birch', rect(174, 64, 12, 172), { lift: 1 }], ['birch', rect(64, 144, 232, 12), { lift: 1 }]], { tilt: 0 });

    // A sign on two strings, and the countdown on a chalkboard.
    p.cut([[TWINE, 'M420 24V74M760 24V74', { s: 3 }], [WOOD, circ(420, 24, 6), { lift: 0.8 }], [WOOD, circ(760, 24, 6), { lift: 0.8 }]], { box: [410, 14, 360, 64], lift: 0.8, tilt: 0 });
    p.cut([['birch', rect(380, 70, 420, 92)]], { texts: [words(590, 116, 48, s.sign)], tilt: 0 });
    p.cut([[TWINE, [rect(894, 34, 442, 236), rect(908, 48, 414, 208)]], [BLACK, rect(908, 48, 414, 208), { lift: 0.5 }], ['snow', rect(936, 186, 190, 3), { lift: 0.3 }]],
      { tilt: 0, texts: [words(1031, 106, 44, 'DAYS TO', 'pale'), words(1031, 156, 44, 'CHRISTMAS', 'pale'), words(1238, 158, 128, String(s.days), 'pale', { cut: true })] });

    // Teddy bears on a shelf.
    p.cut([[TWINE, rect(40, 400, 540, 18)], [WOOD, poly('90,418 90,452 120,418'), { lift: 1 }], [WOOD, poly('530,418 530,452 500,418'), { lift: 1 }]], { tilt: 0 });
    const teddyX = row(s.teddies, 310, 100);
    for (const x of teddyX) p.cut(teddy(x, 400), { tilt: x % 2 ? 2 : -2 });

    // The workbench: gingerbread figures on a tray, and a toy train.
    p.cut([[WOOD, rect(644, 462, 22, 138)], [WOOD, rect(1314, 462, 22, 138)], [TWINE, rect(620, 440, 740, 22), { lift: 1.6 }]], { tilt: 0 });
    p.cut([['birch', rect(640, 428, 440, 12)]], { tilt: 0 });
    const cookieX = row(s.cookies, 860, 74);
    for (const x of cookieX) p.cut(ginger(x, 428), { box: [x - 28, 344, 56, 92], tilt: x % 2 ? 1.5 : -1.5 });
    const tc = HUE[s.train];
    p.cut([[tc, rect(1240, 384, 92, 42)], ['snow', rect(1240, 398, 92, 8), { lift: 0.6 }], [BLACK, rect(1104, 352, 56, 10), { lift: 1 }], [tc, rect(1110, 360, 44, 44), { lift: 1.2 }],
      ['birch', rect(1120, 368, 24, 18), { lift: 0.6 }], [tc, rect(1110, 392, 104, 34), { lift: 1.3 }], [BLACK, rect(1180, 364, 16, 30), { lift: 0.8 }], [BLACK, rect(1214, 412, 26, 5), { lift: 0.6 }],
      ...[1128, 1162, 1196, 1262, 1310].flatMap((x) => [[BLACK, circ(x, 430, 11), { lift: 1 }], ['birch', circ(x, 430, 4), { lift: 0.5 }]])], { tilt: 0 });

    // The elves, on the floor in front: paper tonttus, every one with the same colour of hat.
    const elfX = row(s.elves, 700, 240);
    elfX.forEach((x, i) => p.elf(x, 782, 146, { colour: HUE[s.hat], answers: `0${int(0, 2)}${int(0, 2)}${int(0, 2)}${int(0, 2)}${int(0, 2)}${int(0, 2)}`, turned: i % 2 === 1 }));

    const span = (list, step) => (list.length - 1) * step;
    const qs = [
      count('elves', 'How many elves were in the workshop?', s.elves, 2, 5, { rect: [elfX[0] - 100, 440, span(elfX, 240) + 200, 350] }, elfX.map((x) => [x, 452])),
      colourQ('hat', "What colour were the elves' hats?", s.hat, ['red', 'blue', 'yellow', 'purple', 'orange'], { rect: [elfX[0] - 100, 440, span(elfX, 240) + 200, 350] }),
      count('teddies', 'How many teddy bears sat on the shelf?', s.teddies, 2, 5, { rect: [32, 290, 556, 196] }, teddyX.map((x) => [x, 466])),
      count('cookies', 'How many gingerbread figures were on the tray?', s.cookies, 2, 6, { rect: [628, 298, 464, 152] }, cookieX.map((x) => [x, 322])),
      count('days', 'How many days to Christmas did the board say?', s.days, 2, 9, { rect: [886, 26, 458, 252] }),
      thing('sign', 'What did the sign say?', s.sign, { 'ELVES ONLY': 'ELVES ONLY', 'NO PEEKING': 'NO PEEKING', 'TOP SECRET': 'TOP SECRET', 'KEEP OUT': 'KEEP OUT' }, { rect: [366, 12, 448, 162] }),
      colourQ('train', 'What colour was the toy train?', s.train, ['red', 'blue', 'yellow', 'purple'], { rect: [1092, 338, 254, 110] }),
      yesNo('snow', 'Was it snowing outside?', s.snowing, { rect: [40, 40, 280, 220] }),
    ];
    return { file: 'workshop.svg', pieces: p.list, qs, trick: { q: 'How many reindeer were in the workshop?', stamp: '404: REINDEER NOT FOUND', at: [700, 745] }, s };
  }

  // ---------- Scene 4: the office Christmas party ----------
  const CITY = [[54, 212, 60, 80], [118, 182, 54, 110], [176, 226, 70, 66], [250, 196, 48, 96], [302, 220, 54, 72]];
  function office() {
    const s = {
      screens: int(2, 4), perch: any(['duck', 'cactus', 'hat', 'none']), mug: any(['red', 'green', 'yellow', 'white', 'pink', 'orange']),
      candles: int(2, 6), hats: int(2, 4), board: any(['SHIP IT', 'CODE FREEZE', 'HOTFIX', 'ROLLBACK']),
      days: any([0, 0, 0, 1, 2, 3, 4, 5, 6, 7]), snowing: coin(), cloth: any(['red', 'green', 'blue', 'white']),
    };
    const p = picture();
    // The carpet. The wall is the table.
    p.cut([[WOOD, rect(0, 700, W, 100)], [TWINE, rect(0, 700, W, 10), { lift: 0.8 }]], { lift: 1, tilt: 0 });

    // The window: the city at night.
    if (s.snowing) p.cut(flakes(12, [62, 62, 286, 150], CITY, 40), { lift: 0.8, tilt: 0, scatter: true });
    else p.shape('moon', 300, 70, 44, { paper: 'birch', tilt: -8 });
    p.cut(CITY.flatMap(([x, y, w, h], i) => [[BLACK, rect(x, y, w, h + 2), i ? {} : {}], [PALE, rect(x + 10, y + 14, 9, 11), { lift: 0.4 }], [PALE, rect(x + w - 20, y + 34, 9, 11), { lift: 0.4 }]]), { lift: 1, tilt: 0 });
    p.cut([['birch', [rect(40, 40, 330, 266), rect(54, 54, 302, 238)]]], { tilt: 0 });

    // The whiteboard, and the days-without-incidents sign.
    p.cut([[TWINE, [rect(430, 40, 450, 236), rect(442, 52, 426, 212)]], ['birch', rect(442, 52, 426, 212), { lift: 0.5 }], ['--ml-blue', 'M500 206Q575 196 650 206T800 206', { s: 5, cap: 'round', lift: 0.3 }], [TWINE, rect(560, 276, 190, 10), { lift: 1 }]],
      { box: [426, 36, 458, 254], tilt: 0, texts: [words(655, 160, 58, s.board)] });
    p.cut([[BLACK, rect(930, 40, 430, 236)]], { tilt: 0, texts: [words(1145, 90, 44, 'DAYS WITHOUT', 'pale'), words(1145, 138, 44, 'INCIDENTS', 'pale'), words(1145, 216, 108, String(s.days), 'pale', { cut: true })] });

    // The desk: screens full of code, something on top of one, and a mug.
    p.cut([[WOOD, rect(48, 542, 18, 160)], [WOOD, rect(684, 542, 18, 160)], [TWINE, rect(30, 520, 690, 22), { lift: 1.6 }]], { tilt: 0 });
    const screenX = row(s.screens, 320, 150);
    const CODE = ['--ml-green', '--ml-blue', '--ml-pink', PALE, '--ml-green'];
    for (const x of screenX) {
      p.cut([[WOOD, rect(x - 8, 476, 16, 36)], [WOOD, rect(x - 32, 508, 64, 12), { lift: 1 }], ['birch', rect(x - 62, 394, 124, 88), { lift: 1.6 }], [BLACK, rect(x - 54, 402, 108, 72), { lift: 0.5 }],
        ...[[-48, 410, 56], [-40, 424, 74], [-40, 438, 44], [-48, 452, 66], [-40, 466, 34]].map(([dx, y, w], k) => [CODE[k], rect(x + dx, y, w, 6), { lift: 0.3 }])], { tilt: 0 });
    }
    const px0 = screenX[int(0, s.screens - 1)];
    if (s.perch === 'duck') {
      p.cut([['--ml-yellow', ell(px0, 376, 28, 17)], ['--ml-yellow', circ(px0 + 16, 354, 14), { lift: 1.2 }], ['--ml-orange', poly(`${px0 + 28},${351} ${px0 + 43},${357} ${px0 + 28},${362}`), { lift: 1 }],
        [BLACK, circ(px0 + 19, 350, 3), { lift: 0.4 }], [PALE, ell(px0 - 4, 376, 12, 7, -10), { lift: 0.6 }]], { tilt: 0 });
    }
    if (s.perch === 'cactus') {
      p.cut([['--ml-green', `M${px0 - 9} 344H${px0 - 20}V330M${px0 + 9} 338H${px0 + 20}V326`, { s: 9, cap: 'round' }], ['--ml-green', rect(px0 - 9, 318, 18, 50), { lift: 1.3 }], ['--ml-orange', rect(px0 - 16, 362, 32, 31), { lift: 1.5 }]], { box: [px0 - 28, 310, 56, 86], tilt: 0 });
    }
    if (s.perch === 'hat') p.shape('hat-santa', px0 - 50, 316, 100, { tilt: -3 });
    const mug = Shapes.get('mug');
    const mugH = mug ? (84 * mug.h) / mug.w : 72;
    p.shape('mug', 612, 520 - mugH, 84, { paper: HUE[s.mug], tilt: 0 });

    // The party table: a cake with candles, and party hats.
    const cloth = HUE[s.cloth];
    p.cut([[cloth, rect(760, 540, 600, 164)]], { tilt: 0 });
    p.cut([['birch', rect(784, 532, 272, 9)], [WOOD, rect(800, 470, 240, 64), { lift: 1.6 }],
      ['snow', 'M800 470H1040V490Q1020 504 1004 490Q988 506 970 490Q952 506 934 490Q916 506 898 490Q880 506 862 490Q844 506 826 490Q812 502 800 490Z', { lift: 1 }]], { box: [780, 466, 280, 78], tilt: 0 });
    const candleX = row(s.candles, 920, 40);
    for (const x of candleX) p.shape('candle', x - 13, 424, 26, { tilt: 0 });
    const hatX = row(s.hats, 1215, 72);
    const hatCols = mixed(['--ml-yellow', '--ml-blue', '--ml-pink', '--ml-purple']);
    hatX.forEach((x, i) => {
      p.cut([[hatCols[i], poly(`${x - 25},540 ${x},472 ${x + 25},540`)], ['snow', bar(x - 13, 518, x + 7, 502, 5), { lift: 0.5 }], ['snow', bar(x - 9, 534, x + 14, 516, 5), { lift: 0.5 }], ['snow', circ(x, 471, 9), { lift: 1 }]], { tilt: i % 2 ? 2 : -2 });
    });

    const qs = [
      count('screens', 'How many screens were on the desk?', s.screens, 2, 4, { rect: [screenX[0] - 82, 380, (s.screens - 1) * 150 + 164, 154] }, screenX.map((x) => [x, 438])),
      thing('perch', 'What sat on top of a screen?', s.perch, { duck: 'A rubber duck', cactus: 'A cactus', hat: 'A Santa hat', none: 'Nothing' }, { rect: [screenX[0] - 76, 306, (s.screens - 1) * 150 + 152, 102] }),
      colourQ('mug', 'What colour was the coffee mug?', s.mug, ['red', 'green', 'yellow', 'white', 'pink', 'orange'], { circle: [654, r1(520 - mugH / 2), r1(Math.max(60, mugH / 2 + 16))] }),
      count('candles', 'How many candles were on the cake?', s.candles, 2, 6, { rect: [782, 372, 276, 178] }, candleX.map((x) => [x, 396]), 'candles', 16),
      count('hats', 'How many party hats were on the table?', s.hats, 2, 4, { rect: [1066, 410, 300, 140] }, hatX.map((x) => [x, 440])),
      thing('board', 'What was written on the whiteboard?', s.board, { 'SHIP IT': 'SHIP IT', 'CODE FREEZE': 'CODE FREEZE', HOTFIX: 'HOTFIX', ROLLBACK: 'ROLLBACK' }, { rect: [418, 28, 474, 270] }),
      count('incidents', 'How many days without incidents did the sign say?', s.days, 0, 7, { rect: [918, 28, 454, 260] }),
      yesNo('snow', 'Was it snowing outside?', s.snowing, { rect: [30, 30, 350, 286] }),
      colourQ('cloth', 'What colour was the tablecloth?', s.cloth, ['red', 'green', 'blue', 'white'], { rect: [748, 528, 624, 188] }),
    ];
    return { file: 'office_party.svg', pieces: p.list, qs, trick: { q: 'How many snowmen were at the party?', stamp: '404: SNOWMAN NOT FOUND', at: [700, 752] }, s };
  }

  // ---------- Scene 5: a snowman in the front garden ----------
  // A bird facing right, drawn around the point it sits on.
  const bird = (x, y, k = 1.2) => {
    const t = (pts) => pts.map(([a, b]) => [r1(x + a * k), r1(y + b * k)]);
    return [
      [WOOD, t(poly('-16,-20 -29,-10 -14,-7')), {}], ['birch', t(ell(0, -18, 20, 15)), { lift: 1.2 }], ['lingon', t(ell(4, -12, 13, 9)), { lift: 0.8 }],
      [TWINE, t(ell(-6, -20, 11, 7, -10)), { lift: 0.9 }], ['birch', t(circ(12, -32, 11)), { lift: 1.2 }], [BLACK, t(poly('2,-34 6,-41 13,-43 20,-41 23,-35')), { lift: 0.6 }],
      [BLACK, t(poly('22,-34 31,-31 22,-28')), { lift: 0.6 }], [BLACK, t(circ(15, -31, 2.5)), { lift: 0.4 }],
    ];
  };
  function garden() {
    const s = {
      door: any(['green', 'blue', 'yellow', 'white']), holds: any(['broom', 'shovel', 'cane', 'none']),
      scarf: any(['red', 'blue', 'purple', 'yellow', 'pink', 'orange', 'green']), hat: any(['top', 'bucket', 'wool', 'none']),
      buttons: int(2, 4), birds: int(2, 4), number: any([7, 12, 13, 21, 24, 31, 42]), sledge: any(['red', 'blue', 'green', 'yellow']),
      moon: any(['full', 'half', 'none']), snowing: coin(),
    };
    const p = picture();
    moon(p, s.moon, 1190, 118, 56);
    // Two snowy hills, the far one first. The sky is the table.
    // Spruces at the edge of the forest behind, and the snow of the garden.
    for (const [x, w] of [[30, 120], [690, 110], [1150, 130], [1270, 110]]) p.shape('spruce', x, 600 - w * 1.04, w, { paper: 'spruce', tilt: 0 });
    p.cut([['birch', hill(606, 7, 2.1, 736)]], { lift: 1.6, tilt: 0 });

    // The house: a wooden cottage with birch corners, a dark roof under snow, and its number.
    p.cut([[WOOD, rect(520, 168, 40, 90)], ['snow', rect(514, 160, 52, 12), { lift: 1 }]], { tilt: 0 });
    p.cut([[WOOD, rect(100, 300, 560, 300)], ...Array.from({ length: 18 }, (_, k) => [TWINE, rect(128 + k * 28, 306, 3, 294), { lift: 0.3 }]),
      ['birch', rect(100, 300, 16, 300), { lift: 0.8 }], ['birch', rect(644, 300, 16, 300), { lift: 0.8 }]], { tilt: 0 });
    p.cut([[BLACK, poly('70,306 690,306 380,140')], ['snow', 'M76 302L380 146L684 302', { s: 20, cap: 'round', lift: 0.9 }]], { box: [62, 132, 636, 184], tilt: 0 });
    p.cut([['birch', rect(336, 222, 88, 60)]], { tilt: 0, texts: [words(380, 253, 48, String(s.number))] });
    for (const wx of [170, 510]) {
      p.cut([['birch', rect(wx, 380, 120, 110)], [PALE, rect(wx + 10, 390, 100, 90), { lift: 0.5 }], ['birch', rect(wx + 56, 390, 8, 90), { lift: 0.7 }], ['birch', rect(wx + 10, 431, 100, 8), { lift: 0.7 }]], { tilt: 0 });
    }
    p.cut([[BLACK, rect(334, 416, 92, 186)], [HUE[s.door], rect(342, 424, 76, 178), { lift: 1 }], [BLACK, circ(406, 520, 6), { lift: 0.7 }], ['birch', rect(318, 598, 124, 14), { lift: 1.2 }]], { tilt: 0 });

    // The sledge, on the snow in front.
    p.cut([[TWINE, 'M360 684Q396 700 418 728', { s: 3 }]], { box: [354, 678, 70, 56], lift: 0.6, tilt: 0 });
    const sl = HUE[s.sledge];
    p.cut([[BLACK, 'M168 674V706M312 674V706', { s: 8 }], [BLACK, 'M130 706H330Q356 706 360 684', { s: 7, cap: 'round' }], [sl, poly('150,650 330,650 322,676 158,676'), { lift: 1.6 }]], { box: [124, 644, 242, 70], tilt: 0 });

    // The snowman: buttons, a scarf, maybe a hat, maybe something in its hand.
    const sc = HUE[s.scarf];
    const buttonY = row(s.buttons, 554, 20);
    p.cut([[TWINE, 'M852 520L792 478M812 492L800 470M948 520L1008 482M990 494L1000 470', { s: 7, cap: 'round' }],
      ['snow', circ(900, 650, 72), { lift: 1.6 }], ['snow', circ(900, 540, 54), { lift: 1.6 }], ['snow', circ(900, 452, 40), { lift: 1.6 }],
      [BLACK, circ(886, 442, 5), { lift: 0.4 }], [BLACK, circ(914, 442, 5), { lift: 0.4 }], ['--ml-orange', poly('900,452 944,460 900,466'), { lift: 0.8 }],
      [BLACK, 'M884 471Q900 483 916 471', { s: 4, cap: 'round', lift: 0.3 }],
      ...buttonY.map((y) => [BLACK, circ(900, y, 7), { lift: 0.5 }]),
      [sc, 'M858 486Q900 504 942 486L944 504Q900 522 856 504Z', { lift: 1 }], [sc, poly('916,500 930,566 950,562 938,498'), { lift: 1.1 }]], { box: [786, 400, 228, 326], tilt: 0 });
    if (s.hat === 'top') p.cut([[BLACK, rect(858, 410, 84, 9)], [BLACK, rect(872, 370, 56, 44), { lift: 1.2 }], ['lingon', rect(872, 398, 56, 8), { lift: 0.6 }]], { tilt: -2 });
    if (s.hat === 'bucket') p.cut([['--ml-blue', poly('866,420 876,368 924,368 934,420')], [BLACK, rect(876, 378, 48, 3), { lift: 0.3 }]], { tilt: -3 });
    if (s.hat === 'wool') p.cut([[sc, 'M862 424Q862 372 900 370Q938 372 938 424Z'], ['snow', rect(858, 414, 84, 16), { lift: 1 }], ['snow', circ(900, 366, 12), { lift: 1 }]], { box: [854, 352, 92, 80], tilt: 0 });
    if (s.holds === 'broom') p.cut([[TWINE, 'M1008 400V640', { s: 8, cap: 'round' }], [PALE, poly('986,636 1030,636 1042,694 974,694'), { lift: 1.3 }], [TWINE, rect(988, 650, 40, 4), { lift: 0.4 }]], { box: [970, 394, 76, 304], tilt: 0 });
    if (s.holds === 'shovel') p.cut([[TWINE, 'M1008 410V626', { s: 8 }], [BLACK, rect(994, 398, 28, 10), { lift: 1 }], ['--ml-blue', 'M984 622H1032L1036 686Q1008 700 980 686Z', { lift: 1.3 }]], { box: [976, 394, 64, 304], tilt: 0 });
    if (s.holds === 'cane') p.cut([['snow', 'M1008 640V430A22 22 0 0 1 1052 430V444', { s: 13, cap: 'round' }], ['lingon', 'M1008 640V430A22 22 0 0 1 1052 430V444', { s: 13.5, dash: [12, 12], lift: 0.5 }]], { box: [998, 398, 66, 250], tilt: 0 });

    // Birds on the fence.
    p.cut([[TWINE, rect(1050, 536, 350, 12)], [TWINE, rect(1050, 580, 350, 12)], ...[1062, 1126, 1190, 1254, 1318, 1382].map((x) => [TWINE, rect(x, 520, 16, 96), { lift: 1.2 }]), ['snow', rect(1050, 529, 350, 7), { lift: 0.8 }]], { tilt: 0 });
    const birdX = row(s.birds, 1225, 84);
    for (const x of birdX) p.cut(bird(x, 531), { tilt: x % 2 ? 2 : -2 });
    if (s.snowing) p.cut(flakes(30, [20, 20, 1360, 500], [[60, 130, 640, 490], [1120, 48, 140, 140], [840, 350, 130, 170], [1040, 470, 360, 140], [960, 380, 100, 330]], 56), { lift: 0.8, tilt: 0, scatter: true });

    const qs = [
      colourQ('door', 'What colour was the front door?', s.door, ['green', 'blue', 'yellow', 'white'], { rect: [320, 404, 120, 214] }),
      thing('holds', 'What was the snowman holding?', s.holds, { broom: 'A broom', shovel: 'A shovel', cane: 'A candy cane', none: 'Nothing' }, { rect: [958, 384, 108, 324] }),
      colourQ('scarf', "What colour was the snowman's scarf?", s.scarf, ['red', 'blue', 'purple', 'yellow', 'pink', 'orange', 'green'], { circle: [904, 512, 72] }),
      thing('hat', "What was on the snowman's head?", s.hat, { top: 'A top hat', bucket: 'A bucket', wool: 'A woolly hat', none: 'Nothing' }, { circle: [900, 408, 68] }),
      count('buttons', 'How many buttons did the snowman have?', s.buttons, 2, 4, { rect: [830, 500, 140, 112] }),
      count('birds', 'How many birds sat on the fence?', s.birds, 2, 4, { rect: [1040, 420, 356, 140] }, birdX.map((x) => [x, 446])),
      number('number', 'What was the house number?', s.number, [7, 12, 13, 21, 24, 31, 42], { rect: [326, 212, 108, 80] }),
      colourQ('sledge', 'What colour was the sledge?', s.sledge, ['red', 'blue', 'green', 'yellow'], { rect: [118, 634, 314, 108] }),
      thing('moon', 'What did the moon look like?', s.moon, { full: 'A full moon', half: 'A half moon', none: 'No moon' }, { circle: [1190, 118, 80] }),
      yesNo('snow', 'Was it snowing?', s.snowing, null),
    ];
    return { file: 'front_garden.svg', pieces: p.list, qs, trick: { q: 'How many cats were in the garden?', stamp: '404: CAT NOT FOUND', at: [840, 80] }, s };
  }

  const SCENES = [livingRoom, sleighRide, workshop, office, garden];

  // Three questions about a picture: different things, not all of one type, and
  // at most one yes-or-no question a game. The last picture may get the trick question.
  function questionsFor(scene, last, game) {
    const out = [];
    const types = {};
    for (const q of mixed(scene.qs)) {
      if (out.length === 3) break;
      if (out.some((o) => o.group === q.group)) continue;
      if ((types[q.type] || 0) >= 2) continue;
      if (q.type === 'yesno' && (game.yesNo || coin(0.6))) continue;
      out.push(q);
      types[q.type] = (types[q.type] || 0) + 1;
      if (q.type === 'yesno') game.yesNo = true;
    }
    for (const q of scene.qs) if (out.length < 3 && q.type !== 'yesno' && !out.some((o) => o.group === q.group)) out.push(q);
    if (last && coin(0.6)) out[int(1, out.length - 1)] = trick(scene.trick);
    return out;
  }

  // ---------- Cutting a picture ----------
  // Each cut-out of a picture becomes a shape of the library (Shapes.add), named for its
  // picture and its place in it (ml-p1-4), drawn in px at the size it lies on the table, so
  // <p-shape> cuts it as it cuts any other: outlines of points with scissors, SVG paths traced.
  // A game's pictures take turns with eight names, so the library doesn't grow all night.
  let made = 0;
  // An SVG path moved into a piece's own box: x and y from the box's corner, s px a unit, and
  // turned to face the other way (flip, lw units wide). Arcs keep their sense of turning.
  const SIZES = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 };
  function movePath(d, ox, oy, s, flip, lw) {
    const out = [];
    const nums = [];
    let cmd = '';
    const ax = (x) => r1((flip ? lw - (x - ox) : x - ox) * s);
    const ay = (y) => r1((y - oy) * s);
    const dx = (x) => r1((flip ? -x : x) * s);
    const dy = (y) => r1(y * s);
    const flush = () => {
      const n = SIZES[cmd.toUpperCase()];
      const rel = cmd !== cmd.toUpperCase();
      const X = rel ? dx : ax;
      const Y = rel ? dy : ay;
      for (let i = 0; n && i + n <= nums.length; i += n) {
        const v = nums.slice(i, i + n);
        let w;
        switch (cmd.toUpperCase()) {
          case 'H': w = [X(v[0])]; break;
          case 'V': w = [Y(v[0])]; break;
          case 'A': w = [r1(v[0] * s), r1(v[1] * s), flip ? -v[2] : v[2], v[3], flip ? 1 - v[4] : v[4], X(v[5]), Y(v[6])]; break;
          default: w = v.map((q, j) => (j % 2 ? Y(q) : X(q)));
        }
        out.push(w.join(' '));
      }
      nums.length = 0;
    };
    for (const t of d.match(/[a-zA-Z]|-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g) || []) {
      if (/[a-zA-Z]/.test(t)) { flush(); cmd = t; out.push(t); } else nums.push(Number(t));
    }
    flush();
    return out.join(' ');
  }
  // A cut-out as a shape of the library, k px a picture unit: { w, h, parts } in px.
  function shapeOf(sp, k) {
    const [, , bw, bh] = sp.box;
    const lw = sp.lib ? sp.lib.w : bw;
    const ox = sp.lib ? 0 : sp.box[0];
    const oy = sp.lib ? 0 : sp.box[1];
    const s = (bw * k) / lw;
    const pt = ([x, y]) => [r1((sp.flip ? lw - (x - ox) : x - ox) * s), r1((y - oy) * s)];
    const parts = sp.parts.map(([paper, g, o = {}], i) => {
      const opt = { ...o, lift: i ? (o.lift ?? 1.1) : (sp.lift ?? 1.8) };
      if (o.s) opt.s = o.s * s;
      if (o.dash) opt.dash = o.dash.map((v) => v * s);
      const on = typeof paper === 'string' && paper.startsWith('--') ? `@${paper.slice(2)}` : paper;
      if (typeof g === 'string') return [on, movePath(g, ox, oy, s, sp.flip, lw), opt];
      const loops = Array.isArray(g[0][0]) ? g : [g];
      return [on, loops.map((loop) => loop.map(pt)), opt];
    });
    return { w: r1(bw * k), h: r1(bh * k), parts };
  }
  // A picture's pieces as markup jobs: each adds one piece to the box it is given, so they
  // can be cut one a frame. Returns { box, jobs }: box is the picture's own element.
  function cutJobs(scene) {
    const id = `p${(made++ % 8) + 1}`;
    const box = document.createElement('div');
    box.className = 'ml-pic';
    box.style.width = px(W * K);
    box.style.height = px(H * K);
    box.mlSpecs = scene.pieces;
    const jobs = scene.pieces.map((sp, i) => () => {
      box.insertAdjacentHTML('beforeend', pieceHtml(sp, `ml-${id}-${i}`, 7000 + i * 31, K));
    });
    return { box, jobs };
  }
  // One piece of a picture as markup, at k px a unit. A cut-out is added to the shapes as name.
  function pieceHtml(sp, name, seed, k) {
    const [x, y, w] = sp.box;
    const at = `left:${px(x * k)};top:${px(y * k)};width:${px(w * k)}`;
    const tilt = sp.tilt ?? 0;
    if (sp.kind === 'shape') return `<p-shape name="${sp.name}"${sp.paper ? ` paper="${colour(sp.paper)}"` : ''} tilt="${tilt}" seed="${seed}" style="${at}"></p-shape>`;
    if (sp.kind === 'elf') return `<p-elf hat colour="${colour(sp.colour)}" answers="${sp.answers}"${sp.turned ? ' turned' : ''} tilt="${tilt}" seed="${seed}" style="${at}"></p-elf>`;
    Shapes.add(name, shapeOf(sp, k));
    const texts = (sp.texts || []).map((t) => `<span class="ml-t ${t.tone}${t.cut ? ' cut' : ''}" style="left:${px((t.x - x) * k)};top:${px((t.y - y) * k)};font-size:${px(t.size * k)}">${Parts.esc(t.s)}</span>`).join('');
    return `<p-shape class="ml-cut" name="${name}" tilt="${tilt}" seed="${seed}" style="${at}">${texts}</p-shape>`;
  }

  // The straw frame laid round the answer in the reveal, in picture units.
  function ringHtml(spot, key, seed) {
    const t = 9;
    let g;
    if (spot.rect) {
      const [x, y, w, h] = spot.rect;
      g = [rect(x - t, y - t, w + 2 * t, h + 2 * t), rect(x + t, y + t, w - 2 * t, h - 2 * t)];
    } else {
      const [cx, cy, r] = spot.circle;
      g = [circ(cx, cy, r + t), circ(cx, cy, r - t)];
    }
    const sp = { kind: 'cut', parts: [['straw', g]], lift: 2 };
    const pts = g[0];
    sp.box = [Math.min(...pts.map((q) => q[0])) - 1, Math.min(...pts.map((q) => q[1])) - 1, 0, 0];
    sp.box[2] = Math.max(...pts.map((q) => q[0])) - sp.box[0] + 2;
    sp.box[3] = Math.max(...pts.map((q) => q[1])) - sp.box[1] + 2;
    return pieceHtml(sp, key, seed, K).replace('class="ml-cut"', 'class="ml-cut ml-ring"');
  }
  // Whether the reveal leaves a piece of the picture lit: the pieces that are mostly inside
  // what it lights up, and those that fill most of it. Snowflakes over the whole sky are lit
  // only for a question about the whole picture (was it snowing?). A question about
  // something that was never there tones every piece down.
  function lit(sp, q) {
    if (!q.spot) return q.type === 'yesno';
    if (sp.scatter) return q.id === 'snow';
    const [x, y, w, h] = sp.box;
    const [sx, sy, sw, sh] = q.spot.rect || [q.spot.circle[0] - q.spot.circle[2], q.spot.circle[1] - q.spot.circle[2], 2 * q.spot.circle[2], 2 * q.spot.circle[2]];
    const ix = Math.max(0, Math.min(x + w, sx + sw) - Math.max(x, sx));
    const iy = Math.max(0, Math.min(y + h, sy + sh) - Math.max(y, sy));
    return ix * iy >= 0.5 * w * h || ix * iy >= 0.35 * sw * sh;
  }

  return { SCENES, questionsFor, cutJobs, ringHtml, lit, W, H, K };
})();

// ---------- The scenes ----------
const ML_PICS = 2; // and the room votes on one more after them (ML_EXTRA)
const ML_EXTRA = 1;
// Where a picture lies on the table while it is shown, and where its next one is cut.
const ML_AT = { left: 274, top: 40 };

// The rules card (plan 3.2, Kit.rulesCard): three birch tags on one twine, a straw numeral
// beside each, the points on a straw sticker and the screen's one stamp.
function mlRules(points) {
  return Kit.rulesCard({
    cls: 'ml ml-rules',
    title: 'Memory Leak',
    corner: Kit.corner(ML_PICS, 0, `${ML_PICS} pictures`),
    lead: 'Each picture is gone in seconds.',
    rules: ["Study the picture while it's on the TV.", 'Then answer three questions about it.', 'Caching is cheating.'],
    stamp: 'NO PHOTOS',
    stampInk: true,
    points: [`+${points} a right answer`],
    prop: 'reel',
    seed: 500,
  });
}
// The keep: a picture still to come is cut here, out of sight, where it will lie.
const mlKeep = () => `<div class="ml-keep" style="left:${ML_AT.left}px;top:${ML_AT.top}px"></div>`;

// Loading a picture: the countdown where the picture will lie, then the picture, then the
// garbage collector. The picture's pieces are put in .ml-box when the scene is shown.
function mlLoad(o, esc) {
  return `<div class="p-scene ml ml-load" style="--candle-x:30%;--candle-y:40%">
    <p-word class="p-title" seed="41">Memory Leak</p-word>
    ${Kit.corner(o.of, o.i + 1, `Picture ${o.i + 1} of ${o.of}`)}
    <div class="ml-box" style="left:${ML_AT.left}px;top:${ML_AT.top}px">
      <div class="ml-count">
        <div class="ml-file p-paint">$ load ${esc(o.file)}</div>
        <p-word class="ml-num" paper="straw" seed="78">3</p-word>
        <div class="ml-eyes p-paint">Eyes on the TV</div>
      </div>
      <div class="ml-gc"><p-sheet class="ml-slip" tilt="-1.2" seed="611" style="opacity:0.001"><p-stamp ink tilt="-5" seed="93" style="opacity:0.001">GARBAGE COLLECTED</p-stamp><span class="ml-bytes">0 bytes reachable</span></p-sheet></div>
    </div>
    ${mlKeep()}
  </div>`;
}

// One question while the phones answer: the question on its strip, its answers on big birch
// slips two by two in the middle of the room, and under them the garbage collector's slip
// and what to do. The reveal's pieces lie in it out of sight: the answers again on slips
// down the left, the answer's straw slip, the votes, and in .ml-slot the picture and what
// lights up the answer in it.
const ML_OPT = { top: 300, h: 76, gap: 12 };
function mlAsk(o, esc) {
  const { q } = o;
  const big = q.options.map((t, k) => `<p-sheet class="ml-big" tilt="${[0.4, -0.5, 0.6, -0.3][k % 4]}" seed="${740 + k}"><span class="ml-ot">${esc(t)}</span></p-sheet>`).join('');
  const opts = q.options.map((t, k) => `<p-sheet class="ml-opt" tilt="${[-0.5, 0.4, -0.3, 0.6][k % 4]}" seed="${720 + k}" style="opacity:0.001;top:${k * (ML_OPT.h + ML_OPT.gap)}px"><span class="ml-ot">${esc(t)}</span><span class="ml-votes" style="opacity:0.001"></span></p-sheet>`).join('');
  const right = `<p-sheet class="ml-opt ml-right" paper="straw" tilt="0.8" seed="730" style="opacity:0.001;top:${q.answer * (ML_OPT.h + ML_OPT.gap)}px"><span class="ml-ot">${esc(q.options[q.answer])}</span><span class="ml-votes"></span></p-sheet>`;
  return `<div class="p-scene ml ml-ask" style="--candle-x:24%;--candle-y:44%">
    <p-word class="p-title" seed="41">Memory Leak</p-word>
    ${Kit.corner(o.of, o.i + 1, `Picture ${o.i + 1}, question ${o.j + 1} of ${o.n}`)}
    <p-sheet class="ml-q" torn tilt="-0.3" seed="${341 + o.i * 3 + o.j}"><span class="ml-qt">${esc(q.q)}</span></p-sheet>
    <div class="ml-opts" style="top:${ML_OPT.top}px">${opts}${right}</div>
    <div class="ml-wait">
      <div class="ml-grid">${big}</div>
      <div class="ml-gone">
        <p-sheet class="ml-slip" tilt="-1.2" seed="611"><p-stamp ink tilt="-5" seed="93">GARBAGE COLLECTED</p-stamp><span class="ml-bytes">0 bytes reachable</span></p-sheet>
        <div class="ml-say p-paint">The picture is gone.<br>Answer from memory, on your phone.</div>
      </div>
    </div>
    <div class="ml-said p-paint" style="opacity:0.001"></div>
    <div class="ml-who"></div>
    <div class="ml-slot">
      <div class="ml-over" style="opacity:0.001"></div>
    </div>
    ${mlKeep()}
  </div>`;
}

// An answer too long for its big slip is set smaller, 2 px at a time, down to 40 px.
function mlFitBig(root) {
  for (const slip of root.querySelectorAll('.ml-big')) {
    const words = slip.querySelector('.ml-ot');
    let px = parseFloat(getComputedStyle(slip).fontSize);
    while (words.scrollWidth > words.clientWidth + 1 && px > 40) { px -= 2; slip.style.fontSize = `${px}px`; }
  }
}

// The reveal's pieces, cut one a frame while the phones answer: the straw frame round the
// answer, a sticker on each thing counted, the slip for a question about something that
// was never there, and a token for everyone who can answer.
function mlLaterJobs(root, o, api) {
  const { q } = o;
  const over = root.querySelector('.ml-over');
  const who = root.querySelector('.ml-who');
  const put = (box, html) => { box.insertAdjacentHTML('beforeend', html); return box.lastElementChild; };
  const g = { tokens: new Map(), marks: [], ring: null, slip: null };
  root.mlReveal = g;
  const jobs = [];
  const K = ML.K;
  // Everything but the answer is toned down now, out of sight, so nothing is redrawn as it lands.
  const pic = root.querySelector('.ml-slot > .ml-pic');
  if (pic) {
    jobs.push(() => {
      const list = pic.mlSpecs || [];
      [...pic.children].forEach((el, k) => el.classList.toggle('ml-off', !!list[k] && !ML.lit(list[k], q)));
      pic.classList.add('ml-lit');
    });
  }
  if (q.spot) jobs.push(() => { g.ring = put(over, ML.ringHtml(q.spot, `ml-ring-${o.j % 2}`, 2900 + o.j)); g.ring.style.opacity = '0.001'; });
  (q.marks || []).forEach(([x, y], k) => jobs.push(() => {
    g.marks.push(put(over, `<p-sticker class="ml-mark" seed="${8640 + k}" tilt="${k % 2 ? 3 : -3}" style="opacity:0.001;left:${Math.round(x * K - 28)}px;top:${Math.round(y * K - 26)}px">${k + 1}</p-sticker>`));
  }));
  if (q.stamp) {
    jobs.push(() => {
      const [tx, ty] = q.at || [ML.W / 2, ML.H / 2];
      g.slip = put(over, `<div class="ml-trick" style="left:${Math.round(tx * K)}px;top:${Math.round(ty * K)}px"><p-sheet class="ml-slip" tilt="-2" seed="612" style="opacity:0.001"><p-stamp ink tilt="-5" seed="94" style="opacity:0.001">${api.esc(q.stamp)}</p-stamp></p-sheet></div>`).firstElementChild;
    });
  }
  o.crew.forEach((p, k) => jobs.push(() => {
    g.tokens.set(p.pid, put(who, `<p-token player="${api.esc(p.pid)}" on seed="${9300 + k * 11}" style="opacity:0.001"></p-token>`));
  }));
  return jobs;
}

// The reveal of one question, on its own scene. d: { votes, right (pids), line }.
// Returns the beats: answer() lays the straw answer and the votes, picture() lays the
// picture down again with the answer lit, who() brings who got it right.
function mlReveal(root, d) {
  const none = { answer() {}, picture() {}, who() {} };
  const g = root && root.isConnected && root.mlReveal;
  if (!g) return none;
  const here = () => root.isConnected;
  const said = root.querySelector('.ml-said');
  const slips = [...root.querySelectorAll('.ml-opt:not(.ml-right)')];
  const right = root.querySelector('.ml-right');
  const over = root.querySelector('.ml-over');
  const pic = root.querySelector('.ml-slot > .ml-pic');
  slips.forEach((s, k) => { s.querySelector('.ml-votes').textContent = String(d.votes[k]); });
  right.querySelector('.ml-votes').textContent = String(d.votes[d.answer]);
  said.textContent = d.line;
  // Who got it right: their tokens in rows under the line, as many to a row as fit.
  const T = Paper.num('--tv-token', 66);
  const step = T + 10;
  const per = Math.max(1, Math.floor((600 + 10) / step));
  const toks = d.right.map((pid) => g.tokens.get(pid)).filter(Boolean);
  toks.forEach((el, k) => {
    el.style.left = `${(k % per) * step}px`;
    el.style.top = `${Math.floor(k / per) * Paper.num('--ml-who-pitch', 116)}px`;
  });
  return {
    answer() {
      if (!here()) return;
      // the big slips and the garbage collector's go first, then the answers come down the left
      for (const el of root.querySelectorAll('.ml-wait .p-piece, .ml-wait .p-paint')) Motion.vanish(el);
      slips.forEach((el, k) => Kit.bring(el, 1 + k));
      const lead = 1 + slips.length;
      Kit.bring(right, lead, 'stick');
      for (const el of [...slips, right]) {
        const v = el.querySelector('.ml-votes');
        v.style.opacity = '';
        Motion.appear(v, lead + 2);
      }
      said.style.opacity = '';
      Motion.appear(said, lead + 4);
    },
    picture() {
      if (!here() || !pic) return;
      pic.style.opacity = '';
      Motion.drop(pic, 0, { height: 6 });
      over.style.opacity = '';
      if (g.ring) Kit.bring(g.ring, 6, 'drop', { height: 6 });
      g.marks.forEach((m, k) => Kit.bring(m, 8 + k, 'stick'));
      if (g.slip) {
        Kit.bring(g.slip, 7);
        const stamp = g.slip.querySelector('p-stamp');
        stamp.style.opacity = '';
        Motion.stamp(stamp, 10);
      }
    },
    who() { if (here()) toks.forEach((el, k) => Kit.bring(el, k, 'stick')); },
  };
}

// The memory dump: everyone's tag with how many they remembered, the best on straw, and the
// head tonttu's note. The tags hang in the order the players joined, not ranked, so nobody
// is shown at the bottom. They hang on one cord, or on two for more than eight.
function mlDump(o, api) {
  const { esc } = api;
  const half = o.shown.length > 8 ? Math.ceil(o.shown.length / 2) : o.shown.length;
  const cords = o.shown.length > 8 ? [o.shown.slice(0, half), o.shown.slice(half)] : [o.shown];
  const size = o.shown.length <= 6 ? 'large' : '';
  const tag = (h, k) => `<p-tag${size ? ` class="${size}"` : ''} player="${esc(h.pid)}"${o.leaks.includes(h) ? ' paper="straw"' : ''} seed="${8400 + k * 17}"><span class="name" data-fit="40">${esc(h.name)}</span><b class="total">${h.right} of ${h.of}</b></p-tag>`;
  let k = 0;
  const heap = cords.map((list, c) => `<p-cord dir="column" seed="${8170 + c}">${list.map((h) => tag(h, k++)).join('')}</p-cord>`).join('');
  return `<div class="p-scene ml ml-dump${cords.length > 1 ? ' two' : ''}" style="--candle-x:30%;--candle-y:40%">
    <p-word class="p-title" seed="41">Memory dump</p-word>
    ${Kit.corner(o.pics, o.pics, `After ${o.asked} questions`)}
    <div class="ml-heap">${heap}</div>
    <p-sheet class="ml-verdict" paper="spruce" tilt="0.6" seed="2230">${o.verdict.map((v) => `<p>${esc(v)}</p>`).join('')}</p-sheet>
  </div>`;
}

ROUNDS.memory = {
  id: 'memory',
  name: 'Memory Leak',
  blurb: "How much of a picture can you remember once it's gone?",
  intro: [
    "Something at Korvatunturi is eating all the memory, and IT is sure it's one of the elves.",
    'A Christmas picture flashes on the TV for a few seconds, then you answer questions about it on your phone. Whoever remembers the most is the biggest memory leak.',
  ],
  mins: 3,
  on: true,
  kind: 'round',
  async run(api) {
    const { esc } = api;
    if (!api.players().length) return;
    const POINTS = 50;
    const PICTURES = ML_PICS;
    const SHOW = [7, 6, 6]; // seconds each picture stays in memory
    const ASK = 10; // seconds for each question
    const scenes = api.shuffle(ML.SCENES).slice(0, PICTURES + ML_EXTRA).map((make) => make());
    let planned = PICTURES; // how many pictures the room plays: one more if it votes for it
    const game = { yesNo: false };
    // pid -> { name, color, marks: [] } where each question asked is 1 (right), 0 (wrong) or -1 (no answer)
    const heap = new Map();
    const track = (p) => {
      if (!heap.has(p.pid)) heap.set(p.pid, { pid: p.pid, name: p.name, color: p.color, marks: [] });
      const h = heap.get(p.pid);
      h.name = p.name;
      return h;
    };
    let asked = 0;

    // Pictures are cut one piece a frame, out of sight, while a scene waits: the first during
    // the rules card, each next one while the room answers questions about the one before.
    // The jobs go on from scene to scene; the reveal's own pieces come first.
    const cutter = (() => {
      let first = [];
      let rest = [];
      let run = 0;
      const soon = (fn) => requestAnimationFrame(() => setTimeout(fn, 0));
      return {
        soon(jobs) { first = first.concat(jobs); },
        later(jobs) { rest = rest.concat(jobs); },
        // one job a frame once this scene has arrived, while it is on the table
        on(root) {
          const me = ++run;
          if (!root) return;
          Promise.resolve(root.arrived).then((ok) => {
            if (!ok) return;
            const next = () => {
              if (me !== run || !root.isConnected) return;
              const job = first.shift() || rest.shift();
              if (!job) return;
              job();
              soon(next);
            };
            soon(next);
          });
        },
        stop() { run++; },
        finishSoon() { while (first.length) first.shift()(); },
        finish() { this.finishSoon(); while (rest.length) rest.shift()(); },
      };
    })();
    // The picture being asked about, and the next one, cut ahead in the keep.
    let pic = null;
    let next = null;
    const keep = (root) => { const k = root && root.querySelector('.ml-keep'); if (k && next) k.append(next.box); };

    next = ML.cutJobs(scenes[0]);
    cutter.later(next.jobs);
    const rules = api.show(mlRules(POINTS), { after: (root) => { root.insertAdjacentHTML('beforeend', mlKeep()); keep(root); }, skip: (root) => [...root.querySelectorAll('.ml-keep')] });
    cutter.on(rules);
    for (const p of api.players()) api.view(p, api.wait('Memory Leak', 'Read the rules on the TV.'));
    await api.hold(8000);

    for (let i = 0; i < planned; i++) {
      const scene = scenes[i];
      cutter.stop();
      pic = next;
      next = null;
      for (const p of api.players()) api.view(p, api.wait('Eyes on the TV', `Picture ${i + 1} of ${planned} is coming up on the TV, and it won't stay long.`));
      // Loading: a countdown where the picture will lie. Whatever of it isn't cut yet is cut
      // now, before anything moves.
      let num = null;
      const load = api.show(mlLoad({ i, of: planned, file: scene.file }, esc), {
        after: (root) => {
          pic.box.style.opacity = '0.001';
          root.querySelector('.ml-box').append(pic.box);
          cutter.finish();
          num = root.querySelector('.ml-num');
        },
        skip: (root) => [root.querySelector('.ml-num'), root.querySelector('.ml-pic'), root.querySelector('.ml-gc')],
        enter: (root, bare) => { if (num) Motion.drop(num, bare); },
      });
      if (load) Promise.resolve(load.arrived).then(() => { if (num && num.isConnected) num.pretrace('21'); });
      for (const n of [3, 2, 1]) {
        if (n < 3 && num && num.isConnected) {
          num.text = String(n);
          Parts.painted().then(() => { if (num.isConnected) Motion.drop(num, 0, { steps: 3, height: 6 }); });
        }
        api.sound('tick');
        await api.sleep(900);
      }

      // Loaded: the picture, for a few seconds. Its pieces drop in, the top rows first.
      const secs = SHOW[i] || 6;
      // The title and the corner make room for it, and come back once it is swept off.
      const heads = load ? [load.querySelector('.p-title'), load.querySelector('.p-corner')].filter(Boolean) : [];
      if (load && load.isConnected) {
        Motion.vanish(load.querySelector('.ml-count'));
        heads.forEach((el) => Motion.vanish(el));
        pic.box.style.opacity = '';
        const tall = ML.H * ML.K;
        for (const el of pic.box.children) Motion.drop(el, Math.round((el.offsetTop / tall) * 4), { steps: 3, height: 5 });
      }
      api.sound('go');
      api.timer(secs);
      await api.sleep(secs * 1000);
      api.timer(0);

      // Garbage collected: the picture is swept off the table, and the slip gets its stamp.
      if (load && load.isConnected) {
        Motion.sweep(pic.box, { keep: true });
        heads.forEach((el, k) => { el.style.opacity = ''; if (el.classList.contains('p-piece')) Motion.drop(el, 4 + k); else Motion.appear(el, 4 + k); });
        const slip = load.querySelector('.ml-slip');
        Kit.bring(slip, 6);
        const stamp = slip.querySelector('p-stamp');
        stamp.style.opacity = '';
        Motion.stamp(stamp, 9);
      }
      api.sound('tear');
      await api.sleep(2200);

      const qs = ML.questionsFor(scene, i === PICTURES - 1, game); // the trick may come on the 2nd picture
      for (let j = 0; j < qs.length; j++) {
        const q = qs[j];
        const crew = api.players();
        if (!crew.length) return;
        cutter.stop();
        // The next picture is cut while the room answers about this one.
        if (j === 0 && i + 1 < scenes.length) { next = ML.cutJobs(scenes[i + 1]); cutter.later(next.jobs); }
        const o = { q, i, j, n: qs.length, of: planned, crew };
        const root = api.show(mlAsk(o, esc), {
          after: (r) => {
            Kit.fitStrip(r.querySelector('.ml-q'), '.ml-qt', { lines: 1, least: 50 });
            mlFitBig(r);
            for (const el of pic.box.children) { el.style.opacity = ''; el.classList.remove('ml-off'); }
            pic.box.classList.remove('ml-lit');
            pic.box.style.opacity = '0.001';
            r.querySelector('.ml-slot').prepend(pic.box);
            keep(r);
          },
          skip: (r) => [...r.querySelectorAll('.ml-opts > .ml-opt'), r.querySelector('.ml-said'), r.querySelector('.ml-who'), r.querySelector('.ml-slot'), r.querySelector('.ml-keep')],
        });
        if (root) cutter.soon(mlLaterJobs(root, o, api));
        cutter.on(root);
        const got = await api.ask(crew, () => ({ kind: 'choice', prompt: q.q, options: q.options }), { seconds: ASK });
        cutter.stop();
        cutter.finishSoon();

        const votes = q.options.map(() => 0);
        const right = [];
        for (const [pid, a] of got) {
          if (Number.isInteger(a) && a >= 0 && a < votes.length) votes[a]++;
          if (a === q.answer) {
            right.push(pid);
            api.score(pid, POINTS);
          }
        }
        for (const p of crew) track(p).marks[asked] = !got.has(p.pid) ? -1 : got.get(p.pid) === q.answer ? 1 : 0;
        asked++;

        const answer = q.options[q.answer];
        const said = got.size;
        const line = !said ? 'Nobody answered.'
          : right.length === said ? (said === 1 ? 'The only one who answered got it right.' : `All ${said} got it right.`)
            : !right.length ? 'Nobody got it right.'
              : `${right.length} of ${said} got it right.`;
        await Parts.painted();   // the reveal's pieces are cut while nothing moves
        const shown = mlReveal(root, { votes, answer: q.answer, right, line });
        shown.answer();
        api.sound(!said ? 'slide' : right.length * 2 >= said ? 'bell' : right.length ? 'pop' : 'sad');
        setTimeout(() => shown.who(), 500);
        setTimeout(() => shown.picture(), 700);
        // "A star" reads as "a star" in a sentence; "JOY" and "3:00" stay as they are.
        // "Nothing" stays a quoted label, because "You said nothing" reads as no answer.
        const inText = (s) => (s === 'Nothing' ? '"Nothing"' : /^[A-Z](?:[a-z]|\s)/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);
        for (const p of crew) {
          const a = got.get(p.pid);
          api.view(p, a === undefined ? api.wait('Too slow', `The answer was ${inText(answer)}.`)
            : a === q.answer ? api.wait(`+${POINTS}`, `Right, the answer was ${inText(answer)}.`)
              : api.wait('Not quite', `The answer was ${inText(answer)}. You said ${inText(q.options[a])}.`, 'loss'));
        }
        await api.sleep(4000);
      }
      // After the planned pictures, one more is the room's to ask for.
      if (i === planned - 1 && planned < scenes.length && await api.extra({ title: 'One more picture?', line: `Memory Leak, after ${planned} pictures.` })) planned++;
    }
    cutter.stop();

    // The memory dump: what each elf still holds after the garbage collector.
    for (const p of api.players()) track(p); // anyone who came in at the very end is listed too
    const list = [...heap.values()].map((h) => ({
      ...h,
      right: h.marks.filter((m) => m === 1).length,
      of: h.marks.filter((m) => m !== undefined).length,
    })).sort((a, b) => b.right - a.right || a.name.localeCompare(b.name, 'fi'));
    if (!list.length) return;
    const top = list[0].right;
    const leaks = top > 0 ? list.filter((h) => h.right === top) : [];
    for (const h of leaks) api.award?.('Biggest memory leak', h.pid, `${top} ${top === 1 ? 'answer' : 'answers'} right`);
    // "7 of 9", or "7 each" when they were not all asked as many.
    const outOf = (hs, n) => (hs.every((h) => h.of === hs[0].of) ? `${n} of ${hs[0].of}` : `${n} each`);
    const verdict = [];
    if (!leaks.length) verdict.push('Nobody got a single one right.');
    else if (leaks.length > 3) verdict.push(`${leaks.length} elves remembered the most, ${outOf(leaks, top)}.`);
    else verdict.push(`${api.andList(leaks.map((h) => h.name))} remembered the most, ${outOf(leaks, top)}.`);
    const shown = [...heap.keys()].map((pid) => list.find((h) => h.pid === pid));
    api.show(mlDump({ shown, leaks, verdict, asked, pics: planned }, api));
    api.sound('win');
    for (const h of list) {
      const p = api.get(h.pid);
      if (!p) continue;
      api.view(p, leaks.includes(h)
        ? api.wait('Biggest memory leak!', `You remembered ${h.right} of ${h.of}, for ${h.right * POINTS} points.`, 'win')
        : api.wait(`${h.right} of ${h.of} right`, h.right ? `You got ${h.right * POINTS} points. Look at the TV.` : 'Look at the TV.', h.right ? 'win' : 'loss'));
    }
    await api.sleep(Math.min(12000, 7000 + list.length * 300));
  },
};
