/* Paperitonttu parts: paper pieces as custom elements.

   A piece is an ordinary element in the ordinary DOM. There is no shadow DOM
   and no framework, and the words inside a piece are plain HTML laid out by CSS.
   When a piece joins the page it measures its box and puts two canvases behind
   its content, .p-shadow and .p-face. After that it is only moved (motion.js).

   Before a piece has painted, and whenever painting fails, paper.css gives it a
   plain background in its paper colour, so every screen works with no canvas.

   The pieces: p-sheet, p-tag, p-cord, p-word, p-stamp, p-sticker, p-elf, p-chain,
   p-hat, p-token, p-himmeli, p-timer, p-qr, p-key and p-shape. Each has a note
   above its class that says what it is for and which attributes it reads.

   Needs: tokens.css, paper.css, paper.js. p-shape needs shapes.js, p-qr needs
   vendor/qrcode.js, and a falling timer segment uses motion.js if it is there. */
const Parts = (() => {
'use strict';
const { RNG, hash, DEG, env } = Paper;
// How high a piece lies and how far off square it may rest (tokens.css).
const LIFT = { glued: Paper.num('--lift-glued', 1.2), tag: Paper.num('--lift-tag', 2), sheet: Paper.num('--lift-sheet', 2.8) };
const TILT = { piece: Paper.num('--tilt', 2), sticker: Paper.num('--tilt-sticker', 4), stamp: Paper.num('--tilt-stamp', 6) };
// What a result did to the score, as a paper: the three tones of a result on a phone.
// A win is straw and a result that is neither is birch. A loss is a lingonberry slip with a
// torn end, the only red a scoreboard or a result has. --loss-paper, or ?loss=birch, makes
// it a birch slip, still torn, so a loss never looks like a plain result.
const LOSS = Paper.choice('loss', '--loss-paper', ['lingon', 'birch']);
document.documentElement.classList.add('loss-' + LOSS);
const TONES = { win: 'straw', loss: LOSS, plain: 'birch' };
// motion.js and shapes.js are separate files. A page that leaves one out still gets its pieces, at rest.
const moves = () => (typeof Motion !== 'undefined' ? Motion : null);
const shapes = () => (typeof Shapes !== 'undefined' ? Shapes : null);
const num = (el, name, fallback) => (el.hasAttribute(name) && el.getAttribute(name) !== '' && !Number.isNaN(Number(el.getAttribute(name))) ? Number(el.getAttribute(name)) : fallback);

/* ---------- painting happens in one batch: measure everything, then paint everything ---------- */
let ready = false;
let scheduled = false;
const queue = new Set();
const waiters = [];
const stats = { flushes: 0, pieces: 0, ms: 0, last: { pieces: 0, ms: 0 }, failed: 0 };

function request(el) { queue.add(el); schedule(); }
function schedule() { if (scheduled || !ready) return; scheduled = true; queueMicrotask(flush); }
// Measures the given pieces in one go and paints them. Cords go last: twine runs through holes that the tags decide.
function cut(list) {
  let pieces = 0;
  list.sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
  const table = env.table, tr = table ? table.getBoundingClientRect() : { left: 0, top: 0, width: 1 };
  const zoom = table && table.offsetWidth ? tr.width / table.offsetWidth : 1;
  for (const el of list) {   // every read first, so the browser lays the page out once
    const r = el.getBoundingClientRect();
    el._w = el.offsetWidth; el._h = el.offsetHeight;
    el._cx = (r.left + r.width / 2 - tr.left) / zoom; el._cy = (r.top + r.height / 2 - tr.top) / zoom;
    if (el.measure) el.measure();
  }
  for (const pass of [0, 1]) {
    for (const el of list) {
      if ((el.localName === 'p-cord') !== (pass === 1)) continue;
      if (!el._w || !el._h) continue;   // not shown, nothing to cut
      if (queue.has(el)) continue;      // asked for again by its parent just now: it is cut in the next round, once
      try { el.paint(); el.classList.add('p-painted'); el.classList.remove('p-failed'); pieces++; }
      catch (e) { stats.failed++; el.classList.add('p-failed'); if (Paper.QUERY.has('debug')) console.warn('a piece could not be painted', el.localName, e); }
    }
  }
  return pieces;
}
function flush() {
  scheduled = false;
  const t0 = performance.now();
  let pieces = 0;
  // A piece may add pieces of its own while it paints (a tag adds its thread), so go round until nothing is left.
  for (let round = 0; queue.size && round < 6; round++) {
    const list = [...queue].filter((el) => el.isConnected);
    queue.clear();
    if (!list.length) break;
    pieces += cut(list);
  }
  const ms = performance.now() - t0;
  stats.flushes++; stats.pieces += pieces; stats.ms += ms; stats.last = { pieces, ms };
  if (queue.size) schedule();
  else for (const w of waiters.splice(0)) w();
}
// Resolves when everything asked for so far has been painted.
function painted() {
  return new Promise((resolve) => {
    if (ready && !scheduled && !queue.size) resolve();
    else waiters.push(resolve);
  });
}
/* Cuts pieces again a few at a time, so that no frame is long. This is for pieces that are already
   on screen and have moved, such as the tags and cords of a scoreboard after the slide: their
   shadows fall a little differently in the new place. Cutting them all in one frame made the only
   frames of 33 to 50 ms on a slow laptop. budget: milliseconds of cutting in one frame. */
function recut(list, budget = 5) {
  const todo = [...list].filter((el) => el && el.isConnected);
  todo.sort((a, b) => (a.localName === 'p-cord') - (b.localName === 'p-cord'));
  let each = 2;   // pieces a frame to begin with, then as many as the budget has room for
  return new Promise((resolve) => {
    const go = () => {
      if (!todo.length) { resolve(); return; }
      const t0 = performance.now(), some = todo.splice(0, Math.max(1, Math.round(each))).filter((el) => el.isConnected);
      stats.pieces += cut(some);
      const took = (performance.now() - t0) / Math.max(1, some.length);
      each = Math.max(1, Math.min(8, budget / Math.max(0.2, took)));
      requestAnimationFrame(go);
    };
    requestAnimationFrame(go);
  });
}
/* Tiles and fonts first. Cut letters are traced from the font, so nothing is cut before the fonts are in.
   o: { kind: 'tv' | 'phone', table: the .p-table element, tiles: another folder for the tiles,
   papers: the sheets to get ready (all of them if left out) }.
   The sheets are made ready here, while the page loads, so the first scene does not pay for them. */
async function start(o = {}) {
  Paper.setup(o);
  define();   // after setup: a piece reads the kind of table when it is built
  const text = Paper.token('--font-text'), cutFont = Paper.token('--font-cut');
  const fonts = (document.fonts && document.fonts.load)
    ? Promise.all([document.fonts.load(`700 40px ${text}`, 'Marja-Liisa 10.9 ÄÖÅ'), document.fonts.load(`900 40px ${cutFont}`, 'Marja-Liisa 10.9 ÄÖÅ')]).catch(() => null)
    : Promise.resolve();
  await Promise.all([Paper.loadTiles(o.tiles), fonts]);
  Paper.prepare(o.papers);
  if (env.table) env.table.style.setProperty('--table-image', Paper.tableImage());
  ready = true;
  if (queue.size) schedule();
  return painted();
}
// Cut everything again, for a change of grain or of hats.
function repaintAll(root = document) {
  if (env.table) env.table.style.setProperty('--table-image', Paper.tableImage());
  for (const el of root.querySelectorAll('.p-piece')) request(el);
  return painted();
}

/* ---------- the piece every part starts from ---------- */
class Piece extends HTMLElement {
  connectedCallback() {
    if (this._built) {   // moved to a new place in the page: the same piece, already cut
      if (this._released) { this._released = false; request(this); }
      return;
    }
    this._built = true;
    this.classList.add('p-piece');
    this._seed = num(this, 'seed', hash(`${this.localName}|${this.textContent.trim().slice(0, 80)}|${this.getAttribute('player') || ''}`));
    this._tilt = 0;
    this.build();
    const rest = this.rest();
    if (rest !== 'none') this.style.transform = rest;
    request(this);
  }
  /* A piece that has left the page gives its canvases back at once. An iPhone counts every canvas
     against one limit until the canvas is collected, and a game changes scene many times.
     A piece that is only moved inside the page is back before this looks. */
  disconnectedCallback() {
    queueMicrotask(() => {
      if (this.isConnected || this._released) return;
      this._released = true;
      for (const c of this.querySelectorAll('canvas')) { c.width = 0; c.height = 0; }
    });
  }
  build() {}
  // The paper this piece is cut from.
  get paper() { return this.getAttribute('paper') || TONES[this.getAttribute('tone')] || this.constructor.paper || 'birch'; }
  // How far the piece is turned on the table, counting the piece it is glued to.
  get rot() { const up = this.parentElement && this.parentElement.closest('.p-piece'); return this._tilt + (up ? up.rot : 0); }
  tiltFrom(max) { this._tilt = num(this, 'tilt', max ? RNG(this._seed + 17).sym(max) : 0); }
  // Where the piece rests. Motion ends every move here.
  rest() { return ((this._at || '') + (this._tilt ? `rotate(${this._tilt.toFixed(2)}deg)` : '')) || 'none'; }
  // Leaves the piece lying dx, dy away from where the page laid it out and turned by `turn` degrees:
  // where a tear left it. at() with nothing puts it back.
  at(dx = 0, dy = 0, turn = 0) { this._at = dx || dy || turn ? `translate(${dx}px, ${dy}px) rotate(${turn}deg) ` : ''; this.style.transform = this.rest(); }
  light() { return Paper.lightIn(this._cx, this._cy, this.rot); }
  put(made) {
    for (const old of this.querySelectorAll(':scope > .p-shadow, :scope > .p-face')) { old.remove(); old.width = 0; old.height = 0; }
    this._light = this.light();
    this.prepend(made.shadow, made.face);
  }
  repaint() { request(this); return painted(); }
}

/* <p-sheet paper seed lift tilt torn cut fold dull> A cut rectangle: the join sheet, a question
   strip, a note, a slip. paper: birch (the default), straw, lingon, spruce, night or snow.
   torn: the right end is torn, not cut.
   torn="left": the left end is, for the other half of a strip that was torn in two.
   tone: win, loss or plain, the three results (TONES). A loss always has a torn end.
   cut="8": the corners are clipped by 8 px. fold="0.5": folded once, half way down. dull: a slip
   that is done with. lift and tilt: how high it lies and how many degrees off square. */
class PSheet extends Piece {
  static get observedAttributes() { return ['paper', 'tone']; }
  attributeChangedCallback() { if (this._built) request(this); }
  build() { this.tiltFrom(0); }
  paint() {
    const R = RNG(this._seed), w = this._w, h = this._h, phone = env.kind === 'phone';
    const big = Math.max(w, h) > (phone ? 250 : 700);
    const sh = Paper.sheetShape(w, h, R, { torn: this.hasAttribute('torn') || this.getAttribute('tone') === 'loss', cut: num(this, 'cut', 0), bite: phone ? 70 : 160, jit: phone ? 0.5 : 1.2, wob: phone ? 0.35 : 0.9 });
    if (this.getAttribute('torn') === 'left') {   // the same cut, the other way round
      sh.polys = sh.polys.map((p) => p.map(([x, y]) => [w - x, y]).reverse());
      sh.tear = sh.tear.map(([x, y]) => [w - x, y]);
    }
    const fold = num(this, 'fold', 0);
    const inside = sh.tear ? tearInside(sh, this._seed + 5) : fold ? (g) => {   // folded once: the lower part leans away from the light
      const fy = h * fold, line = phone ? 0.5 : 1;
      g.fillStyle = Paper.rgba('--shade-rgb', 0.09); g.fillRect(-4, fy, w + 8, h - fy + 4);
      g.fillStyle = Paper.rgba('--shade-rgb', 0.35); g.fillRect(-4, fy - line / 2, w + 8, line);
      g.fillStyle = Paper.rgba('--light-rgb', 0.75); g.fillRect(-4, fy + line / 2, w + 8, line * 0.8);
    } : null;
    this._polys = sh.polys;
    this.put(Paper.paintPiece([{
      polys: sh.polys, paper: this.paper, seed: this._seed + 1, grainRot: 0, inside,
      lift: num(this, 'lift', phone ? 1.5 : big ? LIFT.sheet : 2.2), curl: big ? R.sym(0.3) : 0, curlPivot: [0, 0],
      ao: phone ? 0.16 : 0.18, aoBlur: phone ? 5 : big ? 10 : 6, wave: 0.045, tone: this.hasAttribute('dull') ? Paper.rgba('--shade-rgb', 0.08) : null,
    }], this.light()));
  }
}

// Where a piece tore, the white inside of the paper shows along the tear.
function tearInside(sh, seed) {
  const k = sh.k || 1;
  return (g) => {
    const Rt = RNG(seed);
    g.save(); g.lineJoin = 'round';
    g.strokeStyle = Paper.rgba('--light-rgb', 0.55); g.lineWidth = 9 * k; g.beginPath(); sh.tear.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke();
    g.strokeStyle = Paper.rgba('--light-rgb', 0.5); g.lineWidth = 4 * k; g.beginPath(); sh.tear.forEach((p, i) => (i ? g.lineTo(p[0] + Rt.sym(1.5 * k), p[1]) : g.moveTo(p[0], p[1]))); g.stroke();
    g.restore();
  };
}

/* <p-tag player paper off dimmable> A gift tag with a hole. player adds that player's hat at the hole end.
   Inside it: <span class="name">, and on a scoreboard <b class="total"> and a <p-sticker>.
   class="small" is the name tag of the lobby and of who has answered; class="large" is for eight players or fewer.
   dimmable with off: not counted yet, so the tag is dim. Take off away and it brightens by opacity alone.
   The hat stays where it is: it says whose tag this is. Inside a <p-cord> the twine runs through its hole. */
class PTag extends Piece {
  static get observedAttributes() { return ['paper', 'tone']; }
  attributeChangedCallback() { if (this._built) request(this); }
  build() {
    this.tiltFrom(env.kind === 'phone' ? 0.6 : 0.9);
    const pid = this.getAttribute('player');
    if (pid !== null && Paper.players.has(pid)) {
      const hat = document.createElement('p-hat');
      hat.setAttribute('player', pid);
      hat.className = 'p-tag-hat';
      this._hat = hat;
      this.prepend(hat);
    }
  }
  // The hole, in the coordinates of whatever the tag is laid out in.
  hole() {
    const w = this.offsetWidth, h = this.offsetHeight, tp = Paper.tagShape(w, h, RNG(this._seed + 3100), {});
    const c = Math.cos(this._tilt * DEG), s = Math.sin(this._tilt * DEG), dx = tp.hx - w / 2, dy = tp.hy - h / 2;
    return [this.offsetLeft + w / 2 + dx * c - dy * s, this.offsetTop + h / 2 + dx * s + dy * c];
  }
  paint() {
    const R = RNG(this._seed + 3100), tp = Paper.tagShape(this._w, this._h, R, {});
    const made = Paper.paintPiece([{
      polys: tp.polys, paper: this.paper, lift: LIFT.tag + R.sym(0.45), curl: R.sym(0.6), curlPivot: [tp.hx, tp.hy],
      ao: 0.14, seed: this._seed + 1, grainRot: 0, wave: 0.06,
    }], this.light());
    for (const old of this.querySelectorAll(':scope > .p-dim, :scope > .p-thread')) old.remove();
    this.put(made);
    let top = made.face;
    // a tag that has not been counted yet: a dim sheet over the face, taken away by opacity alone
    if (this.hasAttribute('dimmable')) { const dim = dimOver(tp.polys); top.after(dim); top = dim; }
    // the short run of twine that comes over the edge of the tag and goes down through its hole
    const cord = this.parentElement && this.parentElement.closest('p-cord');
    if (cord) {
      const column = cord.getAttribute('dir') === 'column';
      const s = Paper.surface(column ? tp.hx - 14 : -12, column ? -12 : tp.hy - 14, tp.hx + 14, tp.hy + 14, env.scale);
      const from = column ? [tp.hx, -5] : [-5, tp.hy], to = column ? [tp.hx, tp.hy + 1.5] : [tp.hx + 1.5, tp.hy];
      Paper.twine(s, Paper.wire([from, to], RNG(this._seed + 9), 3, 0.8), { seed: this._seed + 9, lift: 1.2, light: this._light, w: cord.twineWidth });
      s.c.className = 'p-thread';
      top.after(s.c);
    }
  }
}
// A flat sheet of dimness in the shape of a piece. Shown and hidden with opacity, never repainted.
function dimOver(polys) {
  const bb = Paper.bbox(polys), s = Paper.surface(bb.x0 - 1, bb.y0 - 1, bb.x1 + 1, bb.y1 + 1, 1);
  s.g.fillStyle = Paper.token('--dim'); s.g.fill(Paper.polyPath(polys), 'evenodd');
  s.c.className = 'p-dim';
  return s.c;
}

/* <p-hat player | answers | colour striped shape brim lying tilt> A hat. The hat carries a player's colour.
   player: that player's hat, cut as they answered (doll.js). answers="0211021": the hat of those answers.
   Or colour: any colour, or a paper's name. striped: two pale stripes, on top of the answered dots or
   patch; pattern="dots" or "patch": those alone.
   shape: plain, bobble, tall or nightcap (tall when nothing says). brim: a snow brim; brim="down": pulled down.
   On a token or a tag it is cut small: a nightcap hangs higher, clear of the face.
   lying: not on yet, so it lies on its side beside its owner (--lie-x, --lie-y and --lie-k say where).
   Its size comes from its box, 46 by 62 times --hat. The middle of its lower edge is its origin. */
class PHat extends Piece {
  static get observedAttributes() { return ['lying']; }
  attributeChangedCallback() { if (this._built) { this.pose(); this.style.transform = this.rest(); request(this); } }
  build() {
    const p = Paper.players.get(this.getAttribute('player') || '');
    const h = p ? p.hat : {}, mine = !!p || this.hasAttribute('answers');
    const lk = Doll.look(this.hasAttribute('answers') ? this.getAttribute('answers') : Doll.answersOf(p), this.getAttribute('alt'));
    const brim = this.getAttribute('brim'), small = this.classList.contains('p-token-hat') || this.classList.contains('p-tag-hat');
    this._o = {
      colour: this.getAttribute('colour') || h.colour || 'lingon',
      look: lk,
      shape: this.getAttribute('shape') || (mine ? lk.shape : 'tall'),
      pattern: this.getAttribute('pattern') || (mine ? lk.pattern : this.hasAttribute('striped') || h.striped ? 'stripes' : 'plain'),
      // a seat's mark: 9 to 16 wear two snow stripes on top of what they answered, and 1 to 8 never
      // do (Doll.hat, plan 2.6). striped marks a hat of seats 9 to 16 that has no player.
      marked: this.hasAttribute('striped') ? true : p && !this.hasAttribute('pattern') ? !!h.striped : undefined,
      brim: brim === null ? lk.brim : brim === 'down' ? 'down' : 'snow',
      wideStripes: this.hasAttribute('wide'),
      fit: small ? 'small' : 'full',
      side: this.classList.contains('p-tag-hat') ? -1 : 1,
    };
    this.pose();
  }
  pose() {
    const R = RNG(this._seed + 740);
    this._up = num(this, 'tilt', R.sym(7));
    this._down = 74 + R.sym(8);
    this._tilt = this.hasAttribute('lying') ? this._down : this._up;
  }
  // The hat as classes, so CSS can seat it: its shape, and brim or down.
  get kinds() { const o = this._o; return [o.shape, o.brim !== 'none' ? 'brim' : '', o.brim === 'down' ? 'down' : ''].filter(Boolean); }
  // A hat that is not on yet lies on its side beside its owner, a little smaller.
  restFor(lying) { return lying ? `translate(var(--lie-x, 0px), var(--lie-y, 0px)) rotate(${this._down.toFixed(2)}deg) scale(var(--lie-k, 0.75))` : `rotate(${this._up.toFixed(2)}deg)`; }
  rest() { return this.restFor(this.hasAttribute('lying')); }
  paint() {
    // on a token or a tag the hat is cut a size smaller than its box, so it stays as big as it always was there
    const u = this._w / 46, k = u * (this._o.fit === 'small' ? 0.8 : 1);
    const made = Doll.hat({ ...this._o, side: this._side || this._o.side, k, x: 23 * u, y: 56 * u, seed: this._seed + 745, lift: env.kind === 'phone' ? 1 : 1.5 * Math.min(1.2, Math.max(0.6, k)), ao: this.classList.contains('p-tag-hat') ? 0.24 : 0.1, aoBlur: Math.max(1.6, 4 * Math.min(1, k)), edge: Math.min(env.edge, k * 1.25 * env.edge) });
    this.put(Paper.paintPiece(made.layers, this.light()));
  }
}

/* <p-token player on away> A paper face with initials under a hat: a player where there is no room for a name.
   The initials are the player's letters, one or two. Without on, the face is dim and the hat lies beside it.
   away: the player's phone has dropped off, so the token tips over and dims. */
class PToken extends Piece {
  static get observedAttributes() { return ['on', 'away']; }
  attributeChangedCallback(name) {
    if (!this._built) return;
    if (name === 'away') { this._tilt = this.hasAttribute('away') ? 20 : 0; this.style.transform = this.rest(); return; }
    if (this._hat) { if (this.hasAttribute('on')) this._hat.removeAttribute('lying'); else this._hat.setAttribute('lying', ''); }
  }
  build() {
    const pid = this.getAttribute('player') || '', p = Paper.players.get(pid) || { letters: '?', hat: {} };
    const lk = Doll.look(Doll.answersOf(p));
    const letters = document.createElement('span');
    letters.className = 'p-initials' + ([...p.letters].length > 1 ? ' two' : '');
    letters.textContent = p.letters;
    const hat = document.createElement('p-hat');
    hat.setAttribute('player', pid);
    hat.className = ['p-token-hat', lk.shape, lk.brim !== 'none' ? 'brim' : '', lk.brim === 'down' ? 'down' : ''].filter(Boolean).join(' ');
    if (!this.hasAttribute('on')) hat.setAttribute('lying', '');
    this._hat = hat;
    this.append(letters, hat);
    if (this.hasAttribute('away')) this._tilt = 20;
  }
  paint() {
    const R = RNG(this._seed + 9100), r = this._w / 2, k = r / 27;
    const disc = Paper.place([Paper.snip(Paper.circlePts(0, 0, r, 18, r * 1.04), R, { bite: 200, wob: 0, jit: 0.8 * k })], r, r, R.sym(8));
    const made = Paper.paintPiece([{ polys: disc, paper: 'birch', lift: 1.6 * k, ao: 0.12, aoBlur: 5 * k, seed: this._seed + 1, wave: 0.04, edge: Math.min(env.edge, k * env.edge) }], this.light());
    this.put(made);
    for (const old of this.querySelectorAll(':scope > .p-dim')) old.remove();
    made.face.after(dimOver(disc));
  }
}

/* <p-sticker tone> A small straw label such as "+100": what a player got since the last scoreboard.
   tone="loss", or class="loss": what a round took away. It is a lingonberry slip with a torn end,
   the only red on a scoreboard. --loss-paper, or ?loss=birch, makes it a plain birch one. */
class PSticker extends Piece {
  build() { if (this.classList.contains('loss') && !this.hasAttribute('tone')) this.setAttribute('tone', 'loss'); this.tiltFrom(TILT.sticker * 0.875); }
  paint() {
    const R = RNG(this._seed + 8600), w = this._w, h = this._h, c = Math.min(9, h * 0.15);
    const torn = this.getAttribute('tone') === 'loss' ? Paper.sheetShape(w, h, R, { torn: true, bite: 100, jit: 0.9 }) : null;
    const polys = torn ? torn.polys : [Paper.snip([[c, 0], [w - c, 0], [w, c], [w, h - c], [w - c, h], [c, h], [0, h - c], [0, c]], R, { bite: 100, wob: 0.5, jit: 0.9 })];
    this.put(Paper.paintPiece([{ polys, paper: this.paper, lift: 1.8, ao: 0.12, aoBlur: 5, seed: this._seed + 1, grainRot: 0, wave: 0.05, inside: torn ? tearInside(torn, this._seed + 5) : null }], this.light()));
  }
}
PSticker.paper = 'straw';

/* <p-word size paper lift> Cut letters, for titles and for one big number. Each letter is traced from the
   heading font and cut by hand, and is its own small piece. Until that has happened the word is plain
   text in the same font. size: the letter height in px (or set font-size in CSS). paper: birch, straw or lingon.
   Lingon letters belong on a birch sheet: on the night table they are too dark to read.
   word.text = '12' cuts it again. word.pretrace('0123456789') traces letters it may need later. */
class PWord extends Piece {
  build() {
    if (this.hasAttribute('size')) this.style.fontSize = `${num(this, 'size', 82)}px`;
    this._text = this.textContent.replace(/\s+/g, ' ').trim(); this.setAttribute('aria-label', this._text); this.setAttribute('role', 'img'); this.lay();
  }
  // The word can change, as the number on the phone does: it is cut again.
  set text(v) { this._text = String(v); this.setAttribute('aria-label', this._text); this.classList.remove('p-painted'); this.lay(); request(this); }
  get text() { return this._text; }
  // Traces letters the word may need later, so that no tap has to wait for the font.
  pretrace(chars) { if (this._font) for (const ch of chars) Paper.outline(ch, this._font.size, this._font.family, this._font.weight, { eps: env.kind === 'phone' ? 1.2 : 1.7 }); }
  lay() {
    this.textContent = '';
    this._letters = [];
    for (const ch of this._text) {
      const s = document.createElement('span');
      if (ch === ' ') { s.className = 'p-space'; this.append(s); continue; }
      s.className = 'p-letter'; s.textContent = ch; s.setAttribute('aria-hidden', 'true');
      this._letters.push(s); this.append(s);
    }
    const probe = document.createElement('i');   // sits on the baseline, so the cut letters land where the text was
    probe.className = 'p-baseline';
    this.append(probe);
    this._probe = probe;
  }
  measure() {
    const cs = getComputedStyle(this);
    this._font = { size: parseFloat(cs.fontSize), family: cs.fontFamily, weight: cs.fontWeight };
    this._base = this._probe.offsetTop;
    this._spots = this._letters.map((s) => [s.offsetLeft, s.offsetTop, s.offsetWidth]);   // not _at: that is where at() keeps a piece that was moved
    const tr = env.table ? env.table.getBoundingClientRect() : { left: 0, top: 0, width: 1 };
    const zoom = env.table && env.table.offsetWidth ? tr.width / env.table.offsetWidth : 1;
    const r = this.getBoundingClientRect();
    this._ox = (r.left - tr.left) / zoom; this._oy = (r.top - tr.top) / zoom;
  }
  paint() {
    const { size, family, weight } = this._font, phone = env.kind === 'phone';
    const R = RNG(this._seed + 9), k = size / 82, near = Math.max(0.5, Math.min(1, k));   // a small letter casts a thinner shadow
    const cutting = phone ? { eps: 1.2, bite: 60, wob: 0.5, jit: 0.4, tilt: 2.6, dy: 1 } : { eps: 1.7, bite: 400, wob: 0, jit: 0.5, tilt: 3, dy: 2.5 * Math.min(1.4, k) };
    this._letters.forEach((s, i) => {
      const [x, y] = this._spots[i], ch = s.textContent;
      const o = Paper.outline(ch, size, family, weight, { eps: cutting.eps });
      const polys = Paper.place(o.polys.map((p) => Paper.snip(p, R, { bite: cutting.bite, wob: cutting.wob, jit: cutting.jit })), R.sym(1) * Math.min(1, k), this._base - y + R.sym(cutting.dy), R.sym(cutting.tilt));
      for (const old of s.querySelectorAll('canvas')) { old.remove(); old.width = 0; old.height = 0; }
      if (!polys.length) return;
      const made = Paper.paintPiece([{
        polys, paper: this.paper, lift: num(this, 'lift', phone ? 1.9 : (LIFT.glued + 0.2 + (size > 100 ? 0.3 : 0)) * near), ao: phone ? 0.18 : 0.1, aoBlur: phone ? 5 : 5 * near, wave: 0.05, seed: (this._seed + 9) * 31 + i * 7,
      }], Paper.lightIn(this._ox + x, this._oy + y + size / 2, this.rot));
      s.prepend(made.shadow, made.face);
    });
  }
}

/* <p-cord dir="row|column" loose> Twine that threads the tags inside it. A row that wraps gets one length per line. */
class PCord extends Piece {
  get twineWidth() { return num(this, 'w', env.kind === 'phone' ? 2.4 : 4.6); }
  measure() {
    this._kids = [...this.children].filter((c) => c.classList.contains('p-piece') || c.classList.contains('p-stop')).map((c) => ({
      x: c.offsetLeft, y: c.offsetTop, w: c.offsetWidth, h: c.offsetHeight, hole: c.localName === 'p-tag' ? c.hole() : null,
    }));
  }
  paint() {
    for (const old of this.querySelectorAll(':scope > .p-twine')) old.remove();
    const kids = this._kids || [];
    if (!kids.length) return;
    const R = RNG(this._seed + 8100), column = this.getAttribute('dir') === 'column', w = this.twineWidth, k = w / 4.6;
    const light = this.light();
    const lines = [];
    if (column) lines.push(kids);
    else for (const kd of kids) {   // a new line starts where a piece sits clearly lower than the one before
      const last = lines[lines.length - 1];
      if (last && Math.abs(kd.y + kd.h / 2 - (last[0].y + last[0].h / 2)) < kd.h * 0.6) last.push(kd); else lines.push([kd]);
    }
    lines.forEach((line, li) => {
      const route = [];
      let a, b;
      if (column) {
        const h0 = line[0].hole || [line[0].x + line[0].w / 2, line[0].y + line[0].h / 2];
        a = [h0[0] + R.sym(3), line[0].y - 40 * k];
        route.push([a[0] + R.sym(4), a[1] - 13 * k], a);
        for (const kd of line) {
          const h = kd.hole || [kd.x + kd.w / 2, kd.y + kd.h / 2];
          route.push([h[0], kd.y - 5], h, [h[0] + R.sym(2.5), kd.y + kd.h + 9]);
        }
        const last = line[line.length - 1], hl = last.hole || [last.x + last.w / 2, 0];
        b = [hl[0] + R.sym(4), last.y + last.h + 34 * k];
        route.push(b, [b[0] + R.sym(5), b[1] + 14 * k]);
      } else {
        const first = line[0], y0 = first.hole ? first.hole[1] : first.y + first.h / 2;
        a = [first.x - (this.hasAttribute('loose') ? 44 : 38) * k + R.sym(3), y0 + R.sym(2)];
        route.push([a[0] - 13 * k, a[1] + R.sym(4)], a);
        line.forEach((kd, i) => {
          if (kd.hole) {
            const next = line[i + 1], ny = next ? (next.hole ? next.hole[1] : next.y + next.h / 2) : kd.hole[1] + R.sym(5);
            route.push([kd.x - 5, kd.hole[1]], kd.hole, [kd.x + kd.w + 8, ny + R.sym(1.2)]);
          } else route.push([kd.x + kd.w / 2, kd.y + kd.h * 0.55 + R.sym(2.5)]);
        });
        const lastP = route[route.length - 1];
        b = [lastP[0] + R.range(44, 70) * k, lastP[1] + R.sym(6)];
        route.push(b, [b[0] + 14 * k, b[1] + R.sym(5)]);
      }
      // the canvas covers this length of twine, its knots and its shadow, and no more
      const P = Paper.wire(route, R), bb = Paper.bbox([P]), m = 18;
      const s = Paper.surface(bb.x0 - m, bb.y0 - m, bb.x1 + m, bb.y1 + m, env.scale);
      Paper.twine(s, P, { seed: this._seed + 8400 + li, light, w });
      Paper.knot(s, a[0], a[1], R, k); Paper.knot(s, b[0], b[1], R, k);
      s.c.className = 'p-twine';
      this.prepend(s.c);
    });
  }
}

/* <p-chain count players hats alt> A chain of tonttus cut from one folded strip. Its width comes from CSS,
   and its height follows. players="1 2 3" cuts each one as its player answered and gives it that player's hat.
   alt="hood:night": cut them all with one of the other tries for a look (Doll.ALTERNATIVES).
   hats="11" puts plain lingonberry hats on the first eleven, as the Census does.
   chain.hat(i) is the hat of elf i, for motion. chain.feet is where each elf stands. */
class PChain extends Piece {
  static get observedAttributes() { return ['hats']; }
  attributeChangedCallback() { if (this._built && this._hats) this.dress(); }
  plainHat(hat) { hat.setAttribute('colour', 'lingon'); }
  pids() { return (this.getAttribute('players') || '').split(/\s+/).filter(Boolean); }
  // Each doll's look (doll.js), and the colour of its hat, which a scarf is cut from too.
  looks() { const alt = this.getAttribute('alt'); return this._pids.map((pid) => { const p = Paper.players.get(pid); return p ? Doll.look(Doll.answersOf(p), alt) : null; }); }
  colours() { return this._pids.map((pid) => { const p = Paper.players.get(pid); return p ? p.hat.colour : 'lingon'; }); }
  hat(i) { return this._hats[i]; }
  // turned: the first elf faces the other way, as every second elf of a chain does.
  get first() { return this.hasAttribute('turned') ? 1 : 0; }
  get feet() { return this._feet || []; }
  build() {
    this._pids = this.pids();
    this._n = this._pids.length || num(this, 'count', 8);
    this.style.aspectRatio = `${Paper.CW * this._n} / ${Paper.DOLL_H}`;
    this.tiltFrom(0.25);
    this._hats = [];
    for (let i = 0; i < this._n; i++) {
      const hat = document.createElement('p-hat');
      const pid = this._pids[i];
      if (pid && !this.hasAttribute('santa')) hat.setAttribute('player', pid); else this.plainHat(hat, i);
      hat.setAttribute('seed', String(this._seed + 5700 + i * 5));
      hat.className = 'p-chain-hat';
      hat.hidden = true;
      this._hats.push(hat);
      this.append(hat);
    }
    this.dress();
  }
  // Which dolls wear a hat now.
  dress() {
    const n = this._pids.length ? this._n : num(this, 'hats', 0);
    this._hats.forEach((h, i) => { const was = h.hidden; h.hidden = i >= n; if (was && !h.hidden && this._feet) request(h); });
  }
  paint() {
    const k = this._w / (Paper.CW * this._n);
    const ch = Doll.chain({ n: this._n, k, looks: this.looks(), colours: this.colours(), seed: this._seed + 511, first: this.first });
    const [lx, ly] = this.light();
    // the raised folds throw a wider shadow than the folds that touch the table
    const made = Paper.paintPiece(ch.layers, [lx, ly]);
    const sc = made.shadow, g = sc.getContext('2d'), scale = env.scale;
    const sx = parseFloat(sc.style.left), sy = parseFloat(sc.style.top), path = Paper.polyPath(ch.layers[0].polys);
    const surf = { g, scale, far: sc.width + 256 };
    g.save(); g.setTransform(scale, 0, 0, scale, -sx * scale, -sy * scale); g.globalCompositeOperation = 'destination-over';
    for (let i = this.first; i <= this._n; i += 2) {
      g.save(); g.beginPath(); g.rect(i * ch.cw - ch.cw * 0.62, -20 * k, ch.cw * 1.24, 200 * k); g.clip();
      Paper.shadowOf(surf, (c) => c.fill(path, 'evenodd'), Paper.rgba('--shadow-rgb', 0.36), 5 * k, lx * 9 * k, ly * 9 * k);
      g.restore();
    }
    g.restore();
    this.put(made);
    this._hats.forEach((h, i) => {
      const R = RNG(this._seed + 5600 + i * 7), [hx, hy] = ch.head(i), hk = k * (this._pids.length ? 1 : 1.05);
      h.style.width = `${46 * hk}px`; h.style.height = `${62 * hk}px`;
      h.style.left = `${hx + R.sym(2 * k) - 23 * hk}px`; h.style.top = `${hy + R.sym(2 * k) - 56 * hk}px`;
      h._side = ch.side(i);   // a nightcap flops the way its doll faces
      if (!h.hidden) request(h);
    });
    this._feet = Array.from({ length: this._n }, (_, i) => ch.feet(i));
  }
}

/* <p-timer seconds left> The straw strip on the TV. It is cut as one segment a second, so a second
   going by is a piece falling off, and nothing is painted again. Set left to the seconds that remain,
   or let Motion.timer(el) count it down. The last three offcuts stay beside the strip.
   <p-timer badge>18 s</p-timer> is the small clock on a phone, a straw disc as time is straw (plan 2.2). */
class PTimer extends Piece {
  static get observedAttributes() { return ['left']; }
  attributeChangedCallback() { if (this._built && !this._badge) this.cut(); }
  build() {
    this._badge = this.hasAttribute('badge');
    if (this._badge) return;
    this._n = num(this, 'seconds', 30);
    this._segs = [];
    for (let i = 0; i < this._n; i++) {
      const s = document.createElement('span');
      s.className = 'p-seg';
      this._segs.push(s); this.append(s);
    }
    this._gone = this._n;
    this._fallen = [];
    this.cut(true);
  }
  // Takes segments off the end until `left` are there. Each lands near the end of the strip; three stay.
  // An offcut lands where the strip used to reach, never past its full length (and a hair more): the
  // words at the right of the TV's foot ("11 of 16 are in.") start 44 px after it.
  cut(atOnce) {
    const left = Math.max(0, Math.min(this._n, num(this, 'left', this._n)));
    const full = this.offsetWidth;
    while (this._gone > left) {
      const i = --this._gone, s = this._segs[i], R = RNG(this._seed + 530 + i);
      const spot = [[26, 20, 24], [78, -14, -37], [150, 30, 63]][i % 3];
      const room = full ? full + 12 - (s.offsetLeft + s.offsetWidth) : Infinity;
      const dx = Math.min(spot[0] + R.sym(8), Math.max(-4, room - 10));
      s._fall = `translate(${dx.toFixed(1)}px, ${(spot[1] + R.sym(5)).toFixed(1)}px) rotate(${(spot[2] + R.sym(9)).toFixed(1)}deg)`;
      s.classList.add('p-off');
      this._fallen.push(s);
      if (atOnce || !moves()) s.style.transform = s._fall; else Motion.fall(s, s._fall);
      while (this._fallen.length > 3) { const old = this._fallen.shift(); if (atOnce || !moves()) old.style.opacity = '0'; else Motion.vanish(old, 3); }
    }
  }
  measure() { if (!this._badge) this._segBox = this._segs.map((s) => [s.offsetLeft, s.offsetTop, s.offsetWidth, s.offsetHeight]); }
  paint() {
    if (this._badge) {
      const R = RNG(this._seed + 50), r = this._w / 2;
      const disc = Paper.place([Paper.snip(Paper.circlePts(0, 0, r, 20), R, { bite: 200, wob: 0, jit: 0.4 })], r, r, R.sym(10));
      this.put(Paper.paintPiece([{ polys: disc, paper: 'straw', lift: 1.1, ao: 0.14, aoBlur: 4, seed: this._seed + 1, wave: 0.04 }], this.light()));
      return;
    }
    for (const old of this.querySelectorAll(':scope > .p-reach')) old.remove();
    const light = this.light(), R = RNG(this._seed + 520), h = this._h;
    // where the strip used to reach
    const reach = Paper.surface(-2, -2, this._w + 2, h + 2, env.scale), rg = reach.g;
    rg.strokeStyle = Paper.rgba('--light-rgb', 0.3); rg.lineWidth = 1.6; rg.setLineDash([5, 4]); rg.strokeRect(1, 1, this._w - 2, h - 2);
    reach.c.className = 'p-reach';
    this.prepend(reach.c);
    this._segs.forEach((s, i) => {
      const [, , w] = this._segBox[i], last = i === this._n - 1, first = i === 0;
      const gone = s.style.opacity === '0';   // swept away before the scene was shown: its cut is still made, but nothing is painted
      // a notch at every second, cut into the top edge. A segment lies a hair over the one before it and
      // has no edge of its own on that side, so the strip reads as one piece until a segment is cut away.
      const top = first ? [[0, R.sym(0.6)]] : [[-1.5, 7 + R.sym(0.8)], [5, R.sym(0.6)]];
      const end = last ? [[w + R.sym(1.5), R.sym(1)], [w + R.sym(2.5), h + R.sym(1)]] : [[w - 5, R.sym(0.6)], [w + 0.5, 7 + R.sym(0.8)], [w + 0.5, h + R.sym(0.6)]];
      const line = [...top, ...end, [first ? 0 : -1.5, h + R.sym(0.6)]];
      const polys = [line];
      for (const old of s.querySelectorAll('canvas')) { old.remove(); old.width = 0; old.height = 0; }
      if (gone) return;
      const made = Paper.paintPiece([{ polys, paper: this.paper, lift: 1.8, ao: 0.14, aoBlur: 6, seed: this._seed + 521, grainRot: 0, wave: 0, anchor: [-i * w, 0], rimLines: first ? null : [line] }], light);
      s.prepend(made.shadow, made.face);
    });
  }
}

PTimer.paper = 'straw';

/* <p-stamp tilt ink> A rubber stamp, such as ANONYMOUS. It is printed into the paper under it, so it has no
   shadow. Its words are set in capitals by whoever writes them. Motion.stamp(el) brings it down.
   It is printed in the stamp colour. ink: printed in ink, for a stamp that must not read as a loss or a
   failure next to one that does, such as SHIPPED beside CONFLICT. */
class PStamp extends Piece {
  build() { this._text = this.textContent.trim(); this.tiltFrom(TILT.stamp * 0.85); }
  measure() { const cs = getComputedStyle(this); this._font = { size: parseFloat(cs.fontSize), family: cs.fontFamily }; }
  paint() {
    for (const old of this.querySelectorAll(':scope > .p-print')) old.remove();
    const ink = this.hasAttribute('ink') ? Paper.token('--ink') : undefined;
    this.prepend(Paper.stampCanvas(this._text, this._w, this._h, { size: this._font.size, family: this._font.family, seed: this._seed + 88, track: this._font.size * 0.09, colour: ink }));
  }
}

/* <p-himmeli units done> The himmeli of the night: one straw unit for every round, and done says how many
   are built. Its size comes from CSS. */
class PHimmeli extends Piece {
  paint() {
    for (const old of this.querySelectorAll(':scope > .p-print')) old.remove();
    const n = num(this, 'units', 10), done = num(this, 'done', 0), R = RNG(this._seed + 4406);
    const uw = this._w / n, uh = this._h, s = Paper.surface(-10, -10, this._w + 14, uh + 14, env.scale), light = this.light();
    for (let i = 0; i < n; i++) Paper.himmeliUnit(s, uw / 2 + i * uw, uh / 2 + R.sym(1.5), uw, uh, R, i < done, { light, w: 4.2 * Math.min(1, uw / 46) });
    s.c.className = 'p-print';
    this.prepend(s.c);
  }
}

/* <p-qr text module> The join code, printed in ink on the sheet under it. text: what the code holds.
   module: the size of one module in px, --qr-module if left out. The element takes the size of the code.
   Lay the sheet under it square, with no tilt, so the modules land on whole pixels. */
class PQr extends Piece {
  static get observedAttributes() { return ['text', 'module']; }
  attributeChangedCallback() { if (this._built) { this.build(); request(this); } }
  build() {
    this._rows = Paper.qrRows(this.getAttribute('text')) || [];
    this._m = Math.max(1, Math.round(num(this, 'module', Paper.num('--qr-module', 15))));
    this.style.width = this.style.height = `${this._rows.length * this._m}px`;
  }
  get modules() { return this._rows.length; }
  paint() {
    for (const old of this.querySelectorAll(':scope > .p-print')) { old.remove(); old.width = 0; old.height = 0; }
    if (!this._rows.length) return;
    const c = Paper.qrCanvas(this._rows, this._m);
    c.style.left = c.style.top = '0';
    this.prepend(c);
  }
}

/* <p-elf player | answers hat colour alt turned santa> One tonttu, cut on its own. player: cut as that player
   answered, with their hat. santa: it wears Santa's hat instead, lingonberry with a snow brim and a
   bobble (plan 3.6: the winner of the night). answers="0211021": cut as those answers say, without a player ("02-1---" while
   some are still out). The old bits="010010" still work. hat: give it its hat, in colour (lingonberry when
   nothing says). alt="chest:raisin": cut one of the other tries for a look (Doll.ALTERNATIVES).
   turned: it faces the other way, so a row of them can alternate as a folded chain does.
   Its width comes from CSS, and its height follows. */
class PElf extends PChain {
  pids() { const pid = this.getAttribute('player'); return pid !== null && Paper.players.has(pid) ? [pid] : []; }
  answers() { return this.hasAttribute('answers') ? Doll.read(this.getAttribute('answers')) : this.hasAttribute('bits') ? Doll.fromBits(this.getAttribute('bits')) : null; }
  looks() { if (this._pids.length) return super.looks(); const a = this.answers(); return a ? [Doll.look(a, this.getAttribute('alt'))] : []; }
  colours() { return this._pids.length ? super.colours() : [this.getAttribute('colour') || 'lingon']; }
  plainHat(hat) {
    if (this.hasAttribute('santa')) {
      for (const [k, v] of [['colour', 'lingon'], ['shape', 'bobble'], ['brim', 'snow'], ['pattern', 'plain']]) hat.setAttribute(k, v);
      return;
    }
    hat.setAttribute('colour', this.getAttribute('colour') || 'lingon');
    const a = this.answers();
    if (a) hat.setAttribute('answers', Doll.code(a));
    if (this.hasAttribute('alt')) hat.setAttribute('alt', this.getAttribute('alt'));
  }
  build() {
    this.setAttribute('count', '1');
    if (this.hasAttribute('hat') || this.hasAttribute('colour')) this.setAttribute('hats', '1');
    super.build();
  }
}

/* <p-key main | second paper disabled> Something to press on a phone. Plain, it is a square key
   (the minus and plus of a number). main: the one big action of a screen, a straw strip across the
   whole width. second: a smaller birch button for another action, never under 48 px high.
   It is a button to the keyboard and to a screen reader, and it goes down under a thumb.
   Listen for click. disabled: it does nothing and lies in the shade, with its word still in ink. */
class PKey extends PSheet {
  build() {
    if (!this.hasAttribute('role')) this.setAttribute('role', 'button');
    if (!this.hasAttribute('tabindex')) this.setAttribute('tabindex', '0');
    if (!this.hasAttribute('cut')) this.setAttribute('cut', this.hasAttribute('main') ? '0' : this.hasAttribute('second') ? '5' : '8');
    this.tiltFrom(this.hasAttribute('main') ? 0.5 : 1.2);
    this.addEventListener('pointerdown', () => { if (!this.off && moves()) Motion.press(this); });
    this.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !this.off) { e.preventDefault(); if (moves()) Motion.press(this); this.click(); } });
    this.addEventListener('click', (e) => { if (this.off) e.stopImmediatePropagation(); }, true);
  }
  get off() { return this.hasAttribute('disabled') || this.getAttribute('aria-disabled') === 'true'; }
  // The shade of a key that cannot be pressed: a flat sheet over the face, shown and hidden by opacity alone.
  paint() {
    super.paint();
    for (const old of this.querySelectorAll(':scope > .p-dim')) old.remove();
    const face = this.querySelector(':scope > .p-face');
    if (face && this._polys) face.after(dimOver(this._polys));
  }
  get paper() { return this.getAttribute('paper') || (this.hasAttribute('main') ? 'straw' : 'birch'); }
}

