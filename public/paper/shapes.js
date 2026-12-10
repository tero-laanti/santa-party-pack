/* Paperitonttu shapes: the pictures the game is allowed, each cut from paper.

   This is the shape list of the plan (section 6.3): the parts of an elf, the
   things the rounds show, the five things of Fetch Request, the quiz
   categories, what Merge, Rooftop Run and Derby need, a few decorations, and
   the ten stamps of the drawing round. A shape replaces an emoji: where a round
   showed a picture character, it shows <p-shape name="..."> instead.

   A shape is drawn here as a few flat parts, bottom part first. Each part is one
   paper and one outline. The outline is drawn once on a hidden canvas and then
   followed with scissors (Paper.trace), so a curve becomes the short straight
   cuts a hand would make, and every shape is cut a little differently each
   time it is used. Nothing here is a picture file.

   A part is [paper, path, options].
     paper  one of the five papers, snow, ink, any colour, or @name for the colour of
            the token --name (@twine-dark), read when the part is cut. Night is the
            table, so a shape has to read without it: a dark detail is small and glued
            on pale paper, or it is a hole the table shows through.
     path   SVG path data in the shape's own box.
     options  s (the part is a line this thick, not a filled outline), cap, dash, eo
            (the path has holes), lift (how high this part lies), tone (a shade over
            the paper, 0 to 1: a chimney a little darker than its roof), clip (SVG path
            data: the part is cut to this outline too, such as a band across a bauble).
   The colours follow plan 2.2: birch is the paper of things, straw only where it
   means the answer, points or a winner, lingonberry only for a loss (coal, Krampus),
   Santa's hat and stamps, snow only for small trims.

   A shape may also be tied with twine: ties, a list of runs of points in its box,
   bow [x, y] (a bow of twine there) and knot [x, y]. The twine is drawn on the cut
   paper, and a torn half is torn through its twine too.

   A shape cut to any box (a roof as wide as a house) has cut(W, H) in place of parts:
   it returns parts whose path is a list of corner lists in px, snipped straight.

   Rounds add their own shapes with Shapes.add(name, shape) or Shapes.add({ name: shape }),
   in their -phone.js file, which both pages load; a round's names start with its prefix
   (rt-sleigh). Then <p-shape name="rt-sleigh"> cuts it like any other. A shape torn in
   two tears along a fine ragged line, or a coarse one with tear: 'coarse'.

   Shapes.print(name) is a shape printed flat in ink in a line of text, as inline SVG.

   Needs: paper.js. */
const Shapes = (() => {
'use strict';
const { RNG, hash } = Paper;
const circle = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const oval = (x, y, rx, ry) => `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`;
const star = (x, y, r1, r2, n) => { let d = ''; for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / n, r = i % 2 ? r2 : r1; d += `${i ? 'L' : 'M'}${(x + Math.cos(a) * r).toFixed(1)} ${(y + Math.sin(a) * r).toFixed(1)}`; } return d + 'Z'; };
const rays = (x, y, r, n, from = 0) => { let d = ''; for (let i = 0; i < n; i++) { const a = from + i * Math.PI / n; d += `M${(x - Math.cos(a) * r).toFixed(1)} ${(y - Math.sin(a) * r).toFixed(1)}L${(x + Math.cos(a) * r).toFixed(1)} ${(y + Math.sin(a) * r).toFixed(1)}`; } return d; };
const poly = (pts) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('') + 'Z';
// The keys of a keyboard, the marks of a ruler and the days of a calendar leaf are holes: the table shows through them.
const keys = () => { let d = ''; for (const [y, xs] of [[37, [9, 20, 31, 42, 53, 64, 75, 86]], [48, [12, 23, 34, 45, 56, 67, 78]], [59, [9, 20, 75, 86]]]) for (const x of xs) d += `M${x} ${y}h8v8h-8Z`; return d + 'M31 59h41v8h-41Z'; };
const marks = () => { let d = ''; for (let i = 1; i < 10; i++) d += `M${i * 10 - 1} 36h2v${i % 2 ? 9 : 15}h-2Z`; return d; };
const days = () => { let d = ''; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) d += `M${17 + c * 15} ${46 + r * 15}h9v8h-9Z`; return d; };
const snowflake = () => { let d = rays(50, 50, 46, 3, Math.PI / 2); for (let i = 0; i < 6; i++) { const a = Math.PI / 2 + i * Math.PI / 3, c = Math.cos(a), s = Math.sin(a), bx = 50 + c * 30, by = 50 + s * 30; for (const t of [-1, 1]) { const b = a + t * Math.PI / 3.2; d += `M${bx.toFixed(1)} ${by.toFixed(1)}L${(bx + Math.cos(b) * 13).toFixed(1)} ${(by + Math.sin(b) * 13).toFixed(1)}`; } } return d; };
// A zigzag band from x0 to x1 between y and y + h, teeth t high: knitted into a sweater, painted on a bauble.
const zigzag = (x0, x1, y, h, t, n) => { const w = (x1 - x0) / n, top = [], low = []; for (let i = 0; i <= n; i++) { const x = x0 + i * w, up = i % 2 ? t : 0; top.push([x, y + up]); low.push([x, y + h + up]); } return poly([...top, ...low.reverse()]); };

