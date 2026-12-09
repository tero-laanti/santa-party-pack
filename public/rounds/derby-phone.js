// Reindeer Derby: the paper cut-outs of the round, and the two phone views.
//
// 1. DyCut and <dy-cut>: the round's own cut-outs, cut the way paper/shapes.js cuts its
//    shapes. The library's reindeer, carrot, note, spruce, reel and laptop carry red, straw,
//    spruce or night where plan 2.2 keeps those papers for other things, so the round cuts
//    its own (named in the round's report for the wave review):
//      deer       a reindeer running to the right, birch, with a kraft-brown nose (no red)
//      reindeer   the library's standing reindeer with a kraft-brown nose: a category
//      carrot     cut from straw, with its leaves in dark straw (no spruce)
//      dot        a straw dot: a right pick
//      torn       a torn-off corner of birch: a wrong pick
//      laptop     birch, its screen a hole the table shows through (no night paper)
//      note       the library's musical note in birch, not straw
//      tree       a birch spruce on a kraft-brown trunk
//      reel       a birch film reel with a kraft-brown strip of film
//      keyboard   the library's keyboard, copied, as phone.html has no shapes.js
//      snowflake  the library's snowflake, copied, in birch
//    The seven categories are laptop, note, tree, reel, keyboard, snowflake and reindeer.
//    DyCut.icon(name, size, seed) gives the markup of one.
//    The TV loads this file too (derby.js), for the cut-outs.
// 2. The phone views, each a paper screen built from the frame's helpers (phone.js):
//    'carrots': each tap on a rider puts one carrot on them, five in all. The carrots move
//      from the row at the top onto the rider's tag. Every change goes to the TV at once, so
//      the tote board moves as people tap. The straw strip locks the bets; out of time, the
//      carrots already down are sent anyway.
//    'quiz': a rider's question with three birch tags. One tap sends it, with the time it
//      took from the question appearing (faster answers break ties).
// Every class of its own starts with dy-. The look is derby.css.
'use strict';

