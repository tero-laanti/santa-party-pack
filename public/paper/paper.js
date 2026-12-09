/* Paperitonttu engine: how one piece of cut paper is drawn.

   The drawing code comes from the sketches the look was chosen from: the same
   seeded random, scissor bites, tracing, hats, tags, dolls and twine.

   - It paints one piece at a time into that piece's own two small canvases, a
     shadow and a face. Nothing here draws a whole picture. parts.js decides
     when, and motion.js only moves what was painted.
   - No canvas filters and no canvas letter spacing. Soft shadows come from
     shadowBlur, which every browser has: the shape is drawn off the canvas
     and only its shadow lands on it.
   - The sheets are tiles loaded from files (tiles/*.webp, next to this file).
     tools/paper-tiles.html made them, and no player ever runs it.
   - Words are HTML on top of a piece, so this file draws no text, except the
     outlines of cut letters and the print of a rubber stamp.
   - Colours, sizes and timings are read from tokens.css. Load it first.

   Needs: tokens.css. Uses vendor/qrcode.js for the join code if it is there. */
const Paper = (() => {
'use strict';

const DEG = Math.PI / 180;
const QUERY = new URLSearchParams(location.search);
// Where this file is served from. The tiles lie next to it, whichever page loads it.
const HOME = new URL('.', (document.currentScript && document.currentScript.src) || location.href).href;
// ?fallback skips the fonts installed on this device, so a layout can be checked with the shipped ones.
if (QUERY.has('fallback')) document.documentElement.classList.add('fallback');

/* ---------- seeded random, so a cut is the same every time ---------- */
function RNG(seed) {
  let a = seed >>> 0;
  const f = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.range = (lo, hi) => lo + f() * (hi - lo);
  f.sym = (m) => (f() - 0.5) * 2 * m;
  f.pick = (arr) => arr[Math.floor(f() * arr.length)];
  return f;
}
// The seed of a piece that has no seed attribute: a hash of what it says.
function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}
function canvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }

