// Korvatunturi's Casino: the round's own paper shapes, and the phone view (kind 'bet').
//
// The shapes (CsShapes, and the piece <cs-shape name size paper>) are the ones the casino
// needs that paper/shapes.js lacks or cuts in a colour this round can't use: red is for
// losses here, and straw for wins and points. The TV loads this file too (casino.js), so
// both cut the same bars.
//   star, bauble, stocking, sack, sleigh   the five error bars, narrowest first, cut from
//                birch with snow and ink details (the library's are straw and lingonberry)
//   chip         a casino chip: a birch disc with notches round its rim and a ring printed
//                in ink. A bet on the phone is a chip, straw once it is picked
//   calendar, tally, ruler   what a question asks for: a year, a count, a length in metres
//   arrow-r, arrow-l         a range that lies wholly off the TV's chart, pointing to it
//   rosette      the award for a win: a straw disc with straw tails (as Rooftop Run's)
//
// The phone view (kind 'bet') has three steps, each a paper screen:
//   1. The question on a torn strip, the guess printed on a birch sheet, and a keypad of
//      birch keys. Next is the straw key on the keypad, as = is on a calculator, so the
//      whole step fits on a small phone.
//   2. The five bars as birch tags, each with its shape, what it pays and the range it makes
//      around the guess. A tap picks one, and it turns straw.
//   3. The bet: six paper chips, the one picked straw, what it wins or loses, and Send.
// Three tags at the top of steps 2 and 3 show what is picked so far and go back to change it.
// The answer is { guess, bar, bet } as before. Out of time, a typed guess is sent with a
// middle bar and no bet, never a bet the player did not choose. (The view is inside a
// function, so no names clash with phone.js.)
'use strict';

