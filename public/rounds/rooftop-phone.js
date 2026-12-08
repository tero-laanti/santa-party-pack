// Rooftop Run: the phone view. Two big picture buttons; riders with presents in
// the sack also get a way off the sleigh. One tap sends, and the TV answers
// with "Got it". (Everything is inside a function, so no names clash with phone.js.)
'use strict';
(() => {
  const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

  VIEWS.pair = (view) => {
    const rider = view.role === 'rider';
    const sack = Math.max(0, Number(view.sack) || 0);
    const per = Math.max(1, Number(view.per) || 1);
    const clock = el('div', { class: 'clock' });
    const status = el('p', { class: 'error' });
    const buttons = [];
    let retry = null;

    // Show at once that the tap is on its way, and let it be tapped again if it gets lost.
    const send = (value, button) => {
      buttons.forEach((b) => { b.disabled = true; b.classList.toggle('picked', b === button); });
      status.textContent = 'Sending…';
      answer(view.id, value);
      clearTimeout(retry);
      retry = setTimeout(() => {
        if (shownId !== view.id) return;
        buttons.forEach((b) => { b.disabled = false; b.classList.remove('picked'); });
        status.textContent = "That didn't reach the TV. Tap again.";
      }, 4000);
    };

    const items = Array.isArray(view.items) ? view.items.slice(0, 2) : [];
    const picks = items.map((item, i) => {
      const b = el('button', { class: 'btn paper rtp-pick', onclick: () => send({ pick: i }, b) },
        el('span', { class: 'rtp-icon', text: String((item && item.icon) || '') }),
        el('span', { class: 'rtp-label', text: String((item && item.label) || '') }));
      buttons.push(b);
      return b;
    });

    let jump = null;
    if (rider && sack > 0) {
      jump = el('button', { class: 'btn rtp-jump', onclick: () => send({ jump: true }, jump) }, 'Jump off');
      buttons.push(jump);
    }

    const where = rider
      ? el('div', { class: 'rtp-status' },
        el('span', { class: 'rtp-tag', text: `${plural(sack, 'present')} in your sack` }),
        el('span', { class: 'rtp-tag', text: `${plural(Number(view.riders) || 0, 'rider')} aboard` }))
      : el('div', { class: 'rtp-status' },
        el('span', { class: 'rtp-tag rtp-snow', text: 'In the snowbank' }),
        el('span', { class: 'rtp-tag', text: `${plural(per, 'present')} for each right guess` }));

    screen(
      view.news ? el('div', { class: 'rtp-news', text: String(view.news) }) : null,
      where,
      rider ? el('p', { class: 'rtp-gain', text: Number(view.riders) === 1
        ? `Alone on the sleigh, a right guess is worth a third of the pile, ${plural(Number(view.more) || 0, 'present')}.`
        : `A right guess is worth at least ${plural(Number(view.more) || 0, 'present')}.` }) : null,
      el('div', { class: 'card prompt' }, el('span', { text: String(view.prompt || '') }), clock),
      el('div', { class: 'rtp-picks' }, ...picks),
      jump ? el('div', { class: 'rtp-or', text: 'or keep what you have' }) : null,
      jump,
      jump ? el('p', { class: 'hint', text: 'Banks your sack now. You leave the sleigh for this ride.' }) : null,
      status);
    countdown(view, (s) => { clock.textContent = `${s} s`; }, null);
  };
})();