/* <p-shape name paper size half w h> One of the cut shapes of shapes.js, such as a reindeer or a sleigh, or
   one a round added (Shapes.add). size: its width in px (or set width in CSS), and its height follows.
   paper: another paper for its main part. half="left" or half="right": one half of the shape torn down
   the middle. Lay both halves in the same place and Motion.tear pulls them apart. A shape cut to its
   box (a roof as wide as a house) takes its width and height from w and h, or from CSS. A shape tied
   with twine gets its twine. */
class PShape extends Piece {
  static get observedAttributes() { return ['name', 'paper', 'half']; }
  attributeChangedCallback() { if (this._built) { this.frame(); request(this); } }
  build() {
    if (!this.hasAttribute('role')) this.setAttribute('role', 'img');
    const sh = shapes() && Shapes.get(this.getAttribute('name'));
    this.tiltFrom(sh && sh.cut ? 0 : 1.5);
    this.frame();
  }
  frame() {
    const sh = shapes() && Shapes.get(this.getAttribute('name'));
    this._shape = sh || null;
    if (this.hasAttribute('size')) this.style.width = `${num(this, 'size', 100)}px`;
    if (this.hasAttribute('w')) this.style.width = `${num(this, 'w', 100)}px`;
    if (this.hasAttribute('h')) this.style.height = `${num(this, 'h', 100)}px`;
    if (sh && !sh.cut) this.style.aspectRatio = `${sh.w} / ${sh.h}`;
  }
  paint() {
    if (!this._shape) return;
    const name = this.getAttribute('name');
    const o = { width: this._w, height: this._h, seed: this._seed + 6100, paper: this.getAttribute('paper'), half: this.getAttribute('half') };
    const light = this.light();
    this.put(Shapes.finish(name, Paper.paintPiece(Shapes.layers(name, o), light), o, light));
  }
}

