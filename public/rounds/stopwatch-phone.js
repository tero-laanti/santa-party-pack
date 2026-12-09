// Santa's Stopwatch on the phone (kind 'pad'): the phone times you itself, so
// the network makes no difference.
//   candle: hold, and let go at 7.00 s   star: three reaction times
'use strict';

VIEWS.pad = (view) => {
  const pad = el('button', { class: `pad ${view.mode}` });
  const status = el('p', { class: 'hint' });
  let sent = false;
  const say = (...children) => pad.replaceChildren(...children);
  const finish = (value, text) => {
    sent = true;
    pad.classList.add('out');
    status.textContent = text;
    answer(view.id, value);
  };
  pad.addEventListener('contextmenu', (e) => e.preventDefault());
  let onEnd = null;

  if (view.mode === 'candle') {
    let start = null;
    let retried = false;
    const idle = () => { pad.className = 'pad candle'; say(el('span', { class: 'wick' }), el('b', { text: 'Press and hold' })); };
    const up = (e) => {
      if (sent || start === null) return;
      const held = touchTime(e) - start;
      start = null;
      live(view.id, { up: 1 });
      // A slip of the finger in the first second gets one more go.
      if (held < 1000 && !retried) { retried = true; idle(); status.textContent = 'Too quick! One more go.'; return; }
      pad.className = 'pad candle';
      say(el('b', { class: 'face', text: `${(held / 1000).toFixed(2)} s` }));
      finish({ ms: Math.round(held) }, 'Look at the TV.');
    };
    pad.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (sent || start !== null) return;
      try { pad.setPointerCapture(e.pointerId); } catch {}
      start = touchTime(e);
      pad.className = 'pad candle lit';
      say(el('span', { class: 'flame' }), el('span', { class: 'wick' }), el('b', { text: 'Let go at 7.00 s' }));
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
      pad.className = 'pad candle out';
      say(el('b', { text: 'Burnt out' }));
      status.textContent = 'Time ran out before you let go.';
    };
    idle();
  } else if (view.mode === 'star') {
    const tries = [];
    let state = 'idle';
    let shownAt = 0;
    let timer = null;
    const arm = () => {
      state = 'waiting';
      shownAt = 0; // a tap before the star is painted must not use the last try's time
      pad.className = 'pad star dark';
      say(el('b', { text: 'Wait for the star…' }));
      timer = setTimeout(() => {
        state = 'shown';
        pad.className = 'pad star shown';
        say(el('span', { class: 'big-star', text: '★' }));
        requestAnimationFrame(() => { shownAt = performance.now(); });
      }, 1500 + Math.random() * 2500);
    };
    // The middle of the three tries is the score, so one slip doesn't spoil it.
    const done = () => {
      const sorted = [...tries].sort((a, b) => a - b);
      pad.className = 'pad star';
      say(el('b', { class: 'face', text: `${sorted[1]} ms` }));
      finish({ ms: sorted[1], tries }, `Your tries were ${joinAnd(sorted)} ms, so ${sorted[1]} ms counts.`);
    };
    const record = (ms, text) => {
      tries.push(Math.round(ms));
      status.textContent = `${joinAnd(tries)} ms`;
      if (tries.length >= 3) { done(); return; }
      state = 'pause';
      pad.className = 'pad star';
      say(el('b', { text }));
      setTimeout(arm, 1400);
    };
    pad.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (sent) return;
      if (state === 'idle') arm();
      else if (state === 'waiting') { clearTimeout(timer); record(999, 'Too early! 999 ms'); }
      else if (state === 'shown' && shownAt) record(Math.max(0, touchTime(e) - shownAt), `${Math.round(touchTime(e) - shownAt)} ms`);
    });
    onEnd = () => {
      if (sent || !tries.length) return;
      clearTimeout(timer);
      while (tries.length < 3) tries.push(999);
      done();
    };
    say(el('b', { text: 'Tap to start' }));
    status.textContent = 'You get three tries, and the middle one counts.';
  }
  screen(el('div', { class: 'card prompt', text: view.prompt }), pad, status);
  countdown(view, () => {}, () => { if (onEnd) onEnd(); });
};
