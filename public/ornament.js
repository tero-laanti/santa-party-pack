// Ornament Hash, the game in the lobby: six one-tap questions from North Pole
// HR. Each answer sets one bit of your ornament, so there are 64 ornaments and
// yours is a 6-bit hash of you. Shared by the TV (the lobby) and the phones.
'use strict';

const Ornament = (() => {
  // Each card sets one bit: 0 for the first answer, 1 for the second.
  // short: the words used for the answer in the TV's live stats.
  const CARDS = [
    { q: 'This site uses cookies (pipari).', a: ['Accept all', 'Reject non-essential'], short: ['Accept cookies', 'Reject cookies'] },
    { q: 'Tabs or spaces?', a: ['Tabs', 'Spaces'], short: ['Tabs', 'Spaces'] },
    { q: 'Dark mode or light mode?', a: ['Dark mode', 'Light mode'], short: ['Dark', 'Light'] },
    { q: 'Joulupukki should arrive…', a: ['Knocking at the door', 'Down the chimney'], short: ['Door', 'Chimney'] },
    { q: 'The best Christmas casserole?', a: ['Porkkanalaatikko (carrot)', 'Lanttulaatikko (swede)'], short: ['Carrot', 'Swede'] },
    { q: 'Deploy to production on 23 December?', a: ['Yes, I fear nothing', 'Never'], short: ['Deploy', 'Never'] },
  ];
  // What each answer does to the ornament, shown on the phone after a tap.
  const LOOKS = [
    ['a gold cap', 'a silver cap'],
    ['stripes down', 'stripes across'],
    ['a deep colour', 'a pale colour'],
    ['a round shape', 'a long drop shape'],
    ['orange', 'purple'],
    ['sparks', 'snowflakes'],
  ];

  const bit = (bits, i) => (Array.isArray(bits) && (bits[i] === 0 || bits[i] === 1) ? bits[i] : null);
  const complete = (bits) => CARDS.every((_, i) => bit(bits, i) !== null);
  const hash = (bits) => `0x${CARDS.reduce((n, _, i) => n | (bit(bits, i) << i), 0).toString(16).toUpperCase().padStart(2, '0')}`;
  const distance = (a, b) => CARDS.reduce((n, _, i) => n + (bit(a, i) !== bit(b, i) ? 1 : 0), 0);
  // Only 0, 1 or null get through: the bits come from phones.
  const clean = (raw) => CARDS.map((_, i) => bit(raw, i));

  let seq = 0;
  // The ornament as SVG markup. Unanswered questions leave their part grey.
  function svg(bits, cls = '') {
    const id = `orn${++seq}`;
    const b = (i) => bit(bits, i);
    const cap = b(0) === null ? '#8d96a8' : b(0) ? '#d5dbe3' : '#f2b632';
    const drop = b(3) === 1;
    const body = b(4) === null ? '#6f7890'
      : [['#e2571b', '#ffb27a'], ['#62288a', '#c7a0e0']][b(4)][b(2) === 1 ? 1 : 0];
    const shape = drop
      ? '<path d="M50 26C79 54 88 84 71 104C61 115 39 115 29 104C12 84 21 54 50 26Z"/>'
      : '<circle cx="50" cy="69" r="41"/>';
    const stripes = b(1) === null ? ''
      : b(1) === 0
        ? [30, 47, 64].map((x) => `<rect x="${x}" y="20" width="7" height="100"/>`).join('')
        : [52, 70, 88].map((y) => `<rect x="0" y="${y}" width="100" height="7"/>`).join('');
    const spark = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0-10L2.6-2.6L10 0L2.6 2.6L0 10L-2.6 2.6L-10 0L-2.6-2.6Z"/>`;
    const flake = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0-9V9M-7.8-4.5L7.8 4.5M-7.8 4.5L7.8-4.5"/></g>`;
    const spots = drop ? [[38, 62], [62, 80], [44, 96]] : [[34, 58], [64, 66], [46, 92]];
    const deco = b(5) === null ? ''
      : b(5) === 0
        ? `<g fill="#ffe27a">${spots.map(([x, y], i) => spark(x, y, i === 1 ? 0.9 : 0.65)).join('')}</g>`
        : `<g stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" fill="none">${spots.map(([x, y], i) => flake(x, y, i === 1 ? 0.95 : 0.7)).join('')}</g>`;
    return `<svg class="ornament ${cls}" viewBox="0 0 100 118" aria-hidden="true">
      <defs><clipPath id="${id}">${shape}</clipPath></defs>
      <path d="M50 0V14" stroke="#e6dfd0" stroke-width="2" fill="none"/>
      <circle cx="50" cy="12" r="4.5" fill="none" stroke="${cap}" stroke-width="2.5"/>
      <g fill="${body}">${shape}</g>
      <g clip-path="url(#${id})" fill="#ffffff" fill-opacity="0.42">${stripes}</g>
      <g clip-path="url(#${id})">${deco}<ellipse cx="34" cy="${drop ? 58 : 50}" rx="9" ry="13" fill="#ffffff" fill-opacity="0.3" transform="rotate(25 34 ${drop ? 58 : 50})"/></g>
      <rect x="39" y="15" width="22" height="13" rx="3" fill="${cap}"/>
      <rect x="39" y="24" width="22" height="4" fill="#000000" fill-opacity="0.15"/>
    </svg>`;
  }

  // Players whose finished ornaments are identical: a hash collision.
  // Each group has two or more players; the input is anything with .orn.
  function collisions(list) {
    const byHash = new Map();
    for (const p of list) {
      if (!complete(p.orn)) continue;
      const h = hash(p.orn);
      byHash.set(h, [...(byHash.get(h) || []), p]);
    }
    return [...byHash.values()].filter((g) => g.length > 1);
  }
  // The two finished ornaments that differ in the fewest bits.
  function closest(list) {
    const done = list.filter((p) => complete(p.orn));
    let best = null;
    for (let i = 0; i < done.length; i++) {
      for (let j = i + 1; j < done.length; j++) {
        const d = distance(done[i].orn, done[j].orn);
        if (!best || d < best.d) best = { a: done[i], b: done[j], d };
      }
    }
    return best;
  }

  return { CARDS, LOOKS, complete, hash, distance, clean, svg, bit, collisions, closest };
})();
