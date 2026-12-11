/* Paperitonttu dolls: every player's tonttu, as data.

   Seven lobby questions with three answers each. Each answer cuts or adds one
   thing on the tonttu, so there are 3^7 = 2187 of them. The hat colour is not an
   answer: it comes from the order players joined in (Paper.hatFor), so no two
   players in a room share one.

   Answers are an array of seven, each 0, 1, 2, or null for a question not
   answered yet. A part that is not answered yet stays plain. A code such as
   "0211021", or "02-1---" while answers are still out, is the same thing as a
   string, one figure a question.

   The tonttu is drawn in its own frame: x from its middle, y from the top of its
   head (0) to its feet (152), in a cell 108 wide. Holes are cut out of the doll,
   pieces of paper are glued on, and the hat is a piece of its own that sits on
   the head. paper.js paints all of it (Paper.paintPiece).

     Doll.look(answers)       the named look: what each answer chose
     Doll.parts(look, v)      the body, its holes, the glued pieces and the seat of the hat
     Doll.hat(o)              the hat, as the layers of one piece
     Doll.chain(o)            dolls cut from one folded strip, as the layers of one piece
     Doll.layers(answers, colour, o)   one whole tonttu with its hat, as one piece
     Doll.complete, code, read, same, distance, index, fromIndex, fromBits, random

   Needs: paper.js. Load it after paper.js and before parts.js. */
const Doll = (() => {
'use strict';
const { RNG, snip, circlePts, place, trace, DEG } = Paper;
const CW = Paper.CW || 108, DOLL_H = Paper.DOLL_H || 152;

/* ---------- the questions, and what each answer does ---------- */
// part: the part of the look a question decides. looks: what each of its three answers gives.
const QUESTIONS = [
  { part: 'pattern', q: 'Windows, Mac or Linux?', a: ['Windows', 'Mac', 'Linux'], looks: ['plain', 'dots', 'patch'] },
  { part: 'brim', q: 'Dark mode or light mode?', a: ['Dark', 'Light', 'Whatever'], looks: ['none', 'snow', 'down'] },
  { part: 'shape', q: 'Joulupukki should arrive…', a: ['Door', 'Chimney', 'Window'], looks: ['bobble', 'tall', 'nightcap'] },
  { part: 'front', q: 'This site uses piparit.', a: ['Accept all', 'Reject non-essential', 'Leave'], looks: ['buttons', 'belt', 'scarf'] },
  { part: 'chest', q: 'The best Christmas casserole?', a: ['Carrot', 'Lanttu', 'Maksa'], looks: ['heart', 'star', 'bell'] },
  { part: 'face', q: 'Deploy to production on 23 December?', a: ['Yes', 'Never', 'Sometimes'], looks: ['beard', 'braids', 'moustache'] },
  { part: 'outfit', q: 'Pikkujoulut outfit?', a: ['Full festive outfit', 'A little accessory', "Whatever's clean"], looks: ['dress', 'trousers', 'hoodie'] },
];
const N = QUESTIONS.length;
// What a part is before its question is answered.
const PLAIN = { pattern: 'plain', brim: 'none', shape: 'plain', front: null, chest: null, face: null, outfit: 'plain' };
/* Other ways to draw a few of the answers, tried next to the ones chosen. A look can carry them
   in alt: { chest: 'raisin' } draws the raisin where the bell would be. */
const ALTERNATIVES = {
  chest: ['raisin'],            // a raisin cut in the chest for maksa, in place of the bell
  front: ['cutter', 'belt-plain'],   // buttons cut with a cookie cutter; a belt with no buckle
  patch: ['hat'],               // a patch cut from another hat colour, in place of the craft papers
  scarf: ['hat'],               // a scarf in the hat colour, in place of a snow white one (plan 2.6: a player's colour is on the hat and nowhere else)
  hood: ['night'],              // a hoodie's hood with its inside showing, in night paper, in place of the hood cut with the doll
  hoodbelt: ['strap', 'strings'],   // on a hoodie: a straw strap, or a buckle on the drawstrings, in place of the belt
  face: ['snow'],               // a snow white moustache, in place of a straw one
  nightcap: ['same'],           // every nightcap flops the same way, in place of each its own way
};

/* ---------- answers ---------- */
const one = (x) => (x === 0 || x === 1 || x === 2 ? x : x === '0' || x === '1' || x === '2' ? Number(x) : null);
// Seven answers from anything a phone or a page may send: an array, or a code such as "02-1---".
function read(a) {
  if (typeof a === 'string') return Array.from({ length: N }, (_, i) => one(a[i]));
  if (a && typeof a === 'object' && !Array.isArray(a) && Array.isArray(a.answers)) a = a.answers;
  return Array.from({ length: N }, (_, i) => one(Array.isArray(a) ? a[i] : null));
}
const complete = (a) => read(a).every((x) => x !== null);
// One figure a question, and a dash for one not answered yet: "0211021", "02-1---".
const code = (a) => read(a).map((x) => (x === null ? '-' : String(x))).join('');
// Two tonttus that are cut the same: both done, and every answer the same. The hat colours differ anyway.
const same = (a, b) => { const x = read(a), y = read(b); return complete(x) && complete(y) && x.every((v, i) => v === y[i]); };
// How many questions two players answered differently. A question one of them has not answered counts.
const distance = (a, b) => { const x = read(a), y = read(b); return x.reduce((n, v, i) => n + (v !== y[i] ? 1 : 0), 0); };
// The number of a finished tonttu, 0 to 2186, and back.
const index = (a) => { const x = read(a); return complete(x) ? x.reduce((n, v) => n * 3 + v, 0) : -1; };
const fromIndex = (n) => { const out = []; let v = Math.max(0, Math.min(2186, Math.floor(n))); for (let i = 0; i < N; i++) { out.unshift(v % 3); v = Math.floor(v / 3); } return out; };
// The six digits of the old lobby game: trousers, star, buttons, beard, bobble hat, snow brim.
function fromBits(bits) {
  const b = typeof bits === 'string' ? [...bits].map(Number) : (bits || []);
  if (!b.length) return read(null);
  const on = (i) => b[i] === 1;
  return [0, on(5) ? 1 : 0, on(4) ? 0 : 1, on(2) ? 0 : 1, on(1) ? 1 : 0, on(3) ? 0 : 1, on(0) ? 1 : 0];
}
// What a player of Paper.players answered: answers, a code, or the old six digits.
const answersOf = (p) => (!p ? read(null) : p.answers != null ? read(p.answers) : p.code != null ? read(p.code) : p.bits ? fromBits(p.bits) : read(null));
const random = (R = Math.random) => Array.from({ length: N }, () => Math.floor(R() * 3) % 3);

// Other drawings for some answers, from an object or from words such as "chest:raisin front:cutter".
function altOf(s) {
  if (!s) return {};
  if (typeof s === 'object') return { ...s };
  const o = {};
  for (const part of String(s).split(/[\s,]+/)) { const [k, v] = part.split(':'); if (k && v) o[k] = v; }
  return o;
}
// The named look. alt: other drawings for some answers (ALTERNATIVES).
function look(a, alt = null) {
  const x = read(a), out = { ...PLAIN, answers: x, alt: altOf(alt) };
  QUESTIONS.forEach((q, i) => { if (x[i] !== null) out[q.part] = q.looks[x[i]]; });
  out.glasses = out.outfit === 'trousers';
  return out;
}

/* ---------- small geometry ---------- */
const ellipse = (cx, cy, rx, ry, rot = 0, n = 40) => { const c = Math.cos(rot), s = Math.sin(rot), o = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, x = Math.cos(a) * rx, y = Math.sin(a) * ry; o.push([cx + x * c - y * s, cy + x * s + y * c]); } return o; };
const shift = (pts, dx, dy) => pts.map(([x, y]) => [x + dx, y + dy]);
const mirror = (pts) => pts.map(([x, y]) => [-x, y]).reverse();
// A line this thick, as a polygon: for slits and strings.
function strip(pts, w) {
  const L = [], Rr = [], n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    let dx = b[0] - a[0], dy = b[1] - a[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
    L.push([pts[i][0] - dy * w / 2, pts[i][1] + dx * w / 2]); Rr.push([pts[i][0] + dy * w / 2, pts[i][1] - dx * w / 2]);
  }
  return [...L, ...Rr.reverse()];
}
// A cookie: a disc with a fluted edge.
const fluted = (cx, cy, r, n = 9) => { const o = []; for (let i = 0; i < n * 4; i++) { const a = i / (n * 4) * Math.PI * 2; o.push([cx + Math.cos(a) * r * (1 + 0.1 * Math.cos(a * n)), cy + Math.sin(a) * r * (1 + 0.1 * Math.cos(a * n))]); } return o; };
// Where two segments cross, or null.
function cross(a, b, c, d) {
  const r = [b[0] - a[0], b[1] - a[1]], q = [d[0] - c[0], d[1] - c[1]], den = r[0] * q[1] - r[1] * q[0];
  if (Math.abs(den) < 1e-9) return null;
  const t = ((c[0] - a[0]) * q[1] - (c[1] - a[1]) * q[0]) / den, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den;
  return t > 0 && t < 1 && u > 0 && u < 1 ? [a[0] + t * r[0], a[1] + t * r[1]] : null;
}
// The side of a strip on the inside of a tight bend crosses itself. The loop is cut out, as scissors would.
function unloop(pts) {
  const out = pts.slice();
  for (let i = 0; i < out.length - 3; i++) {
    for (let j = out.length - 2; j > i + 1; j--) {
      const p = cross(out[i], out[i + 1], out[j], out[j + 1]);
      if (p) { out.splice(i + 1, j - i, p); break; }
    }
  }
  return out;
}
const inside = (pt, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi) c = !c; } return c; };

