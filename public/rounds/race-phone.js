// Gift Race Condition on the phone (kind 'tap'): one big button. The TV says
// when it is ready, locked, done or in conflict; the phone sends the moment of
// the tap in TV time (startSync and tvTime in phone.js measure it).
'use strict';

VIEWS.tap = (view) => {
  let state = view.state;
  let retry = null;
  const prompt = el('div', { class: 'card prompt' });
  const button = el('button', { class: 'commit' });
  const note = el('p', { class: 'hint' });
  const looks = {
    wait: ['wait', 'Get ready…', 'Read the rules on the TV.'],
    ready: ['ready', 'COMMIT', 'Pick a moment when nobody else is tapping.'],
    sending: ['wait', '…', ''],
    done: ['done', '✓', 'You loaded a present.'],
    locked: ['locked', '🔒', 'Locked for a second after each present.'],
    bounced: ['ready', 'COMMIT', 'Too soon after the last present. Tap again.'],
    conflict: ['conflict', 'CONFLICT', 'Merge conflict! Starting again…'],
  };
  const paint = () => {
    const look = looks[state] || looks.wait;
    prompt.textContent = `Everyone taps once to load ${view.target} presents. Two taps together and the sleigh tips over.`;
    button.className = `commit ${look[0]}`;
    button.textContent = state === 'done' && view.n ? `#${view.n}` : look[1];
    note.textContent = state === 'done' && view.n ? `You loaded present #${view.n}.`
      : state === 'conflict' && view.note ? view.note : look[2];
    button.disabled = !(state === 'ready' || state === 'bounced');
  };
  button.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (!(state === 'ready' || state === 'bounced')) return;
    const tap = { a: view.attempt, at: tvTime(e) };
    live(view.id, tap);
    state = 'sending';
    paint();
    if (navigator.vibrate) navigator.vibrate(25);
    // No word from the TV: send the same tap again. It is still the same moment.
    clearTimeout(retry);
    retry = setTimeout(() => { if (shownId === view.id && state === 'sending') live(view.id, tap); }, 1500);
  });
  button.addEventListener('contextmenu', (e) => e.preventDefault());
  onUpdate = (v) => {
    view = v;
    state = v.state;
    if (state === 'conflict' && navigator.vibrate) navigator.vibrate([80, 60, 80]);
    paint();
  };
  screen(prompt, button, note);
  paint();
  startSync(view.id);
};