const TAGS = { 'p-sheet': PSheet, 'p-tag': PTag, 'p-hat': PHat, 'p-token': PToken, 'p-sticker': PSticker, 'p-word': PWord, 'p-cord': PCord, 'p-chain': PChain, 'p-elf': PElf, 'p-timer': PTimer, 'p-stamp': PStamp, 'p-himmeli': PHimmeli, 'p-qr': PQr, 'p-key': PKey, 'p-shape': PShape };
function define() { for (const [name, cls] of Object.entries(TAGS)) if (!customElements.get(name)) customElements.define(name, cls); }

/* What the page is carrying: pieces, canvases, and how many megapixels those canvases hold.
   The sheets that pieces are cut from are counted apart, as sheets. On a phone, over says
   whether the canvases of this screen are past the budget of --ph-max-megapixels. */
function census(root = document) {
  let px = 0, n = 0;
  for (const c of root.querySelectorAll('canvas')) { px += c.width * c.height; n++; }
  const megapixels = px / 1e6;
  return {
    pieces: root.querySelectorAll('.p-piece, .p-letter, .p-seg').length, canvases: n, megapixels, megabytes: px * 4 / 1048576,
    sheets: Paper.sheetMegapixels(), over: env.kind === 'phone' && megapixels > Paper.num('--ph-max-megapixels', 4),
  };
}