/* ---------- the doll's own variation: no two in a chain are cut quite alike ---------- */
const STILL = { hx: 0, hy: 0, hs: 1, ht: 0, sh: 0, hem: 1, hemY: 0, leg: 0, boot: 0, foot: 0 };
const vary = (R) => ({ hx: R.sym(2.2), hy: R.sym(1.6), hs: R.range(0.95, 1.06), ht: R.sym(0.25), sh: R.sym(1.3), hem: R.range(0.93, 1.07), hemY: R.sym(1.6), leg: R.sym(1.6), boot: R.sym(2.2), foot: R.range(0, 2) });

/* ---------- where things go on the face ----------
   The hat sits on the head. A brim pulled down sits lower, over the eyes, and when there are glasses it
   rests on them and pushes them down the nose. A moustache stays under the brim and under the glasses. */
function face(lk, v = STILL) {
  const fx = 1.5 + v.hx, fy = 19 + v.hy, glassR = 5;   // glassR: the outer radius of a lens
  let seat = fy - 9, glassesY = fy + 5;
  if (lk.brim === 'down') {
    if (lk.glasses) { glassesY = fy + 9.5; seat = glassesY - glassR + 1.4 - 11; }   // the brim rests on the rims
    else seat = fy - 3;
  }
  const brimLow = seat + (lk.brim === 'down' ? 11 : lk.brim === 'snow' ? 7.5 : 6.5);
  const glassesLow = lk.glasses ? glassesY + glassR : -Infinity;
  const tache = Math.max(fy + 9.6, brimLow + 3, glassesLow - 1.5);
  const beardTop = brimLow + 1.5;
  const scarfTop = Math.max(fy + 8.6, lk.glasses ? glassesLow - 1.2 : -Infinity);
  return { fx, fy, seat, brimLow, glassesY, glassR, tache, beardTop, scarfTop };
}

/* Where the things on the front go, for each outfit: the cut in the chest, the cookie buttons, the belt
   and, on a hoodie, the pocket. Nothing glued covers a hole, and the buttons stay clear of the cut. */
const FRONT = {
  plain: { chest: 66, buttons: [[0.5, 84.2], [0.5, 93], [0.5, 101.8]], br: 4, belt: [87, 4.4, 20.5] },
  dress: { chest: 65, buttons: [[0.5, 87.2], [0.5, 94.8], [0.5, 102.4]], br: 3.6, belt: [80.4, 4.4, 15.8] },
  trousers: { chest: 66, buttons: [[0.5, 85], [0.5, 94.2], [0.5, 103.4]], br: 4.2, belt: [88.4, 4.4, 17.5] },
  hoodie: { chest: 65, buttons: [[-10.4, 81.1], [-3.4, 82.3], [7.4, 80.9]], br: 4.2, belt: [84.7, 4.4, 20.2], pocket: [80.5, 94] },
};