// The sweater: the outline of the drawing round's sweater (paper/draw.js), 100 wide.
const SWEATER = (() => {
  const neck = (t) => [(1 - t) * (1 - t) * 380 + 2 * (1 - t) * t * 500 + t * t * 620, (1 - t) * (1 - t) * 140 + 2 * (1 - t) * t * 215 + t * t * 140];
  const pts = [...Array.from({ length: 9 }, (_, i) => neck(i / 8)), [730, 165], [965, 560], [865, 625], [735, 400], [735, 880], [265, 880], [265, 400], [135, 625], [35, 560], [270, 165]];
  return poly(pts.map(([x, y]) => [2 + (x - 35) / 9.3, 2 + (y - 123) / 9.3]));
})();
// A present of Merry Merge Conflict: its body, then its lid, lying a little higher.
const box = (w, h, top, lidH) => ({
  body: `M8 ${top + lidH - 3}L${w - 8} ${top + lidH - 4}L${w - 7} ${h - 2}L7 ${h - 1}Z`,
  lid: `M3 ${top}L${w - 3} ${top - 1}L${w - 2} ${top + lidH}L2 ${top + lidH + 1}Z`,
});
const CUBE = box(100, 100, 22, 16);

/* name: { w, h, parts } in the order of the plan's table. An alias is a name that points at another. */
const LIB = {
  /* ---- elves: the parts a doll is put together from ---- */
  'elf-dress': { w: 108, h: 152, make: (o) => Paper.chainLayers({ n: 1, k: o.k, feats: [{}], seed: o.seed, paper: o.paper || 'birch' }).layers },
  'elf-trousers': { w: 108, h: 152, make: (o) => Paper.chainLayers({ n: 1, k: o.k, feats: [{ trousers: true, buttons: true }], seed: o.seed, paper: o.paper || 'birch' }).layers },
  'hat-tall': { w: 46, h: 62, make: (o) => Paper.hatLayers({ colour: o.paper || 'lingon', k: o.k, x: 23 * o.k, y: 56 * o.k, seed: o.seed }).layers },
  'hat-bobble': { w: 46, h: 62, make: (o) => Paper.hatLayers({ colour: o.paper || 'lingon', bobble: true, brim: true, k: o.k, x: 23 * o.k, y: 56 * o.k, seed: o.seed }).layers },
  'hat-santa': { w: 100, h: 84, parts: [
    ['lingon', 'M16 66C18 36 34 12 58 8C76 6 90 18 94 40L84 46C80 32 72 26 64 28C70 40 76 54 78 66Z'],
    ['snow', 'M8 62L86 60L90 78L6 80Z'],
    ['snow', circle(89, 46, 9)],
  ] },
  beard: { w: 36, h: 36, parts: [['snow', 'M2 3L8 5L12 11L18 9L24 11L28 5L34 3L34 15L31 23L26 29L22 33L18 35L14 33L10 29L5 23L2 15ZM13 16L23 16L21 20L15 20Z', { eo: true }]] },
  braid: { w: 19, h: 46, parts: [['straw', 'M5.5 2L11.5 8L7.5 14L13.5 20L8.5 26L14.5 32L11 39L16.5 44L6.5 44L9 37L4 31L8 25L3 19L7 13L2 8Z']] },

  /* ---- what the rounds show ---- */
  reindeer: { w: 110, h: 100, parts: [
    ['birch', 'M36 50L84 46L96 50L100 44L103 52L99 62L95 68L93 97L87 97L85 74L78 72L76 97L70 97L69 72L52 72L50 97L44 97L44 74L38 70L36 97L30 97L30 64L26 54L20 52L10 48L7 42L15 35L23 31L31 35Z'],
    ['birch', 'M22 31L18 17L11 9M18 17L24 6M27 32L31 17L39 9M31 17L27 5', { s: 4, cap: 'round' }],
  ] },
  'reindeer-run': { w: 124, h: 92, parts: [
    ['birch', 'M42 44L90 38L103 43L110 34L112 45L106 54L102 60L118 78L113 83L94 66L86 64L98 86L92 89L76 66L58 66L40 86L34 82L48 62L42 60L20 80L15 75L34 54L30 46L24 44L13 40L10 34L18 27L26 23L35 28Z'],
    ['birch', 'M25 23L21 10L14 3M21 10L27 2M30 24L35 10L43 4M35 10L31 1', { s: 4, cap: 'round' }],
  ] },
  sleigh: { w: 110, h: 84, parts: [
    ['snow', 'M100 74L18 74C6 74 3 62 12 59M32 58L32 74M82 58L82 74', { s: 4.5, cap: 'round' }],
    ['birch', 'M10 40C8 20 20 10 32 10L34 19C26 21 23 30 26 38L78 38L84 18L100 16L96 58L24 58C14 58 10 50 10 40Z'],
    ['spruce', 'M27 44L95 42L95 48L27 50Z', { lift: 1 }],
  ] },
  presents: { w: 104, h: 100, parts: [
    ['birch', 'M6 58L46 56L46 96L6 96Z', { tone: 0.1 }],
    ['birch', 'M50 48L98 50L98 96L50 96Z'],
    ['birch', 'M28 20L70 22L70 56L28 56Z', { lift: 1.6 }],
  ], ties: [[[26, 57], [26, 96]], [[50, 73], [98, 72]], [[49, 21], [49, 56]]], bow: [49, 21] },
  spruce: { w: 100, h: 104, parts: [
    ['birch', 'M43 88L57 88L58 102L42 102Z', { tone: 0.15 }],
    ['spruce', 'M50 3L68 33L60 32L79 61L69 60L92 92L8 92L31 60L21 61L40 32L32 33Z'],
  ] },
  tree: 'spruce',
  candle: { w: 60, h: 110, parts: [
    ['birch', 'M18 44L42 42L43 106L17 106Z'],
    ['straw', 'M30 6C40 20 42 30 30 40C18 30 20 20 30 6Z', { lift: 1.6 }],
    ['snow', 'M30 22C35 29 35 34 30 39C25 34 25 29 30 22Z', { lift: 0.8 }],
  ] },
  flame: { w: 44, h: 60, parts: [
    ['straw', 'M22 3C38 24 40 40 22 56C4 40 6 24 22 3Z'],
    ['snow', 'M22 26C30 37 30 46 22 54C14 46 14 37 22 26Z', { lift: 0.8 }],
  ] },
  star: { w: 100, h: 96, parts: [['straw', star(50, 52, 47, 19, 5)]] },
  'straw-star': { w: 100, h: 100, parts: [
    ['straw', rays(50, 50, 46, 4), { s: 5 }],
    ['straw', rays(50, 50, 30, 4, Math.PI / 8), { s: 3.4, lift: 1 }],
    ['straw', circle(50, 50, 5.5), { lift: 0.9 }],
  ] },
  sweater: { w: 104, h: 86, parts: [
    ['birch', SWEATER],
    ['spruce', zigzag(2, 102, 40, 8, 4, 14), { clip: SWEATER, lift: 0.6 }],
    ['birch', 'M39.1 3.8Q52 11.9 64.9 3.8', { s: 3.8, cap: 'round', tone: 0.18, lift: 0.9 }],
    ['birch', 'M26.7 77L77.3 77L77.3 83.4L26.7 83.4Z', { tone: 0.14, lift: 0.7 }],
  ] },
  envelope: { w: 104, h: 76, parts: [
    ['birch', 'M5 8L99 6L100 70L4 71Z'],
    ['birch', 'M6 8L52 44L98 7Z', { lift: 1.6 }],
    ['spruce', circle(52, 40, 7), { lift: 1 }],
  ] },
  chimney: { w: 80, h: 104, parts: [
    // a brick stack: its courses are slots cut through the birch, so the night shows between them
    ['birch', 'M20 26L60 26L64 102L16 102ZM22 44L58 44L58 46L22 46ZM39 46L41 46L41 58L39 58ZM21 58L59 58L59 60L21 60ZM29 60L31 60L31 72L29 72ZM49 60L51 60L51 72L49 72ZM21 72L59 72L59 74L21 74ZM39 74L41 74L41 86L39 86ZM20 86L60 86L60 88L20 88ZM29 88L31 88L31 100L29 100ZM49 88L51 88L51 100L49 100Z', { eo: true, tone: 0.12 }],
    ['snow', 'M12 12C22 4 58 4 68 12L70 30L60 26L52 32L42 26L32 33L22 27L10 31Z', { lift: 1.4 }],
  ] },
  // a house seen from the front: the roof hangs over the wall at both eaves, with a chimney on
  // one side and lit-less windows cut out of the wall, so from the sofa it reads as a roof, not a hill
  roof: { w: 120, h: 100, parts: [
    ['birch', 'M78 38L78 10L93 10L93 50Z', { tone: 0.2 }],
    ['birch', 'M17 50L103 49L104 97L16 98ZM29 60L47 60L47 76L29 76ZM73 60L91 60L91 76L73 76ZM53 73L67 73L67 97L53 97Z', { eo: true, tone: 0.1 }],
    ['birch', 'M2 60L60 7L118 60L106 65L60 23L14 65Z', { lift: 1.8, tone: 0.22 }],
    ['snow', 'M7 55L60 5L113 55L108 58L60 14L12 58Z', { lift: 1.5 }],
    ['snow', 'M76 10L95 10L95 5L76 5Z', { lift: 1.2 }],
  ] },
  moon: { w: 90, h: 100, parts: [['birch', 'M58 5A46 46 0 1 0 86 74A38 38 0 1 1 58 5Z']] },
  rosette: { w: 100, h: 124, parts: [
    ['straw', 'M34 66L20 120L35 110L44 121L52 70ZM66 66L82 119L67 110L58 121L48 70Z'],
    ['straw', star(50, 44, 42, 34, 14), { lift: 1.8 }],
    ['birch', circle(50, 44, 19), { lift: 1 }],
  ] },
  scissors: { w: 100, h: 104, parts: [
    ['snow', 'M53 52L24 5L18 9L46 56Z'],
    ['snow', 'M47 52L76 5L82 9L54 56Z', { lift: 1.6 }],
    ['birch', `${circle(32, 82, 15)}${circle(32, 82, 7.5)}M43 54L52 50L43 70L34 68Z`, { eo: true, tone: 0.22 }],
    ['birch', `${circle(68, 82, 15)}${circle(68, 82, 7.5)}M57 54L48 50L57 70L66 68Z`, { eo: true, tone: 0.22 }],
  ] },

  /* ---- Fetch Request ---- */
  sock: { w: 100, h: 104, parts: [
    ['birch', 'M34 10L64 10L65 54L88 70C97 77 95 91 84 93L58 96C44 96 34 86 34 72Z'],
    ['spruce', 'M30 5L68 4L69 22L29 23Z', { lift: 1.2 }],
    ['spruce', 'M78 64L90 72C96 78 94 90 84 93L72 94C82 86 84 74 78 64Z', { lift: 0.9 }],
  ] },
  laptop: { w: 104, h: 80, parts: [
    ['birch', 'M17 6L87 5L88 58L16 59Z'],
    ['night', 'M23 12L81 11L82 52L22 53Z', { lift: 0.8 }],
    ['birch', 'M6 60L98 59L102 73L2 74Z', { lift: 1.6 }],
  ] },
  can: { w: 64, h: 104, parts: [
    ['birch', 'M14 8L50 8L55 15L55 92L50 99L14 99L9 92L9 15Z'],
    ['spruce', 'M9 34L55 33L55 74L9 75Z', { lift: 0.8 }],
    ['birch', 'M22 46L42 46L32 64Z', { lift: 0.7 }],
  ] },
  spoon: { w: 50, h: 110, parts: [['birch', 'M25 4C39 4 43 22 39 33C36 41 29 43 28.5 48L30 100C30 107 20 107 20 100L21.5 48C21 43 14 41 11 33C7 22 11 4 25 4Z']] },
  ornament: { w: 90, h: 106, parts: [
    ['@twine-dark', 'M45 13a6 6 0 1 0 0.1 0', { s: 2.6 }],
    ['birch', circle(45, 64, 36)],
    ['spruce', zigzag(5, 85, 52, 12, 6, 8), { clip: circle(45, 64, 36), lift: 0.7 }],
    ['snow', 'M37 21L53 21L54 31L36 31Z', { lift: 1.3 }],
  ] },

  /* ---- quiz categories ---- */
  note: { w: 96, h: 100, parts: [
    ['birch', `M34 18L84 8L84 22L40 31L40 80L34 80Z M78 14L84 14L84 70L78 70Z ${oval(27, 80, 13, 10)}${oval(71, 70, 13, 10)}`],
  ] },
  reel: { w: 110, h: 104, parts: [
    ['straw', 'M70 80L104 86L102 100L60 94Z'],
    ['birch', `${circle(50, 50, 44)}${circle(50, 50, 6)}${circle(50, 24, 10)}${circle(74.7, 42, 10)}${circle(65.3, 71, 10)}${circle(34.7, 71, 10)}${circle(25.3, 42, 10)}`, { eo: true }],
  ] },
  keyboard: { w: 104, h: 104, parts: [['birch', `M3 31L101 29L101 75L3 76Z${keys()}`, { eo: true }]] },
  snowflake: { w: 100, h: 100, parts: [['snow', snowflake(), { s: 6.5 }]] },

  /* ---- Merge, Rooftop Run and Derby ---- */
  coal: { w: 100, h: 92, parts: [
    // coal costs points (Merge), so it is cut from lingonberry, as a loss is: ink is for words. Its facets are a darker red
    ['lingon', 'M22 38L42 14L68 16L90 40L83 72L56 86L27 80L11 60Z'],
    ['@stamp', 'M26 39L43 19L55 31L38 48Z', { lift: 0.7, tone: 0.25 }],
    ['@stamp', 'M61 21L68 21L85 40L72 36Z', { lift: 0.7, tone: 0.25 }],
    ['@stamp', 'M45 60L62 56L55 73Z', { lift: 0.7, tone: 0.25 }],
  ] },
  // a folded gem cut from straw: it is worth points
  gem: { w: 100, h: 92, parts: [
    ['straw', 'M9 34L91 33L50 88Z'],
    ['@straw-dark', 'M50 34L91 33L50 88Z', { lift: 0.4 }],
    ['straw', 'M27 6L73 6L93 30L7 31Z', { lift: 1.6 }],
    ['@straw-dark', 'M50 6L73 6L93 30L50 31Z', { lift: 0.4 }],
    ['snow', 'M33 11L46 11L39 24Z', { lift: 0.7 }],
  ] },
  // a birch sack tied at the neck with twine
  sack: { w: 100, h: 104, parts: [
    ['birch', 'M32 34C10 52 7 94 28 99L72 99C93 94 90 52 68 34Z'],
    ['birch', 'M33 36L25 12L40 19L50 8L60 19L75 12L67 36Z', { lift: 1.4 }],
  ], ties: [[[27, 34], [73, 33]], [[52, 34], [45, 50]], [[52, 34], [59, 49]]], knot: [52, 34] },
  // a birch box with a horned mask glued on its front: Krampus takes points, so the mask is lingonberry
  krampus: { w: 100, h: 110, parts: [
    ['@twine-dark', 'M30 42C14 30 12 12 22 2C25 16 33 25 42 34ZM70 42C86 30 88 12 78 2C75 16 67 25 58 34Z'],
    ['birch', 'M8 48L92 47L93 108L7 109Z'],
    ['birch', 'M3 35L97 34L98 51L2 52Z', { lift: 1.5 }],
    ['lingon', 'M27 56L73 56L79 75L66 99L50 105L34 99L21 75ZM32 67L45 71L43 77L32 73ZM68 67L55 71L57 77L68 73ZM36 88L41 84L45 90L50 84L55 90L59 84L64 88L50 97Z', { eo: true, lift: 1.2 }],
  ] },
  // a birch canopy with a snow gore, on twine lines
  parachute: { w: 100, h: 100, parts: [
    ['@twine-dark', 'M8 42L47 97M36 42L49 97M64 42L51 97M92 42L53 97', { s: 1.8, lift: 0.8 }],
    ['birch', 'M5 43C9 6 91 6 95 43L79 38L64 43L50 38L36 43L21 38Z', { lift: 2.2 }],
    ['snow', 'M36 43C36 22 42 12 50 12C58 12 64 22 64 43L50 38Z', { lift: 0.8 }],
  ] },
  carrot: { w: 70, h: 110, parts: [
    ['spruce', 'M35 34L22 6L32 16L35 2L39 16L49 6L37 34Z'],
    ['straw', 'M14 36C14 26 56 26 56 36L39 103C37 108 33 108 31 103Z', { lift: 1.8 }],
  ] },
  padlock: { w: 90, h: 104, parts: [
    ['snow', 'M27 50L27 32A18 18 0 0 1 63 32L63 50', { s: 9 }],
    ['birch', `M12 46L78 45L79 100L11 101Z${circle(45, 68, 7)}M41 72L49 72L52 88L38 88Z`, { eo: true, lift: 2 }],
  ] },
  horse: { w: 96, h: 104, parts: [
    ['birch', 'M28 101L28 84C28 66 38 60 43 49L34 54L24 64L11 60L9 51L28 26L31 8L40 19C62 19 82 40 82 72L82 101Z'],
    ['night', circle(31, 38, 3), { lift: 0.6 }],
  ] },
  calendar: { w: 90, h: 100, parts: [
    ['birch', `M9 14L81 13L82 95L8 96Z${days()}`, { eo: true }],
    ['birch', 'M8 13L82 12L82 33L8 34Z', { lift: 1 }],
    ['ink', 'M28 4L28 21M62 4L62 21', { s: 5, cap: 'round', lift: 1.2 }],
  ] },
  ruler: { w: 104, h: 104, parts: [['birch', `M2 34L100 32L101 68L3 70Z${marks()}`, { eo: true }]] },
  weight: { w: 100, h: 100, parts: [
    ['birch', `${circle(50, 20, 15)}${circle(50, 20, 7)}`, { eo: true }],
    ['birch', 'M38 32L62 32L66 44L80 44L94 96L6 96L20 44L34 44Z', { lift: 2 }],
    ['snow', 'M35 62L65 61L66 80L34 81Z', { lift: 0.8 }],
  ] },
  thermometer: { w: 60, h: 110, parts: [
    ['birch', 'M21 6L39 6L39 64C50 70 53 88 43 98C35 106 21 105 14 96C6 86 10 70 21 64Z'],
    ['ink', `${circle(30, 84, 10)}M27.5 26L32.5 26L32.5 78L27.5 78Z`, { lift: 0.6 }],
  ] },
  tally: { w: 100, h: 80, parts: [
    ['birch', 'M18 10L20 70M36 9L38 70M54 10L55 71M72 9L74 70', { s: 6, cap: 'round' }],
    ['birch', 'M6 58L90 20', { s: 6, cap: 'round', lift: 1.2 }],
  ] },

  /* ---- decoration ---- */
  mitten: { w: 100, h: 104, parts: [
    ['birch', 'M30 44C30 8 70 8 70 44L70 54L79 46C88 40 96 52 87 61L70 77L70 84L30 84Z', { tone: 0.12 }],
    ['snow', 'M25 80L75 79L76 99L24 100Z', { lift: 1.2 }],
  ] },
  bell: { w: 100, h: 100, parts: [
    ['ink', circle(50, 86, 8.5)],
    ['birch', 'M50 6C56 6 59 11 58 16C75 22 77 45 79 63L90 78L10 78L21 63C23 45 25 22 42 16C41 11 44 6 50 6Z', { lift: 2 }],
  ] },
  heart: { w: 100, h: 96, parts: [
    ['birch', 'M50 92L9 46C-1 26 19 7 38 13C44 15 48 20 50 26C52 20 56 15 62 13C81 7 101 26 91 46Z', { tone: 0.24 }],
    ['birch', 'M50 74L24 45C18 33 29 24 39 27C45 29 48 34 50 40C52 34 55 29 61 27C71 24 82 33 76 45Z', { lift: 0.9 }],
  ] },
  pig: { w: 104, h: 96, parts: [
    ['birch', 'M14 50C5 46 6 34 13 38', { s: 3.2, cap: 'round', tone: 0.12 }],
    ['birch', `M14 52C14 31 34 25 54 25C70 25 82 31 88 41L98 45L98 59L89 61C87 71 81 77 75 79L75 93L64 93L62 81L41 81L39 93L28 93L28 77C18 71 14 63 14 52Z${circle(80, 45, 2.8)}`, { eo: true }],
    ['birch', 'M68 28L77 12L85 32Z', { lift: 1.2, tone: 0.12 }],
  ] },
  mug: { w: 104, h: 100, parts: [
    ['birch', 'M74 40C96 38 96 74 71 74', { s: 8, tone: 0.12 }],
    ['birch', 'M17 26L77 25L72 94L22 95Z', { lift: 2 }],
    ['spruce', 'M19 42L76 41L75 53L20 54Z', { lift: 0.8 }],
  ] },

  /* ---- the stamps of the drawing round that are not above ---- */
  snowman: { w: 90, h: 110, parts: [
    ['snow', `${circle(45, 80, 26)}${circle(45, 47, 19)}${circle(45, 22, 13)}`],
    ['spruce', 'M29 33L61 32L62 39L50 40L54 56L46 57L43 40L29 40Z', { lift: 0.9 }],
    ['straw', 'M45 20L60 24L45 27Z', { lift: 1 }],
    ['night', `${circle(45, 68, 2.6)}${circle(45, 80, 2.6)}${circle(40, 17, 2)}${circle(50, 17, 2)}`, { lift: 0.5 }],
  ] },
  // a birch present tied with twine, a bow on its lid
  gift: { w: 100, h: 100, parts: [['birch', CUBE.body], ['birch', CUBE.lid, { lift: 1.5 }]], ties: [[[50, 21], [50, 99]]], bow: [50, 21] },
  // a drawing stamp whose red is the point: a candy cane is striped red and white
  candycane: { w: 80, h: 110, parts: [
    ['snow', 'M24 102L24 36A19 19 0 0 1 62 36L62 46', { s: 14 }],
    ['lingon', 'M24 96L24 36A19 19 0 0 1 62 36L62 44', { s: 14.5, dash: [7, 10], lift: 0.7 }],
  ] },
  // a drawing stamp whose red is the point: the bug is a ladybird
  bug: { w: 100, h: 100, parts: [
    ['birch', 'M26 44L7 35M24 58L4 58M28 72L9 84M74 44L93 35M76 58L96 58M72 72L91 84M43 15L34 3M57 15L66 3', { s: 5 }],
    ['birch', circle(50, 23, 13)],
    ['lingon', `${oval(50, 58, 29, 33)}${circle(37, 46, 5.5)}${circle(63, 46, 5.5)}${circle(35, 68, 5.5)}${circle(65, 68, 5.5)}`, { eo: true, lift: 2 }],
  ] },
};