/* ---------- small things every scene needs ---------- */
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/* A number where scores line up: every figure in its own cell of --digit, because the shipped text
   font has no figures of one width. The gap of a thousand is an empty cell of --digit-gap, because
   browsers do not agree on how wide a narrow space is. A minus sign is not a cell.
   digits(1250) gives the markup, and it is safe to put in a page. */
function digits(n) {
  const v = Math.round(Number(n) || 0), s = String(Math.abs(v)).replace(/\B(?=(\d{3})+$)/g, ' ');
  return (v < 0 ? '\u2212' : '') + [...s].map((ch) => (ch === ' ' ? '<i class="dg sp"></i>' : `<i class="dg">${ch}</i>`)).join('');
}
// The same with a sign in front, for a sticker: +100 or −40.
const signed = (n) => (Number(n) < 0 ? '' : '+') + digits(n);
/* A name too wide for its place even at its smallest size (no space to break at, such as sixteen
   W's) goes onto two lines: the element gets the class two, and a name with no space is cut in half,
   the first half ending in a hyphen (tv-frame.css), so it reads as one name on two lines and not as
   two names. sel: the elements to look at (the names on the scoreboard's tags and the finale's steps). */
function twoLines(root, sel = 'p-tag > .name[data-fit], .fn-who > .nw[data-fit]') {
  const range = document.createRange();
  for (const el of root.querySelectorAll(sel)) {
    range.selectNodeContents(el);
    if (range.getBoundingClientRect().width <= el.getBoundingClientRect().width + 0.5) continue;
    el.classList.add('two');
    const chars = [...el.textContent.trim()];
    if (chars.length > 1 && !chars.some((ch) => /\s/.test(ch))) {
      const cut = Math.ceil(chars.length / 2);
      el.innerHTML = `<span class="half">${esc(chars.slice(0, cut).join(''))}</span><span class="half">${esc(chars.slice(cut).join(''))}</span>`;
    }
  }
}
/* A number in words on the table or a phone, the one way the game writes numbers (voice guide 15):
   thousands with a narrow no-break space, a real minus sign. figure(4350) is "4 350", figure(-40, true)
   is "−40" and figure(1200, true) is "+1 200". Plain text: escape it like any other. */
