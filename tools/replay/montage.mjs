// Puts screens of two replays side by side, to look at them by eye.
//   node tools/replay/montage.mjs <name a> <name b> <tv|phone> <out prefix> [debug port]
// The two replays are folders of capture-fast.mjs in shots/replay/ (or in the folder OUT names).
// A replay is never the same twice, so screens are matched by what they are made
// of: within a round, the first screen of each kind (the set of tags and classes
// in its DOM snapshot) in replay a goes next to the first screen of that kind in
// replay b. Writes <out prefix>-NN.jpg and prints what could not be matched.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { start, until } from './cdp.mjs';

const S = process.env.OUT ? path.resolve(process.env.OUT) : path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'shots', 'replay');
const [A, B, device, prefix, portArg] = process.argv.slice(2);
const tv = device === 'tv';

function load(name) {
  const dir = path.join(S, name);
  const index = JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8'));
  return index.filter((e) => e.device === device).map((e) => {
    const file = path.join(dir, path.basename(e.file));
    let html = '';
    try { html = fs.readFileSync(file.replace(/\.jpg$/, '.html'), 'utf8'); } catch {}
    const sig = new Set();
    for (const m of html.matchAll(/<([a-z0-9]+)((?:\s+[^<>]*?)?)>/g)) {
      const cls = (/\sclass="([^"]*)"/.exec(m[2]) || [])[1] || '';
      sig.add(m[1] + cls.trim().split(/\s+/).filter(Boolean).map((c) => '.' + c.replace(/\d+/g, 'N')).sort().join(''));
    }
    return { round: e.round, file, sig: [...sig].sort().join(' ') };
  });
}
const a = load(A);
const b = load(B);
const pairs = [];
let onlyA = 0; let onlyB = 0;
// ROUNDS: a regular expression that picks rounds by name. PER: pairs in one picture.
const pick = process.env.ROUNDS ? new RegExp(process.env.ROUNDS) : null;
const rounds = [...new Set(a.map((e) => e.round))].filter((r) => !pick || pick.test(r));
for (const round of rounds) {
  const seen = new Set();
  const inB = b.filter((e) => e.round === round);
  for (const e of a.filter((x) => x.round === round)) {
    if (seen.has(e.sig)) continue;
    seen.add(e.sig);
    const other = inB.find((x) => x.sig === e.sig);
    if (other) pairs.push({ round, a: e.file, b: other.file }); else onlyA++;
  }
  onlyB += new Set(inB.map((x) => x.sig).filter((s) => !seen.has(s))).size;
}
console.log(`${device}: ${a.length} screens in ${A}, ${b.length} in ${B}. Kinds of screen matched within their round: ${pairs.length}. Kinds only in ${A}: ${onlyA}; only in ${B}: ${onlyB}`);

const per = Number(process.env.PER) || (tv ? 4 : 6);
const w = tv ? 800 : 300;
const h = tv ? 450 : 650;
const cols = tv ? 1 : 3;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const browser = await start({ trees: [], debugPort: Number(portArg) || 9969, name: 'montage' });
try {
  let n = 0;
  for (let i = 0; i < pairs.length; i += per) {
    const chunk = pairs.slice(i, i + per);
    const cells = chunk.map((p) => `<div class="pair"><div class="label">${esc(p.round)}: ${esc(path.basename(p.a))} | ${esc(path.basename(p.b))}</div><img src="file://${encodeURI(p.a)}"><img src="file://${encodeURI(p.b)}"></div>`).join('');
    const page = `<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#222;color:#fff;font:14px/20px sans-serif;display:grid;grid-template-columns:repeat(${cols},max-content);gap:4px}.pair{width:${2 * w + 2}px}.label{height:20px;overflow:hidden;white-space:nowrap}img{width:${w}px;height:${h}px;object-fit:contain;background:#000;margin-right:1px;vertical-align:top}</style>${cells}`;
    const file = `${prefix}-${String(++n).padStart(2, '0')}.html`;
    fs.writeFileSync(file, page);
    const rows = Math.ceil(chunk.length / cols);
    const p = await browser.open(`file://${encodeURI(file)}`, { width: cols * (2 * w + 6), height: rows * (h + 24) });
    await until(p, '[...document.images].every((im) => im.complete)', 20000);
    await p.shot(file.replace(/\.html$/, '.jpg'));
    await p.close();
    fs.unlinkSync(file);
  }
  console.log(`${n} pictures written to ${prefix}-NN.jpg`);
} finally {
  await browser.stop();
}