/* The same list as the plan's table has it, for the style guide and for anyone who wants to see them all.
   The shapes the rounds add (Shapes.add) are listed by Shapes.added. */
const GROUPS = [
  ['Elves', ['elf-dress', 'elf-trousers', 'hat-tall', 'hat-bobble', 'hat-santa', 'beard', 'braid']],
  ['Rounds', ['reindeer', 'reindeer-run', 'sleigh', 'presents', 'spruce', 'candle', 'flame', 'star', 'straw-star', 'sweater', 'envelope', 'chimney', 'roof', 'moon', 'rosette', 'scissors']],
  ['Fetch Request', ['sock', 'laptop', 'can', 'spoon', 'ornament']],
  ['Quiz categories', ['note', 'reel', 'keyboard', 'snowflake']],
  ['Merge, Rooftop Run and Derby', ['coal', 'gem', 'sack', 'krampus', 'parachute', 'carrot', 'padlock', 'horse', 'calendar', 'ruler', 'weight', 'thermometer', 'tally']],
  ['Decoration', ['mitten', 'bell', 'heart', 'pig', 'mug']],
  ['Drawing stamps', ['tree', 'reindeer', 'snowman', 'gift', 'star', 'snowflake', 'candycane', 'can', 'mug', 'bug']],
];
const OWN = new Set(Object.keys(LIB));
const added = [];