/* ---------- the body: one silhouette, and the holes the scissors leave ---------- */
function body(lk, v = STILL) {
  const hw = CW / 2 + 0.8, lg = v.leg, n = v.hx * 0.6, out = [];
  out.push(ellipse(1.5 + v.hx, 19 + v.hy, 16.5 * v.hs, 18.5 * v.hs, 0.08 + v.ht));
  const top = [[-6 + n, 33], [7 + n, 33], [8, 40], [16, 42 + v.sh], [hw, 52], [hw, 65]];
  const arm = [[-17, 58 - v.sh], [-hw, 64], [-hw, 51], [-15, 42 - v.sh], [-7 + n, 40]];
  const legs = (y0, y1) => [[20 + lg, y0], [21 + lg, 137], [29 + lg + v.boot, 139], [30 + lg + v.boot, 150], [5 + lg, 150], [6 + lg * 0.5, y1],
    [-5 - lg * 0.5, y1], [-4 - lg, 150 - v.foot], [-27 - lg, 150 - v.foot], [-26 - lg, 141], [-19 - lg, 138], [-18 - lg, y0]];
  switch (lk.outfit) {
    case 'trousers':
      out.push([...top, [19, 58 + v.sh], [20, 90], [26, 95 + v.hemY], [25 + lg, 137], [33 + lg + v.boot, 139], [34 + lg + v.boot, 150], [8 + lg, 150], [4, 114],
        [-3, 114], [-7 - lg, 150 - v.foot], [-32 - lg, 150 - v.foot], [-31 - lg, 141], [-24 - lg, 138], [-25, 95 - v.hemY], [-19, 90], ...arm]);
      break;
    case 'hoodie': {
      // boxy, down to the hips, with a band at the hem and trousers under it. A belt pulls it in at the middle.
      const cinch = lk.front === 'belt' && lk.alt.hoodbelt !== 'strings', [by, bh] = FRONT.hoodie.belt;
      const side = (y) => 21 + 3 * (y - 61) / 34.5;   // half the width of the hoodie at y, about x 0.5
      const waist = (sd) => (cinch ? [[0.5 + sd * side(by - 1.3), by - 1.3], [0.5 + sd * 20.4, by + 0.2], [0.5 + sd * 20.4, by + bh - 0.2], [0.5 + sd * side(by + bh + 1.4), by + bh + 1.4]] : []);
      const H = [[-6 + n, 33], [7 + n, 33], [8, 39], [17, 41 + v.sh], [hw, 51], [hw, 66], [21.5, 61 + v.sh], ...waist(1), [24.5, 95.5], [23.2, 100.5 + v.hemY * 0.5], [21.5, 101],
        [23 + lg, 137], [31 + lg + v.boot, 139], [32 + lg + v.boot, 150], [7 + lg, 150], [3.5, 112], [-2.5, 112], [-6 - lg, 150 - v.foot], [-30 - lg, 150 - v.foot], [-29 - lg, 141], [-22 - lg, 138],
        [-20.5, 101], [-22.2, 100.5 - v.hemY * 0.5], [-23.5, 95.5], ...waist(-1).reverse(), [-20.5, 61 - v.sh], [-hw, 65], [-hw, 50], [-16, 41 - v.sh], [-7 + n, 39]];
      // the hood, down behind the head: cut with the doll, it stands out on both sides of the neck
      out.push(H, lk.alt.hood === 'night' ? hoodOf(v).shell : HOOD.map(([x, y]) => [x + v.hx * 0.4, y]));
      break;
    }
    case 'dress': {
      // a party dress: fitted to the waist, then a wide skirt with a hem cut by pinking shears
      const W = 41 * v.hem, teeth = 9, y0 = 105, y1 = 109.5;
      const hem = [];
      for (let j = 0; j <= teeth * 2; j++) hem.push([W - j * W / teeth, j % 2 ? y1 + v.hemY * (j / teeth - 1) * 0.6 : y0 + v.hemY * (j / teeth - 1) * 0.6]);
      out.push([...top, [19, 58 + v.sh], [15.8, 78], [16.5, 82.5], [-15.5, 82.5], [-14.8, 78], ...arm]);
      out.push([[15.8, 77.5], [24, 86], [W, y0 + v.hemY * -0.6], ...hem.slice(1, -1), [-W, y0 + v.hemY * 0.6], [-23, 86], [-14.8, 77.5]]);
      out.push(legs(100, 112));
      break;
    }
    default: {
      // the plain doll of a folded chain, as the Census has it
      const hem = 33 * v.hem;
      out.push([...top, [19, 58 + v.sh], [hem, 106 + v.hemY], [20 + lg, 107], [21 + lg, 137], [29 + lg + v.boot, 139], [30 + lg + v.boot, 150], [5 + lg, 150], [6 + lg * 0.5, 109],
        [-5 - lg * 0.5, 109], [-4 - lg, 150 - v.foot], [-27 - lg, 150 - v.foot], [-26 - lg, 141], [-19 - lg, 138], [-18 - lg, 107], [-hem, 106 - v.hemY], ...arm]);
    }
  }
  return out;
}

/* ---------- the hood of a hoodie ----------
   HOOD is the hood down behind the head, cut with the doll. With alt hood 'night' it is drawn another
   way: its outside is cut with the doll and rises over each shoulder, and its inside is a second piece,
   of night paper, from under the jaw down to a point at the front, where the drawstrings come out. */
const HOOD = [[-19.5, 45], [-20.5, 36], [-16.5, 28], [-9, 33], [1.5, 35], [12, 33], [19.5, 28], [23, 36], [21.5, 45]];
function hoodOf(v = STILL) {
  const cx = 1.5 + v.hx, cy = 19 + v.hy, nx = 0.5 + v.hx * 0.6, rot = 0.08 + v.ht, c = Math.cos(rot), s = Math.sin(rot);
  const both = (right) => [...right.map(([x, y]) => [cx + x, y]), ...right.map(([x, y]) => [cx - x, y]).reverse()];
  const shell = both([[0, 30.5], [10, 31], [15.5, 31.2], [22, 32.2], [27, 34.8], [29.8, 38.8], [30, 43.4], [27.6, 47.8], [22.4, 51.4], [11, 54.4], [0, 55.4]]);
  // the edge of the head, a little larger: a is 0 at its side and 1.57 under the chin
  const head = (a, sd) => { const x = sd * Math.cos(a) * (16.5 * v.hs + 0.9), y = Math.sin(a) * (18.5 * v.hs + 0.9); return [cx + x * c - y * s, cy + x * s + y * c]; };
  const jaw = (sd) => [0.84, 0.93, 1.02].map((a) => head(a, sd));
  const outer = [[15.4, 34.4], [20.6, 35.6], [24, 38.2], [25, 41.6], [23.4, 45.2], [19.4, 47.6], [13.2, 49.2], [6, 50.2]];
  const vee = [nx + 0.3, 45.2], tip = [nx + 0.3, 50.6];
  const lining = [
    ...outer.map(([x, y]) => [cx + x, y]), tip, ...outer.map(([x, y]) => [cx - x, y]).reverse(),
    ...jaw(-1), [nx - 6.8, 38], [nx - 3.1, 42.4], vee, [nx + 3.7, 42.4], [nx + 7.4, 38], ...jaw(1).reverse(),
  ];
  return { shell, lining, vee };
}

// The shapes cut in the chest, centred on x 0.5 at height cy.
const HEART = [[0.5, 76], [-9.5, 65.5], [-9, 59.5], [-4.8, 57.3], [0.5, 61], [5.8, 57.3], [10, 59.5], [10.5, 65.5]];
const BELL = [[0.5, 55.6], [3.6, 56.5], [5.5, 59], [6.2, 63.4], [7, 68.3], [8.5, 71.3], [10.6, 73.2], [10.4, 75.1], [-9.4, 75.1], [-9.6, 73.2], [-7.5, 71.3], [-6, 68.3], [-5.2, 63.4], [-4.5, 59], [-2.6, 56.5]];
function chestCut(kind, cy) {
  const dy = cy - 66;
  if (kind === 'heart') return [shift(HEART, 0, dy)];
  if (kind === 'star') { const o = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 4.4 : 10.5; o.push([0.5 + Math.cos(a) * r, cy + Math.sin(a) * r]); } return [o]; }
  if (kind === 'bell') return [shift(BELL, 0, dy), circlePts(0.5, cy + 11.2, 2.2, 12)];
  if (kind === 'raisin') {   // a fat raisin, wrinkled
    const o = [];
    for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2, r = 1 + 0.09 * Math.sin(a * 5 + 0.7) + 0.05 * Math.sin(a * 3); o.push([0.5 + Math.cos(a) * 9 * r, cy + 1 + Math.sin(a) * 6.6 * r]); }
    return [place([shift(o, -0.5, -cy - 1)], 0.5, cy + 1, -16)[0]];
  }
  return [];
}

/* Everything one doll is made of, in its own frame. Returns
   { body, holes, holeKinds, glued: [{ kind, paper, lift, polys, onPaper, overHole }], seat: [x, y], face, front }.
   holeKinds: what each hole is (chest, pocket, cookies, belt). paper 'hat' stands for the hat colour.
   onPaper: it lies on the doll, all of it. overHole: the kinds of hole it may cover (cookies peeking out
   of a pocket, a buckle over the belt slit, a belt across a pocket). */
