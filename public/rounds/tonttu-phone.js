// Undercover Tonttu on the phone (kind 'mission'): your secret mission is a folded note.
// It lies folded in half, stamped CLASSIFIED, and unfolds only while you hold it, so the
// people next to you don't see it. "Got it" tells the TV you've read it.
// The view: { kind: 'mission', id, target, word, points, left }. The answer is 'ok'.
// The same mission stays in the Mission note at the top of the screen all game (phone.js).
'use strict';

VIEWS.mission = (view) => {
  const badge = clockBadge(view);
  // Two pieces in one place, both cut at once: the note folded shut, as big as its upper
  // half, and the note open. Holding shows the open one, unfolding from the fold. Its words
  // are only in the page while you hold it.
  const words = el('div', { class: 'tt-in' });
  const shut = el('p-sheet', { class: 'tt-shut', fold: '0.86', tilt: '-0.6', seed: '250' },
    el('div', { class: 'tt-in' },
      el('p-stamp', { tilt: '-6', seed: '252' }, 'CLASSIFIED'),
      el('p', { text: 'Press and hold to unfold your mission.' })));
  const open = el('p-sheet', { class: 'tt-open', fold: '0.5', tilt: '-0.6', seed: '251' }, words);
  // (.hold is how a test hand finds what to hold.)
  const note = el('div', { class: 'tt-fold hold', role: 'button', tabindex: '0', 'aria-label': 'Hold to see your secret mission' }, shut, open);
  const show = () => {
    words.replaceChildren(
      el('p', { class: 'tt-soft', text: 'Your secret mission' }),
      el('p', { class: 'tt-to', text: `Get ${view.target} to say` }),
      el('p', { class: 'tt-word-ph', text: view.word }));
    note.classList.add('tt-shown');
    if (paper && moving()) Motion.unfold(open, 0, { from: 0.5 });
  };
  const hide = () => {
    note.classList.remove('tt-shown');
    words.replaceChildren();
  };
  holdToShow(note, show, hide);
  // From the keyboard: the note opens while Enter or Space is down.
  note.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); show(); } });
  note.addEventListener('keyup', (e) => { if (e.key === 'Enter' || e.key === ' ') hide(); });
  const send = mainKey('Got it', {
    seed: 81,
    onclick: () => {
      if (send.disabled) return;
      setOff(send, true, false);
      setLabel(send, 'Sending…');
      answer(view.id, 'ok');
      unstick(view.id, send, 'Got it');
    },
  });
  paperScreen(el('div', { class: 'ph-screen tt-mission' },
    el('div', { class: 'ph-meta' }, paint('span', '', 'Your secret mission'), badge),
    el('div', { class: 'tt-hold' }, note),
    // No names out here: the screen next to you is in plain view.
    paint('p', 'ph-text tt-hint', `Never say the word. When your target does, shout "Tonttu!", then hold Mission and show the host for ${view.points} points.`),
    send));
  countdown(view, tickBadge(badge), null);
};