const CsShapes = (() => {
  if (typeof Paper === 'undefined') return null;
  // ink and twine are no papers: their colours are read when a shape is cut, once the tokens are in
  const INK = 'ink';
  const TWINE = 'twine';
  const colour = (paper) => (paper === INK ? Paper.token('--ink') : paper === TWINE ? Paper.token('--twine-dark') : paper);
  const circle = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
  const star = (x, y, r1, r2, n) => { let d = ''; for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / n; const r = i % 2 ? r2 : r1; d += `${i ? 'L' : 'M'}${(x + Math.cos(a) * r).toFixed(1)} ${(y + Math.sin(a) * r).toFixed(1)}`; } return `${d}Z`; };
  // the notches round a chip's rim are holes: the table shows through them
  const notches = (x, y, r, n, w, h) => {
    let d = '';
    for (let i = 0; i < n; i++) {
      const a = (i + 0.5) * 2 * Math.PI / n;
      const c = Math.cos(a);
      const s = Math.sin(a);
      const pt = (u, v) => `${(x + c * (r + v) - s * u).toFixed(1)} ${(y + s * (r + v) + c * u).toFixed(1)}`;
      d += `M${pt(-w / 2, -h)}L${pt(w / 2, -h)}L${pt(w / 2, 0)}L${pt(-w / 2, 0)}Z`;
    }
    return d;
  };
  const marks = () => { let d = ''; for (let i = 1; i < 10; i++) d += `M${i * 10 - 1} 36h2v${i % 2 ? 9 : 15}h-2Z`; return d; };
  const days = () => { let d = ''; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) d += `M${17 + c * 15} ${46 + r * 15}h9v8h-9Z`; return d; };

  // name: { w, h, parts, main } as in paper/shapes.js: [paper, path, options], bottom first.
  // main: the part another paper replaces (<cs-shape paper="straw">), the biggest one.
  const LIB = {
    star: { w: 100, h: 96, main: 0, parts: [
      ['birch', star(50, 52, 47, 19, 5)],
      ['snow', star(50, 52, 15, 6.5, 5), { lift: 0.8 }],
    ] },
    bauble: { w: 90, h: 106, main: 1, parts: [
      [TWINE, 'M45 13a6 6 0 1 0 0.1 0', { s: 2.6, lift: 0.8 }],
      ['birch', circle(45, 64, 36)],
      [INK, 'M11 59L79 58L79 66L11 67Z', { lift: 0.5 }],
      ['birch', 'M37 21L53 21L54 31L36 31Z', { lift: 1.3 }],
    ] },
    stocking: { w: 100, h: 104, main: 0, parts: [
      ['birch', 'M34 10L64 10L65 54L88 70C97 77 95 91 84 93L58 96C44 96 34 86 34 72Z'],
      [INK, 'M34 42L65 41L65 48L34 49Z', { lift: 0.5 }],
      ['snow', 'M30 5L68 4L69 22L29 23Z', { lift: 1.2 }],
    ] },
    sack: { w: 100, h: 104, main: 0, parts: [
      ['birch', 'M30 30C10 50 7 94 28 99L72 99C93 94 90 50 70 30Z'],
      ['birch', 'M31 31L24 10L39 17L50 7L61 17L76 10L69 31Z', { lift: 1.4 }],
      [TWINE, 'M27 30L73 29', { s: 6, cap: 'round', lift: 1 }],
    ] },
    sleigh: { w: 110, h: 84, main: 1, parts: [
      ['snow', 'M100 74L18 74C6 74 3 62 12 59M32 58L32 74M82 58L82 74', { s: 4.5, cap: 'round' }],
      ['birch', 'M10 40C8 20 20 10 32 10L34 19C26 21 23 30 26 38L78 38L84 18L100 16L96 58L24 58C14 58 10 50 10 40Z', { lift: 2 }],
      [INK, 'M27 44L95 42L95 48L27 50Z', { lift: 0.5 }],
    ] },
    chip: { w: 100, h: 100, main: 0, parts: [
      ['birch', `${circle(50, 50, 47)}${notches(50, 50, 47, 8, 11, 9)}`, { eo: true }],
      [INK, circle(50, 50, 33), { s: 2.6, lift: 0.4 }],
    ] },
    calendar: { w: 90, h: 100, main: 0, parts: [
      ['birch', `M9 14L81 13L82 95L8 96Z${days()}`, { eo: true }],
      ['birch', 'M8 13L82 12L82 33L8 34Z', { lift: 1 }],
      [INK, 'M28 4L28 21M62 4L62 21', { s: 5, cap: 'round', lift: 1.2 }],
    ] },
    tally: { w: 100, h: 80, main: 0, parts: [
      ['birch', 'M18 10L20 70M36 9L38 70M54 10L55 71M72 9L74 70', { s: 6, cap: 'round' }],
      ['birch', 'M6 58L90 20', { s: 6, cap: 'round', lift: 1.2 }],
    ] },
    ruler: { w: 104, h: 104, main: 0, parts: [['birch', `M2 34L100 32L101 68L3 70Z${marks()}`, { eo: true }]] },
    'arrow-r': { w: 100, h: 60, main: 0, parts: [['birch', 'M3 20L58 19L57 3L97 30L57 57L58 41L3 40Z']] },
    'arrow-l': { w: 100, h: 60, main: 0, parts: [['birch', 'M97 20L42 19L43 3L3 30L43 57L42 41L97 40Z']] },
    rosette: { w: 100, h: 124, main: 1, parts: [
      ['straw', 'M34 66L20 120L35 110L44 121L52 70ZM66 66L82 119L67 110L58 121L48 70Z'],
      ['straw', star(50, 44, 42, 34, 14), { lift: 1.8 }],
      ['birch', circle(50, 44, 19), { lift: 1 }],
    ] },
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
  // The layers of a shape W px wide, for Paper.paintPiece. paper: another paper for its main part.
  function layers(name, W, seed, paper) {
    const sh = get(name);
    if (!sh) return [];
    const R = Paper.RNG(seed);
    const k = W / sh.w;
    const edge = Math.min(Paper.env.edge, Math.max(0.35, k) * Paper.env.edge);
    const jit = Math.min(0.6, 0.6 * k);
    const out = [];
    sh.parts.forEach((part, i) => {
      const o = part[2] || {};
      const cut = outline(name, sh, i, k).map((p) => p.map((q) => [q[0] + R.sym(jit), q[1] + R.sym(jit)]));
      if (!cut.length) return;
      const first = out.length === 0;
      out.push({
        polys: cut, paper: colour(paper && i === sh.main ? paper : part[0]),
        lift: (o.lift ?? (first ? 2 : 1.3)) * Math.max(0.5, Math.min(1.3, k)), ao: first ? 0.13 : 0.08, aoBlur: first ? 6 * Math.min(1, k) : 3,
        seed: seed + i * 13, wave: 0.05, edge,
      });
    });
    return out;
  }
  // Traces the shapes it is given at these widths now, while nothing waits for them.
  function warm(list) { for (const [name, W] of list) { const sh = get(name); if (sh) sh.parts.forEach((_, i) => outline(name, sh, i, W / sh.w)); } }
  return { LIB, get, layers, warm };
})();