const DyCut = (() => {
  if (typeof Paper === 'undefined') return null;
  const { RNG, hash } = Paper;
  const circle = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
  const oval = (x, y, rx, ry) => `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`;
  // A path of straight cuts (M, L and Z only), turned to face the other way in a box w wide.
  const flip = (d, w) => d.replace(/(-?\d*\.?\d+) (-?\d*\.?\d+)/g, (m, x, y) => `${+(w - Number(x)).toFixed(1)} ${y}`);
  // A paper is a name of paper.js, or @token for a colour of tokens.css, read when it is cut.
  const colour = (p) => (p[0] === '@' ? Paper.token(`--${p.slice(1)}`) : p);
  // The library's keyboard and snowflake, copied: phone.html has no shapes.js.
  const rays = (x, y, r, n, from = 0) => { let d = ''; for (let i = 0; i < n; i++) { const a = from + i * Math.PI / n; d += `M${(x - Math.cos(a) * r).toFixed(1)} ${(y - Math.sin(a) * r).toFixed(1)}L${(x + Math.cos(a) * r).toFixed(1)} ${(y + Math.sin(a) * r).toFixed(1)}`; } return d; };
  const keys = () => { let d = ''; for (const [y, xs] of [[37, [9, 20, 31, 42, 53, 64, 75, 86]], [48, [12, 23, 34, 45, 56, 67, 78]], [59, [9, 20, 75, 86]]]) for (const x of xs) d += `M${x} ${y}h8v8h-8Z`; return d + 'M31 59h41v8h-41Z'; };
  const flake = () => { let d = rays(50, 50, 46, 3, Math.PI / 2); for (let i = 0; i < 6; i++) { const a = Math.PI / 2 + i * Math.PI / 3, c = Math.cos(a), s = Math.sin(a), bx = 50 + c * 30, by = 50 + s * 30; for (const t of [-1, 1]) { const b = a + t * Math.PI / 3.2; d += `M${bx.toFixed(1)} ${by.toFixed(1)}L${(bx + Math.cos(b) * 13).toFixed(1)} ${(by + Math.sin(b) * 13).toFixed(1)}`; } } return d; };

  // The library's running reindeer faces left: the derby runs to the right.
  const RUN = 'M42 44L90 38L103 43L110 34L112 45L106 54L102 60L118 78L113 83L94 66L86 64L98 86L92 89L76 66L58 66L40 86L34 82L48 62L42 60L20 80L15 75L34 54L30 46L24 44L13 40L10 34L18 27L26 23L35 28Z';
  const ANTLERS = 'M25 23L21 10L14 3M21 10L27 2M30 24L35 10L43 4M35 10L31 1';
  const LIB = {
    deer: { w: 124, h: 92, parts: [
      ['birch', flip(RUN, 124)],
      ['birch', flip(ANTLERS, 124), { s: 4, cap: 'round' }],
      ['@twine-dark', circle(112.5, 36, 3.8), { lift: 0.9 }],
      ['@ink', circle(102, 31.5, 1.7), { lift: 0.4 }],
    ] },
    reindeer: { w: 110, h: 100, parts: [
      ['birch', 'M36 50L84 46L96 50L100 44L103 52L99 62L95 68L93 97L87 97L85 74L78 72L76 97L70 97L69 72L52 72L50 97L44 97L44 74L38 70L36 97L30 97L30 64L26 54L20 52L10 48L7 42L15 35L23 31L31 35Z'],
      ['birch', 'M22 31L18 17L11 9M18 17L24 6M27 32L31 17L39 9M31 17L27 5', { s: 4, cap: 'round' }],
      ['@twine-dark', circle(8.5, 44, 3.8), { lift: 0.9 }],
    ] },
    carrot: { w: 70, h: 110, parts: [
      ['@straw-dark', 'M35 34L22 6L32 16L35 2L39 16L49 6L37 34Z'],
      ['straw', 'M14 36C14 26 56 26 56 36L39 103C37 108 33 108 31 103Z', { lift: 1.8 }],
      ['@straw-dark', 'M22 50L33 52M27 67L37 69M31 84L37 85', { s: 2.6, cap: 'round', lift: 0.4 }],
    ] },
    dot: { w: 40, h: 40, parts: [['straw', circle(20, 20, 16)]] },
    torn: { w: 44, h: 44, parts: [['birch', 'M3 3L41 4L38 9L39 13L33 16L32 22L26 24L24 30L18 31L16 37L10 38L8 42L4 41Z']] },
    laptop: { w: 104, h: 80, parts: [
      ['birch', 'M17 6L87 5L88 58L16 59ZM24 13L80 12L81 51L23 52Z', { eo: true }],
      ['birch', 'M6 60L98 59L102 73L2 74Z', { lift: 1.6 }],
    ] },
    note: { w: 96, h: 100, parts: [
      ['birch', `M34 18L84 8L84 22L40 31L40 80L34 80ZM78 14L84 14L84 70L78 70Z${oval(27, 80, 13, 10)}${oval(71, 70, 13, 10)}`],
    ] },
    tree: { w: 100, h: 104, parts: [
      ['@twine-dark', 'M43 88L57 88L58 102L42 102Z'],
      ['birch', 'M50 3L68 33L60 32L79 61L69 60L92 92L8 92L31 60L21 61L40 32L32 33Z'],
    ] },
    keyboard: { w: 104, h: 104, parts: [['birch', `M3 31L101 29L101 75L3 76Z${keys()}`, { eo: true }]] },
    snowflake: { w: 100, h: 100, parts: [['birch', flake(), { s: 6.5 }]] },
    reel: { w: 110, h: 104, parts: [
      ['@twine-dark', 'M70 80L104 86L102 100L60 94Z'],
      ['birch', `${circle(50, 50, 44)}${circle(50, 50, 6)}${circle(50, 24, 10)}${circle(74.7, 42, 10)}${circle(65.3, 71, 10)}${circle(34.7, 71, 10)}${circle(25.3, 42, 10)}`, { eo: true, lift: 2 }],
    ] },
  };
  function draw(g, part) {
    const [, d, o = {}] = part;
    const path = new Path2D(d);
    if (o.s) {
      g.lineWidth = o.s; g.lineCap = o.cap || 'butt'; g.lineJoin = 'round';
      g.stroke(path);
    } else g.fill(path, o.eo ? 'evenodd' : 'nonzero');
  }
  const traced = new Map();
  function outline(name, part, i, k) {
    const sh = LIB[name];
    const key = `${name}|${i}|${k.toFixed(3)}`;
    let polys = traced.get(key);
    if (polys) return polys;
    polys = Paper.trace((g) => { g.scale(k, k); draw(g, part); }, sh.w * k, sh.h * k, { scale: k < 0.8 ? 4 : 2, eps: k < 0.8 ? 0.55 : 1.05 });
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
    const edge = Math.min(Paper.env.edge, Math.max(0.35, k) * Paper.env.edge);
    const jit = Math.min(0.6, 0.6 * k);
    const out = [];
    sh.parts.forEach((part, i) => {
      const polys = outline(name, part, i, k).map((p) => p.map((q) => [q[0] + R.sym(jit), q[1] + R.sym(jit)]));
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

  // <dy-cut name size seed tilt> One cut-out of this round. size: its width in px (or a width
  // from CSS), and its height follows.
  if (typeof Parts !== 'undefined' && !customElements.get('dy-cut')) {
    customElements.define('dy-cut', class extends Parts.Piece {
      static get observedAttributes() { return ['name']; }
      attributeChangedCallback() { if (this._built) { this.frame(); Parts.request(this); } }
      build() { this.tiltFrom(1.2); this.frame(); }
      frame() {
        const sh = LIB[this.getAttribute('name')];
        if (this.hasAttribute('size')) this.style.width = `${Number(this.getAttribute('size')) || 100}px`;
        if (sh) this.style.aspectRatio = `${sh.w} / ${sh.h}`;
      }
      paint() {
        const name = this.getAttribute('name');
        if (!LIB[name]) return;
        this.put(Paper.paintPiece(layers(name, { width: this._w, seed: this._seed + 6100 }), this.light()));
      }
    });
  }

  // The markup of a cut-out: cls, classes of the round's own; size, its width in px.
  function icon(name, size, seed, cls = '') {
    return `<dy-cut${cls ? ` class="${cls}"` : ''} name="${name}" size="${Math.round(size)}" seed="${seed}" aria-hidden="true"></dy-cut>`;
  }
  const ratio = (name) => (LIB[name] ? LIB[name].h / LIB[name].w : 1);
  return { LIB, layers, icon, ratio };
})();

// The phone's own cut-out from markup, such as a category's picture.
function dyPhonePiece(html) {
  const box = document.createElement('div');
  box.innerHTML = html;
  return box.firstElementChild;
}

// The TV has VIEWS too, and never shows these.
if (typeof VIEWS !== 'undefined') {
  // A category's picture and its name, painted on the table.
  const dyCategory = (view, cls) => {
    const line = el('p', { class: `ph-text dy-cat ${cls || ''}`.trim() });
    if (view.shape && DyCut) line.append(dyPhonePiece(DyCut.icon(view.shape, 30, 77, 'dy-cat-icon')));
    line.append(paint('span', '', String(view.cat || '')));
    return line;
  };

  VIEWS.carrots = (view) => {
    const max = view.max || 5;
    const riders = Array.isArray(view.riders) ? view.riders : [];
    const n = riders.length;
    const sum = (list) => list.reduce((a, b) => a + b, 0);
    const valid = (list) => Array.isArray(list) && list.length === n
      && list.every((c) => Number.isInteger(c) && c >= 0) && sum(list) <= max;
    const saved = drafts.get(view.id);
    const bets = valid(saved) ? saved.slice() : new Array(n).fill(0);
    let locked = false;
    let retry = null;
    // The riders' hats, cut as each answered in the lobby, as the TV has them. (The frame's
    // knowPlayers leaves out the answers, so every hat would be a plain one.)
    if (paper) {
      const me = Paper.players.get('me');
      Paper.setPlayers([...(me ? [me] : []), ...riders.filter((r) => r.pid).map((r) => ({ pid: r.pid, name: r.name, color: r.color, letters: r.initial, answers: r.answers ?? null }))]);
    }
    const badge = clockBadge(view);
    const status = statusLine(366);
    const say = (text, calm) => status.say(text, calm);
    // The carrots still in hand, in a row, and how many that is.
    const hand = Array.from({ length: max }, (_, k) => el('dy-cut', { class: 'dy-hand', name: 'carrot', seed: String(500 + k), tilt: String(-12 + k * 6) }));
    const left = el('span', { class: 'dy-left p-paint' });
    const reset = key('Reset', { seed: 362, tilt: 0.8, onclick: () => {
      if (locked || !sum(bets)) return;
      bets.fill(0);
      changed();
    } });
    const lock = mainKey('Lock bets', { seed: 368, onclick: () => submit(false) });
    // A tag for each rider: their hat, their name and their reindeer, and the carrots on them.
    const picks = riders.map((r, i) => {
      const mine = Array.from({ length: max }, (_, k) => el('dy-cut', { class: 'dy-on-tag', name: 'carrot', seed: String(520 + i * 10 + k), tilt: String(((k * 7) % 5) * 4 - 8) }));
      const b = key([
        r.pid ? el('p-hat', { class: 'dy-pick-hat', player: r.pid }) : null,
        el('span', { class: 'dy-who' },
          el('span', { class: 'dy-name', 'data-fit': '16', text: r.name }),
          el('span', { class: 'dy-steed' }, el('span', { text: `on ${r.deer}` }), el('span', { class: 'dy-mine', 'aria-hidden': 'true' }, ...mine))),
      ].filter(Boolean), { cls: 'option dy-pick', seed: 390 + i, tilt: [-0.6, 0.5, -0.3, 0.7, -0.5][i % 5], onclick: () => add(i) });
      b.mine = mine;
      return b;
    });
    const shown = { hand: max, mine: bets.slice() };
    const paintIt = (drop) => {
      const used = sum(bets);
      left.textContent = `${max - used} left`;
      hand.forEach((c, k) => {
        const on = k < max - used;
        c.classList.toggle('dy-gone', !on);
      });
      picks.forEach((b, i) => {
        b.mine.forEach((c, k) => c.classList.toggle('dy-gone', k >= bets[i]));
        b.setAttribute('aria-label', `${riders[i].name} on ${riders[i].deer}${bets[i] ? `, ${bets[i]} ${bets[i] === 1 ? 'carrot' : 'carrots'}` : ''}`);
        // the carrot put down last drops onto the tag
        if (drop && bets[i] > shown.mine[i] && paper && moving()) Motion.drop(b.mine[bets[i] - 1], 0, { steps: 3, height: 5, turn: 4 });
        setOff(b, locked, false);
      });
      shown.mine = bets.slice();
      setOff(reset, locked || !used);
      setOff(lock, locked, false);
      if (!locked) setLabel(lock, used ? `Lock ${used} ${used === 1 ? 'carrot' : 'carrots'}` : 'No bet this heat');
    };
    const changed = () => {
      drafts.set(view.id, bets.slice());
      live(view.id, { bets: bets.slice() });
      say('');
      paintIt(true);
    };
    const add = (i) => {
      if (locked) return;
      if (sum(bets) >= max) { say(`All ${max} carrots are down. Reset to move them.`); return; }
      bets[i]++;
      if (navigator.vibrate) navigator.vibrate(15);
      changed();
    };
    // quiet: time is up. Carrots already down are sent; with none down there is nothing to send.
    const submit = (quiet) => {
      if (locked || (quiet && !sum(bets))) return;
      locked = true;
      paintIt(false);
      setLabel(lock, 'Sending…');
      live(view.id, { bets: bets.slice() });
      answer(view.id, { bets: bets.slice() });
      lastSent = { label: 'Your bet', text: riders.map((r, i) => (bets[i] ? `${bets[i]} on ${r.deer}` : '')).filter(Boolean).join(', ') || 'No bet' };
      clearTimeout(retry);
      retry = setTimeout(() => {
        if (shownId !== view.id || !lock.isConnected) return;
        locked = false;
        paintIt(false);
        setLabel(lock, 'Lock again');
      }, 4000);
    };
    // The TV sent the view again (a reconnect): it may have missed a tap, so tell it again.
    onUpdate = () => { if (!locked) live(view.id, { bets: bets.slice() }); };
    const list = el('div', { class: 'ph-options dy-picks' }, ...picks);
    const rolled = view.jackpot ? `${view.jackpot} ${view.jackpot === 1 ? 'carrot' : 'carrots'} rolled over into this pot.` : '';
    paperScreen(el('div', { class: 'ph-screen dy-bet' },
      el('div', { class: 'ph-meta' }, paint('span', '', `Heat ${view.heat} of ${view.heats}`), badge),
      el('p-sheet', { class: 'ph-question long', torn: true, tilt: '-0.5', seed: '361' }, String(view.prompt || '')),
      dyCategory(view),
      rolled ? paint('p', 'ph-text ph-soft dy-rolled', rolled) : null,
      el('div', { class: 'dy-hand-row' }, el('span', { class: 'dy-hand-box', 'aria-hidden': 'true' }, ...hand), left, reset),
      list,
      status,
      el('div', { class: 'ph-grow' }),
      lock), { after: (root) => fitOptions(root, list, { options: riders.map((r) => `${r.name} on ${r.deer}`) }), dock: true });
    paintIt(false);
    if (sum(bets)) live(view.id, { bets: bets.slice() }); // back after a reload: the TV hears the bets again
    countdown(view, tickBadge(badge), () => submit(true));
  };

  VIEWS.quiz = (view) => {
    const shown = performance.now();
    const badge = clockBadge(view);
    const status = statusLine(386);
    let retry = null;
    const options = Array.isArray(view.options) ? view.options : [];
    const lockAll = (on, which) => buttons.forEach((b, i) => {
      setOff(b, on, false);
      const want = i === which ? 'straw' : 'birch';
      if ((b.face.getAttribute('paper') || 'birch') !== want) b.face.setAttribute('paper', want);
    });
    const buttons = options.map((text, index) => key([el('span', { class: 'label', text: String(text) })], {
      cls: 'option', seed: 390 + index, tilt: [-0.6, 0.5, -0.3][index % 3],
      onclick: (e) => {
        const ms = Math.max(0, Math.round(touchTime(e) - shown));
        // Show at once that the answer is on its way, and let it be tapped again if it gets lost.
        lockAll(true, index);
        status.say('Sending…', true);
        answer(view.id, { pick: index, ms });
        lastSent = { label: 'Your answer', text: String(text) };
        clearTimeout(retry);
        retry = setTimeout(() => {
          if (shownId !== view.id) return;
          lockAll(false, -1);
          status.say("That didn't reach the TV. Tap again.");
          outbox = null;
          if (ws) ws.close();
        }, 3000);
      },
    }));
    const list = el('div', { class: 'ph-options' }, ...buttons);
    const prompt = String(view.prompt || '');
    paperScreen(el('div', { class: 'ph-screen ph-choose dy-quiz' },
      el('div', { class: 'ph-meta' }, paint('span', '', `${view.deer}, leg ${view.leg} of ${view.legs}`), badge),
      el('p-sheet', { class: `ph-question${prompt.length > 70 ? ' longer' : prompt.length > 44 ? ' long' : ''}`, torn: true, tilt: '-0.5', seed: '381' }, prompt),
      list,
      status), { after: (root) => fitOptions(root, list, view), dock: true });
    countdown(view, tickBadge(badge), null);
  };
}