/* ---------- tokens.css is where every colour comes from ---------- */
// Each token is read once and kept: reading a style while pieces are being added would make the browser lay out again.
const rootStyle = getComputedStyle(document.documentElement);
const tokenCache = new Map();
function token(name) {
  let v = tokenCache.get(name);
  if (v === undefined) { v = rootStyle.getPropertyValue(name).trim(); tokenCache.set(name, v); }
  return v;
}
// A token that is a number, with or without a unit: '5' is 5 and '15px' is 15.
const num = (name, or = 0) => { const v = parseFloat(token(name)); return Number.isFinite(v) ? v : or; };
// A token that is a time, in milliseconds: '83.333ms' is 83.333 and '4.2s' is 4200.
const ms = (name, or = 0) => { const t = token(name), v = parseFloat(t); return !Number.isFinite(v) ? or : /[\d.]s$/.test(t) ? v * 1000 : v; };
// A colour from one of the red, green, blue tokens, with how strong it is.
const rgba = (name, a) => `rgba(${token(name)},${a})`;
// One of the choices still open: the address wins (?hats=sixteen), then tokens.css, then the first allowed value.
function choice(query, name, allowed) {
  const asked = QUERY.get(query), set = token(name);
  return allowed.includes(asked) ? asked : allowed.includes(set) ? set : allowed[0];
}
const hexRgb = (hex) => { const n = parseInt(hex.replace('#', ''), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const PAPERS = ['night', 'birch', 'straw', 'lingon', 'spruce', 'snow'];
const FLAT = {};
for (const p of PAPERS) FLAT[p] = token('--' + p);

/* ---------- sheets ---------- */
const TILE_NAMES = [...PAPERS, 'grain'];
const raw = {};      // the files as loaded
const tiles = {};    // a canvas copy of each sheet in use, with its grain turned up or down if asked
const fills = {};    // one fill pattern for each of those
// How strong the grain is: 1 is the tiles as drawn. From ?flat or ?grain=60 in the address, or else from --grain.
const asked = QUERY.has('grain') ? Number(QUERY.get('grain')) : NaN;
let grainLevel = QUERY.has('flat') ? 0 : Math.max(0, Math.min(2, (Number.isFinite(asked) ? asked : num('--grain', 100)) / 100));
let tileBase = HOME + 'tiles/';
function loadImage(src) {
  return new Promise((resolve, reject) => {
    const im = new Image();
    im.onload = () => (im.decode ? im.decode().then(() => resolve(im), () => resolve(im)) : resolve(im));
    im.onerror = () => reject(new Error('missing tile ' + src));
    im.src = src;
  });
}
// A sheet with its grain turned up or down: every pixel moves towards or away from the flat colour.
function regrain(im, rgb, level) {
  const c = canvas(im.width, im.height), g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(im, 0, 0);
  const id = g.getImageData(0, 0, c.width, c.height), d = id.data;
  for (let i = 0; i < d.length; i += 4) {
    d[i] = rgb[0] + (d[i] - rgb[0]) * level; d[i + 1] = rgb[1] + (d[i + 1] - rgb[1]) * level; d[i + 2] = rgb[2] + (d[i + 2] - rgb[2]) * level;
  }
  g.putImageData(id, 0, 0);
  return c;
}
const regrained = (n) => regrain(raw[n], n === 'grain' ? [128, 128, 128] : hexRgb(FLAT[n]), grainLevel);
/* The pattern a piece is filled with, or null when that paper is a plain colour.
   The pattern is made from a canvas copy of the sheet, not from the loaded picture, and is made once.
   Measured in Chrome 158: a fill from a pattern of the picture itself copies the whole sheet (4 MB)
   to the graphics process every time, which took more than half of the time of cutting a scene.
   A copy is made only for a paper that is used, because each one holds 4 MB. */
const fillCtx = canvas(8, 8).getContext('2d');
function sheet(n) {
  if (grainLevel === 0 || !raw[n]) return null;
  if (!fills[n]) {
    const src = grainLevel === 1 ? raw[n] : regrained(n);
    const c = canvas(src.width, src.height);
    c.getContext('2d').drawImage(src, 0, 0);
    tiles[n] = c;
    fills[n] = fillCtx.createPattern(c, 'repeat');
    fills[n].size = src.width;
  }
  return fills[n];
}
// Makes the copies before the first scene needs them, so that scene does not pay for them.
// Parts.start() calls this while the page loads.
function prepare(names = TILE_NAMES) {
  for (const n of names) { const f = sheet(n); if (f) { fillCtx.fillStyle = f; fillCtx.fillRect(0, 0, 8, 8); } }
}
// The sheets held as copies, in megapixels. They are counted apart from the pieces of a screen.
const sheetMegapixels = () => TILE_NAMES.reduce((a, n) => a + (tiles[n] ? tiles[n].width * tiles[n].height : 0), 0) / 1e6;
function applyGrain() {
  for (const n of TILE_NAMES) { if (tiles[n]) tiles[n].width = tiles[n].height = 1; tiles[n] = null; fills[n] = null; }
}
async function loadTiles(base) {
  if (base) tileBase = base;
  if (grainLevel === 0) return;   // ?flat needs no files at all
  const got = await Promise.all(TILE_NAMES.map((n) => loadImage(`${tileBase}${n}.webp`).catch(() => null)));
  TILE_NAMES.forEach((n, i) => { raw[n] = got[i]; });
}
// The night table is a CSS background. With the grain changed, its tile becomes a picture made here.
const tableUrls = new Map();   // kept for each grain level, so stepping up and down a grain ladder makes each picture once
function tableImage() {
  if (grainLevel === 0 || !raw.night) return 'none';
  if (!tableUrls.has(grainLevel)) tableUrls.set(grainLevel, grainLevel === 1 ? `url("${tileBase}night.webp")` : `url("${regrained('night').toDataURL('image/png')}")`);
  return tableUrls.get(grainLevel);
}
function setGrain(level) { grainLevel = Math.max(0, Math.min(2, level)); applyGrain(); }

/* ---------- geometry ---------- */
function polyPath(polys) {
  const p = new Path2D();
  for (const pts of polys) { pts.forEach((q, i) => (i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1]))); p.closePath(); }
  return p;
}
function bbox(polys) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const pts of polys) for (const [x, y] of pts) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 };
}
// Moves a shape: turn it by rot degrees about its own origin, then put it at x, y.
function place(polys, x, y, rot = 0, k = 1) {
  const c = Math.cos(rot * DEG), s = Math.sin(rot * DEG);
  return polys.map((pts) => pts.map(([px, py]) => [x + (px * c - py * s) * k, y + (px * s + py * c) * k]));
}
// Scissors cut a straight line in bites. Each bite is straight, each join is a hair off.
function snip(pts, R, o = {}) {
  const bite = o.bite || 150, wob = o.wob ?? 1.0, jit = o.jit ?? 0.8;
  const P = pts.map(([x, y]) => [x + R.sym(jit), y + R.sym(jit)]);
  const out = [], n = P.length;
  for (let i = 0; i < n; i++) {
    const a = P[i], b = P[(i + 1) % n];
    out.push(a);
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
    const k = Math.floor(len / (bite * R.range(0.7, 1.3)));
    if (k >= 1) {
      const nx = -dy / len, ny = dx / len;
      for (let j = 1; j <= k; j++) {
        const t = (j + R.sym(0.25)) / (k + 1), off = R.sym(wob);
        out.push([a[0] + dx * t + nx * off, a[1] + dy * t + ny * off]);
      }
    }
  }
  return out;
}
function circlePts(cx, cy, r, n = 24, ry = r) { const o = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; o.push([cx + Math.cos(a) * r, cy + Math.sin(a) * ry]); } return o; }
// Ramer-Douglas-Peucker: turns a curve into the straight facets scissors leave.
function rdp(pts, eps) {
  const n = pts.length; if (n < 3) return pts.slice();
  const keep = new Uint8Array(n); keep[0] = keep[n - 1] = 1; const st = [[0, n - 1]];
  while (st.length) {
    const [s, e] = st.pop(); let md = 0, mi = -1;
    const ax = pts[s][0], ay = pts[s][1], dx = pts[e][0] - ax, dy = pts[e][1] - ay, L = Math.hypot(dx, dy) || 1e-9;
    for (let i = s + 1; i < e; i++) { const dd = Math.abs((pts[i][0] - ax) * dy - (pts[i][1] - ay) * dx) / L; if (dd > md) { md = dd; mi = i; } }
    if (md > eps) { keep[mi] = 1; st.push([s, mi], [mi, e]); }
  }
  return pts.filter((_, i) => keep[i]);
}
function rdpClosed(pts, eps) {
  let i1 = 0, md = -1;
  for (let i = 0; i < pts.length; i++) { const dd = (pts[i][0] - pts[0][0]) ** 2 + (pts[i][1] - pts[0][1]) ** 2; if (dd > md) { md = dd; i1 = i; } }
  const a = rdp(pts.slice(0, i1 + 1), eps), b = rdp(pts.slice(i1).concat([pts[0]]), eps);
  return a.slice(0, -1).concat(b.slice(0, -1));
}
// Draw any shape on a hidden canvas, then follow its outline and cut it again as polygons.
// This is how cut letters and the chain of dolls get their outlines.
function trace(draw, w, h, o = {}) {
  const sc = o.scale || 2, pad = 3, eps = o.eps ?? 1.2;
  const cw = Math.ceil(w * sc) + pad * 2, ch = Math.ceil(h * sc) + pad * 2;
  const c = canvas(cw, ch), g = c.getContext('2d', { willReadFrequently: true });
  g.translate(pad, pad); g.scale(sc, sc); g.fillStyle = '#000'; draw(g);
  const d = g.getImageData(0, 0, cw, ch).data;
  const ins = new Uint8Array(cw * ch);
  for (let i = 0; i < cw * ch; i++) ins[i] = d[i * 4 + 3] > 127 ? 1 : 0;
  const at = (x, y) => ((x < 0 || y < 0 || x >= cw || y >= ch) ? 0 : ins[y * cw + x]);
  const VW = cw + 1, out = new Map();
  const add = (x0, y0, x1, y1) => { const k = y0 * VW + x0; let a = out.get(k); if (!a) { a = []; out.set(k, a); } a.push(y1 * VW + x1); };
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) if (ins[y * cw + x]) {
    if (!at(x, y - 1)) add(x, y, x + 1, y);
    if (!at(x + 1, y)) add(x + 1, y, x + 1, y + 1);
    if (!at(x, y + 1)) add(x + 1, y + 1, x, y + 1);
    if (!at(x - 1, y)) add(x, y + 1, x, y);
  }
  const polys = [];
  for (const [start, first] of out) {
    while (first.length) {
      const loop = []; let cur = start, prev = -1;
      for (;;) {
        const arr = out.get(cur); if (!arr || !arr.length) break;
        let pick = 0;
        if (arr.length > 1 && prev >= 0) {
          const ix = (cur % VW) - (prev % VW), iy = Math.floor(cur / VW) - Math.floor(prev / VW);
          for (let q = 0; q < arr.length; q++) { const ox = (arr[q] % VW) - (cur % VW), oy = Math.floor(arr[q] / VW) - Math.floor(cur / VW); if (ix * oy - iy * ox > 0) pick = q; }
        }
        const nxt = arr.splice(pick, 1)[0];
        loop.push(cur); prev = cur; cur = nxt;
        if (cur === start) break;
      }
      if (loop.length >= 8) {
        const pts = loop.map((k) => [((k % VW) - pad) / sc, (Math.floor(k / VW) - pad) / sc]);
        const simp = rdpClosed(pts, eps);
        if (simp.length >= 3) polys.push(simp);
      }
    }
  }
  return polys;
}