const get = (name) => { let sh = LIB[name]; if (typeof sh === 'string') sh = LIB[sh]; return sh || null; };
const real = (name) => (typeof LIB[name] === 'string' ? LIB[name] : name);

/* A round's own shapes: add(name, shape), or add({ name: shape, ... }). A name of the library
   can't be taken. Adding the same name again replaces it (both pages may load the file that adds it).
   Returns the names added. */
function add(name, shape) {
  const list = typeof name === 'object' && name ? Object.entries(name) : [[name, shape]];
  const done = [];
  for (const [n, sh] of list) {
    if (OWN.has(n)) { console.warn(`Shapes.add: "${n}" is a shape of the library`); continue; }
    const ok = typeof sh === 'string' ? !!LIB[sh] : sh && ((sh.w > 0 && sh.h > 0 && (Array.isArray(sh.parts) || sh.make)) || typeof sh.cut === 'function');
    if (!ok) { console.warn(`Shapes.add: "${n}" needs w, h and parts, or cut(W, H)`); continue; }
    if (LIB[n] && LIB[n] !== sh) for (const key of [...traced.keys()]) if (key.startsWith(`${n}|`)) traced.delete(key);
    if (!(n in LIB)) added.push(n);
    LIB[n] = sh;
    done.push(n);
  }
  return done;
}

