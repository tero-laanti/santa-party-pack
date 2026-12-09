// A small PNG reader (8-bit, not interlaced, grey / RGB / RGBA), and a difference of two pictures.
//   node tools/replay/png.cjs a.png b.png [tolerance]
'use strict';
const fs = require('fs');
const zlib = require('zlib');
function decode(file) { return decodeBuffer(fs.readFileSync(file)); }
function decodeBuffer(buf) {
  let at = 8; let width = 0; let height = 0; let type = 0; let depth = 0; let lace = 0; const idat = [];
  while (at < buf.length) {
    const len = buf.readUInt32BE(at); const name = buf.toString('latin1', at + 4, at + 8); const body = buf.subarray(at + 8, at + 8 + len);
    if (name === 'IHDR') { width = body.readUInt32BE(0); height = body.readUInt32BE(4); depth = body[8]; type = body[9]; lace = body[12]; }
    if (name === 'IDAT') idat.push(body);
    at += 12 + len;
  }
  if (depth !== 8 || lace !== 0 || ![0, 2, 4, 6].includes(type)) throw new Error(`png of a kind this reader does not know: depth ${depth}, type ${type}, interlace ${lace}`);
  const bpp = { 0: 1, 2: 3, 4: 2, 6: 4 }[type];
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = width * bpp;
  const data = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const f = raw[y * (stride + 1)];
    const row = y * (stride + 1) + 1; const out = y * stride;
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? data[out + x - bpp] : 0;
      const b = y ? data[out - stride + x] : 0;
      const c = x >= bpp && y ? data[out - stride + x - bpp] : 0;
      let v = raw[row + x];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const p = a + b - c; const pa = Math.abs(p - a); const pb = Math.abs(p - b); const pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      data[out + x] = v & 255;
    }
  }
  return { width, height, bpp, data };
}
// How two pictures of the same size differ: how many pixels, by how much, and where.
function diff(p, q, tolerance = 0) {
  if (p.width !== q.width || p.height !== q.height) return { size: `${p.width}x${p.height} against ${q.width}x${q.height}` };
  let n = 0; let sum = 0; let max = 0; let x0 = Infinity; let y0 = Infinity; let x1 = -1; let y1 = -1;
  const ch = Math.min(3, p.bpp, q.bpp);
  for (let y = 0; y < p.height; y++) {
    for (let x = 0; x < p.width; x++) {
      let d = 0;
      for (let c = 0; c < ch; c++) d = Math.max(d, Math.abs(p.data[(y * p.width + x) * p.bpp + c] - q.data[(y * q.width + x) * q.bpp + c]));
      sum += d;
      if (d > tolerance) { n++; if (d > max) max = d; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
  }
  return { pixels: p.width * p.height, different: n, share: n / (p.width * p.height), mean: sum / (p.width * p.height), max, box: n ? [x0, y0, x1, y1] : null };
}
module.exports = { decode, decodeBuffer, diff };
if (require.main === module) {
  const [a, b, tol] = process.argv.slice(2);
  console.log(JSON.stringify(diff(decode(a), decode(b), Number(tol || 0))));
}