/* ---------- cut letters: traced from the font once, then cut by hand each time ---------- */
const mctx = canvas(8, 8).getContext('2d');
const outlines = new Map();
let tracedGlyphs = 0;
function outline(ch, size, family, weight, o = {}) {
  const font = `${weight} ${size}px ${family}`, key = `${font}|${ch}|${o.eps ?? 1}`;
  let hit = outlines.get(key);
  if (hit) return hit;
  mctx.font = font;
  const m = mctx.measureText(ch);
  const l = Math.ceil(m.actualBoundingBoxLeft) + 3, r = Math.ceil(m.actualBoundingBoxRight) + 3;
  const a = Math.ceil(m.actualBoundingBoxAscent) + 3, de = Math.ceil(m.actualBoundingBoxDescent) + 3;
  const polys = trace((g) => { g.font = font; g.textBaseline = 'alphabetic'; g.fillText(ch, l, a); }, l + r, a + de, { scale: o.scale || 2, eps: o.eps ?? 1.0 })
    .map((p) => p.map((q) => [q[0] - l, q[1] - a]));
  tracedGlyphs++;
  hit = { polys, adv: m.width };
  outlines.set(key, hit);
  return hit;
}
function textWidth(str, size, family, weight = 700) { mctx.font = `${weight} ${size}px ${family}`; return mctx.measureText(str).width; }

/* ---------- light ---------- */
/* One candle, above and to the left of the table. A piece far from it throws a longer shadow. */
const LIGHTS = { tv: { x: -260, y: -440, h: 1150 }, phone: { x: -150, y: -300, h: 800 } };
const env = { kind: 'tv', scale: 1, edge: 1, light: LIGHTS.tv, table: null, shadows: 3 };
function setup(o) {
  env.kind = o.kind || 'tv';
  env.table = o.table || null;
  env.light = LIGHTS[env.kind];
  // TV canvases are sized in stage pixels. Phone canvases follow the screen, up to 2 device pixels.
  const cap = QUERY.has('dpr') ? Number(QUERY.get('dpr')) : num('--ph-max-pixels', 2);
  env.scale = env.kind === 'phone' ? Math.max(1, Math.min(cap, window.devicePixelRatio || 1)) : 1;
  env.edge = env.kind === 'phone' ? 0.5 : 1;
  // ?shadows=1 keeps only the cast shadow: the plan's way out if three are too heavy for a phone.
  env.shadows = QUERY.has('shadows') ? Number(QUERY.get('shadows')) : 3;
  return env;
}
const lightVec = (x, y) => [(x - env.light.x) / env.light.h, (y - env.light.y) / env.light.h];
// The light as a piece sees it, when the piece itself is turned by rot degrees.
function lightIn(x, y, rot = 0) {
  const [lx, ly] = lightVec(x, y), c = Math.cos(-rot * DEG), s = Math.sin(-rot * DEG);
  return [lx * c - ly * s, lx * s + ly * c];
}

/* ---------- one drawing surface: a canvas that covers a box given in CSS pixels ---------- */
function surface(x0, y0, x1, y1, scale) {
  const x = Math.floor(x0), y = Math.floor(y0), w = Math.ceil(x1) - x, h = Math.ceil(y1) - y;
  const c = canvas(w * scale, h * scale), g = c.getContext('2d');
  g.setTransform(scale, 0, 0, scale, -x * scale, -y * scale);
  c.style.left = x + 'px'; c.style.top = y + 'px'; c.style.width = w + 'px'; c.style.height = h + 'px';
  return { c, g, scale, x, y, w, h, far: c.width + 256 };
}
// Only the shadow of what draw() draws. The drawing itself happens off the canvas,
// far to the left, and shadowOffset brings its blurred shadow back. No filter needed.
function shadowOf(s, draw, colour, blur, dx, dy) {
  const g = s.g, m = g.getTransform();
  g.save();
  g.setTransform(m.a, m.b, m.c, m.d, m.e - s.far, m.f);
  g.shadowColor = colour; g.shadowBlur = blur * 2 * s.scale;
  g.shadowOffsetX = s.far + dx * s.scale; g.shadowOffsetY = dy * s.scale;
  g.fillStyle = '#000'; g.strokeStyle = '#000';
  draw(g);
  g.restore();
}

/* ---------- a sheet's surface inside a clipped shape ---------- */
function fillPaper(g, paper, bb, R, grainRot, scale, anchor) {
  const named = paper in FLAT;
  // the same random numbers are used with and without tiles, so a cut never changes
  const rx = R(), ry = R(), rot = (grainRot ?? R.pick([0, 90, 180, 270])) + R.sym(5);
  const fill = sheet(named ? paper : 'grain');
  if (!named || !fill) { g.fillStyle = named ? FLAT[paper] : paper; g.fillRect(bb.x0 - 4, bb.y0 - 4, bb.w + 8, bb.h + 8); }
  if (!fill) return;
  // anchor: where the sheet's own origin lies, for pieces that were one strip before they were cut apart
  const mx = bb.x0 + bb.w / 2, my = bb.y0 + bb.h / 2, cx = anchor ? anchor[0] : mx, cy = anchor ? anchor[1] : my;
  const D = (Math.hypot(bb.w, bb.h) / 2 + 8 + Math.hypot(mx - cx, my - cy)) * scale;
  const px = rx * fill.size, py = ry * fill.size;
  g.save();
  // a hat colour has no tile of its own: the grey grain sheet is laid over the flat colour
  if (!named) g.globalCompositeOperation = 'hard-light';
  g.translate(cx, cy); g.rotate(rot * DEG); g.scale(1 / scale, 1 / scale); g.translate(-px, -py);
  g.fillStyle = fill;
  g.fillRect(px - D, py - D, 2 * D, 2 * D);
  g.restore();
}

/* ---------- one piece of paper: shadows, sheet, edges ----------
   layers: [{ polys, paper, lift, ... }], bottom first, in the piece's own CSS pixels.
   light: the light vector in the piece's own frame.
   Returns { face, shadow }: two canvases, already sized and placed with left/top/width/height. */