// A part's paper: a paper's name, ink, @token, or a colour.
const colourOf = (p) => (p === 'ink' ? Paper.token('--ink') : typeof p === 'string' && p[0] === '@' ? Paper.token(`--${p.slice(1)}`) : p);

/* One part, drawn the way it will be traced. */
function draw(g, part) {
  const [, d, o = {}] = part, path = new Path2D(d);
  if (o.clip) g.clip(new Path2D(o.clip));
  if (o.s) {
    g.lineWidth = o.s; g.lineCap = o.cap || 'butt'; g.lineJoin = 'round';
    g.setLineDash(o.dash || []);
    g.stroke(path);
    g.setLineDash([]);
  } else g.fill(path, o.eo ? 'evenodd' : 'nonzero');
}
/* Where a shape tears in two: a ragged line down its middle, the same for both halves and for its twine.
   A shape with tear: 'coarse' tears with coarse, deep teeth, which read as torn from the sofa on a big box. */
function tearLine(name, w, h, kind) {
  const R = RNG(hash('tear|' + name)), pts = [];
  let drift = 0;
  if (kind === 'coarse') {
    const k = w / ((get(name) || {}).w || w);
    let side = 1;
    for (let y = -4; y < h + 8; y += R.range(7, 12) * Math.max(0.6, k)) { drift = drift * 0.6 + R.sym(3); side = -side; pts.push([w / 2 + drift + side * R.range(4, 8) * Math.max(0.6, k), y]); }
    return pts;
  }
  for (let y = -4; y < h + 8; y += R.range(4, 9)) { drift = drift * 0.75 + R.sym(3.2); pts.push([w / 2 + drift + Math.sin(y / 14) * 3, y]); }
  return pts;
}
// Clips g to one half of a shape w by h px torn in two.
function halfClip(g, name, half, w, h) {
  const sh = get(name), line = tearLine(real(name), w, h, sh && sh.tear), x = half === 'left' ? -12 : w + 12;
  g.beginPath(); g.moveTo(x, -12); for (const p of line) g.lineTo(p[0], p[1]); g.lineTo(x, h + 12); g.closePath(); g.clip();
}
const traced = new Map();
function outline(name, sh, i, k, half) {
  const key = `${name}|${i}|${k.toFixed(3)}|${half || ''}`;
  let polys = traced.get(key);
  if (polys) return polys;
  polys = Paper.trace((g) => {
    if (half) halfClip(g, name, half, sh.w * k, sh.h * k);
    g.scale(k, k);
    draw(g, sh.parts[i]);
  // a big shape is traced at its own size: twice as fine would cost four times the work
  }, sh.w * k, sh.h * k, { scale: k < 0.8 ? 4 : k > 2.5 ? 1 : 2, eps: k < 0.8 ? 0.55 : 1.05 });
  traced.set(key, polys);
  return polys;
}

