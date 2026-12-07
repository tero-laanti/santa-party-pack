// Korvatunturi's Casino on the phone (kind 'bet'): type a guess on a keypad,
// pick an error bar, bet part of your Christmas spirit. The TV side is casino.js.
'use strict';

(() => {
  const SP = '\u202f'; // a narrow space between thousands, as on the TV
  const MINUS = '\u2212';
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
  const icon = (b) => (b.icon
    ? el('span', { class: 'cas-ic', text: b.icon })
    : el('span', { class: 'cas-ic' }, el('span', { class: 'bauble cas-bb' }, el('span'))));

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

    const clock = el('div', { class: 'clock' });
    const problem = el('p', { class: 'error' });
    const send = el('button', { class: 'btn green send', text: 'Send' });
    const disp = el('div', { class: 'cas-disp' });
    const amount = (p) => Math.round((spirit * p) / 100);
    const tooBig = () => (year ? `A year up to ${view.max}, please.` : 'That is more than the keypad holds.');

    // ---- Step 1: the guess ----
    const paintGuess = () => {
      const about = !year && guess() >= 1000 ? words(guess()) : '';
      const sub = [view.unit, about].filter(Boolean).join(' · ');
      // (replaceChildren would show a null as the text "null", so leave the gaps out.)
      disp.replaceChildren(...[
        digits
          ? el('div', { class: `cas-num${digits.length > 9 ? ' long' : ''}`, text: show(guess()) })
          : el('div', { class: 'cas-num empty', text: year ? 'Type a year' : 'Type a number' }),
        sub ? el('div', { class: 'cas-unit' }, view.unit || '', about ? el('b', { text: `${view.unit ? ' · ' : ''}${about}` }) : null) : null,
      ].filter(Boolean));
    };
    const press = (k) => {
      problem.textContent = '';
      if (k === 'del') digits = digits.slice(0, -1);
      else if (k === 'clr') digits = '';
      else if (k === 'k' || k === 'm') {
        const more = (digits || '1') + (k === 'k' ? '000' : '000000');
        if (more.length <= maxLen) digits = more;
        else problem.textContent = tooBig();
      } else if (digits.length >= maxLen) problem.textContent = tooBig();
      else if (!(digits === '' && k === '0')) digits += k;
      keep();
      paintGuess();
    };
    const toBars = () => {
      if (!valid()) {
        problem.textContent = digits === '' ? 'Type your guess first.' : guess() > view.max ? tooBig() : 'Type a bigger number.';
        return;
      }
      step = 2;
      keep();
      draw();
    };
    const key = (k, label, cls = '', aria = '') => el('button', {
      class: `cas-key ${cls}`.trim(),
      text: label,
      onclick: () => press(k),
      ...(aria ? { 'aria-label': aria } : {}),
    });
    // Next sits on the keypad, like = on a calculator, so it all fits on a small screen.
    const nextKey = () => el('button', { class: 'cas-key go', text: 'Next ›', 'aria-label': 'Next: pick your error bar', onclick: toBars });
    const keypad = year
      ? el('div', { class: 'cas-keys yr' },
        ...'789456123'.split('').map((d) => key(d, d)),
        key('del', '⌫', 'fn', 'Delete'), key('0', '0'), nextKey())
      : el('div', { class: 'cas-keys' },
        key('7', '7'), key('8', '8'), key('9', '9'), key('del', '⌫', 'fn', 'Delete'),
        key('4', '4'), key('5', '5'), key('6', '6'), key('k', 'thousand', 'fn word'),
        key('1', '1'), key('2', '2'), key('3', '3'), key('m', 'million', 'fn word'),
        key('0', '0', 'zero'), key('clr', 'C', 'fn', 'Clear'), nextKey());

    // ---- Step 2: the error bar, showing the range it makes around the guess ----
    const end = (n) => (year ? show(n) : brief(n));
    const barList = () => el('div', { class: 'cas-bars' }, ...bars.map((b, k) => {
      const [lo, hi] = range(view, guess(), b);
      return el('button', {
        class: `btn paper cas-barbtn${bar === k ? ' on' : ''}`,
        onclick: () => { bar = k; step = 3; keep(); draw(); },
      },
      icon(b),
      el('span', { class: 'cas-bn' },
        el('span', { class: 'cas-bt' }, el('b', { text: b.name }), el('span', { class: 'cas-bm', text: `×${b.mult}` })),
        el('small', { text: lo === hi ? end(lo) : `${end(lo)} – ${end(hi)}` })));
    }));

    // ---- Step 3: the bet ----
    const outcome = () => {
      if (pct === null || bar === null) return 'Pick how much to bet.';
      const bet = amount(pct);
      if (!bet) return 'No bet: your spirit stays as it is.';
      const [n, d] = bars[bar].gain;
      return `Inside: +${Math.max(1, Math.round((bet * n) / d))} ✨ · Outside: ${MINUS}${bet} ✨`;
    };
    const chipGrid = () => el('div', { class: 'cas-chips' }, ...chips.map((p) => el('button', {
      class: `cas-chip${pct === p ? ' on' : ''}`,
      onclick: () => { pct = p; keep(); draw(); },
    }, el('b', { text: p === 100 ? 'All in' : `${p} %` }), el('small', { text: `${amount(p)} ✨` }))));

    const submit = (quiet) => {
      if (send.disabled) return;
      if (!valid()) {
        if (!quiet) { step = 1; draw(); problem.textContent = 'Type your guess first.'; }
        return;
      }
      if (quiet) {
        // Out of time with a guess typed: send it, with a middle bar if none is
        // picked, but never a bet the player did not choose.
        if (bar === null) bar = Math.min(2, bars.length - 1);
        if (pct === null) pct = chips.includes(0) ? 0 : chips[0];
        step = 3;
      } else if (bar === null) { step = 2; draw(); return; } else if (pct === null) { problem.textContent = 'Pick how much to bet.'; return; }
      send.disabled = true;
      send.textContent = 'Sending…';
      keep();
      if (quiet) draw();
      answer(view.id, { guess: guess(), bar, bet: pct });
      unstick(view.id, send, 'Send again');
    };
    send.addEventListener('click', () => submit(false));

    // The tabs show what is picked so far, and go back to change it.
    const go = (n) => {
      if (send.disabled) return;
      problem.textContent = '';
      if (n >= 2 && !valid()) n = 1;
      if (n === 3 && bar === null) n = 2;
      step = n;
      keep();
      draw();
    };
    const tab = (n, label, value) => el('button', { class: `cas-tab${step === n ? ' on' : ''}`, onclick: () => go(n) },
      el('small', { text: label }), el('b', { text: value }));

    function draw() {
      const b = bar === null ? null : bars[bar];
      const tabs = el('div', { class: 'cas-tabs' },
        tab(1, 'Guess', valid() ? show(guess()) : '·'),
        tab(2, 'Bar', b ? `${b.name} ×${b.mult}` : '·'),
        tab(3, 'Bet', pct === null ? '·' : pct === 100 ? 'All in' : `${pct} %`));
      // The question on the first step; after that the TV has it, and the screen is for the bars and chips.
      const parts = step === 1
        ? [el('div', { class: 'card prompt small cas-pq' }, el('span', { text: `${view.icon ? `${view.icon} ` : ''}${view.prompt}` }), clock)]
        : [el('div', { class: 'cas-top' }, el('span', { text: `${view.icon ? `${view.icon} ` : ''}Question ${view.n} of ${view.of}` }), clock), tabs];
      if (step === 1) {
        paintGuess();
        if (bar !== null || pct !== null) parts.push(tabs);
        parts.push(disp, keypad, problem);
      } else if (step === 2) {
        parts.push(el('p', { class: 'hint', text: 'Pick your error bar. The truth inside it wins; narrower pays more.' }), barList(), problem);
      } else {
        parts.push(
          el('p', { class: 'hint strong', text: `You have ${group(spirit)} ✨ Christmas spirit` }),
          chipGrid(),
          el('p', { class: 'cas-preview', text: outcome() }),
          problem,
          send);
      }
      screen(el('div', { class: 'cas-p' }, ...parts));
    }

    draw();
    countdown(view, (s) => { clock.textContent = `${s} s`; }, () => submit(true));
  };
})();