function paintPiece(layers, light, o = {}) {
  const scale = o.scale || env.scale;
  const [lx, ly] = light;
  const all = bbox(layers.flatMap((l) => l.polys));
  // how far the shadows reach beyond the paper
  let mL = 3, mT = 3, mR = 3, mB = 3;
  const specs = layers.map((l) => {
    const lift = l.lift ?? 2, aoBlur = l.aoBlur ?? 8, ao = env.shadows >= 3 ? (l.ao ?? 0.14) : 0;
    const castBlur = Math.max(0.9, lift * 0.8), cdx = lx * lift * 2.3, cdy = ly * lift * 2.3;
    const sp = { lift, ao, aoBlur, castBlur, cdx, cdy, cast: l.cast ?? 0.42, contact: env.shadows >= 2 ? (l.contact ?? 0.5) : 0, none: !!l.noShadow };
    if (!sp.none) {
      const a = ao > 0 ? aoBlur * 2.2 : 0, c = castBlur * 2.6;
      mL = Math.max(mL, a - lx * 2, c - cdx, 3); mT = Math.max(mT, a - ly * 2, c - cdy, 3);
      mR = Math.max(mR, a + lx * 2, c + cdx + (l.curl ? 3 : 0), 3); mB = Math.max(mB, a + ly * 2, c + cdy + (l.curl ? 3 : 0), 3);
    }
    return sp;
  });
  const F = surface(all.x0 - 2, all.y0 - 2, all.x1 + 2, all.y1 + 2, scale);
  const S = surface(all.x0 - mL, all.y0 - mT, all.x1 + mR, all.y1 + mB, scale);
  const g = F.g;

  layers.forEach((l, i) => {
    const sp = specs[i], R = RNG(l.seed ?? 77), path = polyPath(l.polys), bb = bbox(l.polys);
    let rims = path;
    if (l.rimLines) { rims = new Path2D(); for (const pts of l.rimLines) pts.forEach((q, j) => (j ? rims.lineTo(q[0], q[1]) : rims.moveTo(q[0], q[1]))); }
    const fill = (c) => c.fill(path, 'evenodd');
    // three shadows: wide and soft, the cast shadow that grows with the lift, and a tight contact line
    const shadows = (s) => {
      if (sp.none) return;
      if (sp.ao > 0) shadowOf(s, fill, rgba('--shadow-rgb', sp.ao), sp.aoBlur, lx * 2, ly * 2);
      if (l.curl) {   // one corner lifts a little, so its shadow swings away from the edge
        const pv = l.curlPivot || [bb.x0, bb.y0];
        shadowOf(s, (c) => { c.translate(pv[0], pv[1]); c.rotate(l.curl * DEG); c.translate(-pv[0], -pv[1]); fill(c); }, rgba('--shadow-rgb', sp.cast), sp.castBlur, sp.cdx, sp.cdy);
      } else shadowOf(s, fill, rgba('--shadow-rgb', sp.cast), sp.castBlur, sp.cdx, sp.cdy);
      if (sp.contact > 0) shadowOf(s, fill, rgba('--shadow-rgb', sp.contact), 0.8, lx + 0.4, ly + 0.5);
    };
    shadows(S);
    if (i > 0) {   // a layer glued on top also shades the paper under it
      g.save(); g.globalCompositeOperation = 'source-atop'; shadows(F); g.restore();
    }
    g.save();
    g.clip(path, 'evenodd');
    fillPaper(g, l.paper || 'birch', bb, R, l.grainRot, scale, l.anchor);
    if (l.tone) { g.fillStyle = l.tone; g.fillRect(bb.x0 - 4, bb.y0 - 4, bb.w + 8, bb.h + 8); }
    const wave = l.wave ?? 0.06;
    if (wave > 0) {   // no sheet lies quite flat: the candle lights one end a little more than the other
      const a = R() * Math.PI * 2, r = Math.max(bb.w, bb.h) / 2, mid = 0.5 + R.sym(0.15), mx = bb.x0 + bb.w / 2, my = bb.y0 + bb.h / 2;
      const gr = g.createLinearGradient(mx - Math.cos(a) * r, my - Math.sin(a) * r, mx + Math.cos(a) * r, my + Math.sin(a) * r);
      gr.addColorStop(0, rgba('--light-rgb', wave)); gr.addColorStop(mid, rgba('--light-rgb', 0));
      gr.addColorStop(mid, rgba('--shade-rgb', 0)); gr.addColorStop(1, rgba('--shade-rgb', wave * 1.4));
      g.fillStyle = gr; g.fillRect(bb.x0 - 4, bb.y0 - 4, bb.w + 8, bb.h + 8);
    }
    if (l.inside) l.inside(g, bb, R);
    // the cut edge catches the light on one side and falls dark on the other
    const n = Math.hypot(lx, ly) || 1, ux = lx / n, uy = ly / n, ew = l.edge ?? env.edge;
    g.lineJoin = 'miter'; g.lineWidth = 2 * ew;
    g.save(); g.translate(ux * 0.9 * ew, uy * 0.9 * ew); g.strokeStyle = rgba('--light-rgb', l.rim ?? 0.34); g.stroke(rims); g.restore();
    g.save(); g.translate(-ux * 0.9 * ew, -uy * 0.9 * ew); g.strokeStyle = rgba('--shade-rgb', l.rimDark ?? 0.3); g.stroke(rims); g.restore();
    g.restore();
  });
  F.c.className = 'p-face'; S.c.className = 'p-shadow';
  S.c._light = light;   // motion moves the shadow along this line when the piece is lifted
  return { face: F.c, shadow: S.c };
}

