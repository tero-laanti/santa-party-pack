// Santa's Census on the phone (kind 'census'): yes or no in secret, then a guess
// of how many said yes. Two steps, each a paper screen (phone-census.png):
//   1. The question on a torn strip, and YES and NO as two birch halves.
//   2. The guess. Your answer lies folded shut beside a key to change it, and the
//      room is a chain of nameless dolls: each yes you guess puts a hat on one.
//      Tap a doll, or the minus and plus keys, and send the guess.
// The view: { kind: 'census', id, prompt, n, at, of, left }. at and of say which
// question this is. The answer is { yes, guess }. When the time runs out, whatever
// half is done is sent.
'use strict';

VIEWS.census = (view) => {
  const n = Math.max(1, Number(view.n) || 1);
  const length = String(view.prompt || '').length;
  let yes = null;
  let guess = null;
  // Kept from step to step, so the clock goes on ticking and the send key keeps its state.
  const badge = clockBadge(view);
  const meta = el('div', { class: 'ph-meta' }, paint('span', '', view.at && view.of ? `Question ${view.at} of ${view.of}` : ''), badge);
  const send = mainKey('Send guess', { seed: 80, onclick: () => submit(false) });
  // What the thumb is nudged to do takes the place of the question it answers, so nothing
  // on the screen moves. Only the guess has one: the answer is always in by then.
  let nudge = () => {};
  const say = (text) => nudge(text);
  // A short quote in the question, such as "quick question", stays on one line.
  const prompt = Kit.keep(view.prompt || '');
  // The stamp comes after the words, at the end of the strip as on the TV: it floats right
  // on the last line when there is room there, so every line of the question has the
  // strip's whole width.
  const strip = (cls) => el('p-sheet', { class: `ph-question cn-strip ${cls}`.trim(), torn: true, tilt: '-0.5', seed: '301' },
    prompt, el('p-stamp', { ink: '', tilt: '-5.5', seed: '88' }, 'ANONYMOUS'));

  // 1. Yes or no, low on the screen where the thumb is. The half you had picked is straw
  //    when you come back to change it.
  const answerScreen = () => {
    const half = (label, value, seed, tilt) => key(label, {
      seed, tilt, paper: yes === value ? 'straw' : undefined,
      onclick: () => { yes = value; say(''); guessScreen(); },
    });
    paperScreen(el('div', { class: 'ph-screen cn-yn' },
      meta,
      strip(length > 70 ? 'longer' : length > 44 ? 'long' : ''),
      paint('p', 'ph-text cn-hint', 'Nobody sees your answer, only the count.'),
      el('div', { class: 'cn-halves', role: 'group', 'aria-label': 'Your answer' }, half('YES', true, 310, -0.8), half('NO', false, 311, 0.6))));
    nudge = () => {};
  };

  // 2. The guess.
  const guessScreen = () => {
    const rows = n > 8 ? 2 : 1;
    const sizes = rows === 2 ? [Math.ceil(n / 2), Math.floor(n / 2)] : [n];
    const chains = sizes.map((count, r) => el('p-chain', { count: String(count), hats: '0', seed: r ? '41' : '1', tilt: r ? '-0.2' : '0.2' }));
    const pick = el('button', { class: 'cn-pick', type: 'button', tabindex: '-1', 'aria-hidden': 'true' });
    const dolls = el('div', { class: 'cn-dolls' }, ...chains, pick);
    const word = el('p-word', { paper: 'straw', seed: '907' }, guess === null ? '?' : String(guess));
    const step = (by) => setGuess((guess === null ? 0 : guess) + by);
    const minus = key(el('i', { class: 'p-minus' }), { kind: '', seed: 71, tilt: 1.1, lift: 1.7, aria: 'One fewer', onclick: () => step(-1) });
    const plus = key(el('i', { class: 'p-plus' }), { kind: '', seed: 73, tilt: -0.9, lift: 1.7, aria: 'One more', onclick: () => step(1) });
    const number = el('div', { class: 'cn-number', 'aria-live': 'polite' }, word);
    const question = `How many of the ${n} of you said yes?`;
    // The question and its nudge lie in one place, the question only hidden while the nudge
    // shows. So the place is as tall as the question at whatever size the phone is, and a
    // nudge on one line under a question on two doesn't move the dolls.
    const nudged = el('span');
    const ask = el('p', { class: 'ph-prompt p-paint cn-ask', 'aria-live': 'polite' }, el('span', { text: question }), nudged);
    const change = key('Change my answer', { seed: 63, tilt: -1.2, onclick: () => { if (!send.disabled) { say(''); answerScreen(); } } });
    // As many hats as the guess, on the first chain and then the second.
    const dress = () => {
      let left = guess || 0;
      chains.forEach((c, r) => { const on = Math.min(sizes[r], left); left -= on; if (c.getAttribute('hats') !== String(on)) c.setAttribute('hats', String(on)); });
    };
    function setGuess(v) {
      if (send.disabled) return;   // on its way to the TV
      const old = guess;
      const next = Math.max(0, Math.min(n, v));
      say('');
      if (next === old) return;
      guess = next;
      word.text = String(next);
      dress();
      // the hat put on last lands
      if (old !== null && next > old && paper && moving()) {
        const r = next > sizes[0] ? 1 : 0;
        const hat = chains[r].hat(next - 1 - (r ? sizes[0] : 0));
        painted().then(() => { if (hat && hat.isConnected) Motion.drop(hat, 0, { steps: Motion.STEPS.land, height: 5, turn: 9, cue: 'land' }); });
      }
    }
    // A tap on the dolls puts hats on up to the doll tapped. The last hat comes off again.
    let at = null;
    pick.addEventListener('pointerup', (e) => { at = { x: e.clientX, y: e.clientY, t: performance.now() }; });
    pick.addEventListener('click', (e) => {
      const p = at && performance.now() - at.t < 1000 ? at : e.clientX || e.clientY ? { x: e.clientX, y: e.clientY } : null;
      at = null;
      if (!p) return;
      const boxes = chains.map((c) => c.getBoundingClientRect());
      const r = boxes.reduce((best, b, i) => (Math.abs(p.y - (b.top + b.bottom) / 2) < Math.abs(p.y - (boxes[best].top + boxes[best].bottom) / 2) ? i : best), 0);
      const b = boxes[r];
      const k = Math.max(-1, Math.min(sizes[r] - 1, Math.floor((p.x - b.left) / (b.width / sizes[r]))));
      const v = (r ? sizes[0] : 0) + k + 1;
      setGuess(v === guess ? v - 1 : v);
    });
    const root = el('div', { class: 'ph-screen cn-guess-step' },
      meta,
      strip('longer'),
      el('div', { class: 'cn-mine' },
        el('p-sheet', { class: 'cn-slip', fold: '0.5', dull: true, tilt: '0.5', seed: '60', lift: '1.1' },
          el('span', { text: 'Your answer is in.' }), el('span', { class: 'ph-soft', text: 'Nobody sees it.' })),
        change),
      ask,
      dolls,
      el('div', { class: 'cn-guess' }, minus, number, paint('div', 'cn-ofn', `of ${n}`), plus),
      send);
    nudge = (text) => {
      nudged.textContent = text || '';
      ask.classList.toggle('cn-nudging', !!text);
    };
    dress();
    paperScreen(root, { after: () => fitDolls() });
    // The dolls take the room the rest leaves: at most 44 px each, in one row or two.
    function fitDolls() {
      if (!dolls.isConnected) return;
      const most = Paper.num('--cn-doll-ph', 44);
      const gap = parseFloat(getComputedStyle(dolls).rowGap) || 0;
      const pad = parseFloat(getComputedStyle(dolls).paddingTop) || 0;
      // a doll is 152 / 108 as tall as it is wide, and its hat rises another half of that
      const fitH = (dolls.clientHeight - pad - gap * (rows - 1)) / rows / (Paper.DOLL_H / Paper.CW + 0.5);
      const w = Math.floor(Math.min(most, (dolls.clientWidth - 10) / sizes[0], fitH));
      // too small to be any use: the keys below still set the guess, and the dolls keep their room
      dolls.style.visibility = w < 14 ? 'hidden' : '';
      chains.forEach((c, r) => {
        const want = `${w * sizes[r]}px`;
        if (c.style.width !== want) { c.style.width = want; if (c._built) Parts.request(c); }
      });
    }
    if (window.ResizeObserver) new ResizeObserver(fitDolls).observe(dolls);
    // the figures are traced while nothing waits for them, so no tap has to
    if (paper) {
      let i = 0;
      const next = () => { if (!word.isConnected || i > 9) return; word.pretrace(String(i++)); setTimeout(next, 30); };
      painted().then(() => setTimeout(next, 200));
    }
  };

  function submit(quiet) {
    if (send.disabled) return;
    if (yes === null || guess === null) {
      // Out of time: send whatever half is done.
      if (quiet && (yes !== null || guess !== null)) answer(view.id, { yes, guess });
      else if (!quiet) say(yes === null ? 'Tap YES or NO first.' : 'Now guess how many said yes.');
      return;
    }
    setOff(send, true, false);
    setLabel(send, 'Sending…');
    answer(view.id, { yes, guess });
    lastSent = { label: 'Your guess', text: String(guess) };
    unstick(view.id, send, 'Send again');
  }

  answerScreen();
  countdown(view, tickBadge(badge), () => submit(true));
};