const buckleOf = (c, w = 3.6, h = 3.9) => [[[c[0] - w, c[1] - h], [c[0] + w, c[1] - h], [c[0] + w, c[1] + h], [c[0] - w, c[1] + h]], [[c[0] - w + 2, c[1] - h + 2], [c[0] - w + 2, c[1] + h - 2], [c[0] + w - 2, c[1] + h - 2], [c[0] + w - 2, c[1] - h + 2]]];
function parts(lk, v = STILL) {
  const f = face(lk, v), fr = FRONT[lk.outfit] || FRONT.plain, holes = [], holeKinds = [], glued = [];
  const put = (kind, paper, lift, polys, o = {}) => glued.push({ kind, paper, lift, polys, ...o });
  const cut = (kind, ...polys) => { for (const p of polys) { holes.push(p); holeKinds.push(kind); } };
  const hoodie = lk.outfit === 'hoodie', hood = hoodie && lk.alt.hood === 'night' ? hoodOf(v) : null, hb = lk.front === 'belt' && hoodie ? (lk.alt.hoodbelt || 'belt') : null;
  // the cut in the chest
  if (lk.chest) cut('chest', ...chestCut(lk.alt.chest === 'raisin' && lk.chest === 'bell' ? 'raisin' : lk.chest, fr.chest));
  // a hoodie's pocket is cut on three sides, so it lifts a little: the fourth side is a fold
  if (fr.pocket) {
    const [t, b] = fr.pocket;
    cut('pocket', strip([[-16.2, b], [-11.2, t], [12.2, t], [17.2, b]], 1.6));
  }
  const cookies = lk.front === 'buttons', cutter = cookies && lk.alt.front === 'cutter';
  if (cutter) for (const [x, y] of fr.buttons) cut('cookies', fluted(x, y, fr.br * 0.85, 8));
  // a belt is a slit with a buckle over it. On a hoodie it is a strip glued on round the middle, over the pocket.
  if (lk.front === 'belt' && !hoodie) { const [y, h, w] = fr.belt; cut('belt', [[-w + 0.5, y], [w + 0.5, y + 0.2], [w + 0.5, y + h], [-w + 0.5, y + h - 0.2]]); }

  // what is glued on, bottom first
  if (hood) {
    // the inside of the hood, and the drawstrings that come out where its two sides meet under the chin
    put('hood', 'night', 0.8, [hood.lining], { onPaper: true });
    const [vx, vy] = hood.vee, ends = [[vx - 3.1, 52.4], [vx + 3.5, 52]];
    put('strings', 'straw', 0.6, [strip([[vx - 1.9, vy + 0.8], [vx - 2.6, vy + 3.6], ends[0]], 1.3), strip([[vx + 2.1, vy + 0.8], [vx + 2.9, vy + 3.4], ends[1]], 1.3),
      ...ends.map(([x, y]) => circlePts(x, y + 0.3, 1.25, 9))], { onPaper: true });
  } else if (hoodie) {   // the drawstrings of the hood, under everything at the neck
    put('strings', 'straw', 0.6, [strip([[f.fx - 3.6, 39.5], [f.fx - 4.1, 46], [f.fx - 4.4, 52.5]], 1.3), strip([[f.fx + 3.4, 39.5], [f.fx + 3.9, 46], [f.fx + 4.5, 51.5]], 1.3)], { onPaper: true });
  }
  if (cookies && !cutter && fr.pocket) put('buttons', 'straw', 0.9, fr.buttons.map(([x, y]) => fluted(x, y, fr.br, 9)), { onPaper: true, overHole: ['pocket'] });
  if (fr.pocket) { const [t, b] = fr.pocket; put('pocket', 'birch', 0.7, [[[-14.6, b - 0.4], [-10.2, t + 1.2], [11.2, t + 1.2], [15.6, b - 0.4]]], { onPaper: true }); }
  if (cookies && !cutter && !fr.pocket) put('buttons', 'straw', 0.9, fr.buttons.map(([x, y]) => fluted(x, y, fr.br, 9)), { onPaper: true });
  if (hb === 'belt' || hb === 'strap') {
    // round the middle of the hoodie, over the pocket: a belt of night paper, or a strap of straw with a dark buckle
    const [y, h, w] = fr.belt;
    put('belt', hb === 'strap' ? 'straw' : 'night', 0.75, [[[-w + 0.5, y + 0.1], [w + 0.5, y], [w + 0.5, y + h], [-w + 0.5, y + h - 0.1]]], { onPaper: true, overHole: ['pocket'] });
    if (lk.alt.front !== 'belt-plain') put('buckle', hb === 'strap' ? 'night' : 'straw', 0.8, buckleOf([0.5, y + h / 2]), { onPaper: true });
  } else if (hb === 'strings') {
    // a buckle the two drawstrings go through, under the chin
    put('buckle', 'straw', 0.8, hood ? buckleOf([hood.vee[0] + 0.3, 49.6], 4.6, 2.8) : buckleOf([f.fx - 0.1, 46.4], 5.6, 2.8), { onPaper: true });
  } else if (lk.front === 'belt' && lk.alt.front !== 'belt-plain') {
    const [y, h] = fr.belt;
    put('buckle', 'straw', 0.8, buckleOf([0.5, y + h / 2]), { onPaper: true, overHole: ['belt'] });
  }
  if (lk.front === 'scarf') {
    const t = f.scarfTop, x = f.fx - 1.5, paper = lk.alt.scarf === 'hat' ? 'hat' : 'snow';
    // on a hoodie it is wound tighter, so the hood shows on both sides of it
    const sx = lk.outfit === 'hoodie' ? 0.84 : 1, tight = (polys) => polys.map((p) => p.map(([px, py]) => [x + (px - x) * sx, py]));
    put('scarf', paper, 1.1, tight([[[x - 17.8, t + 0.2], [x - 9, t + 1.9], [x, t + 2.4], [x + 9, t + 1.7], [x + 18.4, t - 0.2], [x + 19, t + 6], [x + 17.4, t + 13.2],
      [x + 8, t + 14.8], [x, t + 15.2], [x - 8, t + 14.6], [x - 16.4, t + 13], [x - 18.6, t + 6]]]));
    // the end that hangs down, with a fringe cut into it, and the wrap that crosses over the knot
    const ty = t + 11, end = 57.5;
    put('scarf', paper, 1.4, tight([[[x + 5.5, ty], [x + 12.6, ty - 1.2], [x + 17.4, end - 2.6], [x + 16.9, end + 0.4], [x + 15.6, end - 1.6], [x + 14.6, end + 1.1], [x + 13.3, end - 1.1], [x + 12.2, end + 1.6], [x + 11.4, end - 0.9]],
      [[x - 3, t + 3.6], [x + 10.5, t + 1.6], [x + 13.8, t + 13.4], [x + 1.5, t + 15.4]]]));
  }
  if (lk.face === 'beard') {
    // a big beard, from just under the hat to the top of the chest, its sides cut in waves
    const x = f.fx, t = f.beardTop, L = 54.2 - t;
    const at = ([w, u]) => [x + w, t + u * L];
    put('beard', 'snow', 1.3, [[[-15.8, 0], [-8, 0.09], [-2.6, 0.155], [0, 0.125], [2.6, 0.155], [8, 0.09], [15.8, 0], [16.6, 0.12], [14.6, 0.22], [15.2, 0.33], [12.4, 0.44], [12.4, 0.55],
      [9.2, 0.65], [8.8, 0.75], [5.4, 0.84], [3.8, 0.92], [0.5, 1], [-1.4, 0.93], [-4, 0.86], [-7.4, 0.77], [-8.4, 0.66], [-11.6, 0.56], [-11.9, 0.45], [-14.6, 0.34], [-14.2, 0.23], [-16.4, 0.12]].map(at)]);
  }
  if (lk.face === 'moustache') {
    const c = [f.fx, f.tache], wing = [[0.2, -2.3], [4, -3.3], [8.4, -2.7], [11.4, -0.9], [13.2, -2.9], [13.6, -6], [15.7, -4.6], [15.5, -0.8], [12.9, 2.6], [8.2, 3.5], [3.8, 2.8], [0.2, 3.1]];
    const w = [...wing, ...mirror(wing)].map(([x, y]) => [c[0] + x, c[1] + y]);
    put('moustache', lk.alt.face === 'snow' ? 'snow' : 'straw', 1.3, [w]);
  }
  if (lk.face === 'braids') {
    for (const sd of [-1, 1]) put('braids', 'straw', 1.2, [[[sd * 14 + f.fx, 20], [sd * 20 + 1.5, 26], [sd * 16 + 1.5, 32], [sd * 22 + 1.5, 38], [sd * 17 + 1.5, 44], [sd * 23 + 1.5, 50], [sd * 19.5 + 1.5, 57], [sd * 25 + 1.5, 62],
      [sd * 15 + 1.5, 62], [sd * 17.5 + 1.5, 55], [sd * 12.5 + 1.5, 49], [sd * 16.5 + 1.5, 43], [sd * 11.5 + 1.5, 37], [sd * 15.5 + 1.5, 31], [sd * 10.5 + 1.5, 26]]]);
  }
  if (lk.glasses) {
    const y = f.glassesY, polys = [];
    const r = f.glassR, dx = r + 1.9;
    for (const sd of [-1, 1]) polys.push(circlePts(f.fx + sd * dx, y, r, 22), circlePts(f.fx + sd * dx, y, r - 1.7, 18).reverse());
    put('glasses', 'night', 1, polys, { onPaper: true });
    put('glasses', 'night', 1, [[[f.fx - 2.2, y - 1.5], [f.fx, y - 2.4], [f.fx + 2.2, y - 1.5], [f.fx + 2.2, y - 0.1], [f.fx, y - 0.9], [f.fx - 2.2, y - 0.1]]], { onPaper: true });
  }
  return { body: body(lk, v), holes, holeKinds, glued, seat: [f.fx, f.seat], face: f, front: fr, hood };
}