/* ---------- twine ---------- */
// Twine between two fixed points runs nearly straight, with a little slack.
function wire(pts, R, step = 3, slack = 2.4) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
    const bow = R.sym(Math.min(slack, L * 0.03)), k = Math.max(2, Math.round(L / step));
    for (let j = 0; j < k; j++) { const t = j / k, sl = 4 * t * (1 - t) * bow; out.push([a[0] + dx * t - dy / L * sl, a[1] + dy * t + dx / L * sl]); }
  }
  out.push(pts[pts.length - 1]); return out;
}
function twine(s, P, o = {}) {
  if (P.length < 2) return;
  const g = s.g, w = o.w || 4.6, R = RNG(o.seed || 5);
  const run = (c, dx, dy) => { c.beginPath(); P.forEach((p, i) => (i ? c.lineTo(p[0] + dx, p[1] + dy) : c.moveTo(p[0] + dx, p[1] + dy))); c.stroke(); };
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  const [lx, ly] = o.light || [0.6, 0.6];
  if (!o.noShadow) {
    g.lineWidth = w;
    shadowOf(s, (c) => { c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; run(c, 0, 0); }, rgba('--shadow-rgb', 0.5), 2 * Math.min(1, w / 4.6), lx * (o.lift || 4) + 0.5, ly * (o.lift || 4) + 0.8);
  }
  g.strokeStyle = token('--twine-dark'); g.lineWidth = w; run(g, 0, 0);
  g.strokeStyle = token('--twine'); g.lineWidth = w * 0.62; run(g, -0.45 * w / 4.6, -0.55 * w / 4.6);
  g.globalAlpha = 0.7; g.strokeStyle = token('--twine-light'); g.lineWidth = w * 0.22; run(g, -0.8 * w / 4.6, -1.0 * w / 4.6); g.globalAlpha = 1;
  g.lineWidth = Math.max(0.5, w / 4.6); g.lineCap = 'butt';
  for (let i = 1; i < P.length - 1; i += 2) {   // the twist of the two plies
    const a = P[i - 1], b = P[i + 1]; let tx = b[0] - a[0], ty = b[1] - a[1]; const L = Math.hypot(tx, ty) || 1; tx /= L; ty /= L;
    const nx = -ty, ny = tx, p = P[i];
    g.strokeStyle = token('--twine-twist');
    g.beginPath(); g.moveTo(p[0] - nx * w * 0.46 - tx * 1.5, p[1] - ny * w * 0.46 - ty * 1.5); g.lineTo(p[0] + nx * w * 0.46 + tx * 1.5, p[1] + ny * w * 0.46 + ty * 1.5); g.stroke();
    if (R() < 0.16) {   // stray hairs
      const sd = R() < 0.5 ? -1 : 1, hl = R.range(2.5, 6) * w / 4.6, ha = R.sym(0.9);
      g.strokeStyle = token('--twine-hair');
      g.beginPath(); g.moveTo(p[0] + nx * sd * w * 0.45, p[1] + ny * sd * w * 0.45);
      g.lineTo(p[0] + nx * sd * (w * 0.45 + hl) + tx * hl * ha, p[1] + ny * sd * (w * 0.45 + hl) + ty * hl * ha); g.stroke();
    }
  }
  g.restore();
}
function knot(s, x, y, R, k = 1) {
  const g = s.g;
  g.save(); g.translate(x, y); g.rotate(R.sym(0.6)); g.scale(k, k);
  shadowOf(s, (c) => { c.beginPath(); c.ellipse(0, 0, 7, 6, 0, 0, 7); c.fill(); }, rgba('--shadow-rgb', 0.5), 2 * k, 2.5 * k, 3 * k);
  g.fillStyle = token('--twine-dark'); g.beginPath(); g.ellipse(0, 0, 6.6, 5.6, 0, 0, 7); g.fill();
  g.fillStyle = token('--twine'); g.beginPath(); g.ellipse(-0.8, -0.9, 4.8, 3.9, 0, 0, 7); g.fill();
  g.strokeStyle = token('--twine-twist'); g.lineWidth = 1.1;
  for (const a of [-0.9, -0.1, 0.7]) { g.beginPath(); g.moveTo(-5 + a * 2, -3.6); g.quadraticCurveTo(a * 3, 0, 4 + a * 2, 3.8); g.stroke(); }
  g.restore();
}

/* ---------- straw ---------- */
function straw(s, a, b, o = {}) {
  const g = s.g, w = o.w || 4.2, [lx, ly] = o.light || [0.6, 0.6];
  const seg = (c, dx, dy) => { c.beginPath(); c.moveTo(a[0] + dx, a[1] + dy); c.lineTo(b[0] + dx, b[1] + dy); c.stroke(); };
  g.save(); g.lineCap = 'butt';
  shadowOf(s, (c) => { c.lineWidth = w; c.lineCap = 'butt'; seg(c, 0, 0); }, rgba('--shadow-rgb', 0.6), 1.3 * Math.min(1, w / 4.2), lx * 2.4 + 0.4, ly * 2.4 + 0.6);
  g.strokeStyle = token('--straw-dark'); g.lineWidth = w; seg(g, 0, 0);
  g.strokeStyle = token('--straw'); g.lineWidth = w * 0.64; seg(g, -0.3, -0.35);
  g.globalAlpha = 0.9; g.strokeStyle = token('--straw-light'); g.lineWidth = w * 0.2; seg(g, -0.7, -0.8);
  g.restore();
}
// One unit of a himmeli, seen flat: four straws and a belt. A unit still to come is a dashed outline.
function himmeliUnit(s, cx, cy, w, h, R, done, o = {}) {
  const g = s.g, jj = o.jit ?? 1.3, sw = o.w || 4.2;
  const j = () => R.sym(jj), ext = (p, q, k) => { const dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy); return [[p[0] - dx / L * k, p[1] - dy / L * k], [q[0] + dx / L * k, q[1] + dy / L * k]]; };
  const T = [cx + j(), cy - h / 2 + j()], B = [cx + j(), cy + h / 2 + j()], L = [cx - w / 2 + j(), cy + j()], Rt = [cx + w / 2 + j(), cy + j()];
  if (!done) {
    g.save(); g.strokeStyle = rgba('--light-rgb', 0.3); g.lineWidth = 1.6 * sw / 4.2; g.setLineDash([5 * sw / 4.2, 4 * sw / 4.2]);
    g.beginPath(); g.moveTo(T[0], T[1]); g.lineTo(Rt[0], Rt[1]); g.lineTo(B[0], B[1]); g.lineTo(L[0], L[1]); g.closePath(); g.stroke(); g.restore();
    return;
  }
  straw(s, ...ext(L, Rt, 1.5 * sw / 4.2), { w: sw * 0.81, light: o.light });
  for (const [p, q] of [[T, L], [L, B], [T, Rt], [Rt, B]]) straw(s, ...ext(p, q, R.range(0.5, 2.2) * sw / 4.2), { w: sw, light: o.light });
}

