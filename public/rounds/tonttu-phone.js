// Undercover Tonttu on the phone (kind 'mission'): the mission is shown only
// while you hold the card, so the people next to you don't see it.
'use strict';

VIEWS.mission = (view) => {
  const card = el('div', { class: 'card secret-card hold' });
  const cover = () => card.replaceChildren(el('div', { class: 'eye', text: '🕵' }), el('p', { text: 'Press and hold to see your mission' }));
  holdToShow(card, () => card.replaceChildren(
    el('p', { text: `Get ${view.target} to say:` }),
    el('div', { class: 'word', text: view.word })), cover);
  cover();
  const button = el('button', { class: 'btn green send', text: 'Got it' });
  const clock = el('span', { class: 'clock' });
  button.addEventListener('click', () => {
    button.disabled = true;
    button.textContent = 'Sending…';
    answer(view.id, 'ok');
    unstick(view.id, button, 'Got it');
  });
  screen(
    el('h1', { class: 'big display', text: 'Your secret mission' }),
    card,
    // No names out here: the screen next to you is in plain view.
    el('p', { class: 'hint', text: `Never say the word. When your target does, shout "Tonttu!", then hold 🕵 Mission and show the host for ${view.points} points.` }),
    el('p', { class: 'hint' }, clock),
    button);
  countdown(view, (s) => { clock.textContent = `${s} s`; }, null);
};