function figure(n, sign = false) {
  const v = Math.round(Number(n) || 0), s = String(Math.abs(v)).replace(/\B(?=(\d{3})+$)/g, '\u202f');
  return (v < 0 ? '\u2212' : sign && v > 0 ? '+' : '') + s;
}

/* Names that are too long for their place get smaller, down to a floor: <span class="name" data-fit="34">.
   Returns a line for every name that still does not fit at its floor. */
function fitNames(root) {
  const range = document.createRange();
  const wide = (el) => { range.selectNodeContents(el); return range.getBoundingClientRect().width; };
  const read = [...root.querySelectorAll('[data-fit]')].map((el) => ({ el, need: wide(el), have: el.getBoundingClientRect().width, size: parseFloat(getComputedStyle(el).fontSize) }));
  const small = read.filter((r) => r.need > r.have - 1);
  for (const r of small) r.el.style.fontSize = `${Math.max(Number(r.el.dataset.fit), Math.floor(r.size * (r.have - 2) / r.need * 10) / 10)}px`;
  return small.filter((r) => wide(r.el) > r.el.getBoundingClientRect().width + 0.5).map((r) => `"${r.el.textContent}" does not fit at ${r.el.dataset.fit} px`);
}

/* A TV table is always 1920 by 1080 of its own pixels, and is scaled to fit the window. */
function fitStage(table, box = null) {
  const W = Paper.num('--tv-w', 1920), H = Paper.num('--tv-h', 1080);
  const fit = () => {
    const w = box ? box.clientWidth : innerWidth, h = box ? box.clientHeight : innerHeight;
    const s = Math.min(w / W, h / H);
    table.style.transform = Math.abs(s - 1) < 0.002 ? 'none' : `translate(${((w - W * s) / 2).toFixed(1)}px, ${((h - H * s) / 2).toFixed(1)}px) scale(${s.toFixed(5)})`;
  };
  fit();
  addEventListener('resize', fit);
  return fit;
}