/* ---------- shapes ---------- */
// A gift tag with a hole at its left end.
function tagShape(w, h, R, o = {}) {
  const c = h * (o.corner ?? R.range(0.24, 0.31)), hr = o.hr ?? Math.max(4.2, h * 0.085);
  const outer = snip([[c, 0], [w, R.sym(1.5)], [w + R.sym(2), h], [c + R.sym(2), h], [0, h - c + R.sym(2)], [0, c]], R, { bite: 160, wob: 0.8, jit: 1.2 });
  const hx = o.hx ?? h * 0.3, hy = h / 2 + R.sym(1.5);
  return { polys: [outer, circlePts(hx, hy, hr, 24).reverse()], hx, hy, hr };
}
// A rectangle cut with scissors. cut clips the corners, torn makes the right end ragged.
function sheetShape(w, h, R, o = {}) {
  const j = o.jit ?? Math.min(1.2, Math.max(0.5, h / 80)), c = o.cut || 0;
  if (o.torn) {
    const run = (a, b) => { const out = []; const n = Math.round(Math.abs(b[0] - a[0]) / (o.bite || 200)); for (let i = 1; i < n; i++) { const t = (i + R.sym(0.3)) / n; out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + R.sym(j)]); } return out; };
    const k = Math.min(1, h / 118);
    const tl = [0, 3 * k], tr = [w - 4 * k, 0], br = [w - 10 * k, h + 2 * k], bl = [4 * k, h - 2 * k];
    const tear = [];
    let drift = 0;
    for (let yy = 4 * k; yy < h; yy += R.range(3, 8) * k) { drift = drift * 0.8 + R.sym(3.2 * k); tear.push([w - 7 * k + drift + Math.sin(yy / (15 * k)) * 4 * k, yy]); }
    return { polys: [[tl, ...run(tl, tr), tr, ...tear, br, ...run(br, bl), bl]], tear: [tr, ...tear, br], k };
  }
  const pts = c
    ? [[c, 0], [w - c, 0], [w, c], [w, h - c], [w - c, h], [c, h], [0, h - c], [0, c]]
    : [[0, R.sym(j) + j], [w - R.range(0, 2 * j), 0], [w, h - R.range(0, 2 * j)], [R.range(0, 2 * j), h]];
  return { polys: [snip(pts, R, { bite: o.bite || 150, wob: o.wob ?? Math.min(0.9, j), jit: c ? Math.min(0.9, j) : j })] };
}
// An elf's hat, cut and set down by hand. Tall with a bent tip, or short with a bobble.
// Its origin is the middle of its lower edge. Returns the layers of one piece.
function hatLayers(o) {
  const R = RNG(o.seed || 740), k = o.k || 1, bobble = !!o.bobble;
  let pts, bw, hg, tip;
  if (bobble) {
    bw = R.range(21, 23.5); hg = R.range(30, 35); const lean = R.sym(4);
    pts = [[-bw, 4], [-bw * 0.3, 6.5], [bw * 0.4, 6], [bw, 3], [bw * 0.8 + lean * 0.3, -hg * 0.5], [bw * 0.42 + lean * 0.7, -hg * 0.86], [lean + 3, -hg], [lean - 4, -hg * 0.98], [-bw * 0.5 + lean * 0.7, -hg * 0.82], [-bw * 0.84 + lean * 0.3, -hg * 0.46]];
    tip = [lean, -hg];
  } else {
    bw = R.range(19.5, 23); hg = R.range(46, 58); const lean = R.sym(8), bend = (R() < 0.5 ? -1 : 1) * R.range(5, 11);
    pts = [[-bw, 4], [-bw * 0.3, 6.5], [bw * 0.4, 6], [bw, 3], [bw * 0.6 + lean * 0.3, -hg * 0.42], [lean + bend * 0.7, -hg * 0.84], [lean + bend * 1.7, -hg], [lean - bend * 0.15, -hg * 0.8], [-bw * 0.52 + lean * 0.3, -hg * 0.4]];
    tip = [lean + bend * 1.5, -hg];
  }
  const cone = snip(pts.map((p) => [p[0] * k, p[1] * k]), R, { bite: 60 * k, wob: 0.8 * k, jit: (bobble ? 1.1 : 1.3) * k });
  bw *= k; hg *= k; tip = [tip[0] * k, tip[1] * k];
  const stripeRot = R.sym(4), edge = o.edge;
  const ox = o.x || 0, oy = o.y || 0, X0 = -bw - 20, XW = 2 * bw + 40;
  const stripes = o.striped ? (g) => {
    g.save(); g.translate(ox, oy); g.rotate(stripeRot * DEG);
    const wide = o.wideStripes ? 1.25 : 1;
    for (const t of (bobble ? [0.36, 0.74] : [0.25, 0.53])) {
      const yy = -hg * t, th = hg * (bobble ? 0.18 : 0.14) * wide;
      const snow = sheet('snow');
      if (snow) { g.save(); g.scale(1 / env.scale, 1 / env.scale); g.fillStyle = snow; g.fillRect(X0 * env.scale, (yy - th / 2) * env.scale, XW * env.scale, th * env.scale); g.restore(); }
      else { g.fillStyle = FLAT.snow; g.fillRect(X0, yy - th / 2, XW, th); }
      g.fillStyle = rgba('--shade-rgb', 0.28); g.fillRect(X0, yy + th / 2 - 0.4, XW, Math.max(1, 1.3 * k));
      g.fillStyle = rgba('--light-rgb', 0.35); g.fillRect(X0, yy - th / 2 - 0.5, XW, Math.max(0.8, 1 * k));
    }
    g.restore();
  } : null;
  const seed = o.seed || 740;
  const layers = [{ polys: [cone], paper: o.colour, lift: o.lift ?? 1.8, ao: o.ao ?? 0.1, aoBlur: o.aoBlur ?? 4, seed: seed + 1, wave: 0.07, inside: stripes, edge }];
  if (o.brim) {
    const w2 = bw + 1.5 * k;
    const brim = snip([[-w2, -3 * k], [w2, -4 * k], [w2 + 1.5 * k, 6.5 * k], [-w2 - 1 * k, 7.5 * k]], R, { bite: 30 * k, wob: 0.6 * k, jit: 0.8 * k });
    layers.push({ polys: place([brim], 0, 0, R.sym(3)), paper: 'snow', lift: 1.1, ao: 0.08, aoBlur: 3, seed: seed + 2, wave: 0.03, edge });
  }
  if (bobble) {
    const ball = snip(circlePts(0, 0, 7.2 * k, 11), R, { bite: 100, wob: 0, jit: 0.7 * k });
    layers.push({ polys: place([ball], tip[0], tip[1] - 3 * k, R.sym(20)), paper: 'snow', lift: 1.2, ao: 0.08, aoBlur: 3, seed: seed + 3, wave: 0.03, edge });
  }
  if (ox || oy) for (const l of layers) l.polys = place(l.polys, ox, oy);
  return { layers, bw, hg, tip: [tip[0] + ox, tip[1] + oy] };
}