/* The layers of a shape, for Paper.paintPiece. o: { width: how wide in px, height (for a shape cut to
   its box), seed, paper: another paper for its main part (a paper's name, ink or @token, as a part's), half: 'left' or 'right' for one half of a
   shape that is torn in two }. */
function layers(name, o = {}) {
  const sh = get(name);
  if (!sh) return [];
  const key = real(name);
  const k = sh.cut ? 1 : (o.width || sh.w) / sh.w, seed = o.seed || hash(key), R = RNG(seed), edge = Math.min(Paper.env.edge, Math.max(0.35, k) * Paper.env.edge);
  if (sh.make) return sh.make({ k, seed, paper: o.paper });
  const parts = sh.cut ? sh.cut(o.width || 100, o.height || 100) : sh.parts;
  const cut = parts.map((part, i) => (Array.isArray(part[1])
    ? part[1].map((p) => Paper.snip(p, R, { bite: 130, wob: 0.7, jit: 0.7 }))
    : outline(key, sh, i, k, o.half)));
  // the main part is the biggest one: that is the part another paper replaces
  let main = 0, most = -1;
  cut.forEach((polys, i) => { if (!polys.length) return; const bb = Paper.bbox(polys), area = bb.w * bb.h; if (area > most) { most = area; main = i; } });
  const jit = Math.min(0.6, 0.6 * k);
  const out = [];
  parts.forEach((part, i) => {
    const polys = Array.isArray(part[1]) ? cut[i] : cut[i].map((p) => p.map((q) => [q[0] + R.sym(jit), q[1] + R.sym(jit)]));
    if (!polys.length) return;
    const opt = part[2] || {}, first = out.length === 0;
    out.push({
      polys, paper: colourOf(o.paper && i === main ? o.paper : part[0]),
      lift: (opt.lift ?? (first ? 2 : 1.3)) * Math.max(0.5, Math.min(1.3, k)), ao: first ? 0.13 : 0.08, aoBlur: first ? 6 * Math.min(1, k) : 3,
      seed: seed + i * 13, wave: 0.05, edge, ...(opt.tone ? { tone: Paper.rgba('--shade-rgb', opt.tone) } : {}),
    });
  });
  return out;
}

