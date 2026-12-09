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

   A part is [paper, path, options]. paper: one of the five papers, snow, or any
   colour. Night is the table, so a shape has to read without it: a dark detail
   is small and glued on pale paper, or it is a hole the table shows through. path: SVG path data in the shape's own box. options: s (the part is a
   line this thick, not a filled outline), cap, dash, eo (the path has holes),
   lift (how high this part lies).

   Needs: paper.js. */
const Shapes = (() => {
'use strict';
const { RNG, hash } = Paper;
const INK = Paper.token('--ink');   // coal is the one black thing: it shows by its pale facets
const circle = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const oval = (x, y, rx, ry) => `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`;
const star = (x, y, r1, r2, n) => { let d = ''; for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / n, r = i % 2 ? r2 : r1; d += `${i ? 'L' : 'M'}${(x + Math.cos(a) * r).toFixed(1)} ${(y + Math.sin(a) * r).toFixed(1)}`; } return d + 'Z'; };
const rays = (x, y, r, n, from = 0) => { let d = ''; for (let i = 0; i < n; i++) { const a = from + i * Math.PI / n; d += `M${(x - Math.cos(a) * r).toFixed(1)} ${(y - Math.sin(a) * r).toFixed(1)}L${(x + Math.cos(a) * r).toFixed(1)} ${(y + Math.sin(a) * r).toFixed(1)}`; } return d; };
// The keys of a keyboard and the marks of a ruler are holes: the table shows through them.
const keys = () => { let d = ''; for (const [y, xs] of [[37, [9, 20, 31, 42, 53, 64, 75, 86]], [48, [12, 23, 34, 45, 56, 67, 78]], [59, [9, 20, 75, 86]]]) for (const x of xs) d += `M${x} ${y}h8v8h-8Z`; return d + 'M31 59h41v8h-41Z'; };
const marks = () => { let d = ''; for (let i = 1; i < 10; i++) d += `M${i * 10 - 1} 36h2v${i % 2 ? 9 : 15}h-2Z`; return d; };
const snowflake = () => { let d = rays(50, 50, 46, 3, Math.PI / 2); for (let i = 0; i < 6; i++) { const a = Math.PI / 2 + i * Math.PI / 3, c = Math.cos(a), s = Math.sin(a), bx = 50 + c * 30, by = 50 + s * 30; for (const t of [-1, 1]) { const b = a + t * Math.PI / 3.2; d += `M${bx.toFixed(1)} ${by.toFixed(1)}L${(bx + Math.cos(b) * 13).toFixed(1)} ${(by + Math.sin(b) * 13).toFixed(1)}`; } } return d; };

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
    ['lingon', circle(8.5, 44, 3.8), { lift: 0.9 }],
  ] },
  'reindeer-run': { w: 124, h: 92, parts: [
    ['birch', 'M42 44L90 38L103 43L110 34L112 45L106 54L102 60L118 78L113 83L94 66L86 64L98 86L92 89L76 66L58 66L40 86L34 82L48 62L42 60L20 80L15 75L34 54L30 46L24 44L13 40L10 34L18 27L26 23L35 28Z'],
    ['birch', 'M25 23L21 10L14 3M21 10L27 2M30 24L35 10L43 4M35 10L31 1', { s: 4, cap: 'round' }],
    ['lingon', circle(11.5, 36, 3.8), { lift: 0.9 }],
  ] },
  sleigh: { w: 110, h: 84, parts: [
    ['straw', 'M100 74L18 74C6 74 3 62 12 59M32 58L32 74M82 58L82 74', { s: 4.5, cap: 'round' }],
    ['lingon', 'M10 40C8 20 20 10 32 10L34 19C26 21 23 30 26 38L78 38L84 18L100 16L96 58L24 58C14 58 10 50 10 40Z'],
    ['straw', 'M27 44L95 42L95 48L27 50Z', { lift: 1 }],
  ] },
  presents: { w: 104, h: 100, parts: [
    ['lingon', 'M6 58L46 56L46 96L6 96Z'],
    ['birch', 'M50 48L98 50L98 96L50 96Z'],
    ['straw', 'M28 20L70 22L70 56L28 56Z'],
    ['straw', 'M22 57L30 57L30 96L22 96ZM70 49L79 49L79 96L70 96Z', { lift: 0.9 }],
    ['lingon', 'M45 21L53 21L53 56L45 56Z', { lift: 0.9 }],
    ['lingon', 'M49 21L36 8L32 18ZM49 21L62 8L66 18Z', { lift: 1.2 }],
  ] },
  spruce: { w: 100, h: 104, parts: [
    ['straw', 'M43 88L57 88L58 102L42 102Z'],
    ['spruce', 'M50 3L68 33L60 32L79 61L69 60L92 92L8 92L31 60L21 61L40 32L32 33Z'],
  ] },
  tree: 'spruce',
  candle: { w: 60, h: 110, parts: [
    ['snow', 'M18 44L42 42L43 106L17 106Z'],
    ['straw', 'M30 6C40 20 42 30 30 40C18 30 20 20 30 6Z', { lift: 1.6 }],
    ['lingon', 'M30 22C35 29 35 34 30 39C25 34 25 29 30 22Z', { lift: 0.8 }],
  ] },
  flame: { w: 44, h: 60, parts: [
    ['straw', 'M22 3C38 24 40 40 22 56C4 40 6 24 22 3Z'],
    ['lingon', 'M22 26C30 37 30 46 22 54C14 46 14 37 22 26Z', { lift: 0.8 }],
  ] },
  star: { w: 100, h: 96, parts: [['straw', star(50, 52, 47, 19, 5)]] },
  'straw-star': { w: 100, h: 100, parts: [
    ['straw', rays(50, 50, 46, 4), { s: 5 }],
    ['straw', rays(50, 50, 30, 4, Math.PI / 8), { s: 3.4, lift: 1 }],
    ['lingon', circle(50, 50, 5.5), { lift: 0.9 }],
  ] },
  sweater: { w: 100, h: 96, parts: [
    ['lingon', 'M30 10L42 17L58 17L70 10L97 34L85 51L75 43L76 92L24 92L25 43L15 51L3 34Z'],
    ['snow', 'M25 56L76 55L76 66L25 67Z', { lift: 0.9 }],
    ['snow', 'M40 15L60 15L57 22L43 22Z', { lift: 0.9 }],
  ] },
  envelope: { w: 104, h: 76, parts: [
    ['birch', 'M5 8L99 6L100 70L4 71Z'],
    ['birch', 'M6 8L52 44L98 7Z', { lift: 1.6 }],
    ['lingon', circle(52, 40, 7), { lift: 1 }],
  ] },
  chimney: { w: 80, h: 104, parts: [
    ['lingon', 'M20 26L60 26L64 102L16 102Z'],
    ['snow', 'M12 12C22 4 58 4 68 12L70 30L60 26L52 32L42 26L32 33L22 27L10 31Z', { lift: 1.4 }],
  ] },
  roof: { w: 120, h: 84, parts: [
    ['lingon', 'M4 80L60 16L116 80Z'],
    ['snow', 'M60 8L96 50L86 54L78 46L68 56L60 47L50 57L42 47L32 55L24 50Z', { lift: 1.5 }],
    ['birch', 'M80 34L80 14L94 14L94 50Z', { lift: 0.9 }],
  ] },
  moon: { w: 90, h: 100, parts: [['straw', 'M58 5A46 46 0 1 0 86 74A38 38 0 1 1 58 5Z']] },
  rosette: { w: 100, h: 124, parts: [
    ['lingon', 'M34 66L20 120L35 110L44 121L52 70ZM66 66L82 119L67 110L58 121L48 70Z'],
    ['straw', star(50, 44, 42, 34, 14), { lift: 1.8 }],
    ['birch', circle(50, 44, 19), { lift: 1 }],
  ] },
  scissors: { w: 100, h: 104, parts: [
    ['snow', 'M53 52L24 5L18 9L46 56Z'],
    ['snow', 'M47 52L76 5L82 9L54 56Z', { lift: 1.6 }],
    ['lingon', `${circle(32, 82, 15)}${circle(32, 82, 7.5)}M43 54L52 50L43 70L34 68Z`, { eo: true }],
    ['lingon', `${circle(68, 82, 15)}${circle(68, 82, 7.5)}M57 54L48 50L57 70L66 68Z`, { eo: true }],
  ] },

  /* ---- Fetch Request ---- */
  sock: { w: 100, h: 104, parts: [
    ['lingon', 'M34 10L64 10L65 54L88 70C97 77 95 91 84 93L58 96C44 96 34 86 34 72Z'],
    ['snow', 'M30 5L68 4L69 22L29 23Z', { lift: 1.2 }],
    ['snow', 'M78 64L90 72C96 78 94 90 84 93L72 94C82 86 84 74 78 64Z', { lift: 0.9 }],
  ] },
  laptop: { w: 104, h: 80, parts: [
    ['birch', 'M17 6L87 5L88 58L16 59Z'],
    ['night', 'M23 12L81 11L82 52L22 53Z', { lift: 0.8 }],
    ['birch', 'M6 60L98 59L102 73L2 74Z', { lift: 1.6 }],
  ] },
  can: { w: 64, h: 104, parts: [
    ['birch', 'M14 8L50 8L55 15L55 92L50 99L14 99L9 92L9 15Z'],
    ['lingon', 'M9 34L55 33L55 74L9 75Z', { lift: 0.8 }],
    ['straw', 'M22 46L42 46L32 64Z', { lift: 0.7 }],
  ] },
  spoon: { w: 50, h: 110, parts: [['snow', 'M25 4C39 4 43 22 39 33C36 41 29 43 28.5 48L30 100C30 107 20 107 20 100L21.5 48C21 43 14 41 11 33C7 22 11 4 25 4Z']] },
  ornament: { w: 90, h: 106, parts: [
    ['straw', 'M45 13a6 6 0 1 0 0.1 0', { s: 2.6 }],
    ['lingon', circle(45, 64, 36)],
    ['snow', 'M11 57L79 56L80 68L10 69Z', { lift: 0.8 }],
    ['straw', 'M37 21L53 21L54 31L36 31Z', { lift: 1.3 }],
  ] },

  /* ---- quiz categories ---- */
  note: { w: 96, h: 100, parts: [
    ['straw', `M34 18L84 8L84 22L40 31L40 80L34 80Z M78 14L84 14L84 70L78 70Z ${oval(27, 80, 13, 10)}${oval(71, 70, 13, 10)}`],
  ] },
  reel: { w: 110, h: 104, parts: [
    ['straw', 'M70 80L104 86L102 100L60 94Z'],
    ['birch', `${circle(50, 50, 44)}${circle(50, 50, 6)}${circle(50, 24, 10)}${circle(74.7, 42, 10)}${circle(65.3, 71, 10)}${circle(34.7, 71, 10)}${circle(25.3, 42, 10)}`, { eo: true }],
  ] },
  keyboard: { w: 104, h: 104, parts: [['birch', `M3 31L101 29L101 75L3 76Z${keys()}`, { eo: true }]] },
  snowflake: { w: 100, h: 100, parts: [['snow', snowflake(), { s: 6.5 }]] },

  /* ---- Merge, Rooftop Run and Derby ---- */
  coal: { w: 100, h: 92, parts: [
    [INK, 'M22 38L42 14L68 16L90 40L83 72L56 86L27 80L11 60Z'],
    ['birch', 'M26 39L43 19L55 31L38 48Z', { lift: 0.7 }],
    ['birch', 'M61 21L68 21L85 40L72 36Z', { lift: 0.7 }],
    ['birch', 'M45 60L62 56L55 73Z', { lift: 0.7 }],
  ] },
  gem: { w: 100, h: 92, parts: [
    ['lingon', 'M9 34L91 33L50 88Z'],
    ['lingon', 'M27 6L73 6L93 30L7 31Z', { lift: 1.6 }],
    ['snow', 'M34 11L48 11L40 25Z', { lift: 0.7 }],
  ] },
  sack: { w: 100, h: 104, parts: [
    ['straw', 'M30 30C10 50 7 94 28 99L72 99C93 94 90 50 70 30Z'],
    ['straw', 'M31 31L24 10L39 17L50 7L61 17L76 10L69 31Z', { lift: 1.4 }],
    ['lingon', 'M29 25L71 24L71 34L29 35Z', { lift: 1 }],
  ] },
  krampus: { w: 100, h: 104, parts: [
    ['birch', 'M33 40C20 28 17 12 25 2C28 15 35 24 43 32ZM67 40C80 28 83 12 75 2C72 15 65 24 57 32Z'],
    ['lingon', 'M26 34L74 34L82 60L67 92L50 100L33 92L18 60ZM31 52L45 57L43 64L31 59ZM69 52L55 57L57 64L69 59ZM35 76L41 71L45 78L50 71L55 78L59 71L65 76L50 88Z', { eo: true, lift: 1.8 }],
  ] },
  parachute: { w: 100, h: 104, parts: [
    ['birch', 'M8 44L46 86M36 44L49 86M64 44L51 86M92 44L54 86', { s: 1.8 }],
    ['lingon', 'M5 45C9 8 91 8 95 45L79 40L64 45L50 40L36 45L21 40Z', { lift: 2.2 }],
    ['snow', 'M36 45C36 24 42 14 50 14C58 14 64 24 64 45L50 40Z', { lift: 0.8 }],
    ['birch', 'M39 83L61 82L62 101L38 102Z', { lift: 1.8 }],
  ] },
  carrot: { w: 70, h: 110, parts: [
    ['spruce', 'M35 34L22 6L32 16L35 2L39 16L49 6L37 34Z'],
    ['straw', 'M14 36C14 26 56 26 56 36L39 103C37 108 33 108 31 103Z', { lift: 1.8 }],
  ] },
  padlock: { w: 90, h: 104, parts: [
    ['snow', 'M27 50L27 32A18 18 0 0 1 63 32L63 50', { s: 9 }],
    ['straw', `M12 46L78 45L79 100L11 101Z${circle(45, 68, 7)}M41 72L49 72L52 88L38 88Z`, { eo: true, lift: 2 }],
  ] },
  horse: { w: 96, h: 104, parts: [
    ['birch', 'M28 101L28 84C28 66 38 60 43 49L34 54L24 64L11 60L9 51L28 26L31 8L40 19C62 19 82 40 82 72L82 101Z'],
    ['night', circle(31, 38, 3), { lift: 0.6 }],
  ] },
  calendar: { w: 90, h: 100, parts: [
    ['birch', 'M9 12L81 11L82 95L8 96Z'],
    ['lingon', 'M8 11L82 10L82 34L8 35Z', { lift: 0.9 }],
    ['straw', 'M28 4L28 20M62 4L62 20', { s: 5, cap: 'round', lift: 1.2 }],
  ] },
  ruler: { w: 104, h: 104, parts: [['straw', `M2 37L100 35L101 65L3 67Z${marks()}`, { eo: true }]] },
  weight: { w: 100, h: 100, parts: [
    ['birch', `${circle(50, 20, 15)}${circle(50, 20, 7)}`, { eo: true }],
    ['birch', 'M38 32L62 32L66 44L80 44L94 96L6 96L20 44L34 44Z', { lift: 2 }],
    ['straw', 'M35 62L65 61L66 80L34 81Z', { lift: 0.8 }],
  ] },
  thermometer: { w: 60, h: 110, parts: [
    ['snow', 'M21 6L39 6L39 64C50 70 53 88 43 98C35 106 21 105 14 96C6 86 10 70 21 64Z'],
    ['lingon', `${circle(30, 84, 11)}M27 30L33 30L33 78L27 78Z`, { lift: 0.8 }],
  ] },
  tally: { w: 100, h: 80, parts: [
    ['straw', 'M18 10L20 70M36 9L38 70M54 10L55 71M72 9L74 70', { s: 5.5, cap: 'round' }],
    ['straw', 'M6 58L90 20', { s: 5.5, cap: 'round', lift: 1.2 }],
  ] },

  /* ---- decoration ---- */
  mitten: { w: 100, h: 104, parts: [
    ['lingon', 'M30 44C30 8 70 8 70 44L70 54L79 46C88 40 96 52 87 61L70 77L70 84L30 84Z'],
    ['snow', 'M25 80L75 79L76 99L24 100Z', { lift: 1.2 }],
  ] },
  bell: { w: 100, h: 100, parts: [
    ['lingon', circle(50, 86, 8.5)],
    ['straw', 'M50 6C56 6 59 11 58 16C75 22 77 45 79 63L90 78L10 78L21 63C23 45 25 22 42 16C41 11 44 6 50 6Z', { lift: 2 }],
  ] },
  heart: { w: 100, h: 96, parts: [
    ['straw', 'M50 92L9 46C-1 26 19 7 38 13C44 15 48 20 50 26C52 20 56 15 62 13C81 7 101 26 91 46Z'],
    ['birch', 'M50 74L24 45C18 33 29 24 39 27C45 29 48 34 50 40C52 34 55 29 61 27C71 24 82 33 76 45Z', { lift: 0.9 }],
  ] },
  pig: { w: 104, h: 96, parts: [
    ['straw', 'M14 50C5 46 6 34 13 38', { s: 3.2, cap: 'round' }],
    ['straw', `M14 52C14 31 34 25 54 25C70 25 82 31 88 41L98 45L98 59L89 61C87 71 81 77 75 79L75 93L64 93L62 81L41 81L39 93L28 93L28 77C18 71 14 63 14 52Z${circle(80, 45, 2.8)}`, { eo: true }],
    ['straw', 'M68 28L77 12L85 32Z', { lift: 1.2 }],
  ] },
  mug: { w: 104, h: 100, parts: [
    ['lingon', 'M74 40C96 38 96 74 71 74', { s: 8 }],
    ['lingon', 'M17 26L77 25L72 94L22 95Z', { lift: 2 }],
    ['snow', 'M19 42L76 41L75 53L20 54Z', { lift: 0.8 }],
  ] },

  /* ---- the stamps of the drawing round that are not above ---- */
  snowman: { w: 90, h: 110, parts: [
    ['snow', `${circle(45, 80, 26)}${circle(45, 47, 19)}${circle(45, 22, 13)}`],
    ['lingon', 'M29 33L61 32L62 39L50 40L54 56L46 57L43 40L29 40Z', { lift: 0.9 }],
    ['straw', 'M45 20L60 24L45 27Z', { lift: 1 }],
    ['night', `${circle(45, 68, 2.6)}${circle(45, 80, 2.6)}${circle(40, 17, 2)}${circle(50, 17, 2)}`, { lift: 0.5 }],
  ] },
  gift: { w: 100, h: 100, parts: [
    ['lingon', 'M14 40L86 39L87 96L13 97Z'],
    ['lingon', 'M9 26L91 25L92 41L8 42Z', { lift: 1.4 }],
    ['straw', 'M44 25L56 25L57 96L43 97Z', { lift: 0.9 }],
    ['straw', 'M50 25L31 6L25 19ZM50 25L69 6L75 19Z', { lift: 1.3 }],
  ] },
  candycane: { w: 80, h: 110, parts: [
    ['snow', 'M24 102L24 36A19 19 0 0 1 62 36L62 46', { s: 14 }],
    ['lingon', 'M24 96L24 36A19 19 0 0 1 62 36L62 44', { s: 14.5, dash: [7, 10], lift: 0.7 }],
  ] },
  bug: { w: 100, h: 100, parts: [
    ['birch', 'M26 44L7 35M24 58L4 58M28 72L9 84M74 44L93 35M76 58L96 58M72 72L91 84M43 15L34 3M57 15L66 3', { s: 5 }],
    ['birch', circle(50, 23, 13)],
    ['lingon', `${oval(50, 58, 29, 33)}${circle(37, 46, 5.5)}${circle(63, 46, 5.5)}${circle(35, 68, 5.5)}${circle(65, 68, 5.5)}`, { eo: true, lift: 2 }],
  ] },
};