/* ---------- the paper elf ---------- */
// One doll in its cell of a folded chain, 108 wide and 152 tall before scaling.
// f is the cut the six lobby answers decide, or null for the plain, nameless doll.
const CW = 108, DOLL_H = 152;
function dollCell(g, cx, flip, v, f) {
  g.save(); g.translate(cx, 0); if (flip) g.scale(-1, 1);
  const hw = CW / 2 + 0.8, lg = v.leg, n = v.hx * 0.6;
  g.beginPath(); g.ellipse(1.5 + v.hx, 19 + v.hy, 16.5 * v.hs, 18.5 * v.hs, 0.08 + v.ht, 0, Math.PI * 2); g.fill();
  let P;
  if (!f || !f.trousers) {
    const hem = 33 * v.hem;
    P = [[-6 + n, 33], [7 + n, 33], [8, 40], [16, 42 + v.sh], [hw, 52], [hw, 65], [19, 58 + v.sh], [hem, 106 + v.hemY], [20 + lg, 107], [21 + lg, 137], [29 + lg + v.boot, 139], [30 + lg + v.boot, 150], [5 + lg, 150], [6 + lg * 0.5, 109],
      [-5 - lg * 0.5, 109], [-4 - lg, 150 - v.foot], [-27 - lg, 150 - v.foot], [-26 - lg, 141], [-19 - lg, 138], [-18 - lg, 107], [-hem, 106 - v.hemY], [-17, 58 - v.sh], [-hw, 64], [-hw, 51], [-15, 42 - v.sh], [-7 + n, 40]];
  } else {
    P = [[-6 + n, 33], [7 + n, 33], [8, 40], [16, 42 + v.sh], [hw, 52], [hw, 65], [19, 58 + v.sh], [20, 90], [26, 95 + v.hemY], [25 + lg, 137], [33 + lg + v.boot, 139], [34 + lg + v.boot, 150], [8 + lg, 150], [4, 114],
      [-3, 114], [-7 - lg, 150 - v.foot], [-32 - lg, 150 - v.foot], [-31 - lg, 141], [-24 - lg, 138], [-25, 95 - v.hemY], [-19, 90], [-17, 58 - v.sh], [-hw, 64], [-hw, 51], [-15, 42 - v.sh], [-7 + n, 40]];
  }
  g.beginPath(); P.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fill();
  if (f) {   // the holes the scissors leave: a heart or a star, a belt or two buttons
    g.globalCompositeOperation = 'destination-out';
    g.beginPath();
    if (f.star) { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 4.4 : 10.5; g[i ? 'lineTo' : 'moveTo'](0.5 + Math.cos(a) * r, 66 + Math.sin(a) * r); } g.closePath(); }
    else { g.moveTo(0.5, 76); g.lineTo(-9.5, 65.5); g.lineTo(-9, 59.5); g.lineTo(-4.8, 57.3); g.lineTo(0.5, 61); g.lineTo(5.8, 57.3); g.lineTo(10, 59.5); g.lineTo(10.5, 65.5); g.closePath(); }
    g.fill();
    g.beginPath();
    if (f.buttons) { g.arc(0.5, 85, 3.3, 0, 7); g.moveTo(4, 95.5); g.arc(0.5, 95.5, 3.3, 0, 7); }
    else { const bw = f.trousers ? 14 : 20; g.rect(-bw + 0.5, 86, bw * 2, 4.4); }
    g.fill();
    g.globalCompositeOperation = 'source-over';
  }
  g.restore();
}
const dollVary = (R) => ({ hx: R.sym(2.2), hy: R.sym(1.6), hs: R.range(0.95, 1.06), ht: R.sym(0.25), sh: R.sym(1.3), hem: R.range(0.93, 1.07), hemY: R.sym(1.6), leg: R.sym(1.6), boot: R.sym(2.2), foot: R.range(0, 2) });
// A chain of dolls cut from one folded strip, as the layers of one piece, with where each head and foot is.
function chainLayers(o) {
  const n = o.n, k = o.k || 1, seed = o.seed || 511, R = RNG(seed);
  const vary = []; for (let i = 0; i < n; i++) vary.push(dollVary(R));
  const feats = o.feats || [];
  const odd = (i) => (i + (o.first || 0)) % 2 === 1;   // o.first: 1 if the first doll is one that faces the other way
  let polys = trace((g) => { g.scale(k, k); for (let i = 0; i < n; i++) dollCell(g, CW / 2 + i * CW, odd(i), vary[i], feats[i] || null); }, CW * n * k, DOLL_H * k, { scale: o.traceScale || (k < 0.7 ? 4 : 2), eps: o.eps ?? (k < 0.7 ? 0.5 : 1.1) });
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
        if (up) { gr.addColorStop(0, rgba('--shade-rgb', 0.08)); gr.addColorStop(0.5, rgba('--light-rgb', 0.05)); gr.addColorStop(1, rgba('--light-rgb', 0.2)); }
        else { gr.addColorStop(0, rgba('--shade-rgb', 0.04)); gr.addColorStop(0.6, rgba('--shade-rgb', 0.13)); gr.addColorStop(1, rgba('--shade-rgb', 0.22)); }
        g.fillStyle = gr; g.fillRect(x0, -5 * k, cw, 165 * k);
      }
      for (let i = 1; i < n; i++) {   // the creases
        const x0 = i * cw, mountain = odd(i);
        g.fillStyle = mountain ? rgba('--light-rgb', 0.7) : rgba('--shade-rgb', 0.4); g.fillRect(x0 - 0.6 * k, 40 * k, 1.2 * k, 40 * k);
      }
    },
  }];
  // what goes on top of an elf: braids of straw, or a beard of white paper
  feats.forEach((f, i) => {
    if (!f) return;
    const Rh = RNG(seed + 5200 + i * 11), v = vary[i], flip = odd(i) ? -1 : 1, [ox, oy] = at(i, 0, 0);
    const put = (pts, paper, lift) => layers.push({ polys: [snip(pts.map((p) => [ox + p[0] * flip * k, oy + p[1] * k]), Rh, { bite: 26 * k, wob: 0.5 * k, jit: 0.6 * k })], paper, lift, ao: 0.08, aoBlur: 3, seed: seed + 5200 + i * 11 + pts.length, wave: 0.04, edge: Math.min(env.edge, k * env.edge) });
    if (f.beard) put([[-13 + v.hx, 24], [-6 + v.hx, 29], [1.5 + v.hx, 30.5], [9 + v.hx, 29], [16 + v.hx, 24], [13.5 + v.hx, 37], [9 + v.hx, 41], [7 + v.hx, 46.5], [3 + v.hx, 48], [1.2 + v.hx, 54.5], [-1.5 + v.hx, 48], [-5.5 + v.hx, 47], [-7 + v.hx, 41.5], [-11.5 + v.hx, 38]], 'snow', 1.3);
    else for (const sd of [-1, 1]) put([[sd * 14 + 1.5 + v.hx, 20], [sd * 20 + 1.5, 26], [sd * 16 + 1.5, 32], [sd * 22 + 1.5, 38], [sd * 17 + 1.5, 44], [sd * 23 + 1.5, 50], [sd * 19.5 + 1.5, 57], [sd * 25 + 1.5, 62], [sd * 15 + 1.5, 62], [sd * 17.5 + 1.5, 55], [sd * 12.5 + 1.5, 49], [sd * 16.5 + 1.5, 43], [sd * 11.5 + 1.5, 37], [sd * 15.5 + 1.5, 31], [sd * 10.5 + 1.5, 26]], 'straw', 1.2);
  });
  return { layers, cw, vary, head: (i) => at(i, 1.5 + vary[i].hx, 11), feet: (i) => at(i, 0, 152), raised: (i) => !odd(i) };
}