// <cs-shape name size paper> One of the shapes above, cut from paper. size: its width in px (or
// set width in CSS), and its height follows. paper: another paper for its main part, such as
// straw for the chip that is picked.
if (CsShapes && typeof Parts !== 'undefined' && typeof customElements !== 'undefined' && !customElements.get('cs-shape')) {
  customElements.define('cs-shape', class extends Parts.Piece {
    static get observedAttributes() { return ['paper']; }
    attributeChangedCallback() { if (this._built) Parts.request(this); }
    build() {
      if (!this.hasAttribute('role')) this.setAttribute('role', 'img');
      this.tiltFrom(this.hasAttribute('tilt') ? 1 : 1.2);
      const sh = CsShapes.get(this.getAttribute('name'));
      if (this.hasAttribute('size')) this.style.width = `${Number(this.getAttribute('size')) || 100}px`;
      if (sh) this.style.aspectRatio = `${sh.w} / ${sh.h}`;
    }
    paint() {
      const made = CsShapes.layers(this.getAttribute('name'), this._w, this._seed + 6100, this.getAttribute('paper'));
      if (made.length) this.put(Paper.paintPiece(made, this.light()));
    }
  });
}

(() => {
  const SP = ' '; // a narrow space between thousands, as on the TV
  const MINUS = '−';
  const group = (n) => (n < 0 ? MINUS : '') + String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, SP);
  const UNITS = [[1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million'], [1e3, 'thousand']];

  // 187888 → "about 188 thousand", 2400000 → "2.4 million".
  function words(n) {
    for (let i = 0; i < UNITS.length; i++) {
      const [u, w] = UNITS[i];
      if (n < u) continue;
      const v = n / u;
      const r = v < 10 ? Math.round(v * 10) / 10 : Math.round(v);
      if (r >= 1000 && i > 0) return `about 1 ${UNITS[i - 1][1]}`;
      return `${r === v ? '' : 'about '}${r} ${w}`;
    }
    return '';
  }
  // Range ends on a narrow screen: exact up to 99 999 999, then "1.05 billion".
  function brief(n) {
    if (n < 1e8) return group(n);
    for (const [u, w] of UNITS) if (n >= u) return `${+(n / u).toPrecision(3)} ${w}`;
    return group(n);
  }

  // The same range the TV works out (casino.js), so what the phone shows is what counts.
  function range(view, guess, b) {
    if (view.mode === 'year') return [guess - b.years, guess + b.years];
    return [Math.ceil((guess * b.lo[0]) / b.lo[1]), Math.floor((guess * b.hi[0]) / b.hi[1])];
  }

  VIEWS.bet = (view) => {
    const year = view.mode === 'year';
    const bars = Array.isArray(view.bars) ? view.bars : [];
    const chips = Array.isArray(view.chips) ? view.chips : [0, 10, 25, 50, 75, 100];
    const spirit = Number(view.spirit) || 0;
    const maxLen = String(view.max).length;
    const show = (n) => (year ? (n < 0 ? MINUS + Math.abs(n) : String(n)) : group(n));

    // What is half done survives a reload: the digits, the bar, the bet and the step.
    const saved = drafts.get(view.id) || {};
    let digits = typeof saved.d === 'string' ? saved.d.replace(/\D/g, '').replace(/^0+/, '').slice(0, maxLen) : '';
    let bar = Number.isInteger(saved.b) && saved.b >= 0 && saved.b < bars.length ? saved.b : null;
    let pct = chips.includes(saved.p) ? saved.p : null;
    let step = [1, 2, 3].includes(saved.s) ? saved.s : 1;
    const keep = () => drafts.set(view.id, { d: digits, b: bar, p: pct, s: step });
    const guess = () => Number(digits || 0);
    const valid = () => digits !== '' && guess() >= view.min && guess() <= view.max;
    if (step > 1 && !valid()) step = 1;
    if (step > 2 && bar === null) step = 2;

    // Kept from step to step, so the clock goes on ticking and the send key keeps its state.
    const badge = clockBadge(view);
    const meta = el('div', { class: 'ph-meta' }, paint('span', '', `Question ${view.n} of ${view.of}`), badge);
    const status = statusLine(640);
    const send = mainKey('Send', { seed: 641, onclick: () => submit(false) });
    const amount = (p) => Math.round((spirit * p) / 100);
    const tooBig = () => (year ? `A year up to ${view.max}, please.` : "That's more than the keypad holds.");
    const say = (text) => status.say(text);
    const sent = () => send.disabled && send.querySelector('.ph-lab') && send.querySelector('.ph-lab').textContent === 'Sending…';

    // ---- Step 1: the guess, printed on a birch sheet ----
    const num = el('span', { class: 'cs-num' });
    const sub = el('span', { class: 'cs-unit' });
    const disp = el('p-sheet', { class: 'cs-disp', seed: '642', tilt: '0.4', 'aria-live': 'polite' }, num, sub);
    const paintGuess = () => {
      const about = !year && guess() >= 1000 ? words(guess()) : '';
      num.textContent = digits ? show(guess()) : year ? 'Type a year' : 'Type a number';
      num.classList.toggle('empty', !digits);
      num.classList.toggle('long', digits.length > 9);
      sub.textContent = [about, view.unit || ''].filter(Boolean).join(' ');
      sub.hidden = !sub.textContent;
    };
    const press = (k) => {
      say('');
      if (k === 'del') digits = digits.slice(0, -1);
      else if (k === 'clr') digits = '';
      else if (k === 'k' || k === 'm') {
        const more = (digits || '1') + (k === 'k' ? '000' : '000000');
        if (more.length <= maxLen) digits = more;
        else say(tooBig());
      } else if (digits.length >= maxLen) say(tooBig());
      else if (!(digits === '' && k === '0')) digits += k;
      keep();
      paintGuess();
    };
    const toBars = () => {
      if (!valid()) {
        say(digits === '' ? 'Type your guess first.' : guess() > view.max ? tooBig() : 'Type a bigger number.');
        return;
      }
      step = 2;
      keep();
      draw();
    };
    let seed = 650;
    const pad = (k, label, cls = '', aria = '') => key(label, { kind: '', cls: `cs-k ${cls}`.trim(), seed: seed++, tilt: ((seed * 37) % 13 - 6) / 7, aria: aria || undefined, onclick: () => press(k) });
    // Next sits on the keypad, as = does on a calculator, so it all fits on a small phone.
    const next = key('Next', { kind: '', cls: 'cs-k cs-next', paper: 'straw', seed: 670, tilt: -0.6, aria: 'Next, pick your error bar', onclick: toBars });
    const keypad = year
      ? el('div', { class: 'cs-keys yr' },
        ...'789456123'.split('').map((d) => pad(d, d)),
        pad('del', 'Delete', 'cs-fn'), pad('0', '0'), next)
      : el('div', { class: 'cs-keys' },
        pad('7', '7'), pad('8', '8'), pad('9', '9'), pad('del', 'Delete', 'cs-fn'),
        pad('4', '4'), pad('5', '5'), pad('6', '6'), pad('k', 'thousand', 'cs-fn', 'Thousand, adds three zeros'),
        pad('1', '1'), pad('2', '2'), pad('3', '3'), pad('m', 'million', 'cs-fn', 'Million, adds six zeros'),
        pad('0', '0', 'cs-zero'), pad('clr', 'Clear', 'cs-fn'), next);

    // ---- Step 2: the error bars, each showing the range it makes around the guess ----
    const end = (n) => (year ? show(n) : brief(n));
    const barList = () => el('div', { class: 'cs-bars', role: 'group', 'aria-label': 'Your error bar' }, ...bars.map((b, k) => {
      const [lo, hi] = range(view, guess(), b);
      return key([
        el('cs-shape', { class: 'cs-bi', name: b.shape || 'chip', paper: 'ink', seed: String(680 + k), tilt: '0' }),
        el('span', { class: 'cs-bn' },
          el('span', { class: 'cs-bt' }, el('b', { text: b.name }), el('span', { class: 'cs-bm', text: `×${b.mult}` })),
          el('span', { class: 'cs-br', text: lo === hi ? end(lo) : `${end(lo)} to ${end(hi)}` })),
      ], {
        cls: 'cs-bar', seed: 690 + k, tilt: [-0.5, 0.4, -0.3, 0.5, -0.4][k % 5], paper: bar === k ? 'straw' : undefined,
        onclick: () => { if (sent()) return; bar = k; step = 3; keep(); draw(); },
      });
    }));

    // ---- Step 3: the bet, as six paper chips ----
    const outcome = () => {
      if (pct === null || bar === null) return 'Tap a chip to bet.';
      const bet = amount(pct);
      if (!bet) return 'With no bet, your spirit stays as it is.';
      const [n, d] = bars[bar].gain;
      return `+${group(Math.max(1, Math.round((bet * n) / d)))} if it's inside, ${MINUS}${group(bet)} if not`;
    };
    const chipGrid = () => el('div', { class: 'cs-chips', role: 'group', 'aria-label': 'Your bet' }, ...chips.map((p, k) => {
      const b = el('button', { class: 'cs-chip', type: 'button', 'aria-pressed': String(pct === p) },
        el('cs-shape', { name: 'chip', seed: String(700 + k), paper: pct === p ? 'straw' : undefined }),
        el('span', { class: 'cs-cw' }, el('b', { text: p === 100 ? 'All in' : `${p} %` }), el('span', { text: group(amount(p)) })));
      b.addEventListener('click', () => {
        if (sent()) return;
        pct = p;
        keep();
        say('');
        for (const c of b.parentElement.children) {
          const on = c === b;
          c.setAttribute('aria-pressed', String(on));
          const face = c.querySelector('cs-shape');
          if (on !== (face.getAttribute('paper') === 'straw')) { if (on) face.setAttribute('paper', 'straw'); else face.removeAttribute('paper'); }
        }
        if (paper && moving()) Motion.press(b.querySelector('cs-shape'));
        preview.textContent = outcome();
      });
      return b;
    }));
    const preview = el('p', { class: 'cs-preview p-paint', 'aria-live': 'polite' });

    function submit(quiet) {
      if (send.disabled) return;
      if (!valid()) {
        if (!quiet) { step = 1; draw(); say('Type your guess first.'); }
        return;
      }
      if (quiet) {
        // Out of time with a guess typed: send it, with a middle bar if none is
        // picked, but never a bet the player did not choose.
        if (bar === null) bar = Math.min(2, bars.length - 1);
        if (pct === null) pct = chips.includes(0) ? 0 : chips[0];
        step = 3;
      } else if (bar === null) { step = 2; draw(); return; } else if (pct === null) { say('Pick a chip first.'); return; }
      setOff(send, true, false);
      setLabel(send, 'Sending…');
      keep();
      if (quiet) draw();
      const b = bars[bar];
      answer(view.id, { guess: guess(), bar, bet: pct }, { label: 'Your bet', text: `Guess ${show(guess())}, ${b ? `${b.name} ×${b.mult}` : ''}, ${pct === 100 ? 'all in' : `${pct} %`}` });
      unstick(view.id, send, 'Send again');
    }

    // The tags show what is picked so far, and go back to change it.
    const go = (n) => {
      if (send.disabled) return;
      say('');
      if (n >= 2 && !valid()) n = 1;
      if (n === 3 && bar === null) n = 2;
      step = n;
      keep();
      draw();
    };
    const tab = (n, label, value) => key([el('span', { class: 'cs-tl', text: label }), el('b', { class: 'cs-tv', text: value })], {
      cls: `cs-tab${step === n ? ' on' : ''}`, seed: 720 + n, tilt: [0, -0.5, 0.4, -0.3][n], aria: `${label}: ${value}`, onclick: () => go(n),
    });

    function draw() {
      const b = bar === null ? null : bars[bar];
      const tabs = el('div', { class: 'cs-tabs' },
        tab(1, 'Guess', valid() ? show(guess()) : '?'),
        tab(2, 'Bar', b ? `${b.name} ×${b.mult}` : '?'),
        tab(3, 'Bet', pct === null ? '?' : pct === 100 ? 'All in' : `${pct} %`));
      let root;
      if (step === 1) {
        // The question on the first step; after that the TV has it, and the screen is for the bars and chips.
        const length = String(view.prompt || '').length;
        paintGuess();
        root = el('div', { class: 'ph-screen cs-p cs-guess' },
          meta,
          el('p-sheet', { class: `ph-question cs-pq${length > 70 ? ' longer' : length > 44 ? ' long' : ''}`, torn: true, tilt: '-0.5', seed: '643' }, Kit.keep(view.prompt || '')),
          bar !== null || pct !== null ? tabs : null,
          disp,
          status,
          el('div', { class: 'ph-grow' }),
          keypad);
      } else if (step === 2) {
        root = el('div', { class: 'ph-screen cs-p cs-pick' },
          meta, tabs,
          paint('p', 'ph-text cs-hint', 'Narrow bars pay more and miss more.'),
          barList(),
          status);
      } else {
        preview.textContent = outcome();
        root = el('div', { class: 'ph-screen cs-p cs-bet' },
          meta, tabs,
          paint('p', 'ph-text cs-hint', `You have ${group(spirit)} Christmas spirit.`),
          chipGrid(),
          preview,
          status,
          el('div', { class: 'ph-grow' }),
          send);
      }
      paperScreen(root, { dock: step === 3 });
    }

    draw();
    countdown(view, tickBadge(badge), () => submit(true));
  };
})();
