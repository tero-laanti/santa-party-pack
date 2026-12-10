// Large Elf Model on the phone (kind 'elf'): the frame's own text screen, with one
// word as the answer, the caller's message above it and Santa's reply so far on the
// strip. Only the message is the round's own: its lines keep their breaks, it scrolls
// in its sheet when the phone is short, and {horse} in it is a small horse printed in
// ink, as on the TV (lemPrint in lem.js). The look is lem.css.
// The view: { kind: 'elf', id, word, max, placeholder, prompt, quote: { from, text },
// call, k, canEnd, endAt }. The answer is the word, as a text view sends it. With canEnd
// (from the 4th word on) an End here key sits over Send, and sends LEM_END instead.
'use strict';

const LEM_END = '\u0001end'; // ELF_END in lem.js: a typed word can't hold it

VIEWS.elf = (view) => {
  textView({ ...view, kind: 'text' });
  const screen = document.querySelector('#main > .ph-write');
  if (!screen) return;
  screen.classList.add('lem-write');
  if (view.canEnd) lemEndKey(screen, view);
  // The words used up tonight, under the reply so far: each goes in once.
  const question = screen.querySelector('.ph-question');
  if (question && view.usedShow && view.usedShow.length) question.after(el('p', { class: 'lem-used soft', text: `Used up: ${view.usedShow.join(', ')}` })); // voice-ok: a list to scan, read in a glance
  const words = screen.querySelector('.ph-quote > p');
  const horse = Shapes.print('horse', { cls: 'lem-print' });
  if (!words || !horse || !/\{horse\}/.test(words.textContent)) return;
  const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // The sheet is cut once the screen is in, a moment from now: the horses are in by then.
  words.innerHTML = esc(words.textContent).replace(/\{horse\}/g, horse);
};

// End here: one tap sends it, as Send does a word. Send stays, for a word after all.
function lemEndKey(screen, view) {
  const send = screen.querySelector(':scope > .ph-send');
  if (!send) return;
  const end = key('End here', {
    seed: 369, tilt: -0.6,
    onclick: () => {
      if (end.disabled) return;
      setOff(end, true, false);
      setLabel(end, 'Sending…');
      answer(view.id, LEM_END, { label: 'Your answer', text: 'End here' });
      unstick(view.id, end, 'End here');
    },
  });
  send.before(el('div', { class: 'ph-row middle lem-end' }, end));
}