/* The twine a shape is tied with (ties, bow, knot), drawn on made.face, the cut paper of Paper.paintPiece,
   and torn with it when it is a half. o as for layers; light is the piece's light. */
function finish(name, made, o = {}, light) {
  const sh = get(name);
  const face = made && made.face;
  if (!sh || !face || (!sh.ties && !sh.bow && !sh.knot)) return made;
  const k = (o.width || sh.w) / sh.w;
  const scale = face.width / (parseFloat(face.style.width) || face.width);
  const x = parseFloat(face.style.left) || 0, y = parseFloat(face.style.top) || 0;
  const g = face.getContext('2d');
  g.setTransform(scale, 0, 0, scale, -x * scale, -y * scale);
  const s = { c: face, g, scale, x, y, far: face.width + 256 };
  const R = RNG((o.seed || 1) + 4500);
  const w = Math.max(1.4, Math.min(4.6, 1.9 * k));
  const P = (pts) => Paper.wire(pts.map(([px, py]) => [px * k, py * k]), R, Math.max(2, 3 * k), 0.6 * k);
  g.save();
  if (o.half) halfClip(g, name, o.half, sh.w * k, sh.h * k);
  for (const run of sh.ties || []) Paper.twine(s, P(run), { seed: 1 + Math.floor(R() * 999), light, lift: 1.5, w });
  if (sh.bow) {
    const [bx, by] = sh.bow;
    for (const side of [-1, 1]) {
      Paper.twine(s, P([[bx, by], [bx + side * 7, by - 9], [bx + side * 15, by - 11], [bx + side * 17, by - 5], [bx + side * 9, by - 1], [bx, by]]), { seed: 31 + side, light, lift: 2.2, w });
      Paper.twine(s, P([[bx, by], [bx + side * 6, by + 8], [bx + side * 8, by + 13]]), { seed: 41 + side, light, lift: 1.8, w });
    }
  }
  const at = sh.bow || sh.knot;
  if (at) Paper.knot(s, at[0] * k, at[1] * k, R, Math.max(0.3, w / 4.6));
  g.restore();
  g.setTransform(1, 0, 0, 1, 0, 0);
  return made;
}