/* The same list as the plan's table has it, for the style guide and for anyone who wants to see them all. */
const GROUPS = [
  ['Elves', ['elf-dress', 'elf-trousers', 'hat-tall', 'hat-bobble', 'hat-santa', 'beard', 'braid']],
  ['Rounds', ['reindeer', 'reindeer-run', 'sleigh', 'presents', 'spruce', 'candle', 'flame', 'star', 'straw-star', 'sweater', 'envelope', 'chimney', 'roof', 'moon', 'rosette', 'scissors']],
  ['Fetch Request', ['sock', 'laptop', 'can', 'spoon', 'ornament']],
  ['Quiz categories', ['note', 'reel', 'keyboard', 'snowflake']],
  ['Merge, Rooftop Run and Derby', ['coal', 'gem', 'sack', 'krampus', 'parachute', 'carrot', 'padlock', 'horse', 'calendar', 'ruler', 'weight', 'thermometer', 'tally']],
  ['Decoration', ['mitten', 'bell', 'heart', 'pig', 'mug']],
  ['Drawing stamps', ['tree', 'reindeer', 'snowman', 'gift', 'star', 'snowflake', 'candycane', 'can', 'mug', 'bug']],
];

const get = (name) => { let sh = LIB[name]; if (typeof sh === 'string') sh = LIB[sh]; return sh || null; };
const names = Object.keys(LIB);