/* ---------- hats ---------- */
// The thread a patch is stitched on with, and the paper of a patch on a hat of this colour.
const lum = (hex) => { const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '')); if (!m) return 0.3; const n = parseInt(m[1], 16); return [n >> 16, (n >> 8) & 255, n & 255].map((c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }).reduce((a, c, i) => a + c * [0.2126, 0.7152, 0.0722][i], 0); };
const colourOf = (c) => (c in Paper.FLAT ? Paper.FLAT[c] : c);
/* A patch is a scrap from the craft table: straw on a dark hat, spruce on a light one.
   alt 'hat': a scrap of another hat colour, the one of the sixteen that differs most in lightness. */
function patchPaper(colour, alt) {
  const L = lum(colourOf(colour));
  if (alt === 'hat') {
    const list = Paper.hatColours ? Paper.hatColours() : [];
    let best = null, d = -1;
    for (const c of list) { const dd = Math.abs(lum(c) - L) + (c.toLowerCase() === String(colour).toLowerCase() ? -9 : 0); if (dd > d) { d = dd; best = c; } }
    return best || 'straw';
  }
  return L > 0.3 ? 'spruce' : 'straw';
}
const threadOn = (paper) => (lum(colourOf(paper)) > 0.3 ? 'night' : 'snow');

/* The outline of each hat shape, in its own frame: the middle of its lower edge at 0, 0, k = 1.
   side: which way a nightcap flops, 1 to the right, -1 to the left. fit: 'full' on a doll, 'small'
   on a token or a tag, where a nightcap's end hangs higher so it stays clear of the face. */