/* When is a scene really on the glass? The pieces are drawn by the graphics process after the script
   is done, so the script's own clock stops too early. A full stop in a corner of the table, added when
   the last piece is cut, is reported by the browser with the time of the frame that first showed it
   (Element Timing, Chrome and Edge). Other browsers give null. */
const glassWaits = new Map();
let glassMarks = 0;
const glassKnown = typeof PerformanceObserver === 'function' && (PerformanceObserver.supportedEntryTypes || []).includes('element');
if (glassKnown) new PerformanceObserver((list) => { for (const e of list.getEntries()) { const f = glassWaits.get(e.identifier); if (f) { glassWaits.delete(e.identifier); f(e.renderTime || e.startTime); } } }).observe({ type: 'element' });
function onGlass(table) {
  if (!glassKnown) return Promise.resolve(null);
  const id = `shown-${++glassMarks}`, el = document.createElement('i');
  el.className = 'p-mark'; el.setAttribute('elementtiming', id); el.setAttribute('aria-hidden', 'true'); el.textContent = '.';
  el.setAttribute('data-fit-ok', '');   // tools/fit-check.js: a mark for the browser's clock, there for two frames, not words for people
  table.append(el);
  return Promise.race([new Promise((r) => glassWaits.set(id, r)), new Promise((r) => setTimeout(() => r(null), 2000))]).then((t) => { glassWaits.delete(id); el.remove(); return t; });
}
const frame = () => new Promise((r) => requestAnimationFrame(r));

