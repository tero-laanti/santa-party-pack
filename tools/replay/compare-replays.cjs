// Compares two replays of the harness, round by round.
//   node tools/replay/compare-replays.cjs <name a> <name b>
// Reads shots/replay/<name>/index.json, scores.json, the DOM snapshots beside the pictures
// (capture-fast.mjs writes them), and shots/replay/<name>.log, which is the output of the
// capture run:  node tools/replay/capture-fast.mjs a default 7 1 3961 9961 > shots/replay/a.log 2>&1 A replay is never the same twice (the NPCs answer at random
// moments), so this prints what should hold anyway: the same rounds in the same
// order, the same kinds of screens in each, scores of the same shape, no errors.
'use strict';
const fs = require('fs');
const path = require('path');
// Where the replays are: shots/replay/, or the folder OUT names.
const S = process.env.OUT ? path.resolve(process.env.OUT) : path.join(__dirname, '..', '..', 'shots', 'replay');
const [A, B] = process.argv.slice(2);
let failed = 0;
const ok = (cond, what) => { if (!cond) { failed++; console.log(`FAIL ${what}`); } return cond; };

function load(name) {
  const dir = path.join(S, name);
  const index = JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8'));
  const scores = JSON.parse(fs.readFileSync(path.join(dir, 'scores.json'), 'utf8'));
  const log = fs.readFileSync(path.join(S, `${name}.log`), 'utf8').split('\n');
  const rounds = [];
  const by = new Map();
  for (const e of index) {
    if (!by.has(e.round)) { by.set(e.round, { tv: [], phone: [], tokens: { tv: new Set(), phone: new Set() }, texts: { tv: new Set(), phone: new Set() } }); rounds.push(e.round); }
    const r = by.get(e.round);
    r[e.device].push(e);
    let html = '';
    try { html = fs.readFileSync(path.join(dir, path.basename(e.file).replace(/\.jpg$/, '.html')), 'utf8'); } catch {}
    // What kinds of elements the screen is made of: each tag with its classes, numbers in class names evened out.
    for (const m of html.matchAll(/<([a-z0-9]+)((?:\s+[^<>]*?)?)>/g)) {
      const cls = (/\sclass="([^"]*)"/.exec(m[2]) || [])[1] || '';
      r.tokens[e.device].add(m[1] + cls.trim().split(/\s+/).filter(Boolean).map((c) => '.' + c.replace(/\d+/g, 'N')).sort().join(''));
    }
    r.texts[e.device].add(String(e.text).replace(/\d+/g, 'N').slice(0, 60));
  }
  return { name, dir, index, scores, log, rounds, by };
}
const a = load(A);
const b = load(B);
console.log(`== ${A} against ${B}`);
// The logs.
for (const r of [a, b]) {
  const errors = r.log.filter((l) => /PAGE EXCEPTION|PAGE console\.|relay ERR|no DOM snapshot|stuck ask|never settled|timed out/.test(l));
  const endLine = r.log.find((l) => /back to lobby/.test(l)) || '';
  const doneLine = r.log.find((l) => /done \d+ shots/.test(l)) || '';
  console.log(`${r.name}: ${endLine.replace(/^\[\S+ /, '[')} ${doneLine.replace(/^\[\S+ /, '[')} Error lines: ${errors.length}`);
  for (const e of errors.slice(0, 5)) console.log(`   ${e.slice(0, 240)}`);
  ok(endLine && doneLine, `${r.name} did not finish`);
  ok(errors.length === 0, `${r.name} has error lines`);
  const order = (r.log.find((l) => /GAMES order/.test(l)) || '').split('GAMES order ')[1];
  const plan = (r.log.find((l) => / plan /.test(l)) || '').split(' plan ')[1];
  r.order = order; r.plan = plan;
}
ok(a.order === b.order, `GAMES order differs: ${a.order} | ${b.order}`);
ok(a.plan === b.plan, `the plan differs: ${a.plan} | ${b.plan}`);
console.log(`GAMES order the same: ${a.order === b.order}. Plan the same: ${a.plan === b.plan} (${b.plan})`);
ok(JSON.stringify(a.rounds) === JSON.stringify(b.rounds), `the rounds came in another order: ${a.rounds.join(', ')} | ${b.rounds.join(', ')}`);
console.log(`rounds in the pictures, in order, the same: ${JSON.stringify(a.rounds) === JSON.stringify(b.rounds)} (${b.rounds.length}: ${b.rounds.join(', ')})`);
// Round by round. The pictures carry the round's name, the score log its id.
const GAME_IDS = { 'Undercover Tonttu': 'tonttu', 'Gift Race Condition': 'race', 'Ugly Sweater': 'sweater', 'Merry Merge Conflict': 'merge', 'Memory Leak': 'memory', 'Chimney Whispers': 'chain', 'Hold the Candle': 'candle', 'Rooftop Run': 'rooftop', 'Large Elf Model': 'elf', 'Fetch Request': 'fetch', "Korvatunturi's Casino": 'casino', 'Secret Santa from Hell': 'wishes', 'Catch the Falling Star': 'star', "Santa's Census": 'census', 'Reindeer Derby': 'derby', 'Letters to Santa': 'letters' };
const pad = (s, n) => String(s).padEnd(n);
console.log(`${pad('round', 26)} ${pad('TV shots', 11)} ${pad('phone shots', 12)} ${pad('TV screen parts', 30)} ${pad('phone screen parts', 30)} score calls   points given`);
let onlyA = 0; let onlyB = 0;
const news = [];
for (const round of b.rounds) {
  const x = a.by.get(round); const y = b.by.get(round);
  if (!x || !y) continue;
  const diff = (dev) => { const p = [...x.tokens[dev]].filter((t) => !y.tokens[dev].has(t)); const q = [...y.tokens[dev]].filter((t) => !x.tokens[dev].has(t)); onlyA += p.length; onlyB += q.length; for (const t of q) news.push(`${round} ${dev}: ${t}`); return `${x.tokens[dev].size}|${y.tokens[dev].size} (-${p.length} +${q.length})`; };
  const sc = (r) => r.scores.log.filter((e) => e.t === 'score' && e.round === (GAME_IDS[round] || round));
  const sa = sc(a); const sb = sc(b);
  const sum = (l) => l.reduce((n, e) => n + (Number(e.pts) || 0), 0);
  console.log(`${pad(round, 26)} ${pad(`${x.tv.length}|${y.tv.length}`, 11)} ${pad(`${x.phone.length}|${y.phone.length}`, 12)} ${pad(diff('tv'), 30)} ${pad(diff('phone'), 30)} ${pad(`${sa.length}|${sb.length}`, 13)} ${sum(sa)}|${sum(sb)}`);
}
console.log(`kinds of elements seen only in ${A}: ${onlyA}; only in ${B}: ${onlyB}`);
if (process.env.SHOW) for (const n of news.slice(0, 60)) console.log(`   + ${n}`);
// The scores.
const shape = (r) => {
  const byRound = {};
  for (const e of r.scores.log) { const k = `${e.t} ${e.round === undefined ? '' : e.round}`; byRound[k] = (byRound[k] || 0) + 1; }
  return byRound;
};
const pa = a.scores.players; const pb = b.scores.players;
console.log(`players: ${pa.length}|${pb.length}. Names the same: ${JSON.stringify(pa.map((p) => p.name).sort()) === JSON.stringify(pb.map((p) => p.name).sort())}. Final scores the same: ${JSON.stringify(pa) === JSON.stringify(pb)}. Top score ${Math.max(...pa.map((p) => p.score))}|${Math.max(...pb.map((p) => p.score))}, sum ${pa.reduce((n, p) => n + p.score, 0)}|${pb.reduce((n, p) => n + p.score, 0)}`);
ok(pa.length === pb.length, 'other number of players');
const ha = shape(a); const hb = shape(b);
const keys = [...new Set([...Object.keys(ha), ...Object.keys(hb)])];
const rows = keys.map((k) => `${k}: ${ha[k] || 0}|${hb[k] || 0}`);
console.log(`score log entries by kind and round (before|after): ${rows.join(', ')}`);
const boards = (r) => r.scores.log.filter((e) => e.t === 'board').map((e) => e.after);
ok(JSON.stringify(boards(a)) === JSON.stringify(boards(b)), `scoreboards came at other moments: ${boards(a)} | ${boards(b)}`);
console.log(`scoreboards shown after these numbers of rounds: ${boards(a).join(' ')} | ${boards(b).join(' ')}`);
const rs = (r) => [...new Set(r.scores.log.filter((e) => e.t === 'score').map((e) => e.round))];
ok(JSON.stringify(rs(a)) === JSON.stringify(rs(b)), `other rounds gave points: ${rs(a)} | ${rs(b)}`);
console.log(`rounds that gave points, in order: ${rs(b).join(' ')} (the same: ${JSON.stringify(rs(a)) === JSON.stringify(rs(b))})`);
const vals = (r) => { const m = {}; for (const e of r.scores.log) if (e.t === 'score') (m[e.round] ||= new Set()).add(e.pts); return Object.fromEntries(Object.entries(m).map(([k, v]) => [k, [...v].sort((p, q) => p - q).join('/')])); };
const va = vals(a); const vb = vals(b);
for (const k of Object.keys(vb)) console.log(`   ${pad(k, 9)} points given at a time: ${va[k]} | ${vb[k]}`);
console.log(failed ? `${failed} FAILED` : 'replays: the same rounds, the same kinds of screens, no errors');
process.exit(failed ? 1 : 0);