function hatShape(shape, R, side = 1, fit = 'full') {
  const lean = R.sym(shape === 'tall' ? 8 : shape === 'bobble' ? 4 : 3);
  const base = (bw) => [[-bw, 4], [-bw * 0.3, 6.5], [bw * 0.4, 6], [bw, 3]];
  if (shape === 'bobble') {
    const bw = R.range(26, 28), hg = R.range(30, 34);
    return { bw, hg, lean, tip: [lean, -hg], ball: 9, stripes: [0.34, 0.7], thick: 0.18,
      pts: [...base(bw), [bw * 0.88 + lean * 0.3, -hg * 0.5], [bw * 0.52 + lean * 0.7, -hg * 0.88], [lean + 4, -hg], [lean - 5, -hg * 0.98], [-bw * 0.56 + lean * 0.7, -hg * 0.84], [-bw * 0.9 + lean * 0.3, -hg * 0.46]],
      patch: { x: -bw * 0.3 + lean * 0.2, y: -hg * 0.45, s: bw * 0.5 },
      dots: [[-bw * 0.45 + lean * 0.2, -hg * 0.32, bw * 0.15], [bw * 0.4 + lean * 0.4, -hg * 0.48, bw * 0.15], [-bw * 0.08 + lean * 0.6, -hg * 0.72, bw * 0.13]] };
  }
  if (shape === 'tall') {
    const bw = R.range(23.5, 25.5), hg = R.range(62, 72), bend = (R() < 0.5 ? -1 : 1) * R.range(7, 12);
    return { bw, hg, lean, tip: [lean + bend * 1.5, -hg], stripes: [0.25, 0.53], thick: 0.14,
      pts: [...base(bw), [bw * 0.6 + lean * 0.3, -hg * 0.42], [lean + bend * 0.7, -hg * 0.84], [lean + bend * 1.7, -hg], [lean - bend * 0.15, -hg * 0.8], [-bw * 0.52 + lean * 0.3, -hg * 0.4]],
      patch: { x: (bend > 0 ? -1 : 1) * bw * 0.28 + lean * 0.15, y: -hg * 0.24, s: bw * 0.48 },
      dots: [[-bw * 0.36 + lean * 0.15, -hg * 0.2, bw * 0.16], [bw * 0.32 + lean * 0.25, -hg * 0.3, bw * 0.16], [lean * 0.45 + bend * 0.12, -hg * 0.5, bw * 0.14]] };
  }
  if (shape === 'nightcap') {
    /* A long cap that has flopped over and hangs down at the side, as if it caught on the window frame.
       It is cut along a curve: its spine rises, bends over and falls, and the cap narrows to its tassel. */
    const bw = R.range(24.5, 26), rise = R.range(40, 44), small = fit === 'small';
    const reach = small ? R.range(23, 25) : R.range(31, 34), drop = small ? -R.range(19, 22) : -R.range(4, 9);
    const P = [[0, 0], [side * 1.5, -rise * 0.95], [side * reach * 0.58, -rise * 1.28], [side * reach, drop]];
    const at = (t) => { const u = 1 - t; return [0, 1].map((k) => u * u * u * P[0][k] + 3 * u * u * t * P[1][k] + 3 * u * t * t * P[2][k] + t * t * t * P[3][k]); };
    const tan = (t) => { const u = 1 - t; const d = [0, 1].map((k) => 3 * u * u * (P[1][k] - P[0][k]) + 6 * u * t * (P[2][k] - P[1][k]) + 3 * t * t * (P[3][k] - P[2][k])); const l = Math.hypot(d[0], d[1]) || 1; return [d[0] / l, d[1] / l]; };
    const half = (t) => bw * Math.pow(1 - t, 1.25) + 2.4 * t;
    const nrm = (t) => { const [dx, dy] = tan(t); return [-dy, dx]; };
    const steps = 18, right = [], left = [];
    for (let i = 1; i <= steps; i++) { const t = i / steps, p = at(t), nn = nrm(t), w = half(t); right.push([p[0] + nn[0] * w, p[1] + nn[1] * w]); left.push([p[0] - nn[0] * w, p[1] - nn[1] * w]); }
    const pts = [...base(bw), [bw * 0.98, -2], ...unloop(right), ...unloop(left).reverse(), [-bw * 0.98, -2]];
    // stripes go round the cap, square to its spine
    const band = (t0, t1) => { const a = at(t0), b = at(t1), na = nrm(t0), nb = nrm(t1), wa = half(t0) + 9, wb = half(t1) + 9; return [[a[0] + na[0] * wa, a[1] + na[1] * wa], [b[0] + nb[0] * wb, b[1] + nb[1] * wb], [b[0] - nb[0] * wb, b[1] - nb[1] * wb], [a[0] - na[0] * wa, a[1] - na[1] * wa]]; };
    const pc = at(0.2), pn = nrm(0.2);
    // a dot at t along the spine, f of the way out to the cap's edge
    const dot = (t, f, r) => { const p = at(t), nn = nrm(t), w = half(t) * f; return [p[0] + nn[0] * w, p[1] + nn[1] * w, r]; };
    return { bw, hg: rise * 1.1, lean: 0, tip: at(1), ball: 6.2, pts, bands: [band(0.17, 0.27), band(0.42, 0.52)], side,
      patch: { x: pc[0] - pn[0] * bw * 0.34 * side, y: pc[1] - 1.5, s: bw * 0.46 },
      dots: [dot(0.14, -0.45, bw * 0.15), dot(0.34, 0.4, bw * 0.15), dot(0.62, 0, bw * 0.13)] };
  }
  // plain: the cone every hat starts as, before its question is answered
  const bw = R.range(24, 25.5), hg = R.range(42, 46);
  return { bw, hg, lean, tip: [lean, -hg], stripes: [0.26, 0.55], thick: 0.15,
    pts: [...base(bw), [bw * 0.52 + lean * 0.35, -hg * 0.48], [lean + 1.7, -hg], [lean - 1.7, -hg * 0.97], [-bw * 0.52 + lean * 0.35, -hg * 0.48]],
    patch: { x: -bw * 0.26 + lean * 0.2, y: -hg * 0.27, s: bw * 0.5 },
    dots: [[-bw * 0.42 + lean * 0.2, -hg * 0.3, bw * 0.16], [bw * 0.36 + lean * 0.3, -hg * 0.36, bw * 0.16], [-bw * 0.05 + lean * 0.55, -hg * 0.62, bw * 0.13]] };
}

/* A hat, cut and set down by hand. o: { look or shape, pattern, brim, colour, k, seed, x, y, lift, ao,
   aoBlur, edge, side, fit, striped, bobble, marked }. Its origin is the middle of its lower edge, at x, y.
   The old switches still work: striped is the stripes, bobble the bobble hat, brim true the snow brim.
   marked says whose seat it is (plan 2.6): true for players 9 to 16, who wear the colours of 1 to 8 with
   two snow stripes on top of what they answered (dots or a patch stay on too); false for players 1 to 8,
   who never wear stripes, so no two of sixteen wear the same hat.
   Returns { layers, bw, hg, tip, low, high }: low and high are how far it reaches below and above its origin. */
