/* Paperitonttu parts, spike S2: paper pieces as custom elements.

   A piece is an ordinary element in the ordinary DOM. There is no shadow DOM
   and no framework, and the words inside a piece are plain HTML laid out by CSS.
   When a piece joins the page it measures its box and puts two canvases behind
   its content, .p-shadow and .p-face. After that it is only moved.

   Before a piece has painted, and whenever painting fails, paper.css gives it a
   plain background in its paper colour, so every screen works with no canvas. */
const Parts = (() => {
'use strict';
const { RNG, hash, DEG, env } = Paper;
const num = (el, name, fallback) => (el.hasAttribute(name) && el.getAttribute(name) !== '' && !Number.isNaN(Number(el.getAttribute(name))) ? Number(el.getAttribute(name)) : fallback);

/* ---------- painting happens in one batch: measure everything, then paint everything ---------- */
let ready = false;
let scheduled = false;
const queue = new Set();
const waiters = [];
const stats = { flushes: 0, pieces: 0, ms: 0, last: { pieces: 0, ms: 0 }, failed: 0 };

function request(el) { queue.add(el); schedule(); }
function schedule() { if (scheduled || !ready) return; scheduled = true; queueMicrotask(flush); }
function flush() {
  scheduled = false;
  const t0 = performance.now();
  let pieces = 0;
  // A piece may add pieces of its own while it paints (a tag adds its thread), so go round until nothing is left.
  for (let round = 0; queue.size && round < 6; round++) {
    const list = [...queue].filter((el) => el.isConnected);
    queue.clear();
    if (!list.length) break;
    list.sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
    const table = env.table, tr = table ? table.getBoundingClientRect() : { left: 0, top: 0, width: 1 };
    const zoom = table && table.offsetWidth ? tr.width / table.offsetWidth : 1;
    for (const el of list) {   // every read first, so the browser lays the page out once
      const r = el.getBoundingClientRect();
      el._w = el.offsetWidth; el._h = el.offsetHeight;
      el._cx = (r.left + r.width / 2 - tr.left) / zoom; el._cy = (r.top + r.height / 2 - tr.top) / zoom;
      if (el.measure) el.measure();
    }
    // cords go last: twine runs through holes that the tags decide
    for (const pass of [0, 1]) {
      for (const el of list) {
        if ((el.localName === 'p-cord') !== (pass === 1)) continue;
        if (!el._w || !el._h) continue;   // not shown, nothing to cut
        if (queue.has(el)) continue;      // asked for again by its parent just now: it is cut in the next round, once
        try { el.paint(); el.classList.add('p-painted'); el.classList.remove('p-failed'); pieces++; }
        catch (e) { stats.failed++; el.classList.add('p-failed'); console.warn('a piece could not be painted', el.localName, e); }
      }
    }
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
/* Tiles and fonts first. Cut letters are traced from the font, so nothing is cut before the fonts are in. */
async function start(o = {}) {
  Paper.setup(o);
  const style = getComputedStyle(document.documentElement);
  const text = style.getPropertyValue('--font-text').trim(), cut = style.getPropertyValue('--font-cut').trim();
  const fonts = (document.fonts && document.fonts.load)
    ? Promise.all([document.fonts.load(`700 40px ${text}`, 'Marja-Liisa 10.9 ÄÖÅ'), document.fonts.load(`900 40px ${cut}`, 'Marja-Liisa 10.9 ÄÖÅ')]).catch(() => null)
    : Promise.resolve();
  await Promise.all([Paper.loadTiles(o.tiles), fonts]);
  if (env.table) env.table.style.setProperty('--table-image', Paper.tableImage());
  ready = true;
  if (queue.size) schedule();
  return painted();
}
// Cut everything again, for a change of grain.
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
  get paper() { return this.getAttribute('paper') || this.constructor.paper || 'birch'; }
  // How far the piece is turned on the table, counting the piece it is glued to.
  get rot() { const up = this.parentElement && this.parentElement.closest('.p-piece'); return this._tilt + (up ? up.rot : 0); }
  tiltFrom(max) { this._tilt = num(this, 'tilt', max ? RNG(this._seed + 17).sym(max) : 0); }
  // Where the piece rests. Motion ends every move here.
  rest() { return this._tilt ? `rotate(${this._tilt.toFixed(2)}deg)` : 'none'; }
  light() { return Paper.lightIn(this._cx, this._cy, this.rot); }
  put(made) {
    for (const old of this.querySelectorAll(':scope > .p-shadow, :scope > .p-face')) { old.remove(); old.width = 0; old.height = 0; }
    this._light = this.light();
    this.prepend(made.shadow, made.face);
  }
  repaint() { request(this); return painted(); }
}

/* <p-sheet paper seed lift tilt torn cut fold> A cut rectangle: the join sheet, a question strip,
   a note, a slip, a key, the phone's main button. */
class PSheet extends Piece {
  static get observedAttributes() { return ['paper']; }
  attributeChangedCallback() { if (this._built) request(this); }
  build() { this.tiltFrom(0); }
  paint() {
    const R = RNG(this._seed), w = this._w, h = this._h, phone = env.kind === 'phone';
    const big = Math.max(w, h) > (phone ? 250 : 700);
    const sh = Paper.sheetShape(w, h, R, { torn: this.hasAttribute('torn'), cut: num(this, 'cut', 0), bite: phone ? 70 : 160, jit: phone ? 0.5 : 1.2, wob: phone ? 0.35 : 0.9 });
    const fold = num(this, 'fold', 0);
    const k = sh.k || 1;
    const inside = sh.tear ? (g) => {   // where it tore, the white inside of the sheet shows
      const Rt = RNG(this._seed + 5);
      g.save(); g.lineJoin = 'round';
      g.strokeStyle = 'rgba(255,254,248,0.55)'; g.lineWidth = 9 * k; g.beginPath(); sh.tear.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 4 * k; g.beginPath(); sh.tear.forEach((p, i) => (i ? g.lineTo(p[0] + Rt.sym(1.5 * k), p[1]) : g.moveTo(p[0], p[1]))); g.stroke();
      g.restore();
    } : fold ? (g) => {   // folded once: the lower part leans away from the light
      const fy = h * fold, line = phone ? 0.5 : 1;
      g.fillStyle = 'rgba(40,30,70,0.10)'; g.fillRect(-4, fy, w + 8, h - fy + 4);
      g.fillStyle = 'rgba(30,22,50,0.35)'; g.fillRect(-4, fy - line / 2, w + 8, line);
      g.fillStyle = 'rgba(255,252,240,0.75)'; g.fillRect(-4, fy + line / 2, w + 8, line * 0.8);
    } : null;
    this.put(Paper.paintPiece([{
      polys: sh.polys, paper: this.paper, seed: this._seed + 1, grainRot: 0, inside,
      lift: num(this, 'lift', phone ? 1.5 : big ? 2.8 : 2.2), curl: big ? R.sym(0.3) : 0, curlPivot: [0, 0],
      ao: phone ? 0.16 : 0.18, aoBlur: phone ? 5 : big ? 10 : 6, wave: 0.045, tone: this.hasAttribute('dull') ? 'rgba(60,66,100,0.10)' : null,
    }], this.light()));
  }
}

/* <p-tag player paper off dimmable> A gift tag with a hole. player adds that player's hat at the hole end.
   off: not counted yet, so the tag is dim. The hat stays where it is: it says whose tag this is. */
class PTag extends Piece {
  static get observedAttributes() { return ['paper']; }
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
      polys: tp.polys, paper: this.paper, lift: R.range(1.5, 2.4), curl: R.sym(0.6), curlPivot: [tp.hx, tp.hy],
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

/* <p-hat player | colour striped shape brim lying> A hat in a player's colour.
   Its size comes from its box (46 by 62 at size 1). The middle of its lower edge is its origin. */
class PHat extends Piece {
  static get observedAttributes() { return ['lying']; }
  attributeChangedCallback() { if (this._built) { this.pose(); this.style.transform = this.rest(); request(this); } }
  build() {
    const p = Paper.players.get(this.getAttribute('player') || '');
    const h = p ? p.hat : {};
    this._o = {
      colour: this.getAttribute('colour') || h.colour || 'lingon',
      striped: this.hasAttribute('striped') || !!h.striped,
      bobble: this.hasAttribute('shape') ? this.getAttribute('shape') === 'bobble' : !!h.bobble,
      brim: this.hasAttribute('brim') || !!h.brim,
      wideStripes: Paper.QUERY.has('wide'),
    };
    this.pose();
  }
  pose() {
    const R = RNG(this._seed + 740);
    this._up = num(this, 'tilt', R.sym(7));
    this._down = 74 + R.sym(8);
    this._tilt = this.hasAttribute('lying') ? this._down : this._up;
  }
  // A hat that is not on yet lies on its side beside its owner, a little smaller.
  restFor(lying) { return lying ? `translate(var(--lie-x, 0px), var(--lie-y, 0px)) rotate(${this._down.toFixed(2)}deg) scale(var(--lie-k, 0.75))` : `rotate(${this._up.toFixed(2)}deg)`; }
  rest() { return this.restFor(this.hasAttribute('lying')); }
  paint() {
    const k = this._w / 46;
    const made = Paper.hatLayers({ ...this._o, k, x: 23 * k, y: 56 * k, seed: this._seed + 745, lift: env.kind === 'phone' ? 1 : 1.5 * Math.min(1.2, Math.max(0.6, k)), ao: 0.1, aoBlur: Math.max(1.6, 4 * Math.min(1, k)), edge: Math.min(env.edge, k * 1.25 * env.edge) });
    this.put(Paper.paintPiece(made.layers, this.light()));
  }
}

/* <p-token player on> A paper face with initials under a hat: a player where there is no room for a name.
   Without on, the face is dim and the hat lies beside it. */
class PToken extends Piece {
  static get observedAttributes() { return ['on']; }
  attributeChangedCallback() { if (this._built && this._hat) { if (this.hasAttribute('on')) this._hat.removeAttribute('lying'); else this._hat.setAttribute('lying', ''); } }
  build() {
    const pid = this.getAttribute('player') || '', p = Paper.players.get(pid) || { letters: '?', hat: {} };
    const letters = document.createElement('span');
    letters.className = 'p-initials' + ([...p.letters].length > 1 ? ' two' : '');
    letters.textContent = p.letters;
    const hat = document.createElement('p-hat');
    hat.setAttribute('player', pid);
    hat.className = 'p-token-hat' + (p.hat.bobble ? ' bobble' : '') + (p.hat.brim ? ' brim' : '');
    if (!this.hasAttribute('on')) hat.setAttribute('lying', '');
    this._hat = hat;
    this.append(letters, hat);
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

/* <p-sticker> A small straw label such as "+100". */
class PSticker extends Piece {
  build() { this.tiltFrom(3.5); }
  paint() {
    const R = RNG(this._seed + 8600), w = this._w, h = this._h, c = Math.min(9, h * 0.15);
    const pts = Paper.snip([[c, 0], [w - c, 0], [w, c], [w, h - c], [w - c, h], [c, h], [0, h - c], [0, c]], R, { bite: 100, wob: 0.5, jit: 0.9 });
    this.put(Paper.paintPiece([{ polys: [pts], paper: this.paper, lift: 1.8, ao: 0.12, aoBlur: 5, seed: this._seed + 1, grainRot: 0, wave: 0.05 }], this.light()));
  }
}
PSticker.paper = 'straw';

/* <p-word paper gap> Cut letters. Each letter is traced from the heading font and cut by hand,
   and is its own small piece. Until that has happened the word is plain text in the same font. */
class PWord extends Piece {
  build() { this._text = this.textContent.replace(/\s+/g, ' ').trim(); this.setAttribute('aria-label', this._text); this.lay(); }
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
    this._at = this._letters.map((s) => [s.offsetLeft, s.offsetTop, s.offsetWidth]);
    const tr = env.table ? env.table.getBoundingClientRect() : { left: 0, top: 0, width: 1 };
    const zoom = env.table && env.table.offsetWidth ? tr.width / env.table.offsetWidth : 1;
    const r = this.getBoundingClientRect();
    this._ox = (r.left - tr.left) / zoom; this._oy = (r.top - tr.top) / zoom;
  }
  paint() {
    const { size, family, weight } = this._font, phone = env.kind === 'phone';
    const R = RNG(this._seed + 9), k = size / 82;
    const cutting = phone ? { eps: 1.2, bite: 60, wob: 0.5, jit: 0.4, tilt: 2.6, dy: 1 } : { eps: 1.7, bite: 400, wob: 0, jit: 0.5, tilt: 3, dy: 2.5 * Math.min(1.4, k) };
    this._letters.forEach((s, i) => {
      const [x, y] = this._at[i], ch = s.textContent;
      const o = Paper.outline(ch, size, family, weight, { eps: cutting.eps });
      const polys = Paper.place(o.polys.map((p) => Paper.snip(p, R, { bite: cutting.bite, wob: cutting.wob, jit: cutting.jit })), R.sym(1) * Math.min(1, k), this._base - y + R.sym(cutting.dy), R.sym(cutting.tilt));
      for (const old of s.querySelectorAll('canvas')) { old.remove(); old.width = 0; old.height = 0; }
      if (!polys.length) return;
      const made = Paper.paintPiece([{
        polys, paper: this.paper, lift: num(this, 'lift', phone ? 1.9 : 1.4 + (size > 100 ? 0.3 : 0)), ao: phone ? 0.18 : 0.1, aoBlur: 5, wave: 0.05, seed: (this._seed + 9) * 31 + i * 7,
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

/* <p-chain count players hats> A chain of dolls cut from one folded strip.
   players="1 2 3" cuts each elf by its player's six answers and gives it that player's hat.
   hats="11" puts plain lingonberry hats on the first eleven, as the Census does. */
class PChain extends Piece {
  static get observedAttributes() { return ['hats']; }
  attributeChangedCallback() { if (this._built) this.dress(); }
  build() {
    this._pids = (this.getAttribute('players') || '').split(/\s+/).filter(Boolean);
    this._n = this._pids.length || num(this, 'count', 8);
    this.style.aspectRatio = `${Paper.CW * this._n} / ${Paper.DOLL_H}`;
    this.tiltFrom(0.25);
    this._hats = [];
    for (let i = 0; i < this._n; i++) {
      const hat = document.createElement('p-hat');
      const pid = this._pids[i];
      if (pid) hat.setAttribute('player', pid); else hat.setAttribute('colour', 'lingon');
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
    const feats = this._pids.map((pid) => { const p = Paper.players.get(pid); return p && p.cut ? p.cut : null; });
    const ch = Paper.chainLayers({ n: this._n, k, feats, seed: this._seed + 511 });
    const [lx, ly] = this.light();
    // the raised folds throw a wider shadow than the folds that touch the table
    const made = Paper.paintPiece(ch.layers, [lx, ly]);
    const sc = made.shadow, g = sc.getContext('2d'), scale = env.scale;
    const sx = parseFloat(sc.style.left), sy = parseFloat(sc.style.top), path = Paper.polyPath(ch.layers[0].polys);
    const surf = { g, scale, far: sc.width + 256 };
    g.save(); g.setTransform(scale, 0, 0, scale, -sx * scale, -sy * scale); g.globalCompositeOperation = 'destination-over';
    for (let i = 0; i <= this._n; i += 2) {
      g.save(); g.beginPath(); g.rect(i * ch.cw - ch.cw * 0.62, -20 * k, ch.cw * 1.24, 200 * k); g.clip();
      Paper.shadowOf(surf, (c) => c.fill(path, 'evenodd'), 'rgba(10,12,34,0.36)', 5 * k, lx * 9 * k, ly * 9 * k);
      g.restore();
    }
    g.restore();
    this.put(made);
    this._hats.forEach((h, i) => {
      const R = RNG(this._seed + 5600 + i * 7), [hx, hy] = ch.head(i), hk = k * (this._pids.length ? 1 : 1.05);
      h.style.width = `${46 * hk}px`; h.style.height = `${62 * hk}px`;
      h.style.left = `${hx + R.sym(2 * k) - 23 * hk}px`; h.style.top = `${hy + R.sym(2 * k) - 56 * hk}px`;
      if (!h.hidden) request(h);
    });
    this._feet = Array.from({ length: this._n }, (_, i) => ch.feet(i));
  }
}

/* <p-timer seconds left> The straw strip on the TV. It is cut as one segment a second, so a second
   going by is a piece falling off, and nothing is painted again.
   <p-timer badge>18 s</p-timer> is the small clock on a phone. */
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
  cut(atOnce) {
    const left = Math.max(0, Math.min(this._n, num(this, 'left', this._n)));
    while (this._gone > left) {
      const i = --this._gone, s = this._segs[i], R = RNG(this._seed + 530 + i);
      const spot = [[26, 20, 24], [78, -14, -37], [150, 30, 63]][i % 3];
      s._fall = `translate(${(spot[0] + R.sym(8)).toFixed(1)}px, ${(spot[1] + R.sym(5)).toFixed(1)}px) rotate(${(spot[2] + R.sym(9)).toFixed(1)}deg)`;
      s.classList.add('p-off');
      this._fallen.push(s);
      if (atOnce || !window.Motion) s.style.transform = s._fall; else Motion.fall(s, s._fall);
      while (this._fallen.length > 3) { const old = this._fallen.shift(); if (atOnce || !window.Motion) old.style.opacity = '0'; else Motion.vanish(old, 3); }
    }
  }
  measure() { if (!this._badge) this._segBox = this._segs.map((s) => [s.offsetLeft, s.offsetTop, s.offsetWidth, s.offsetHeight]); }
  paint() {
    if (this._badge) {
      const R = RNG(this._seed + 50), r = this._w / 2;
      const disc = Paper.place([Paper.snip(Paper.circlePts(0, 0, r, 20), R, { bite: 200, wob: 0, jit: 0.4 })], r, r, R.sym(10));
      this.put(Paper.paintPiece([{ polys: disc, paper: 'birch', lift: 1.1, ao: 0.14, aoBlur: 4, seed: this._seed + 1, wave: 0.04 }], this.light()));
      return;
    }
    for (const old of this.querySelectorAll(':scope > .p-reach')) old.remove();
    const light = this.light(), R = RNG(this._seed + 520), h = this._h;
    // where the strip used to reach
    const reach = Paper.surface(-2, -2, this._w + 2, h + 2, env.scale), rg = reach.g;
    rg.strokeStyle = 'rgba(240,229,207,0.3)'; rg.lineWidth = 1.6; rg.setLineDash([5, 4]); rg.strokeRect(1, 1, this._w - 2, h - 2);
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
      const made = Paper.paintPiece([{ polys, paper: 'straw', lift: 1.8, ao: 0.14, aoBlur: 6, seed: this._seed + 521, grainRot: 0, wave: 0, anchor: [-i * w, 0], rimLines: first ? null : [line] }], light);
      s.prepend(made.shadow, made.face);
    });
  }
}

/* <p-stamp tilt> A rubber stamp. It is printed into the paper under it, so it has no shadow. */
class PStamp extends Piece {
  build() { this._text = this.textContent.trim(); this.tiltFrom(5); }
  measure() { const cs = getComputedStyle(this); this._font = { size: parseFloat(cs.fontSize), family: cs.fontFamily }; }
  paint() {
    for (const old of this.querySelectorAll(':scope > .p-print')) old.remove();
    this.prepend(Paper.stampCanvas(this._text, this._w, this._h, { size: this._font.size, family: this._font.family, seed: this._seed + 88, track: this._font.size * 0.09 }));
  }
}

/* <p-himmeli units done> The himmeli of the night: one straw unit for every round played. */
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

/* <p-qr code module> The join code, printed in ink. Its rows come from Paper.qr, a table the page fills in. */
class PQr extends Piece {
  build() {
    const rows = (Paper.qr || {})[this.getAttribute('code')] || [];
    const m = num(this, 'module', 15);
    this._rows = rows; this._m = m;
    this.style.width = this.style.height = `${rows.length * m}px`;
  }
  paint() {
    for (const old of this.querySelectorAll(':scope > .p-print')) old.remove();
    const rows = this._rows, n = rows.length, m = this._m;
    if (!n) return;
    // one canvas pixel per stage pixel, and whole modules only, so every edge is crisp
    const c = Paper.canvas(n * m, n * m), g = c.getContext('2d');
    g.fillStyle = 'rgba(20,20,24,0.94)';
    for (let r = 0; r < n; r++) for (let x = 0; x < n; x++) if (rows[r][x] === '1') {
      let x2 = x; while (x2 + 1 < n && rows[r][x2 + 1] === '1') x2++;
      g.fillRect(x * m, r * m, (x2 - x + 1) * m, m); x = x2;
    }
    c.className = 'p-print p-crisp';
    c.style.cssText = `left:0;top:0;width:${n * m}px;height:${n * m}px`;
    this.prepend(c);
  }
}

const TAGS = { 'p-sheet': PSheet, 'p-tag': PTag, 'p-hat': PHat, 'p-token': PToken, 'p-sticker': PSticker, 'p-word': PWord, 'p-cord': PCord, 'p-chain': PChain, 'p-timer': PTimer, 'p-stamp': PStamp, 'p-himmeli': PHimmeli, 'p-qr': PQr };
function define() { for (const [name, cls] of Object.entries(TAGS)) if (!customElements.get(name)) customElements.define(name, cls); }

/* What the page is carrying: pieces, canvases, and how many megapixels those canvases hold. */
function census(root = document) {
  let px = 0, n = 0;
  for (const c of root.querySelectorAll('canvas')) { px += c.width * c.height; n++; }
  return { pieces: root.querySelectorAll('.p-piece, .p-letter, .p-seg').length, canvases: n, megapixels: px / 1e6, megabytes: px * 4 / 1048576 };
}

return { start, define, request, painted, repaintAll, stats, census, Piece };
})();
