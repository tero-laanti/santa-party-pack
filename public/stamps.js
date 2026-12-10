// Pictures that players can stamp onto a drawing.
// To add an office picture: put the file in public/stamps/ (a PNG with a
// transparent background works best) and add a line here. The id must be unique.
// Or draw it: give it a shape in place of the file (the format of paper/shapes.js:
// { w, h, parts }), and it is cut from paper as the shapes are. A shape's id starts
// with st-. Its picture for the old look is made from the same paths.
'use strict';

const STAMPS = (() => {
  // Paths for the drawn stamps, in each shape's own box.
  const stampCircle = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
  const stampOval = (x, y, rx, ry) => `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`;

  const STAMP_SHAPES = {
    // The R of the picture the owner sent: a thick stem, the bowl rising above the stem's
    // top, a step where its hole meets the stem, and the leg out to the right. Black ink.
    'st-r': { w: 81, h: 110, parts: [
      ['ink', 'M31.9 4C54.2 4 69.1 17 69.1 35C69.1 49.3 62.9 57.9 51.7 64.1L76.5 105.7L53.6 105.7L35.6 74.7L23.2 74.7L23.2 105.7L4 105.7L4 19.5L31.9 19.5Z'
        + 'M32.5 23.8C43.7 23.8 49.9 28.8 49.9 36.9L49.9 41.2C49.3 47.4 43.7 49.9 38.7 49.9L31.9 49.9L31.9 57.3L23.2 57.3L23.2 38.1L32.5 38.1Z', { eo: true }],
    ] },
    // a terminal window: a birch frame, its dark screen, and the prompt >_ on it
    'st-terminal': { w: 104, h: 88, parts: [
      ['birch', 'M4 6L100 5L100 83L4 84Z'],
      ['night', 'M11 19L93 18L93 76L11 77Z', { lift: 0.8 }],
      ['straw', 'M23 33L39 46L23 59M45 62L66 62', { s: 7, cap: 'round', lift: 0.7 }],
    ] },
    // curly braces { }
    'st-braces': { w: 100, h: 100, parts: [
      ['straw', 'M40 8C28 8 28 15 28 26L28 39C28 46 25 50 15 50C25 50 28 54 28 61L28 74C28 85 28 92 40 92'
        + 'M60 8C72 8 72 15 72 26L72 39C72 46 75 50 85 50C75 50 72 54 72 61L72 74C72 85 72 92 60 92', { s: 10, cap: 'round' }],
    ] },
    // a git branch: the main line, the branch that leaves it, and three commits
    'st-branch': { w: 100, h: 104, parts: [
      ['birch', 'M32 20L32 84M70 26C70 56 32 50 32 72', { s: 8, cap: 'round' }],
      ['straw', `${stampCircle(32, 18, 12)}${stampCircle(32, 86, 12)}${stampCircle(70, 24, 12)}`, { lift: 1.4 }],
    ] },
    // the rubber duck you explain your bug to
    'st-duck': { w: 104, h: 94, parts: [
      ['straw', 'M6 42C12 38 17 45 23 49C31 45 44 45 56 47C73 50 93 56 91 71C89 85 71 91 48 91C24 91 7 79 6 60Z'],
      ['straw', stampCircle(62, 30, 20), { lift: 1.4 }],
      ['#e2762b', 'M78 27C88 25 99 29 99 34C97 40 87 41 78 38Z', { lift: 1.6 }],
      ['ink', stampCircle(67, 25, 3.6), { lift: 0.6 }],
      ['straw', 'M30 62C40 55 56 57 63 65C55 74 38 74 30 62Z', { tone: 0.16, lift: 1 }],
    ] },
    // a floppy disk: the save button
    'st-floppy': { w: 98, h: 98, parts: [
      ['ink', 'M6 6L78 6L92 20L92 92L6 92Z'],
      ['snow', 'M25 6L70 6L70 35L25 35ZM55 12L64 12L64 29L55 29Z', { eo: true, tone: 0.18, lift: 0.8 }],
      ['birch', 'M17 49L81 49L81 92L17 92Z', { lift: 0.9 }],
    ] },
    // the Wi-Fi sign
    'st-wifi': { w: 100, h: 88, parts: [
      ['birch', 'M9 37A58 58 0 0 1 91 37M23.1 51.1A38 38 0 0 1 76.9 51.1M37.3 65.3A18 18 0 0 1 62.7 65.3', { s: 9, cap: 'round' }],
      ['birch', stampCircle(50, 78, 7.5), { lift: 1.3 }],
    ] },
    // the mouse pointer: a pale arrow on a black one a little bigger
    'st-cursor': { w: 84, h: 104, parts: [
      ['ink', 'M10 2L10 92L29 75L39 99L61 90L51 67L77 66Z'],
      ['snow', 'M16 15L16 77L30 64L42 90L52 86L41 60L60 60Z', { lift: 1.2 }],
    ] },
    // 404 on a slip of paper: the page that isn't there
    'st-404': { w: 104, h: 100, parts: [
      ['birch', 'M2 20L102 17L102 82L2 85Z'],
      ['ink', `M27 70L27 31L9 58L35 58M83 70L83 31L65 58L91 58${stampOval(52, 50, 10, 19)}`, { s: 7, cap: 'round', lift: 0.6 }],
    ] },
    // a cloud: someone else's computer. (Its middle runs the way the circles do, so they join.)
    'st-cloud': { w: 104, h: 72, parts: [
      ['snow', `${stampCircle(28, 48, 18)}${stampCircle(52, 31, 24)}${stampCircle(78, 46, 18)}M28 42L28 66L78 66L78 42Z`],
    ] },
    // the power button: have you tried turning it off and on again?
    'st-power': { w: 100, h: 100, parts: [
      ['birch', stampCircle(50, 50, 46)],
      ['ink', 'M67 29.6A30 30 0 1 1 33 29.6M50 18L50 50', { s: 9, cap: 'round', lift: 0.6 }],
    ] },
  };
  if (typeof Shapes !== 'undefined') Shapes.add(STAMP_SHAPES);

  // The picture of a drawn stamp, for the old look (draw.js): its paths, flat, in their colours.
  function stampPicture(shape) {
    if (!shape || !Array.isArray(shape.parts)) return '';
    const tones = { birch: '#f0e5cf', straw: '#dba640', spruce: '#2f5d3a', lingon: '#ba3230', night: '#1d2a4d', snow: '#fbf8f0', ink: '#1b1b1b' };
    const colour = (p) => tones[p] || (typeof p === 'string' && p[0] === '#' ? p : '#f0e5cf');
    const paths = shape.parts.map(([p, d, o = {}]) => (o.s
      ? `<path d="${d}" fill="none" stroke="${colour(p)}" stroke-width="${o.s}" stroke-linecap="${o.cap || 'butt'}" stroke-linejoin="round"/>`
      : `<path d="${d}" fill="${colour(p)}"${o.eo ? ' fill-rule="evenodd"' : ''}/>`)).join('');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${shape.w * 2}" height="${shape.h * 2}" viewBox="0 0 ${shape.w} ${shape.h}">${paths}</svg>`;
    return `data:image/svg+xml,${encodeURIComponent(svg)}`;
  }
  // A stamp cut from a shape of the library (paper/shapes.js) has its picture made from it too.
  const drawnStamp = (id, label) => ({
    id, label,
    src: stampPicture(STAMP_SHAPES[id] || (typeof Shapes !== 'undefined' ? Shapes.get(id) : null)),
  });

  return [
    { id: 'tree', label: 'Tree', src: 'stamps/tree.svg' },
    { id: 'reindeer', label: 'Reindeer', src: 'stamps/reindeer.svg' },
    { id: 'snowman', label: 'Snowman', src: 'stamps/snowman.svg' },
    { id: 'gift', label: 'Gift', src: 'stamps/gift.svg' },
    { id: 'star', label: 'Star', src: 'stamps/star.svg' },
    { id: 'snowflake', label: 'Snowflake', src: 'stamps/snowflake.svg' },
    { id: 'candycane', label: 'Candy cane', src: 'stamps/candycane.svg' },
    { id: 'can', label: 'Energy drink', src: 'stamps/can.svg' },
    { id: 'mug', label: 'Coffee', src: 'stamps/mug.svg' },
    { id: 'bug', label: 'Bug', src: 'stamps/bug.svg' },
    drawnStamp('st-r', 'R'),
    drawnStamp('st-terminal', 'Terminal'),
    drawnStamp('st-braces', 'Curly braces'),
    drawnStamp('st-branch', 'Git branch'),
    drawnStamp('st-duck', 'Rubber duck'),
    drawnStamp('st-floppy', 'Floppy disk'),
    drawnStamp('st-wifi', 'Wi-Fi'),
    drawnStamp('st-cursor', 'Mouse pointer'),
    drawnStamp('st-404', 'Error 404'),
    drawnStamp('st-cloud', 'Cloud'),
    drawnStamp('st-power', 'Power button'),
    drawnStamp('laptop', 'Laptop'),
    drawnStamp('keyboard', 'Keyboard'),
  ];
})();