/* Puts a scene on a table: the old scene goes, the new one is cut, and nothing fades.
   html: the markup of one element with class p-scene, or the element itself.
   o.veil: the scene is cut out of sight over the bare table, for Motion.scene() to drop it in. Out of
   sight means too faint to show, not hidden: a hidden canvas is not drawn at all, and the whole scene
   would then be drawn for the first time during the first frames of the drop.
   o.measure: also wait two frames and report when the scene reached the glass.
   Resolves with { scene, cut, shown, glass, pieces, misfits }. Times are milliseconds from the call. */
async function show(table, html, o = {}) {
  const t0 = performance.now(), cutBefore = stats.pieces;
  if (moves()) Motion.stopAll(table);
  for (const old of table.querySelectorAll(':scope > .p-scene')) old.remove();
  let scene = html;
  if (typeof html === 'string') { const tpl = document.createElement('template'); tpl.innerHTML = html.trim(); scene = tpl.content.firstElementChild; }
  if (o.veil) scene.style.opacity = '0.001';
  for (const v of ['--candle-x', '--candle-y']) { const at = scene.style.getPropertyValue(v); if (at) table.style.setProperty(v, at); else table.style.removeProperty(v); }
  table.prepend(scene);
  const misfits = fitNames(scene);
  if (o.after) misfits.push(...(o.after(scene) || []));
  await painted();
  const cutMs = performance.now() - t0;
  if (!o.measure) return { scene, cut: cutMs, shown: cutMs, glass: null, pieces: stats.pieces - cutBefore, misfits };
  const seen = onGlass(table);
  await frame(); await frame();
  const shown = performance.now() - t0, at = await seen;
  return { scene, cut: cutMs, shown, glass: at === null ? null : Math.max(cutMs, at - t0), pieces: stats.pieces - cutBefore, misfits };
}

return { start, define, request, painted, recut, repaintAll, stats, census, Piece, TONES, esc, digits, signed, figure, twoLines, fitNames, fitStage, onGlass, show };
})();