/* One part, drawn the way it will be traced. */
function draw(g, part) {
  const [, d, o = {}] = part, path = new Path2D(d);
  if (o.s) {
    g.lineWidth = o.s; g.lineCap = o.cap || 'butt'; g.lineJoin = 'round';
    g.setLineDash(o.dash || []);
    g.stroke(path);
    g.setLineDash([]);
  } else g.fill(path, o.eo ? 'evenodd' : 'nonzero');
}
// Where a shape tears in two: a ragged line down its middle, the same for both halves.
function tearLine(sh, k, name) {
  const R = RNG(hash('tear|' + name)), w = sh.w * k, h = sh.h * k, pts = [];
  let drift = 0;
  for (let y = -4; y < h + 8; y += R.range(4, 9)) { drift = drift * 0.75 + R.sym(3.2); pts.push([w / 2 + drift + Math.sin(y / 14) * 3, y]); }
  return pts;
}
const traced = new Map();
function outline(name, sh, i, k, half) {
  const key = `${name}|${i}|${k.toFixed(3)}|${half || ''}`;
  let polys = traced.get(key);
  if (polys) return polys;
  const line = half ? tearLine(sh, k, name) : null;
  polys = Paper.trace((g) => {
    if (line) {
      const x = half === 'left' ? -8 : sh.w * k + 8;
      g.beginPath(); g.moveTo(x, -8); for (const p of line) g.lineTo(p[0], p[1]); g.lineTo(x, sh.h * k + 8); g.closePath(); g.clip();
    }
    g.scale(k, k);
    draw(g, sh.parts[i]);
  }, sh.w * k, sh.h * k, { scale: k < 0.8 ? 4 : 2, eps: k < 0.8 ? 0.55 : 1.05 });
  traced.set(key, polys);
  return polys;
}