function hat(o = {}) {
  const lk = o.look || null;
  const shape = o.shape || (lk ? lk.shape : o.bobble ? 'bobble' : 'tall');
  const asked = o.pattern || (lk ? lk.pattern : o.striped ? 'stripes' : 'plain');
  const pattern = o.marked === false && asked === 'stripes' ? 'plain' : asked;
  const seatStripes = o.marked === true;
  const brim = o.brim === true ? 'snow' : o.brim || (lk ? lk.brim : 'none');
  const alt = (lk && lk.alt) || o.alt || {};
  const seed = o.seed || 740, R = RNG(seed), k = o.k || 1, colour = o.colour || 'lingon';
  const env = Paper.env, edge = o.edge;
  const side = alt.nightcap === 'same' ? 1 : (o.side || 1);
  const sh = hatShape(shape, R, side, o.fit === 'small' ? 'small' : 'full');
  const cone = snip(sh.pts.map((p) => [p[0] * k, p[1] * k]), R, { bite: 60 * k, wob: 0.8 * k, jit: (shape === 'bobble' ? 1.1 : 1.3) * k });
  const bw = sh.bw * k, hg = sh.hg * k, tip = [sh.tip[0] * k, sh.tip[1] * k];
  const stripeRot = R.sym(4), ox = o.x || 0, oy = o.y || 0, X0 = -bw - 30 * k, XW = 2 * bw + 60 * k;
  // the snow stripes are glued flat on the cone, so they are painted inside it
  const snowBand = (g, poly) => {
    const snow = Paper.sheet && Paper.sheet('snow'), s = env.scale;
    g.save(); g.scale(1 / s, 1 / s); g.beginPath(); poly.forEach(([x, y], i) => (i ? g.lineTo(x * s, y * s) : g.moveTo(x * s, y * s))); g.closePath();
    g.fillStyle = snow || Paper.FLAT.snow; g.fill(); g.restore();
  };
  const stripes = pattern === 'stripes' || seatStripes ? (g) => {
    g.save(); g.translate(ox, oy);
    if (sh.bands) {
      for (const b of sh.bands) {
        const poly = b.map(([x, y]) => [x * k, y * k]);
        snowBand(g, poly);
        g.lineWidth = Math.max(0.8, 1.1 * k);
        g.strokeStyle = Paper.rgba('--shade-rgb', 0.28); g.beginPath(); g.moveTo(...poly[0]); g.lineTo(...poly[3]); g.stroke();
        g.strokeStyle = Paper.rgba('--light-rgb', 0.35); g.beginPath(); g.moveTo(...poly[1]); g.lineTo(...poly[2]); g.stroke();
      }
    } else {
      g.rotate(stripeRot * DEG);
      for (const t of sh.stripes) {
        const yy = -hg * t, th = hg * sh.thick * (o.wideStripes ? 1.25 : 1);
        snowBand(g, [[X0, yy - th / 2], [X0 + XW, yy - th / 2], [X0 + XW, yy + th / 2], [X0, yy + th / 2]]);
        g.fillStyle = Paper.rgba('--shade-rgb', 0.28); g.fillRect(X0, yy + th / 2 - 0.4, XW, Math.max(1, 1.3 * k));
        g.fillStyle = Paper.rgba('--light-rgb', 0.35); g.fillRect(X0, yy - th / 2 - 0.5, XW, Math.max(0.8, 1 * k));
      }
    }
    g.restore();
  } : null;
  const small = Math.min(env.edge, Math.max(0.3, k) * env.edge);
  const layers = [{ polys: [cone], paper: colour, lift: o.lift ?? 1.8, ao: o.ao ?? 0.1, aoBlur: o.aoBlur ?? 4, seed: seed + 1, wave: 0.07, inside: stripes, edge }];
  if (pattern === 'patch') {
    // a square of other paper, a little crooked, stitched on with big stitches that cross its edges
    const p = sh.patch, s = p.s * k, rot = R.range(8, 16) * (R() < 0.5 ? -1 : 1), paper = patchPaper(colour, alt.patch);
    const sq = place([[[-s / 2, -s / 2], [s / 2, -s / 2], [s / 2, s / 2], [-s / 2, s / 2]]], p.x * k, p.y * k, rot)[0];
    layers.push({ polys: [snip(sq, R, { bite: 40, wob: 0.3 * k, jit: 0.35 * k })], paper, lift: 0.7, ao: 0.06, aoBlur: 2, seed: seed + 4, wave: 0.03, edge: edge ?? small });
    const stitches = [], c = Math.cos(rot * DEG), si = Math.sin(rot * DEG), sw = Math.max(0.55, 0.75 * k), sl = Math.max(1.6, 2.6 * k);
    for (const [ex, ey, nx, ny] of [[0, -1, 0, -1], [1, 0, 1, 0], [0, 1, 0, 1], [-1, 0, -1, 0]]) {
      for (const t of [-0.28, 0.08]) {
        // along the edge at t, square to it
        const ax = ex * s / 2 + (ex === 0 ? t * s : 0), ay = ey * s / 2 + (ey === 0 ? t * s : 0);
        const q = [[ax - nx * sl / 2 - ny * sw / 2, ay - ny * sl / 2 + nx * sw / 2], [ax + nx * sl / 2 - ny * sw / 2, ay + ny * sl / 2 + nx * sw / 2], [ax + nx * sl / 2 + ny * sw / 2, ay + ny * sl / 2 - nx * sw / 2], [ax - nx * sl / 2 + ny * sw / 2, ay - ny * sl / 2 - nx * sw / 2]];
        stitches.push(q.map(([x, y]) => [p.x * k + x * c - y * si, p.y * k + x * si + y * c]));
      }
    }
    layers.push({ polys: stitches, paper: threadOn(paper), lift: 0.15, ao: 0, cast: 0.25, contact: 0.2, seed: seed + 5, wave: 0, rim: 0, rimDark: 0, edge: 0.3 });
  }
  if (pattern === 'dots') {
    // three dots of the patch's craft paper, glued on: they show on the hat's colour and on seat stripes alike
    const discs = sh.dots.map(([x, y, r]) => snip(circlePts(x * k, y * k, r * k, 12), R, { bite: 100, wob: 0, jit: 0.3 * k }));
    layers.push({ polys: discs, paper: patchPaper(colour), lift: 0.7, ao: 0.06, aoBlur: 2, seed: seed + 6, wave: 0.03, edge: edge ?? small });
  }
  let low = 6.5 * k;
  if (brim === 'snow' || brim === 'down') {
    /* A brim pulled down is deeper. On a doll it comes down over the eyes. On a token or a tag it grows
       upward instead, so it never comes down over the initials or the name. */
    const deep = brim === 'down', w2 = bw + (deep ? 2.6 : 3) * k, small = o.fit === 'small';
    const top = deep ? (small ? -10 : -5.2) : -4, bot = deep ? (small ? 7.5 : 11) : 7.5;
    /* The snow brim is a roll of fluff: scalloped along both edges and wider than the hat, so it
       reads as a brim and not as a third snow stripe on the striped hats of seats 9 to 16. */
    const fluff = () => {
      const n = Math.max(5, Math.round(w2 / (5 * k))), bump = 1.5 * k, yt = -3.5 * k, yb = (bot - 1.5) * k, out = [];
      const edge = (y0, dir, from, to) => { for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const t = (i + j / 4) / n; out.push([from + (to - from) * t, y0 + dir * bump * Math.sin(Math.PI * j / 4)]); } };
      edge(yt, -1, -w2, w2);
      out.push([w2 + 1.4 * k, (yt + yb) / 2]);
      edge(yb, 1, w2, -w2);
      out.push([-w2 - 1.4 * k, (yt + yb) / 2]);
      return out;
    };
    const band = deep
      ? [[-w2, (top + 1) * k], [w2, top * k], [w2 + 2 * k, (bot - 2.6) * k], [w2 * 0.45, (bot - 0.6) * k], [0, bot * k], [-w2 * 0.5, (bot - 0.4) * k], [-w2 - 1.6 * k, (bot - 2) * k]]
      : fluff();
    layers.push({ polys: place([snip(band, R, { bite: 30 * k, wob: 0.6 * k, jit: (deep ? 0.8 : 0.4) * k })], 0, 0, R.sym(deep ? 2 : 3)), paper: 'snow', lift: deep ? 1.1 : 1.35, ao: deep ? 0.08 : 0.11, aoBlur: 3, seed: seed + 2, wave: 0.03, edge });
    low = bot * k;
  }
  if (sh.ball) {
    const r = sh.ball * k, at = shape === 'bobble' ? [tip[0], tip[1] - 3 * k] : [tip[0] + (sh.side || 1) * 0.8 * k, tip[1] + 3.6 * k];
    const ball = snip(circlePts(0, 0, r, shape === 'bobble' ? 11 : 10), R, { bite: 100, wob: 0, jit: 0.6 * k });
    layers.push({ polys: place([ball], at[0], at[1], R.sym(20)), paper: 'snow', lift: 1.2, ao: 0.08, aoBlur: 3, seed: seed + 3, wave: 0.03, edge });
  }
  if (ox || oy) for (const l of layers) l.polys = place(l.polys, ox, oy);
  let high = 0;
  for (const l of layers) for (const pts of l.polys) for (const [, y] of pts) high = Math.max(high, oy - y);
  return { layers, bw, hg, tip: [tip[0] + ox, tip[1] + oy], low, high, shape, brim, pattern };
}

/* ---------- a doll in its cell, for the canvas a chain is traced from ---------- */
function fillPoly(g, pts) { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); }
// Draws one doll at cx (in the chain's units), mirrored when flip. lk null is the plain doll.
function cell(g, cx, flip, v, lk) {
  const p = parts(lk || look(null), v);
  g.save(); g.translate(cx, 0); if (flip) g.scale(-1, 1);
  for (const pts of p.body) fillPoly(g, pts);
  if (p.holes.length) {   // the holes the scissors leave
    g.globalCompositeOperation = 'destination-out';
    for (const pts of p.holes) fillPoly(g, pts);
    g.globalCompositeOperation = 'source-over';
  }
  g.restore();
  return p;
}

/* A chain of dolls cut from one folded strip, as the layers of one piece, with where each head and foot is.
   o: { n, k, seed, first, looks: [look or answers or null], colours: [hat colour], paper, feats (old cut objects) }.
   The pieces glued onto the dolls are put together by kind, so a chain of sixteen is still a few layers. */
