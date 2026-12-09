// Ornament Hash, in the lobby (kind 'deck'): one question at a time, and each
// answer goes to the TV at once, so your ornament changes on the big screen as
// you tap. phone.js keeps the answers too (deckBits), and sends them again
// after a reconnect.
'use strict';

VIEWS.deck = (view) => {
  const bits = Ornament.clean(view.bits);
  deckBits = bits;
  let radar = view.radar;
  const radarText = () => {
    if (!radar) return 'Looking for your twin…';
    if (radar.alone) return 'Nobody else has finished an ornament yet.';
    if (radar.twins) return `Hash collision! ${joinAnd(['You', ...radar.twins])} have the same ornament.`;
    return `Your closest match is ${radar.near}, ${radar.d} ${radar.d === 1 ? 'bit' : 'bits'} away.`;
  };
  const tell = () => send({ t: 'orn', bits });
  const draw = () => {
    const i = bits.findIndex((b) => b === null);
    if (i === -1) {
      screen(
        el('p', { class: 'hint', text: 'Your ornament is on the TV' }),
        art('orn-big', Ornament.svg(bits)),
        el('div', { class: 'hash', text: Ornament.hash(bits) }),
        el('p', { class: 'radar', text: radarText() }),
        el('p', { class: 'hint', text: me && me.host ? 'Start the game from the host bar at the top when everyone is in.' : 'The host starts the game when everyone is in.' }),
        el('button', { class: 'chip big again', text: 'Change my answers', onclick: () => { bits.fill(null); tell(); draw(); } }));
      return;
    }
    const card = Ornament.CARDS[i];
    screen(
      el('p', { class: 'hint', text: `Question ${i + 1} of ${Ornament.CARDS.length} from North Pole HR` }),
      el('div', { class: 'card prompt', text: card.q }),
      el('div', { class: 'stack' }, ...card.a.map((label, k) => el('button', {
        class: 'btn paper option',
        onclick: () => { bits[i] = k; tell(); draw(); },
      }, el('span', { class: 'label', text: label }), el('small', { class: 'effect', text: Ornament.LOOKS[i][k] })))),
      art('orn-small', Ornament.svg(bits)),
      el('p', { class: 'hint', text: 'Each answer changes your ornament on the TV.' }));
  };
  onUpdate = (v) => {
    radar = v.radar;
    const line = $('#main .radar');
    if (line) line.textContent = radarText();
  };
  draw();
};
