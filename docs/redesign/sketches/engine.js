/* Paperitonttu sketch engine.
   The drawing code behind the three sketches in this folder. It grew out of the
   Census reveal mockup (design-compare/paperitonttu/index.html): the paper is
   generated, the letters are traced from a system font and re-cut with straight
   scissor bites, and every piece gets its own shadow from one light.

   This is sketch code, written to draw still pictures in Chrome on a Mac. It
   uses canvas filters and two macOS fonts, so it is not the engine the game
   ships with. The plan (paperitonttu-plan.md) says what the real one keeps. */
const Paper = (() => {
'use strict';

let ctx = null, W = 1920, H = 1080, S = 1, EDGE = 1;
const DEG = Math.PI / 180;
const UI = '"DIN Alternate", "Avenir Next Condensed", "Helvetica Neue", Arial, sans-serif';
const CUT = 'Superclarendon, Rockwell, Georgia, serif';

/* ---------- seeded random, so the cut is the same every time ---------- */
function RNG(seed) {
  let a = seed >>> 0;
  const f = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.range = (lo, hi) => lo + f() * (hi - lo);
  f.sym = (m) => (f() - 0.5) * 2 * m;
  f.pick = (arr) => arr[Math.floor(f() * arr.length)];
  return f;
}
function canvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }

/* ---------- paper sheets ---------- */
function makePaper(w, h, rgb, o, seed) {
  const R = RNG(seed);
  const c = canvas(w, h), g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`; g.fillRect(0, 0, w, h);
  // cloudy unevenness of the pulp, three sizes
  for (const [cell, alpha, contrast] of o.clouds) {
    const nx = Math.max(2, Math.round(w / cell)), ny = Math.max(2, Math.round(h / cell));
    const n = canvas(nx, ny), ng = n.getContext('2d'), id = ng.createImageData(nx, ny);
    for (let i = 0; i < nx * ny; i++) { const v = 128 + R.sym(contrast); id.data[i * 4] = id.data[i * 4 + 1] = id.data[i * 4 + 2] = v; id.data[i * 4 + 3] = 255; }
    ng.putImageData(id, 0, 0);
    const m = Math.ceil(cell * 2);
    const t = canvas(w + 2 * m, h + 2 * m), tg = t.getContext('2d');
    const p = tg.createPattern(n, 'repeat');
    p.setTransform(new DOMMatrix().translate(m, m).scale(w / nx, h / ny));
    tg.filter = `blur(${(cell * 0.4).toFixed(1)}px)`; tg.fillStyle = p; tg.fillRect(0, 0, w + 2 * m, h + 2 * m);
    g.save(); g.globalAlpha = alpha; g.globalCompositeOperation = 'soft-light'; g.drawImage(t, m, m, w, h, 0, 0, w, h); g.restore();
  }
  // fibres: thousands of short hairs, drawn wrapped so the sheet tiles
  g.lineCap = 'round';
  for (const f of o.fibres) {
    for (let i = 0; i < f.n; i++) {
      const x = R() * w, y = R() * h, L = R.range(f.len[0], f.len[1]);
      const a = (f.bias || 0) + (R() + R() + R() - 1.5) / 1.5 * (f.spread ?? 1.6);
      const bend = R.sym(L * 0.28), dx = Math.cos(a) * L, dy = Math.sin(a) * L;
      const mx = x + dx / 2 - Math.sin(a) * bend, my = y + dy / 2 + Math.cos(a) * bend;
      g.strokeStyle = `rgba(${f.col},${R.range(f.a[0], f.a[1]).toFixed(3)})`; g.lineWidth = R.range(f.w[0], f.w[1]);
      for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) {
        if (x + ox > -L - 2 && x + ox < w + L + 2 && y + oy > -L - 2 && y + oy < h + L + 2) {
          g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(mx + ox, my + oy, x + dx + ox, y + dy + oy); g.stroke();
        }
      }
    }
  }
  // tooth: fine grain with a little relief, lit from the top left
  const id = g.getImageData(0, 0, w, h), d = id.data;
  const N = new Float32Array(w * h);
  for (let i = 0; i < N.length; i++) N[i] = R() - 0.5;
  const Sm = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const x1 = (x + 1) % w, y1 = (y + 1) % h;
    Sm[y * w + x] = (N[y * w + x] + N[y * w + x1] + N[y1 * w + x] + N[y1 * w + x1]) * 0.5;
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, j = ((y + h - 1) % h) * w + ((x + w - 1) % w);
    const v = N[i] * o.grain * 0.6 + Sm[i] * o.grain * 0.7 + (Sm[i] - Sm[j]) * o.relief;
    const k = i * 4; d[k] += v; d[k + 1] += v; d[k + 2] += v;
  }
  g.putImageData(id, 0, 0);
  return c;
}
const mix = (rgb, to, t) => rgb.map((v, i) => Math.round(v + (to[i] - v) * t));
// Any coloured sheet: the fibres are a lighter and a darker shade of the sheet itself.
function colourPaper(rgb, seed, size = 1024, bias = 0.8) {
  const lightF = mix(rgb, [255, 255, 255], 0.55).join(','), darkF = mix(rgb, [10, 8, 24], 0.62).join(',');
  const k = (size / 1024) ** 2;
  return makePaper(size, size, rgb, {
    clouds: [[330, 0.5, 36], [90, 0.45, 46], [22, 0.3, 56]],
    fibres: [
      { n: Math.round(4600 * k), len: [5, 24], w: [0.5, 1.1], col: lightF, a: [0.05, 0.16], bias, spread: 1.5 },
      { n: Math.round(3000 * k), len: [5, 20], w: [0.5, 1.1], col: darkF, a: [0.08, 0.2], bias, spread: 1.6 },
    ], grain: 7, relief: 9 }, seed);
}

/* The five sheets of the look, and the eight hat colours that tell players apart. */
const COLOURS = {
  night: [29, 42, 77], birch: [240, 229, 207], straw: [219, 166, 64], lingon: [186, 50, 48], spruce: [47, 93, 58], snow: [251, 248, 240],
};
const PLAYER_COLOURS = [
  { key: 'puolukka', name: 'lingonberry', rgb: [196, 52, 46] },
  { key: 'revontuli', name: 'aurora', rgb: [38, 166, 148] },
  { key: 'voikukka', name: 'dandelion', rgb: [244, 212, 84] },
  { key: 'orvokki', name: 'violet', rgb: [152, 124, 222] },
  { key: 'tyrni', name: 'sea buckthorn', rgb: [234, 128, 40] },
  { key: 'jaa', name: 'ice', rgb: [104, 180, 234] },
  { key: 'kanerva', name: 'heather', rgb: [234, 142, 180] },
  { key: 'lehti', name: 'birch leaf', rgb: [112, 174, 70] },
];
const PAPER = {};
function makeSheets() {
  PAPER.night = makePaper(Math.round(W * S), Math.round(H * S), COLOURS.night, {
    clouds: [[460, 0.55, 46], [130, 0.4, 56], [30, 0.3, 70]],
    fibres: [
      { n: Math.round(9000 * (W * H * S * S) / (1920 * 1080)), len: [6, 28], w: [0.5, 1.1], col: '150,172,228', a: [0.035, 0.12], bias: 0.1, spread: 1.3 },
      { n: Math.round(3200 * (W * H * S * S) / (1920 * 1080)), len: [5, 20], w: [0.5, 1.2], col: '6,10,28', a: [0.08, 0.22], bias: 0.1, spread: 1.6 },
      { n: Math.round(260 * (W * H * S * S) / (1920 * 1080)), len: [1, 3], w: [1, 1.8], col: '190,205,240', a: [0.1, 0.26], spread: 3 },
    ], grain: 7, relief: 8 }, 1101);
  PAPER.birch = makePaper(1024, 1024, COLOURS.birch, {
    clouds: [[330, 0.5, 30], [90, 0.4, 40], [22, 0.3, 54]],
    fibres: [
      { n: 5200, len: [5, 24], w: [0.5, 1.1], col: '150,116,66', a: [0.04, 0.15], bias: 1.5, spread: 1.5 },
      { n: 2600, len: [5, 18], w: [0.5, 1.0], col: '255,253,246', a: [0.15, 0.5], bias: 1.5, spread: 1.6 },
      { n: 240, len: [1, 3.5], w: [1, 1.7], col: '96,66,34', a: [0.15, 0.4], spread: 3 },
    ], grain: 6, relief: 9 }, 2202);
  PAPER.straw = makePaper(1024, 1024, COLOURS.straw, {
    clouds: [[330, 0.5, 34], [90, 0.45, 44], [22, 0.3, 54]],
    fibres: [
      { n: 5200, len: [6, 30], w: [0.5, 1.1], col: '140,92,22', a: [0.05, 0.17], bias: 0.0, spread: 1.0 },
      { n: 3000, len: [6, 26], w: [0.5, 1.0], col: '255,226,150', a: [0.1, 0.32], bias: 0.0, spread: 1.0 },
    ], grain: 7, relief: 9 }, 3303);
  PAPER.lingon = makePaper(1024, 1024, COLOURS.lingon, {
    clouds: [[330, 0.5, 36], [90, 0.45, 46], [22, 0.3, 56]],
    fibres: [
      { n: 4600, len: [5, 24], w: [0.5, 1.1], col: '255,160,140', a: [0.04, 0.14], bias: 0.8, spread: 1.5 },
      { n: 3000, len: [5, 20], w: [0.5, 1.1], col: '80,8,14', a: [0.08, 0.2], bias: 0.8, spread: 1.6 },
    ], grain: 7, relief: 9 }, 4404);
  PAPER.spruce = makePaper(1024, 1024, COLOURS.spruce, {
    clouds: [[330, 0.5, 36], [90, 0.45, 46], [22, 0.3, 56]],
    fibres: [
      { n: 4600, len: [5, 24], w: [0.5, 1.1], col: '160,210,160', a: [0.04, 0.13], bias: 2.2, spread: 1.5 },
      { n: 3000, len: [5, 20], w: [0.5, 1.1], col: '8,30,16', a: [0.08, 0.2], bias: 2.2, spread: 1.6 },
    ], grain: 7, relief: 9 }, 5505);
  PAPER.snow = makePaper(512, 512, COLOURS.snow, {
    clouds: [[200, 0.4, 20], [60, 0.3, 28]],
    fibres: [
      { n: 900, len: [5, 20], w: [0.5, 1.0], col: '170,160,140', a: [0.04, 0.12], bias: 0.4, spread: 1.6 },
      { n: 700, len: [5, 18], w: [0.5, 1.0], col: '255,255,255', a: [0.2, 0.5], bias: 0.4, spread: 1.6 },
    ], grain: 5, relief: 8 }, 6606);
  PLAYER_COLOURS.forEach((c, i) => { PAPER[c.key] = c.key === 'puolukka' ? PAPER.lingon : colourPaper(c.rgb, 7000 + i * 101, 512, 0.5 + i * 0.4); });
}

/* ---------- geometry ---------- */
function polyPath(polys) {
  const p = new Path2D();
  for (const pts of polys) { pts.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); p.closePath(); }
  return p;
}
function bbox(polys) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const pts of polys) for (const [x, y] of pts) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 };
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
// Draw any shape on a hidden canvas, then follow its outline and re-cut it as polygons.
// The same step turns a photo of a real cut-out into a piece: threshold it, then trace it.
function trace(draw, w, h, o = {}) {
  const sc = o.scale || 2, pad = 3, eps = o.eps ?? 1.2;
  const cw = Math.ceil(w * sc) + pad * 2, ch = Math.ceil(h * sc) + pad * 2;
  const c = canvas(cw, ch), g = c.getContext('2d', { willReadFrequently: true });
  g.translate(pad, pad); g.scale(sc, sc); g.fillStyle = '#000'; draw(g);
  const d = g.getImageData(0, 0, cw, ch).data;
  const ins = new Uint8Array(cw * ch);
  for (let i = 0; i < cw * ch; i++) ins[i] = d[i * 4 + 3] > 127 ? 1 : 0;
  const at = (x, y) => (x < 0 || y < 0 || x >= cw || y >= ch) ? 0 : ins[y * cw + x];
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
        const pts = loop.map(k => [((k % VW) - pad) / sc, (Math.floor(k / VW) - pad) / sc]);
        const simp = rdpClosed(pts, eps);
        if (simp.length >= 3) polys.push(simp);
      }
    }
  }
  return polys;
}
// A letter or numeral, traced from the font and then cut by hand.
const mctx = canvas(8, 8).getContext('2d');
function glyph(ch, size, R, o = {}) {
  const font = `${o.weight || 900} ${size}px ${o.family || CUT}`;
  mctx.font = font; const m = mctx.measureText(ch);
  const l = Math.ceil(m.actualBoundingBoxLeft) + 3, r = Math.ceil(m.actualBoundingBoxRight) + 3;
  const a = Math.ceil(m.actualBoundingBoxAscent) + 3, de = Math.ceil(m.actualBoundingBoxDescent) + 3;
  let polys = trace(g => { g.font = font; g.textBaseline = 'alphabetic'; g.fillText(ch, l, a); }, l + r, a + de, { scale: o.scale || 2, eps: o.eps ?? 1.0 });
  polys = polys.map(p => snip(p.map(q => [q[0] - l, q[1] - a]), R, { bite: o.bite || 70, wob: o.wob ?? 0.7, jit: o.jit ?? 0.6 }));
  return { polys, adv: m.width, asc: m.actualBoundingBoxAscent };
}

/* ---------- light ---------- */
const LIGHT = { x: -260, y: -440, h: 1150 };
const lightVec = (x, y) => [(x - LIGHT.x) / LIGHT.h, (y - LIGHT.y) / LIGHT.h];
const blur = (px) => `blur(${(px * S).toFixed(2)}px)`;
const base = (x = 0, y = 0) => ctx.setTransform(S, 0, 0, S, x * S, y * S);

/* ---------- one piece of paper: shadows, sheet, edges ---------- */
let autoSeed = 77;
function piece(o) {
  const R = RNG(o.seed ?? (autoSeed += 7919));
  const path = o.path || polyPath(o.polys);
  const bb = o.bb || bbox(o.polys);
  const rot = (o.rot || 0) * DEG;
  const mx = bb.x0 + bb.w / 2, my = bb.y0 + bb.h / 2;
  const cx = o.x + mx * Math.cos(rot) - my * Math.sin(rot), cy = o.y + mx * Math.sin(rot) + my * Math.cos(rot);
  const [lx, ly] = o.light || lightVec(cx, cy);
  const lift = o.lift ?? 2;
  const T = (dx = 0, dy = 0, extra = 0, pv = [bb.x0, bb.y0]) => {
    base(o.x + dx, o.y + dy); ctx.rotate(rot);
    if (extra) { ctx.translate(pv[0], pv[1]); ctx.rotate(extra); ctx.translate(-pv[0], -pv[1]); }
  };
  if (!o.noShadow) {
    ctx.save(); ctx.globalCompositeOperation = 'multiply';
    if ((o.ao ?? 0.14) > 0) { ctx.filter = blur(o.aoBlur || 8); ctx.fillStyle = `rgba(14,16,40,${o.ao ?? 0.14})`; T(lx * 2, ly * 2); ctx.fill(path, 'evenodd'); }
    ctx.filter = blur(Math.max(0.9, lift * 0.8)); ctx.fillStyle = `rgba(10,12,34,${o.cast ?? 0.42})`;
    T(lx * lift * 2.3, ly * lift * 2.3, (o.curl || 0) * DEG, o.curlPivot); ctx.fill(path, 'evenodd');
    ctx.filter = blur(0.8); ctx.fillStyle = `rgba(8,9,26,${o.contact ?? 0.5})`; T(lx * 1.0 + 0.4, ly * 1.0 + 0.5); ctx.fill(path, 'evenodd');
    ctx.restore();
  }
  ctx.save(); T(); ctx.clip(path, 'evenodd');
  const tex = PAPER[o.paper], pat = ctx.createPattern(tex, 'repeat');
  pat.setTransform(new DOMMatrix().scale(1 / S).translate(R() * 1024, R() * 1024).rotate((o.grainRot ?? R.pick([0, 90, 180, 270])) + R.sym(5)));
  ctx.fillStyle = pat; ctx.fillRect(bb.x0 - 4, bb.y0 - 4, bb.w + 8, bb.h + 8);
  if (o.tone) { ctx.fillStyle = o.tone; ctx.fillRect(bb.x0 - 4, bb.y0 - 4, bb.w + 8, bb.h + 8); }
  const wave = o.wave ?? 0.06;
  if (wave > 0) {   // no sheet lies quite flat
    const a = R() * Math.PI * 2, r = Math.max(bb.w, bb.h) / 2, mid = 0.5 + R.sym(0.15);
    const gr = ctx.createLinearGradient(mx - Math.cos(a) * r, my - Math.sin(a) * r, mx + Math.cos(a) * r, my + Math.sin(a) * r);
    gr.addColorStop(0, `rgba(255,255,255,${wave})`); gr.addColorStop(mid, 'rgba(255,255,255,0)');
    gr.addColorStop(mid, 'rgba(0,0,24,0)'); gr.addColorStop(1, `rgba(0,0,24,${wave * 1.4})`);
    ctx.fillStyle = gr; ctx.fillRect(bb.x0 - 4, bb.y0 - 4, bb.w + 8, bb.h + 8);
  }
  if (o.inside) o.inside(ctx, bb, R);
  // the cut edge catches the light on one side and falls dark on the other
  const n = Math.hypot(lx, ly) || 1, ux = lx / n, uy = ly / n;
  const ca = Math.cos(-rot), sa = Math.sin(-rot), llx = ux * ca - uy * sa, lly = ux * sa + uy * ca;
  const ew = o.edge ?? EDGE;
  ctx.lineJoin = 'miter'; ctx.lineWidth = 2 * ew;
  ctx.save(); ctx.translate(llx * 0.9 * ew, lly * 0.9 * ew); ctx.strokeStyle = `rgba(255,250,236,${o.rim ?? 0.34})`; ctx.stroke(path); ctx.restore();
  ctx.save(); ctx.translate(-llx * 0.9 * ew, -lly * 0.9 * ew); ctx.strokeStyle = `rgba(22,14,34,${o.rimDark ?? 0.3})`; ctx.stroke(path); ctx.restore();
  ctx.restore();
  return { T, bb, R, rot, toWorld: (x, y) => [o.x + x * Math.cos(rot) - y * Math.sin(rot), o.y + x * Math.sin(rot) + y * Math.cos(rot)] };
}

/* ---------- lettering ---------- */
// Printed ink on paper: a little bleed, and the fibres show through.
function ink(str, x, y, size, o = {}) {
  ctx.save();
  ctx.font = `${o.weight || 700} ${size}px ${o.family || UI}`; ctx.textAlign = o.align || 'left'; ctx.textBaseline = 'alphabetic';
  if (o.track) ctx.letterSpacing = o.track + 'px';
  ctx.globalCompositeOperation = 'multiply';
  const col = o.col || '27,27,27';
  ctx.filter = blur(0.7); ctx.fillStyle = `rgba(${col},0.35)`; ctx.fillText(str, x, y);
  ctx.filter = 'none'; ctx.fillStyle = `rgba(${col},${o.alpha ?? 0.9})`; ctx.fillText(str, x, y);
  ctx.restore();
}
// Light lettering printed on a dark piece of paper.
function pale(str, x, y, size, o = {}) {
  ctx.save();
  ctx.font = `700 ${size}px ${UI}`; ctx.textAlign = o.align || 'left'; ctx.textBaseline = 'alphabetic';
  if (o.track) ctx.letterSpacing = o.track + 'px';
  ctx.fillStyle = `rgba(${o.col || '244,236,216'},${o.alpha ?? 0.95})`; ctx.fillText(str, x, y);
  ctx.restore();
}
function measure(str, size, track) { mctx.font = `700 ${size}px ${UI}`; mctx.letterSpacing = (track || 0) + 'px'; const w = mctx.measureText(str).width; mctx.letterSpacing = '0px'; return w; }
// Opaque paint pen straight onto the dark sheet.
function paint(str, x, y, size, o = {}) {
  ctx.save(); base(x, y); ctx.rotate((o.rot || 0) * DEG);
  ctx.font = `700 ${size}px ${UI}`; ctx.textAlign = o.align || 'left'; ctx.textBaseline = 'alphabetic';
  if (o.track) ctx.letterSpacing = o.track + 'px';
  const col = o.col || '240,229,207';
  ctx.fillStyle = `rgba(${col},${(o.alpha ?? 0.94) * 0.22})`; ctx.filter = blur(1.4); ctx.fillText(str, 0, 0);
  ctx.filter = 'none'; ctx.fillStyle = `rgba(${col},${o.alpha ?? 0.94})`; ctx.fillText(str, 0, 0);
  ctx.restore();
}
// A word glued down letter by letter.
function cutWord(str, x, base_, size, o = {}) {
  const R = RNG(o.seed || 9);
  const gl = [...str].map(ch => ch === ' ' ? null : glyph(ch, size, R, { eps: o.eps, bite: o.bite, wob: o.wob, jit: o.jit, weight: o.weight }));
  const gaps = gl.map(g => g ? g.adv + (o.gap ?? 1.5) + R.sym(o.gapJit ?? 1.2) : size * (o.space ?? 0.3));
  const total = gaps.reduce((a, b) => a + b, 0);
  let cx = o.alignRight ? x - total : o.alignCentre ? x - total / 2 : x;
  const br = (o.baseRot || 0) * DEG, x0 = cx;
  gl.forEach((g, i) => {
    const d = cx - x0;
    if (g) piece({ polys: g.polys, x: x0 + d * Math.cos(br) + R.sym(o.dx ?? 1), y: base_ + d * Math.sin(br) + R.sym(o.dy ?? 2), rot: R.sym(o.tilt ?? 2.2) + (o.baseRot || 0), paper: o.paper || 'birch', lift: o.lift ?? 1.4, ao: o.ao ?? 0.1, aoBlur: 5, wave: 0.05, edge: o.edge, seed: (o.seed || 9) * 31 + i * 7 });
    cx += gaps[i];
  });
  return cx;
}
function cutWidth(str, size, o = {}) {
  let w = 0; for (const ch of str) { if (ch === ' ') w += size * (o.space ?? 0.3); else { mctx.font = `900 ${size}px ${CUT}`; w += mctx.measureText(ch).width + (o.gap ?? 1.5); } } return w;
}
// A rubber stamp: thin in places, heavy in others.
function stamp(str, x, y, o = {}) {
  const size = o.size || 44, track = o.track ?? 4;
  mctx.font = `700 ${size}px ${UI}`; mctx.letterSpacing = track + 'px'; const tw = mctx.measureText(str).width; mctx.letterSpacing = '0px';
  const w = Math.ceil(tw + size * 1.1), h = Math.ceil(size * 1.75), pad = 12;
  const L = canvas((w + pad * 2) * S, (h + pad * 2) * S), g = L.getContext('2d');
  const R = RNG(o.seed || 88);
  g.scale(S, S); g.translate(pad, pad);
  g.fillStyle = g.strokeStyle = `rgb(${o.col || '170,34,36'})`;
  const k = size / 44;
  g.lineWidth = 4.5 * k; g.strokeRect(2.5 * k, 2.5 * k, w - 5 * k, h - 5 * k);
  g.lineWidth = 1.5 * k; g.strokeRect(10.5 * k, 10.5 * k, w - 21 * k, h - 21 * k);
  g.font = `700 ${size}px ${UI}`; g.letterSpacing = track + 'px'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.fillText(str, w / 2 + track / 2, h / 2 + size * 0.355);
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000';
  for (let i = 0; i < 1100 * k; i++) { g.globalAlpha = R.range(0.25, 0.95); g.beginPath(); g.arc(R() * w, R() * h, R.range(0.4, 1.6) * Math.max(0.6, k), 0, 7); g.fill(); }
  g.globalAlpha = 1;
  for (let i = 0; i < 8; i++) { const gx = R() * w, gy = R() * h, gr = R.range(18, 62) * k; const rg = g.createRadialGradient(gx, gy, 0, gx, gy, gr); rg.addColorStop(0, `rgba(0,0,0,${R.range(0.25, 0.6).toFixed(2)})`); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(gx - gr, gy - gr, gr * 2, gr * 2); }
  ctx.save(); ctx.translate(x, y); ctx.rotate((o.rot || 0) * DEG); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = o.alpha ?? 0.88;
  ctx.filter = blur(0.4); ctx.drawImage(L, -w / 2 - pad, -h / 2 - pad, w + pad * 2, h + pad * 2); ctx.restore();
  return { w, h };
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
function twine(P, o = {}) {
  if (P.length < 2) return;
  const w = o.w || 4.6, R = RNG(o.seed || 5);
  const stroke = (dx, dy) => { ctx.beginPath(); P.forEach((p, i) => i ? ctx.lineTo(p[0] + dx, p[1] + dy) : ctx.moveTo(p[0] + dx, p[1] + dy)); ctx.stroke(); };
  ctx.save(); base(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const mid = P[P.length >> 1], [lx, ly] = lightVec(mid[0], mid[1]);
  if (!o.noShadow) {
    ctx.globalCompositeOperation = 'multiply'; ctx.filter = blur(2 * Math.min(1, w / 4.6)); ctx.strokeStyle = 'rgba(8,10,30,0.5)'; ctx.lineWidth = w;
    stroke(lx * (o.lift || 4) + 0.5, ly * (o.lift || 4) + 0.8);
    ctx.filter = 'none'; ctx.globalCompositeOperation = 'source-over';
  }
  ctx.strokeStyle = '#74592f'; ctx.lineWidth = w; stroke(0, 0);
  ctx.strokeStyle = '#b08d55'; ctx.lineWidth = w * 0.62; stroke(-0.45 * w / 4.6, -0.55 * w / 4.6);
  ctx.strokeStyle = 'rgba(226,200,146,0.7)'; ctx.lineWidth = w * 0.22; stroke(-0.8 * w / 4.6, -1.0 * w / 4.6);
  ctx.lineWidth = Math.max(0.5, w / 4.6); ctx.lineCap = 'butt';
  for (let i = 1; i < P.length - 1; i += 2) {   // the twist of the two plies
    const a = P[i - 1], b = P[i + 1]; let tx = b[0] - a[0], ty = b[1] - a[1]; const L = Math.hypot(tx, ty) || 1; tx /= L; ty /= L;
    const nx = -ty, ny = tx, p = P[i];
    ctx.strokeStyle = 'rgba(64,44,18,0.5)';
    ctx.beginPath(); ctx.moveTo(p[0] - nx * w * 0.46 - tx * 1.5, p[1] - ny * w * 0.46 - ty * 1.5); ctx.lineTo(p[0] + nx * w * 0.46 + tx * 1.5, p[1] + ny * w * 0.46 + ty * 1.5); ctx.stroke();
    if (R() < 0.16) {   // stray hairs
      const s = R() < 0.5 ? -1 : 1, hl = R.range(2.5, 6) * w / 4.6, ha = R.sym(0.9);
      ctx.strokeStyle = 'rgba(190,160,104,0.55)';
      ctx.beginPath(); ctx.moveTo(p[0] + nx * s * w * 0.45, p[1] + ny * s * w * 0.45);
      ctx.lineTo(p[0] + nx * s * (w * 0.45 + hl) + tx * hl * ha, p[1] + ny * s * (w * 0.45 + hl) + ty * hl * ha); ctx.stroke();
    }
  }
  ctx.restore();
}
function knot(x, y, R, k = 1) {
  ctx.save(); base(x, y); ctx.rotate(R.sym(0.6)); ctx.scale(k, k);
  ctx.globalCompositeOperation = 'multiply'; ctx.filter = blur(2 * k); ctx.fillStyle = 'rgba(8,10,30,0.5)'; ctx.beginPath(); ctx.ellipse(2.5, 3, 7, 6, 0, 0, 7); ctx.fill();
  ctx.filter = 'none'; ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#74592f'; ctx.beginPath(); ctx.ellipse(0, 0, 6.6, 5.6, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#b08d55'; ctx.beginPath(); ctx.ellipse(-0.8, -0.9, 4.8, 3.9, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(64,44,18,0.6)'; ctx.lineWidth = 1.1;
  for (const a of [-0.9, -0.1, 0.7]) { ctx.beginPath(); ctx.moveTo(-5 + a * 2, -3.6); ctx.quadraticCurveTo(a * 3, 0, 4 + a * 2, 3.8); ctx.stroke(); }
  ctx.restore();
}

/* ---------- straw ---------- */
function straw(a, b, o = {}) {
  const w = o.w || 4.2;
  const seg = (dx, dy) => { ctx.beginPath(); ctx.moveTo(a[0] + dx, a[1] + dy); ctx.lineTo(b[0] + dx, b[1] + dy); ctx.stroke(); };
  ctx.save(); base(); ctx.lineCap = 'butt';
  const [lx, ly] = lightVec((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
  ctx.globalCompositeOperation = 'multiply'; ctx.filter = blur(1.3 * Math.min(1, w / 4.2)); ctx.strokeStyle = 'rgba(8,10,30,0.6)'; ctx.lineWidth = w; seg(lx * 2.4 + 0.4, ly * 2.4 + 0.6);
  ctx.filter = 'none'; ctx.globalCompositeOperation = 'source-over';
  ctx.strokeStyle = '#9c6f1e'; ctx.lineWidth = w; seg(0, 0);
  ctx.strokeStyle = '#d9a945'; ctx.lineWidth = w * 0.64; seg(-0.3, -0.35);
  ctx.strokeStyle = 'rgba(255,238,176,0.9)'; ctx.lineWidth = w * 0.2; seg(-0.7, -0.8);
  ctx.restore();
}
// One unit of a himmeli, seen flat: four straws and a belt.
function himmeli(cx, cy, w, h, R, done, o = {}) {
  const jj = o.jit ?? 1.3, sw = o.w || 4.2;
  const j = () => R.sym(jj), ext = (p, q, k) => { const dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy); return [[p[0] - dx / L * k, p[1] - dy / L * k], [q[0] + dx / L * k, q[1] + dy / L * k]]; };
  const T = [cx + j(), cy - h / 2 + j()], B = [cx + j(), cy + h / 2 + j()], L = [cx - w / 2 + j(), cy + j()], Rt = [cx + w / 2 + j(), cy + j()];
  if (!done) {
    ctx.save(); base(); ctx.strokeStyle = 'rgba(240,229,207,0.3)'; ctx.lineWidth = 1.6 * sw / 4.2; ctx.setLineDash([5 * sw / 4.2, 4 * sw / 4.2]);
    ctx.beginPath(); ctx.moveTo(T[0], T[1]); ctx.lineTo(Rt[0], Rt[1]); ctx.lineTo(B[0], B[1]); ctx.lineTo(L[0], L[1]); ctx.closePath(); ctx.stroke(); ctx.restore();
    return;
  }
  straw(...ext(L, Rt, 1.5 * sw / 4.2), { w: sw * 0.81 });
  for (const [p, q] of [[T, L], [L, B], [T, Rt], [Rt, B]]) straw(...ext(p, q, R.range(0.5, 2.2) * sw / 4.2), { w: sw });
}

/* ---------- the paper tonttu ---------- */
// One doll in its cell of a folded chain, 108 wide and 152 tall before scaling.
// f is the cut the six lobby answers decide, or null for the plain, anonymous doll.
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
  g.beginPath(); P.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fill();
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
// A tonttu hat, cut and set down by hand. Tall with a bent tip, or short with a bobble.
function hatPolys(R, o = {}) {
  const k = o.k || 1;
  if (o.bobble) {
    const bw = R.range(21, 23.5), hg = R.range(30, 35), lean = R.sym(4);
    const pts = [[-bw, 4], [-bw * 0.3, 6.5], [bw * 0.4, 6], [bw, 3], [bw * 0.8 + lean * 0.3, -hg * 0.5], [bw * 0.42 + lean * 0.7, -hg * 0.86], [lean + 3, -hg], [lean - 4, -hg * 0.98], [-bw * 0.5 + lean * 0.7, -hg * 0.82], [-bw * 0.84 + lean * 0.3, -hg * 0.46]];
    return { polys: [snip(pts.map(p => [p[0] * k, p[1] * k]), R, { bite: 60 * k, wob: 0.8 * k, jit: 1.1 * k })], tip: [lean * k, -hg * k], bw: bw * k, hg: hg * k };
  }
  const bw = R.range(19.5, 23), hg = R.range(46, 58), lean = R.sym(8), bend = (R() < 0.5 ? -1 : 1) * R.range(5, 11);
  const pts = [[-bw, 4], [-bw * 0.3, 6.5], [bw * 0.4, 6], [bw, 3], [bw * 0.6 + lean * 0.3, -hg * 0.42], [lean + bend * 0.7, -hg * 0.84], [lean + bend * 1.7, -hg],
               [lean - bend * 0.15, -hg * 0.8], [-bw * 0.52 + lean * 0.3, -hg * 0.4]];
  return { polys: [snip(pts.map(p => [p[0] * k, p[1] * k]), R, { bite: 60 * k, wob: 0.8 * k, jit: 1.3 * k })], tip: [(lean + bend * 1.5) * k, -hg * k], bw: bw * k, hg: hg * k };
}
// A hat in a player's colour. Players 9 to 16 wear the same eight colours with two pale stripes.
function hat(x, y, colour, o = {}) {
  const R = RNG(o.seed || 740), k = o.k || 1;
  const hp = hatPolys(R, { k, bobble: o.bobble });
  const stripes = o.striped ? (g, bb) => {
    const pat = g.createPattern(PAPER.snow, 'repeat');
    g.save(); g.rotate((o.stripeRot ?? R.sym(4)) * DEG);
    for (const t of (o.bobble ? [0.36, 0.74] : [0.25, 0.53])) {
      const yy = -hp.hg * t, th = hp.hg * (o.bobble ? 0.18 : 0.14);
      g.fillStyle = pat; g.fillRect(bb.x0 - 20, yy - th / 2, bb.w + 40, th);
      g.fillStyle = 'rgba(20,14,40,0.28)'; g.fillRect(bb.x0 - 20, yy + th / 2 - 0.4, bb.w + 40, Math.max(1, 1.3 * k));
      g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(bb.x0 - 20, yy - th / 2 - 0.5, bb.w + 40, Math.max(0.8, 1 * k));
    }
    g.restore();
  } : null;
  const hrot = o.rot ?? R.sym(8);
  piece({ polys: hp.polys, x, y, rot: hrot, paper: colour, lift: o.lift ?? 1.8, ao: o.ao ?? 0.1, aoBlur: o.aoBlur ?? 4, seed: (o.seed || 740) + 1, wave: 0.07, inside: stripes, edge: o.edge });
  const rot = hrot * DEG;
  if (o.brim) {
    const bw = hp.bw + 1.5 * k;
    piece({ polys: [snip([[-bw, -3 * k], [bw, -4 * k], [bw + 1.5 * k, 6.5 * k], [-bw - 1 * k, 7.5 * k]], R, { bite: 30 * k, wob: 0.6 * k, jit: 0.8 * k })], x, y, rot: hrot + R.sym(3), paper: 'snow', lift: 1.1, ao: 0.08, aoBlur: 3, seed: (o.seed || 740) + 2, wave: 0.03, edge: o.edge });
  }
  if (o.bobble) {
    const tx = x + hp.tip[0] * Math.cos(rot) - hp.tip[1] * Math.sin(rot), ty = y + hp.tip[0] * Math.sin(rot) + hp.tip[1] * Math.cos(rot);
    piece({ polys: [snip(circlePts(0, 0, 7.2 * k, 11), R, { bite: 100, wob: 0, jit: 0.7 * k })], x: tx, y: ty - 3 * k, rot: R.sym(20), paper: 'snow', lift: 1.2, ao: 0.08, aoBlur: 3, seed: (o.seed || 740) + 3, wave: 0.03, edge: o.edge });
  }
  return hp;
}
// A chain of dolls cut from one folded strip. Returns where each head, hand and foot ended up.
function chain(o) {
  const n = o.n, k = o.k || 1, R = RNG(o.seed || 511), rot = (o.rot || 0);
  const vary = []; for (let i = 0; i < n; i++) vary.push(dollVary(R));
  const feats = o.feats || [];
  let polys = trace(g => { g.scale(k, k); for (let i = 0; i < n; i++) dollCell(g, CW / 2 + i * CW, i % 2 === 1, vary[i], feats[i] || null); }, CW * n * k, DOLL_H * k, { scale: o.traceScale || 2, eps: o.eps ?? 1.1 });
  const jj = Math.min(0.5, 0.5 * k);
  polys = polys.map(p => p.map(q => [q[0] + R.sym(jj), q[1] + R.sym(jj)]));
  const path = polyPath(polys), cw = CW * k;
  // the raised folds throw a wider shadow than the folds that touch the table
  const [lx, ly] = lightVec(o.x + cw * n / 2, o.y + 80 * k);
  ctx.save(); ctx.globalCompositeOperation = 'multiply';
  for (let i = 0; i <= n; i += 2) {
    ctx.save(); base(o.x, o.y); ctx.rotate(rot * DEG);
    ctx.beginPath(); ctx.rect(i * cw - cw * 0.62, -20 * k, cw * 1.24, 200 * k); ctx.clip();
    base(o.x + lx * 9 * k, o.y + ly * 9 * k); ctx.rotate(rot * DEG);
    ctx.filter = blur(5 * k); ctx.fillStyle = 'rgba(10,12,34,0.36)'; ctx.fill(path, 'evenodd');
    ctx.restore();
  }
  ctx.restore();
  const P = piece({ polys, path, x: o.x, y: o.y, rot, paper: o.paper || 'birch', lift: 2.2 * Math.max(0.5, k), ao: 0.12, seed: (o.seed || 511) + 1, grainRot: 90, wave: 0, edge: o.edge,
    inside: (g) => {
      for (let i = 0; i < n; i++) {   // each panel leans the other way
        const x0 = i * cw, up = i % 2 === 0;
        const gr = g.createLinearGradient(x0, 0, x0 + cw, 0);
        if (up) { gr.addColorStop(0, 'rgba(40,30,70,0.10)'); gr.addColorStop(0.5, 'rgba(255,250,235,0.05)'); gr.addColorStop(1, 'rgba(255,250,235,0.20)'); }
        else { gr.addColorStop(0, 'rgba(40,30,70,0.05)'); gr.addColorStop(0.6, 'rgba(40,30,70,0.16)'); gr.addColorStop(1, 'rgba(40,30,70,0.26)'); }
        g.fillStyle = gr; g.fillRect(x0, -5 * k, cw, 165 * k);
      }
      for (let i = 1; i < n; i++) {   // the creases
        const x0 = i * cw, mountain = i % 2 === 1;
        g.fillStyle = mountain ? 'rgba(255,252,240,0.7)' : 'rgba(30,22,50,0.4)'; g.fillRect(x0 - 0.6 * k, 40 * k, 1.2 * k, 40 * k);
      }
    } });
  const at = (i, ux, uy) => P.toWorld((CW / 2 + i * CW + (i % 2 ? -ux : ux)) * k, uy * k);
  return { P, k, cw, vary, at, head: (i) => at(i, 1.5 + vary[i].hx, 11), feet: (i) => at(i, 0, 152), chest: (i) => at(i, 0, 60) };
}
// What goes on top of a doll: braids of straw, or a beard of white paper.
function hair(ch, i, f, seed) {
  const R = RNG(seed), k = ch.k, v = ch.vary[i], flip = i % 2 ? -1 : 1;
  const put = (pts, paper, lift) => {
    const [x, y] = ch.at(i, 0, 0);
    piece({ polys: [snip(pts.map(p => [p[0] * flip * k, p[1] * k]), R, { bite: 26 * k, wob: 0.5 * k, jit: 0.6 * k })], x, y, rot: ch.P.rot / DEG, paper, lift, ao: 0.08, aoBlur: 3, seed: seed + pts.length, wave: 0.04, edge: Math.min(1, k) });
  };
  if (f.beard) put([[-13 + v.hx, 24], [-6 + v.hx, 29], [1.5 + v.hx, 30.5], [9 + v.hx, 29], [16 + v.hx, 24], [13.5 + v.hx, 37], [9 + v.hx, 41], [7 + v.hx, 46.5], [3 + v.hx, 48], [1.2 + v.hx, 54.5], [-1.5 + v.hx, 48], [-5.5 + v.hx, 47], [-7 + v.hx, 41.5], [-11.5 + v.hx, 38]], 'snow', 1.3);
  else {
    for (const s of [-1, 1]) put([[s * 14 + 1.5 + v.hx, 20], [s * 20 + 1.5, 26], [s * 16 + 1.5, 32], [s * 22 + 1.5, 38], [s * 17 + 1.5, 44], [s * 23 + 1.5, 50], [s * 19.5 + 1.5, 57], [s * 25 + 1.5, 62], [s * 15 + 1.5, 62], [s * 17.5 + 1.5, 55], [s * 12.5 + 1.5, 49], [s * 16.5 + 1.5, 43], [s * 11.5 + 1.5, 37], [s * 15.5 + 1.5, 31], [s * 10.5 + 1.5, 26]], 'straw', 1.2);
  }
}

/* ---------- tags and tokens ---------- */
// A gift tag. The hole is at the left end, or at the top when it hangs.
function tagPolys(w, h, R, o = {}) {
  const c = h * (o.corner ?? R.range(0.24, 0.31)), hr = o.hr ?? 7.5;
  if (o.hang) {
    const cc = Math.min(w * 0.18, h * 0.42);
    const outer = snip([[cc, 0], [w - cc + R.sym(1.5), R.sym(1)], [w, cc], [w + R.sym(1.5), h], [R.sym(1.5), h + R.sym(1)], [0, cc + R.sym(1)]], R, { bite: 160, wob: 0.8, jit: 1.0 });
    const hx = w / 2 + R.sym(1), hy = hr + h * 0.11;
    return { polys: [outer, circlePts(hx, hy, hr, 22).reverse()], hx, hy };
  }
  const outer = snip([[c, 0], [w, R.sym(1.5)], [w + R.sym(2), h], [c + R.sym(2), h], [0, h - c + R.sym(2)], [0, c]], R, { bite: 160, wob: 0.8, jit: 1.2 });
  const hx = o.hx ?? h * 0.33, hy = h / 2 + R.sym(1.5);
  return { polys: [outer, circlePts(hx, hy, hr, 24).reverse()], hx, hy };
}
// A small paper face with initials under a hat: a player where there is no room for a name.
function token(x, y, pl, o = {}) {
  const k = o.k || 1, R = RNG(o.seed || 9100), r = 27 * k;
  const P = piece({ polys: [snip(circlePts(0, 0, r, 18, r * 1.04), R, { bite: 200, wob: 0, jit: 0.8 * k })], x, y, rot: R.sym(8), paper: 'birch', lift: 1.6 * k, ao: 0.12, aoBlur: 5 * k, seed: (o.seed || 9100) + 1, wave: 0.04, tone: o.dim ? 'rgba(40,48,90,0.45)' : null, edge: Math.min(1, k) });
  ctx.save(); base(x, y);
  ink(pl.initials, 0, 10.5 * k, (pl.initials.length > 1 ? 27 : 31) * k, { align: 'center', alpha: o.dim ? 0.55 : 0.9 });
  ctx.restore();
  if (!o.bare) hat(x + 1 * k, y - r * ((pl.bobble ? 0.6 : 0.72) + (pl.brim ? 0.2 : 0)), pl.colour, { k: 1.18 * k, striped: pl.striped, bobble: pl.bobble, brim: pl.brim, seed: (o.seed || 9100) + 5, rot: o.hatRot ?? R.sym(7), edge: Math.min(1, k), lift: 1.5 * k });
  return P;
}

// A name on a gift tag, with the player's own hat glued on beside it.
// Planned first, so the twine knows where the holes are, then drawn.
function tagPlan(pl, x, y, o = {}) {
  const R = RNG(o.seed || 3100), size = o.size || 40, h = (o.h || Math.round(size * 1.65)) + R.sym(o.hJit ?? 1.5);
  const hr = o.hr ?? Math.max(4.2, h * 0.085), hx = o.hx ?? h * 0.3;
  const hatK = o.noHat ? 0 : (o.hatK ?? h / 76), hatW = 46 * hatK;
  const hatX = hx + hr + size * 0.26 + hatW / 2;
  const nameX = hx + hr + size * 0.3 + (o.noHat ? 0 : hatW + size * 0.24);
  const nw = measure(pl.name, size);
  const w = o.w || (nameX + nw + size * 0.36 + (o.extra || 0));
  const tp = tagPolys(w, h, R, { hx, hr });
  const rot = o.rot ?? R.sym(1.3);
  const cs = Math.cos(rot * DEG), sn = Math.sin(rot * DEG);
  const toWorld = (ux, uy) => [x + ux * cs - uy * sn, y + ux * sn + uy * cs];
  return { pl, x, y, w, h, rot, size, hatK, hatX, nameX, nw, tp, o, R, toWorld, holeW: toWorld(tp.hx, tp.hy), rightW: toWorld(w + 8, tp.hy), leftW: toWorld(-10, tp.hy) };
}
function tagDraw(t) {
  const o = t.o, R = t.R, pl = t.pl;
  const P = piece({ polys: t.tp.polys, x: t.x, y: t.y, rot: t.rot, paper: o.paper || 'birch', tone: o.tone, lift: o.lift ?? R.range(1.5, 2.4), curl: R.sym(0.6), curlPivot: [t.tp.hx, t.tp.hy], ao: o.ao ?? 0.14, aoBlur: o.aoBlur, seed: (o.seed || 3100) + 1, grainRot: 0, wave: 0.06, edge: o.edge, inside: o.inside });
  ctx.save(); P.T();
  ink(pl.name, t.nameX, t.h / 2 + t.size * 0.355, t.size, { alpha: o.inkAlpha });
  if (o.print) o.print(t, P);
  ctx.restore();
  if (!o.noHat) {
    const [wx, wy] = P.toWorld(t.hatX, t.h * (pl.bobble ? 0.76 : 0.84));
    hat(wx, wy, pl.colour, { k: t.hatK, striped: pl.striped, bobble: pl.bobble, brim: pl.brim, seed: (o.seed || 3100) + 9, rot: t.rot + R.sym(5), lift: 1.2, edge: (o.edge ?? EDGE) * Math.min(1, t.hatK * 1.25) });
  }
  return P;
}
// The short run of twine that comes over the edge of a tag and goes down through its hole.
function overHole(cord, t, o = {}) {
  const vertical = o.vertical;
  const seg = cord.filter(p => vertical ? (p[1] >= t.y - 3 && p[1] <= t.holeW[1] + 1.5) : (p[0] >= t.x - 3 && p[0] <= t.holeW[0] + 1.5));
  twine(seg, { seed: o.seed || 1700, lift: 1.2, w: o.w });
}

/* ---------- printed things ---------- */
// A QR code printed on the sheet in black ink. Kept crisp, so phones can read it.
function qr(rows, x, y, size, o = {}) {
  const n = rows.length, cell = size / n, pad = Number.isInteger(cell) ? 0 : 0.3;
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = `rgba(20,20,24,${o.alpha ?? 0.94})`;
  ctx.beginPath();
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (rows[r][c] === '1') {
    let c2 = c; while (c2 + 1 < n && rows[r][c2 + 1] === '1') c2++;
    ctx.rect(x + c * cell, y + r * cell, (c2 - c + 1) * cell + pad, cell + pad); c = c2;
  }
  ctx.fill(); ctx.restore();
}

/* ---------- candlelight: warm near the middle of things, falling away to the corners ---------- */
function candle(lx, ly, o = {}) {
  base();
  const r = o.r || 1500;
  let g = ctx.createRadialGradient(lx, ly, 0, lx, ly, r);
  g.addColorStop(0, `rgba(255,214,150,${o.warm ?? 0.34})`); g.addColorStop(0.35, `rgba(255,205,140,${(o.warm ?? 0.34) * 0.47})`); g.addColorStop(1, 'rgba(255,200,140,0)');
  ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  g = ctx.createRadialGradient(lx + (o.dx ?? 300), ly, r / 3, lx + (o.dx ?? 300), ly, r * 1.13);
  g.addColorStop(0, 'rgb(255,255,255)'); g.addColorStop(1, o.edge || 'rgb(172,172,200)');
  ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
}

/* ---------- setting up a sketch ---------- */
function hasFont(f) { const probe = 'Marja-Liisa 10.9'; mctx.font = `700 40px ${f}, monospace`; const a = mctx.measureText(probe).width; mctx.font = '700 40px monospace'; return a !== mctx.measureText(probe).width; }
// Returns false when this browser can't draw the sketch (no canvas filters, or the
// two macOS stand-in fonts are missing). The page then shows its PNG instead.
function setup(cv, o) {
  W = o.W; H = o.H; S = o.S || 1; EDGE = o.edge || 1;
  cv.width = Math.round(W * S); cv.height = Math.round(H * S);
  ctx = cv.getContext('2d');
  if (typeof ctx.filter !== 'string' || !('letterSpacing' in ctx) || !hasFont('"DIN Alternate"') || !hasFont('Superclarendon')) {
    const im = new Image(); im.src = o.fallback; im.width = W; im.height = H; im.style.display = 'block';
    im.alt = cv.textContent.replace(/\s+/g, ' ').trim();
    cv.replaceWith(im); return false;
  }
  if (o.light) Object.assign(LIGHT, o.light);
  const t0 = performance.now();
  makeSheets();
  setup.sheetsMs = Math.round(performance.now() - t0);
  base(); ctx.drawImage(PAPER.night, 0, 0, W, H);
  return true;
}

return { setup, RNG, canvas, PAPER, COLOURS, PLAYER_COLOURS, DEG, UI, CUT, polyPath, bbox, snip, circlePts, trace, glyph, piece, ink, pale, paint, measure, cutWord, cutWidth, stamp, wire, twine, knot, straw, himmeli, chain, hair, hat, hatPolys, tagPolys, tagPlan, tagDraw, overHole, token, qr, candle, base, lightVec, dollCell, dollVary, mix, colourPaper, rdpClosed, CW, DOLL_H,
  get ctx() { return ctx; } };
})();