/* The layers of a shape, for Paper.paintPiece. o: { width: how wide in px, seed, paper: another paper
   for its main part, half: 'left' or 'right' for one half of a shape that is torn in two }. */
function layers(name, o = {}) {
  const sh = get(name);
  if (!sh) return [];
  const key = typeof LIB[name] === 'string' ? LIB[name] : name;
  const k = (o.width || sh.w) / sh.w, seed = o.seed || hash(key), R = RNG(seed), edge = Math.min(Paper.env.edge, Math.max(0.35, k) * Paper.env.edge);
  if (sh.make) return sh.make({ k, seed, paper: o.paper });
  const cut = sh.parts.map((_, i) => outline(key, sh, i, k, o.half));
  // the main part is the biggest one: that is the part another paper replaces
  let main = 0, most = -1;
  cut.forEach((polys, i) => { if (!polys.length) return; const bb = Paper.bbox(polys), area = bb.w * bb.h; if (area > most) { most = area; main = i; } });
  const jit = Math.min(0.6, 0.6 * k);
  const out = [];
  sh.parts.forEach((part, i) => {
    const polys = cut[i].map((p) => p.map((q) => [q[0] + R.sym(jit), q[1] + R.sym(jit)]));
    if (!polys.length) return;
    const opt = part[2] || {}, first = out.length === 0;
    out.push({
      polys, paper: o.paper && i === main ? o.paper : part[0],
      lift: (opt.lift ?? (first ? 2 : 1.3)) * Math.max(0.5, Math.min(1.3, k)), ao: first ? 0.13 : 0.08, aoBlur: first ? 6 * Math.min(1, k) : 3,
      seed: seed + i * 13, wave: 0.05, edge,
    });
  });
  return out;
}

return { names, GROUPS, get, layers };
})();