function chain(o) {
  const n = o.n, k = o.k || 1, seed = o.seed || 511, R = RNG(seed), env = Paper.env;
  const vs = []; for (let i = 0; i < n; i++) vs.push(vary(R));
  const looks = Array.from({ length: n }, (_, i) => {
    const x = (o.looks || [])[i];
    if (x && x.outfit) return x;
    if (x) return look(x);
    const f = (o.feats || [])[i];   // the old cut: { trousers, star, buttons, beard }, with holes for buttons
    if (f) return { ...look(null), front: f.buttons ? 'buttons' : 'belt', chest: f.star ? 'star' : 'heart', face: f.beard ? 'beard' : 'braids', outfit: f.trousers ? 'trousers' : 'plain', alt: { front: 'cutter' } };
    return null;
  });
  const odd = (i) => (i + (o.first || 0)) % 2 === 1;
  const made = [];
  let polys = trace((g) => { g.scale(k, k); for (let i = 0; i < n; i++) made.push(cell(g, CW / 2 + i * CW, odd(i), vs[i], looks[i])); }, CW * n * k, DOLL_H * k, { scale: o.traceScale || (k < 0.7 ? 4 : 2), eps: o.eps ?? (k < 0.7 ? 0.5 : 1.1) });
  const jj = Math.min(0.5, 0.5 * k);
  polys = polys.map((p) => p.map((q) => [q[0] + R.sym(jj), q[1] + R.sym(jj)]));
  const cw = CW * k, edge = Math.min(env.edge, Math.max(0.3, k) * env.edge);
  const at = (i, ux, uy) => [(CW / 2 + i * CW + (odd(i) ? -ux : ux)) * k, uy * k];
  const layers = [{
    polys, paper: o.paper || 'birch', lift: 2.2 * Math.max(0.5, k), ao: 0.12, seed: seed + 1, grainRot: 90, wave: 0, edge,
    inside: (g) => {
      for (let i = 0; i < n; i++) {   // each panel leans the other way, so the candle lights one and not the next
        const x0 = i * cw, up = !odd(i);
        const gr = g.createLinearGradient(x0, 0, x0 + cw, 0);
        if (up) { gr.addColorStop(0, Paper.rgba('--shade-rgb', 0.08)); gr.addColorStop(0.5, Paper.rgba('--light-rgb', 0.05)); gr.addColorStop(1, Paper.rgba('--light-rgb', 0.2)); }
        else { gr.addColorStop(0, Paper.rgba('--shade-rgb', 0.04)); gr.addColorStop(0.6, Paper.rgba('--shade-rgb', 0.13)); gr.addColorStop(1, Paper.rgba('--shade-rgb', 0.22)); }
        g.fillStyle = gr; g.fillRect(x0, -5 * k, cw, 165 * k);
      }
      for (let i = 1; i < n; i++) {   // the creases
        const x0 = i * cw, mountain = odd(i);
        g.fillStyle = mountain ? Paper.rgba('--light-rgb', 0.7) : Paper.rgba('--shade-rgb', 0.4); g.fillRect(x0 - 0.6 * k, 40 * k, 1.2 * k, 40 * k);
      }
    },
  }];
  // what is glued on: put together by kind and paper, in the order the doll stacks them
  const groups = new Map();
  made.forEach((p, i) => {
    if (!looks[i]) return;
    const flip = odd(i) ? -1 : 1, [ox, oy] = at(i, 0, 0), colour = (o.colours || [])[i] || 'lingon';
    p.glued.forEach((gp, j) => {
      const paper = gp.paper === 'hat' ? colour : gp.paper;
      const key = `${j < 10 ? '0' : ''}${j}|${gp.kind}|${paper}|${gp.lift}`;
      const Rh = RNG(seed + 5200 + i * 11 + j);
      const fine = gp.kind === 'glasses' || gp.kind === 'strings' || gp.kind === 'buttons' || gp.kind === 'buckle';
      const cut = gp.polys.map((pts) => snip(pts.map((q) => [ox + q[0] * flip * k, oy + q[1] * k]), Rh, { bite: 26 * k, wob: (fine ? 0.15 : 0.5) * k, jit: (fine ? 0.2 : 0.6) * k }));
      if (!groups.has(key)) groups.set(key, { kind: gp.kind, paper, lift: gp.lift, polys: [] });
      groups.get(key).polys.push(...cut);
    });
  });
  const order = ['hood', 'strings', 'buttons', 'pocket', 'belt', 'buckle', 'scarf', 'beard', 'moustache', 'braids', 'glasses'];
  [...groups.entries()].sort((a, b) => order.indexOf(a[1].kind) - order.indexOf(b[1].kind) || (a[0] < b[0] ? -1 : 1)).forEach(([key, gr], gi) => {
    layers.push({ polys: gr.polys, paper: gr.paper, lift: gr.lift, ao: 0.08, aoBlur: 3, seed: seed + 5200 + gi * 31 + key.length, wave: 0.04, edge: Math.min(env.edge, k * env.edge) });
  });
  const seatOf = (i) => { const p = made[i]; return p ? p.seat : [1.5 + vs[i].hx, 11]; };
  return {
    layers, cw, vary: vs, looks,
    head: (i) => { const [x, y] = seatOf(i); return at(i, x, y); },
    feet: (i) => at(i, 0, 152), raised: (i) => !odd(i), side: (i) => (odd(i) ? -1 : 1),
  };
}

/* One whole tonttu with its hat, as the layers of one piece: for a picture of many at once.
   o: { k, seed, flip, x, y, marked (see hat) }. The origin is the top of the cell, in its middle. */
function layers(answers, colour = 'lingon', o = {}) {
  const lk = answers && answers.outfit ? answers : look(answers), k = o.k || 1, seed = o.seed || 77;
  const ch = chain({ n: 1, k, seed, looks: [lk], colours: [colour], first: o.flip ? 1 : 0, traceScale: o.traceScale });
  const [hx, hy] = ch.head(0);
  const h = hat({ look: lk, colour, marked: o.marked, k: k * (o.hatK || 1), seed: seed + 745, x: hx, y: hy, side: ch.side(0), lift: 1.5 * Math.min(1.2, Math.max(0.6, k)), edge: Math.min(Paper.env.edge, k * 1.25 * Paper.env.edge) });
  const all = [...ch.layers, ...h.layers];
  const dx = (o.x || 0) - CW * k / 2, dy = o.y || 0;
  if (dx || dy) for (const l of all) l.polys = place(l.polys, dx, dy);
  return { layers: all, hat: h, chain: ch };
}

// The box one tonttu's paper takes, hat and all, in its own frame (k = 1, x from its middle).
function bounds(answers, o = {}) {
  const lk = answers && answers.outfit ? answers : look(answers), p = parts(lk, o.v || STILL);
  const h = hat({ look: lk, seed: o.seed || 745, x: p.seat[0], y: p.seat[1], side: o.side || 1 });
  return Paper.bbox([...p.body, ...p.glued.flatMap((gp) => gp.polys), ...h.layers.flatMap((l) => l.polys)]);
}

// The names the rest of the engine already uses.
Paper.hatLayers = hat;
Paper.chainLayers = chain;

return {
  QUESTIONS, N, PLAIN, ALTERNATIVES, CW, DOLL_H,
  read, complete, code, same, distance, index, fromIndex, fromBits, answersOf, random, look, altOf,
  face, parts, body, chestCut, hoodOf, cell, vary, STILL, hat, hatShape, patchPaper, chain, layers, bounds, inside, lum,
};
})();