/* ---------- a rubber stamp: thin in places, heavy in others ---------- */
// Printed into the paper, so it has no shadow. It fills the box w by h that CSS gave the
// element. The letters are set one by one, because canvas letter spacing is not there in every browser.
function stampCanvas(str, w, h, o = {}) {
  const size = o.size || 44, track = o.track ?? size * 0.09, family = o.family, scale = o.scale || env.scale;
  mctx.font = `700 ${size}px ${family}`;
  const adv = [...str].map((ch) => mctx.measureText(ch).width);
  const tw = adv.reduce((a, b) => a + b + track, 0) - track;
  const pad = 2, s = surface(-pad, -pad, w + pad, h + pad, scale), g = s.g, R = RNG(o.seed || 88), k = size / 44;
  g.fillStyle = g.strokeStyle = o.colour || token('--stamp');
  g.globalAlpha = 0.9;
  g.lineWidth = 4.5 * k; g.strokeRect(2.5 * k, 2.5 * k, w - 5 * k, h - 5 * k);
  g.lineWidth = 1.5 * k; g.strokeRect(10.5 * k, 10.5 * k, w - 21 * k, h - 21 * k);
  g.font = `700 ${size}px ${family}`; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  let x = (w - tw) / 2;
  [...str].forEach((ch, i) => { g.fillText(ch, x, h / 2 + size * 0.355); x += adv[i] + track; });
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000';
  for (let i = 0; i < 1100 * k * (w / 330); i++) { g.globalAlpha = R.range(0.25, 0.95); g.beginPath(); g.arc(R() * w, R() * h, R.range(0.4, 1.6) * Math.max(0.6, k), 0, 7); g.fill(); }
  g.globalAlpha = 1;
  for (let i = 0; i < 8; i++) { const gx = R() * w, gy = R() * h, gr = R.range(18, 62) * k; const rg = g.createRadialGradient(gx, gy, 0, gx, gy, gr); rg.addColorStop(0, `rgba(0,0,0,${R.range(0.25, 0.6).toFixed(2)})`); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(gx - gr, gy - gr, gr * 2, gr * 2); }
  s.c.className = 'p-print';
  return s.c;
}

/* ---------- the join code ---------- */
// The code as rows of '1' and '0', one character a module. Needs vendor/qrcode.js on the page.
// Returns null without it, or when the text is too long for a code.
function qrRows(text, level = 'M') {
  if (typeof qrcode !== 'function' || !text) return null;
  try {
    const q = qrcode(0, level); q.addData(String(text)); q.make();
    const n = q.getModuleCount(), rows = [];
    for (let r = 0; r < n; r++) { let row = ''; for (let c = 0; c < n; c++) row += q.isDark(r, c) ? '1' : '0'; rows.push(row); }
    return rows;
  } catch (e) { return null; }
}
// Printed in ink. One module is a whole number of canvas pixels, so no edge of it is ever blurred.
function qrCanvas(rows, module) {
  const n = rows.length, px = Math.max(1, Math.round(module * env.scale)), c = canvas(n * px, n * px), g = c.getContext('2d');
  g.fillStyle = token('--ink');
  rows.forEach((row, r) => { for (let i = 0; i < n; i++) if (row[i] === '1') g.fillRect(i * px, r * px, px, px); });
  c.style.width = c.style.height = (n * px / env.scale) + 'px';
  c.className = 'p-print p-crisp';
  return c;
}

/* ---------- hats: the colour a player wears, and whether it is striped ---------- */
const HAT_SETS = ['sixteen-striped', 'sixteen', 'eight-striped'];
let hatSet = choice('hats', '--hat-set', HAT_SETS);
const sixteen = () => Array.from({ length: 16 }, (_, i) => token(`--hat-${i + 1}`));
const hatColours = (set = hatSet) => (set === 'eight-striped' ? Array.from({ length: 8 }, (_, i) => token(`--hat8-${i + 1}`)) : sixteen());
// The hat of seat n. Seats count from 0, in the order tv.js hands out its sixteen colours.
function hatFor(n, set = hatSet) {
  const list = hatColours(set), i = ((n % 16) + 16) % 16;
  return { colour: list[i % list.length], striped: set !== 'sixteen' && i >= 8 };
}
// The seat that one of the game's sixteen colours belongs to, or -1.
const seatOf = (colour) => sixteen().indexOf(String(colour).toLowerCase());

/* ---------- the players a piece can name with player="..." ----------
   A player here is { pid, name, letters, seat, hat: { colour, striped, bobble, brim },
   cut: { trousers, star, buttons, beard } }. setPlayers takes the game's own
   players too: { pid, name, color, letters }. The seat, and with it the hat,
   comes from seat, or from color, or from the place in the list. bits, six
   digits, cuts the doll: trousers, star, buttons, beard, bobble hat, snow brim.
   A player with no bits has joined but not answered: the elf stays plain (cut is null). */
const players = new Map();
let playerList = [];
function asPlayer(p, n) {
  const bits = typeof p.bits === 'string' ? [...p.bits].map(Number) : (p.bits || []);
  const on = (i) => bits[i] === 1;
  const found = p.seat ?? (p.color ? seatOf(p.color) : -1), seat = found >= 0 ? found : n;
  const name = String(p.name ?? '');
  return {
    ...p, pid: String(p.pid ?? p.id ?? n), name, seat,
    letters: p.letters || name.slice(0, 1).toUpperCase(),
    hat: { ...hatFor(seat), bobble: on(4), brim: on(5), ...(p.hat || {}) },
    cut: p.cut !== undefined ? p.cut : bits.length ? { trousers: on(0), star: on(1), buttons: on(2), beard: on(3) } : null,
  };
}
function setPlayers(list) {
  playerList = list;
  players.clear();
  list.forEach((p, n) => { const q = asPlayer(p, n); players.set(q.pid, q); });
  return players;
}
// Changes the hat set and gives every player the hat of the new one. Pieces already painted keep theirs until repainted.
function setHats(set) { if (HAT_SETS.includes(set)) { hatSet = set; setPlayers(playerList); } return hatSet; }

return {
  DEG, QUERY, HOME, RNG, hash, canvas, token, num, ms, rgba, choice, hexRgb, FLAT, PAPERS,
  tiles, loadTiles, prepare, sheetMegapixels, tableImage, setGrain, get grain() { return grainLevel; },
  polyPath, bbox, place, snip, circlePts, rdpClosed, trace, outline, textWidth, get tracedGlyphs() { return tracedGlyphs; },
  env, setup, lightVec, lightIn, surface, shadowOf, paintPiece, wire, twine, knot, straw, himmeliUnit,
  tagShape, sheetShape, hatLayers, chainLayers, stampCanvas, qrRows, qrCanvas, CW, DOLL_H,
  HAT_SETS, hatColours, hatFor, seatOf, setHats, get hats() { return hatSet; }, players, setPlayers,
};
})();
