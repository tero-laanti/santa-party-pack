// The paper drawing: a drawing of Ugly Sweater or Chimney Whispers as cut paper. The
// sweater is a piece cut from paper in its wool colour, the pens are ink on it, and the
// stamps are paper cut-outs (the shapes of paper/shapes.js) glued on. A blank drawing is
// ink and cut-outs on the birch sheet it lies on.
// The phone's drawing view paints its easel with PaperDraw.easel, a drawing to write about
// (the text view) is a <pd-sweater> or an easel on a sheet, and the TV's sweaters are cut
// with PaperDraw.piece. The drawing is the data draw.js describes, unchanged:
//   { tpl: 'sweater' | 'blank', base: <wool>, ops: [{t:'s', c, w, p}, {t:'i', id, x, y, s, r}] }
// in units of 0 to 1000. Both pages list this file after draw.js. It needs paper.js,
// shapes.js, parts.js, stamps.js and draw.js. A stamp with no shape (a picture added to
// stamps.js later) is drawn from its picture, as draw.js draws it.
'use strict';

const PaperDraw = (() => {
  // As draw.js has them: the pens, the two pen sizes and the three stamp sizes, in units.
  const SIZES = [12, 30];
  const STAMP_SIZES = [150, 240, 340];
  // The wool on paper. The dark blue is a shade lighter than the wool of draw.js, so a blue
  // sweater still stands out from the night table.
  const WOOL = ['#b3202e', '#17643a', '#2e5191', '#e9dfc8'];
  // The sweater's own box in units: its outline and the collar over the neckline.
  const BOX = { x: 35, y: 123, w: 930, h: 757 };
  const neck = (t) => [(1 - t) * (1 - t) * 380 + 2 * (1 - t) * t * 500 + t * t * 620, (1 - t) * (1 - t) * 140 + 2 * (1 - t) * t * 215 + t * t * 140];
  // The outline of draw.js: the neckline, then round by the right sleeve, the hem and the left sleeve.
  const OUTLINE = [...Array.from({ length: 9 }, (_, i) => neck(i / 8)),
    [730, 165], [965, 560], [865, 625], [735, 400], [735, 880], [265, 880], [265, 400], [135, 625], [35, 560], [270, 165]];
  const CUFFS = [[[965, 560], [865, 625], [842, 586], [942, 521]], [[35, 560], [135, 625], [158, 586], [58, 521]]];
  // The collar: a band 34 units wide along the neckline, with round ends, as draw.js strokes it.
  const COLLAR = (() => {
    const n = 12, r = 17, out = [], back = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, [x, y] = neck(t);
      const dx = 2 * (1 - t) * (500 - 380) + 2 * t * (620 - 500), dy = 2 * (1 - t) * (215 - 140) + 2 * t * (140 - 215);
      const L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
      out.push([x + nx * r, y + ny * r]);
      back.push([x - nx * r, y - ny * r]);
    }
    const cap = (cx, cy, from, to) => Array.from({ length: 5 }, (_, i) => { const a = from + (to - from) * (i + 1) / 6; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
    const a0 = Math.atan2(out[0][1] - 140, out[0][0] - 380), a1 = Math.atan2(out[n][1] - 140, out[n][0] - 620);
    return [...out, ...cap(620, 140, a1, a1 - Math.PI), ...back.reverse(), ...cap(380, 140, a0 + Math.PI, a0)];
  })();
  const scaled = (pts, k) => pts.map(([x, y]) => [(x - BOX.x) * k, (y - BOX.y) * k]);
  const shade = (a) => `rgba(0, 0, 0, ${a})`;
  const woolOf = (drawing) => (drawing ? WOOL[drawing.base] || WOOL[0] : 'birch');
  // One light for every drawing: from the middle of the table, so a drawing cut once looks
  // right wherever it hangs.
  const light = () => (Paper.env.kind === 'phone' ? Paper.lightIn(innerWidth / 2, innerHeight / 2, 0) : Paper.lightIn(960, 540, 0));

  /* ---------- the stamps: paper cut-outs ---------- */
  // Each shape is traced once, 120 px wide, and every stamp of it is that outline, turned
  // and sized. A stamp lies in a square of its size as the picture did, a tenth in from its edges.
  const REF = 120;
  const refs = new Map();
  function refOf(id) {
    if (refs.has(id)) return refs.get(id);
    const sh = typeof Shapes !== 'undefined' ? Shapes.get(id) : null;
    const made = sh ? { layers: Shapes.layers(id, { width: REF, seed: Paper.hash(`stamp|${id}`) }), w: REF, h: REF * sh.h / sh.w } : null;
    refs.set(id, made);
    return made;
  }
  const rect = (c) => ({ x: parseFloat(c.style.left), y: parseFloat(c.style.top), w: parseFloat(c.style.width), h: parseFloat(c.style.height) });
  const sprites = new Map();
  // A stamp cut at k css px a unit: its face and its shadow, placed round its middle.
  function sprite(id, size, turn, k, scale) {
    const key = `${id}|${size}|${turn}|${k.toFixed(4)}|${scale}`;
    if (sprites.has(key)) return sprites.get(key);
    const ref = refOf(id);
    let made = null;
    if (ref) {
      const q = STAMP_SIZES[size] * 0.9 * k / Math.max(ref.w, ref.h);
      const layers = ref.layers.map((l, i) => ({
        ...l,
        polys: Paper.place(l.polys.map((p) => p.map(([x, y]) => [x - ref.w / 2, y - ref.h / 2])), 0, 0, turn, q),
        lift: i === 0 ? 1.3 : 0.8, ao: i === 0 ? 0.12 : 0.06, aoBlur: i === 0 ? 4 : 2,
      }));
      const piece = Paper.paintPiece(layers, light(), { scale });
      made = { face: piece.face, shadow: piece.shadow, f: rect(piece.face), s: rect(piece.shadow) };
    }
    if (sprites.size > 600) sprites.clear();
    sprites.set(key, made);
    return made;
  }
  // A stamp that has no shape is drawn from its picture, once the picture is in.
  const pictures = new Map();
  const waiting = new Set();
  function picture(id) {
    if (pictures.has(id)) return pictures.get(id);
    const stamp = typeof STAMPS !== 'undefined' ? STAMPS.find((s) => s.id === id) : null;
    const img = stamp ? new Image() : null;
    if (img) { img.onload = () => { for (const f of [...waiting]) f(); }; img.src = stamp.src; }
    pictures.set(id, img);
    return img;
  }

  /* ---------- the ink and the stamps of a drawing ---------- */
  // Draws the drawing's ops into g, whose units are css px: a drawing unit u lies at
  // (u - o) * k. Stamps come out of the sprite cache, cut at this scale.
  function ops(g, drawing, k, ox, oy, scale) {
    g.lineJoin = 'round';
    g.lineCap = 'round';
    for (const op of drawing.ops) {
      if (op.t === 's') {
        const p = op.p;
        g.strokeStyle = Draw.COLORS[op.c] || Draw.COLORS[0];
        g.lineWidth = SIZES[op.w] * k;
        g.beginPath();
        g.moveTo((p[0] - ox) * k, (p[1] - oy) * k);
        if (p.length === 2) g.lineTo((p[0] + 0.1 - ox) * k, (p[1] - oy) * k);
        for (let i = 2; i < p.length; i += 2) g.lineTo((p[i] - ox) * k, (p[i + 1] - oy) * k);
        g.stroke();
        continue;
      }
      const x = (op.x - ox) * k, y = (op.y - oy) * k;
      const sp = sprite(op.id, op.s, op.r, k, scale);
      if (sp) {
        g.drawImage(sp.shadow, x + sp.s.x, y + sp.s.y, sp.s.w, sp.s.h);
        g.drawImage(sp.face, x + sp.f.x, y + sp.f.y, sp.f.w, sp.f.h);
        continue;
      }
      const img = picture(op.id);
      if (!img || !img.naturalWidth) continue;
      const w = STAMP_SIZES[op.s] * k, h = w * img.naturalHeight / img.naturalWidth;
      g.save();
      g.translate(x, y);
      g.rotate(op.r * Math.PI / 180);
      g.drawImage(img, -w / 2, -h / 2, w, h);
      g.restore();
    }
  }
  // The knitted ribbing on the hem and the cuffs, over the ink as on draw.js, with its ribs.
  function ribbing(g, k) {
    g.fillStyle = shade(0.22);
    g.fillRect((265 - BOX.x) * k, (832 - BOX.y) * k, 470 * k, 48 * k);
    for (const cuff of CUFFS) {
      g.beginPath();
      scaled(cuff, k).forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.fill();
    }
    g.strokeStyle = shade(0.14);
    g.lineWidth = Math.max(0.6, 4 * k);
    g.beginPath();
    for (let x = 279; x < 735; x += 18) { g.moveTo((x - BOX.x) * k, (836 - BOX.y) * k); g.lineTo((x - BOX.x) * k, (876 - BOX.y) * k); }
    g.stroke();
  }

  /* ---------- the sweater ---------- */
  // The sweater's two cut pieces at k css px a unit: the body, cut by hand along the outline,
  // and the collar glued over its neckline. inside(g) draws on the body, inside its cut.
  function layers(paper, k, seed, inside) {
    const R = Paper.RNG(seed);
    const body = Paper.snip(scaled(OUTLINE, k), R, { bite: 110, wob: 0.6, jit: 0.45 });
    const collar = Paper.snip(scaled(COLLAR, k), R, { bite: 80, wob: 0.4, jit: 0.3 });
    return [
      { polys: [body], paper, lift: Paper.env.kind === 'phone' ? 1.8 : 2.4, ao: 0.16, aoBlur: Paper.env.kind === 'phone' ? 5 : 8, seed: seed + 1, grainRot: 0, wave: 0.05, inside },
      { polys: [collar], paper, tone: shade(0.2), lift: 1.2, ao: 0.08, aoBlur: 3, seed: seed + 2, grainRot: 90, wave: 0.03 },
    ];
  }
  // The two straw pegs that hold a sweater on a washing line, over its shoulders, where the
  // twine runs 34 units under the top of its box. Each is a hair turned.
  function pegs(k, seed) {
    const R = Paper.RNG(seed + 7);
    const pw = Math.max(9 / k, 42), ph = pw * 2.8, y = BOX.y + 34;
    const peg = (x, turn) => Paper.snip(Paper.place([[[-pw / 2, -ph * 0.45], [pw / 2, -ph * 0.45], [pw / 2, ph * 0.55], [-pw / 2, ph * 0.55]]], (x - BOX.x) * k, (y - BOX.y) * k, turn, k)[0], R, { bite: 60, wob: 0.3, jit: 0.25 });
    return { polys: [peg(BOX.x + 0.29 * BOX.w, -4 + R.sym(1.5)), peg(BOX.x + 0.71 * BOX.w, 5 + R.sym(1.5))], paper: 'straw', lift: 1.8, ao: 0.1, aoBlur: 3, seed: seed + 3, grainRot: 90 };
  }
  // A sweater cut whole, as the TV hangs it: the drawing on its body and the collar over
  // it, and with withPegs the pegs that hold it on a line. W is its width in css px; its
  // height is W * BOX.h / BOX.w. A blank one (no drawing) is cut from birch, for a sweater
  // whose drawing is still a secret. Cut once for each drawing, width and seed, and copied
  // after that. Returns { face, shadow }, as a piece puts them.
  let cut = new WeakMap();
  const blanks = new Map();
  function render(drawing, W, seed, scale, withPegs) {
    const k = W / BOX.w;
    const list = layers(woolOf(drawing), k, seed, (g) => {
      if (drawing && drawing.tpl !== 'blank') ops(g, drawing, k, BOX.x, BOX.y, scale);
      ribbing(g, k);
    });
    if (withPegs) list.push(pegs(k, seed));
    return Paper.paintPiece(list, light(), { scale });
  }
  const keyOf = (W, o) => `${Math.round(W)}|${o.seed || 1}|${o.scale || Paper.env.scale}|${o.pegs ? 'pegs' : ''}`;
  function stored(drawing, W, o) {
    const key = keyOf(W, o);
    let byKey = drawing ? cut.get(drawing) : blanks;
    if (!byKey) { byKey = new Map(); cut.set(drawing, byKey); }
    let made = byKey.get(key);
    if (!made) { made = render(drawing, Math.round(W), o.seed || 1, o.scale || Paper.env.scale, !!o.pegs); byKey.set(key, made); }
    return made;
  }
  const copy = (c) => {
    const d = Paper.canvas(c.width, c.height);
    d.getContext('2d').drawImage(c, 0, 0);
    d.className = c.className;
    d.style.cssText = c.style.cssText;
    d._light = c._light;
    return d;
  };
  // The canvases for a piece to put on: copies, since a piece gives its canvases back when it
  // leaves. o.once: the piece is the only one of this size, so it takes the cut itself and
  // nothing is kept (a sweater alone on the catwalk is big).
  // o: { seed, scale, pegs, once }.
  function piece(drawing, W, o = {}) {
    const made = stored(drawing, W, o);
    if (o.once) {
      const byKey = drawing ? cut.get(drawing) : blanks;
      if (byKey) byKey.delete(keyOf(W, o));
      return made;
    }
    return { face: copy(made.face), shadow: copy(made.shadow) };
  }
  // Cuts a sweater ahead of time, so that the piece only copies it. o as for piece.
  function prepare(drawing, W, o = {}) { stored(drawing, W, o); }
  // Traces the stamps' shapes ahead of time: the first stamp of each kind is cut from it.
  function warm(ids) { for (const id of ids || (typeof STAMPS !== 'undefined' ? STAMPS.map((s) => s.id) : [])) refOf(id); }
  // Lets go of every cut that was kept: the round is over, and its pieces have their own.
  function clear() {
    const free = (v) => { for (const x of v ? [v, ...Object.values(v)] : []) if (x && x.face) { x.face.width = 0; x.face.height = 0; x.shadow.width = 0; x.shadow.height = 0; } };
    for (const map of [blanks, sprites, easels]) { for (const v of map.values()) free(v); map.clear(); }
    cut = new WeakMap();
  }

  /* ---------- the phone's easel ---------- */
  // The easel is a canvas over a birch sheet, as big as the sheet. A sweater is its paper
  // body, the ink and stamps inside its cut, the ribbing, and the collar over them: the
  // body and the collar are cut once for each wool and size. A blank drawing is the ink
  // and stamps alone, inside the margin draw.js leaves round a sheet.
  const easels = new Map();
  function easelPieces(wool, css, scale) {
    const key = `${wool}|${css.toFixed(1)}|${scale}`;
    let made = easels.get(key);
    if (made) return made;
    const k = css / 1000;
    const [body, collar] = layers(wool, k, 4100, null);
    const b = Paper.paintPiece([body], light(), { scale });
    const c = Paper.paintPiece([collar], light(), { scale });
    made = { body: { face: b.face, shadow: b.shadow, f: rect(b.face), s: rect(b.shadow) }, collar: { face: c.face, shadow: c.shadow, f: rect(c.face), s: rect(c.shadow) }, clip: Paper.polyPath(body.polys) };
    if (easels.size > 12) easels.clear();
    easels.set(key, made);
    return made;
  }
  const put = (g, part, x, y) => {
    g.drawImage(part.shadow, x + part.s.x, y + part.s.y, part.s.w, part.s.h);
    g.drawImage(part.face, x + part.f.x, y + part.f.y, part.f.w, part.f.h);
  };
  function paintEasel(canvas, drawing) {
    const css = canvas.clientWidth || canvas.width || 300;
    const scale = Paper.env.kind === 'phone' ? Paper.env.scale : Math.min(window.devicePixelRatio || 1, 2);
    const px = Math.round(css * scale);
    if (canvas.width !== px || canvas.height !== px) { canvas.width = px; canvas.height = px; }
    const g = canvas.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, px, px);
    g.setTransform(px / css, 0, 0, px / css, 0, 0);
    const k = css / 1000;
    if (drawing.tpl === 'blank') {
      g.save();
      g.beginPath();
      g.rect(20 * k, 20 * k, 960 * k, 960 * k);
      g.clip();
      ops(g, drawing, k, 0, 0, scale);
      g.restore();
      return;
    }
    const parts = easelPieces(woolOf(drawing), css, scale);
    const ox = BOX.x * k, oy = BOX.y * k;
    put(g, parts.body, ox, oy);
    g.save();
    g.translate(ox, oy);
    g.clip(parts.clip);
    ops(g, drawing, k, BOX.x, BOX.y, scale);
    ribbing(g, k);
    g.restore();
    put(g, parts.collar, ox, oy);
  }
  // As Draw.render: paints now, and again when a stamp's picture arrives. Returns the repaint.
  function easel(canvas, drawing) {
    const repaint = () => {
      if (!canvas.isConnected) { waiting.delete(repaint); return; }
      paintEasel(canvas, drawing);
    };
    paintEasel(canvas, drawing);
    waiting.add(repaint);
    return repaint;
  }

  return { BOX, WOOL, piece, prepare, warm, clear, easel };
})();

// <pd-sweater base seed> A sweater cut whole, as wide as CSS makes it; its height follows its
// width (give it aspect-ratio: 930 / 757). Plain, it is a blank sweater cut from wool number
// base: the wool keys of the drawing view. Give it a drawing (el.drawing = { tpl, base, ops },
// before it is in the page) and it is that sweater with its drawing on it: the sweater a phone
// writes a slogan for.
if (typeof Parts !== 'undefined' && typeof customElements !== 'undefined' && !customElements.get('pd-sweater')) {
  customElements.define('pd-sweater', class extends Parts.Piece {
    build() { this.tiltFrom(1); }
    paint() {
      const drawing = this.drawing && Array.isArray(this.drawing.ops) ? this.drawing : { tpl: 'sweater', base: Number(this.getAttribute('base')) || 0, ops: [] };
      this.put(PaperDraw.piece(drawing, this._w, { seed: this._seed, once: true }));
    }
  });
}
