// How far two replays agree exactly: the score log, the texts of the screens, and the DOM snapshots.
//   node tools/replay/exact.cjs <name a> <name b>   (two replays of capture-fast.mjs, in shots/replay/)
'use strict';
const fs = require('fs');
const path = require('path');
// Where the replays are: shots/replay/, or the folder OUT names.
const S = process.env.OUT ? path.resolve(process.env.OUT) : path.join(__dirname, '..', '..', 'shots', 'replay');
const [A, B] = process.argv.slice(2);
const norm = (s) => String(s).replace(/:(39|99)\d\d\b/g, ':PORT').replace(/\b\d+(\.\d+)? ?s\b/g, 'N s').replace(/style="[^"]*"/g, 'style').replace(/\s+/g, ' ');
function load(name) {
  const dir = path.join(S, name);
  const index = JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8'));
  const scores = JSON.parse(fs.readFileSync(path.join(dir, 'scores.json'), 'utf8'));
  const shots = index.map((e) => {
    let html = '';
    try { html = fs.readFileSync(path.join(dir, path.basename(e.file).replace(/\.jpg$/, '.html')), 'utf8'); } catch {}
    return { key: `${e.device}|${e.round}`, text: norm(e.text), html: norm(html) };
  });
  return { scores, shots };
}
const a = load(A); const b = load(B);
const sameScores = JSON.stringify(a.scores) === JSON.stringify(b.scores);
// Screens in order, per device, since the two devices are photographed at their own pace.
let out = [];
for (const dev of ['tv', 'phone']) {
  const x = a.shots.filter((s) => s.key.startsWith(dev)); const y = b.shots.filter((s) => s.key.startsWith(dev));
  const setY = new Map(); for (const s of y) setY.set(s.html, (setY.get(s.html) || 0) + 1);
  let inBoth = 0; for (const s of x) { if (setY.get(s.html) > 0) { inBoth++; setY.set(s.html, setY.get(s.html) - 1); } }
  const tx = new Set(x.map((s) => s.key + s.text)); const ty = new Set(y.map((s) => s.key + s.text));
  const onlyX = [...tx].filter((t) => !ty.has(t)).length; const onlyY = [...ty].filter((t) => !tx.has(t)).length;
  out.push(`${dev}: ${x.length}|${y.length} screens, ${inBoth} with the very same DOM in both; texts only in one: ${onlyX}|${onlyY}`);
}
console.log(`${A} | ${B}: score log and final scores identical: ${sameScores} (${a.scores.log.length}|${b.scores.log.length} entries). ${out.join('. ')}`);