/* Traces shapes now, while nothing waits for them: list of [name, width]. */
function warm(list) {
  for (const [name, width] of list) {
    const sh = get(name);
    if (sh && sh.parts) sh.parts.forEach((part, i) => { if (!Array.isArray(part[1])) outline(real(name), sh, i, width / sh.w); });
  }
}

/* A shape printed flat in ink in a line of text, as a stamp prints it: inline SVG in the colour of the
   text (currentColor). o.cls: its class; o.label: what a screen reader says (the name). Safe to put
   in a page. A shape with no parts prints nothing. */
function print(name, o = {}) {
  const sh = get(name);
  if (!sh || !sh.parts) return '';
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fills = sh.parts.filter((p) => !(p[2] || {}).s).map((p) => p[1]).join('');
  const lines = sh.parts.filter((p) => (p[2] || {}).s).map((p) => `<path d="${p[1]}" fill="none" stroke="currentColor" stroke-width="${p[2].s}" stroke-linecap="${p[2].cap || 'butt'}"/>`).join('');
  return `<svg class="${esc(o.cls || 'p-print-shape')}" viewBox="0 0 ${sh.w} ${sh.h}" role="img" aria-label="${esc(o.label || name)}">${fills ? `<path d="${fills}" fill="currentColor" fill-rule="evenodd"/>` : ''}${lines}</svg>`;
}

return { get names() { return Object.keys(LIB); }, GROUPS, get added() { return [...added]; }, get, add, layers, finish, warm, print, tearLine };
})();
