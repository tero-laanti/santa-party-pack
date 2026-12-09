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
    const flame = el('span', { class: 'sw-flame' }, el('p-shape', { name: 'flame', seed: '402', 'aria-hidden': 'true' }));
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
    stage.append(el('span', { class: 'sw-star' }, el('p-shape', { name: 'straw-star', seed: '411', 'aria-hidden': 'true' })));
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
