// Large Elf Model on the phone (kind 'elf'): the frame's own text screen, with one
// word as the answer, the caller's message above it and Santa's reply so far on the
// strip. Only the message is the round's own: its lines keep their breaks, it scrolls
// in its sheet when the phone is short, and {horse} in it is a small horse printed in
// ink, as on the TV (lemPrint in lem.js). The look is lem.css.
// The view: { kind: 'elf', id, word, max, placeholder, prompt, quote: { from, text },
// call, k, endAt }. The answer is the word, as a text view sends it.
'use strict';

VIEWS.elf = (view) => {
  textView({ ...view, kind: 'text' });
  const screen = document.querySelector('#main > .ph-write');
  if (!screen) return;
  screen.classList.add('lem-write');
  const words = screen.querySelector('.ph-quote > p');
  const sh = typeof Shapes !== 'undefined' && Shapes.get('horse');
  if (!words || !sh || !/\{horse\}/.test(words.textContent)) return;
  const horse = `<svg class="lem-print" viewBox="0 0 ${sh.w} ${sh.h}" role="img" aria-label="horse"><path d="${sh.parts.map((p) => p[1]).join('')}" fill-rule="evenodd"/></svg>`;
  const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // The sheet is cut once the screen is in, a moment from now: the horses are in by then.
  words.innerHTML = esc(words.textContent).replace(/\{horse\}/g, horse);
};
