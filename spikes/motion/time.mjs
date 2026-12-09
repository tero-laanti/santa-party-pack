/* Times the two moves of spike S4 in headless Chrome, at normal speed and with the CPU slowed 4 times.

   node spikes/motion/time.mjs            both speeds
   node spikes/motion/time.mjs --speed=4  only the slowed runs

   For the scoreboard beat it gives the length of the whole beat and of each part, against the plan's 8 s,
   and the longest gap between two frames. For a scene dropping in it gives how long the table was bare
   while the pieces were cut, how long the drop took, and the longest gap between two frames.
   The numbers go to motion/results/numbers.json and a table is printed.
   Uses server port 4103 and debug port 9943. */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { serve, launch, sleep, SPIKES } from '../tools/chrome.mjs';

const RUNS = [
  { move: 'beat', mode: '12', timing: 'plan', count: 'yes' },
  { move: 'beat', mode: '24', timing: 'plan', count: 'yes' },
  { move: 'beat', mode: '0', timing: 'plan', count: 'yes' },
  { move: 'beat', mode: 'mix', timing: 'plan', count: 'yes' },
  { move: 'beat', mode: '12', timing: 'cords', count: 'yes' },
  { move: 'beat', mode: '12', timing: 'plan', count: 'no' },
  { move: 'beat', mode: '12', timing: 'cords', count: 'no' },
  ...['scoreboard', 'answering', 'lobby'].flatMap((scene) => ['12', '24', '0'].map((mode) => ({ move: 'drop', mode, scene }))),
];
const speeds = (process.argv.find((a) => a.startsWith('--speed=')) || '--speed=1,4').slice(8).split(',').map(Number);
const OUT = path.join(SPIKES, 'motion', 'results');
fs.mkdirSync(OUT, { recursive: true });
const file = path.join(OUT, 'numbers.json');
const all = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : { runs: {} };
const poses = { 12: '12 poses', 24: '24 poses', 0: 'smooth', mix: '12, slides smooth' };
const s1 = (ms) => (ms / 1000).toFixed(2);

const server = await serve(4103);
const chrome = await launch({ debugPort: 9943, name: 'motion' });
let code = 0;
try {
  const ver = await chrome.cdp('Browser.getVersion');
  all.machine = { cpu: os.cpus()[0].model, chrome: ver.product, when: new Date().toISOString().slice(0, 16) };
  for (const speed of speeds) {
    const p = await chrome.open('http://127.0.0.1:4103/motion/index.html?auto=0', { width: 1920, height: 1080, scale: 1, throttle: speed });
    await p.until('window.Spike && Spike.ready', 90000);
    await sleep(400);
    await p.ev(`Spike.play(${JSON.stringify({ move: 'drop', mode: '12', scene: 'scoreboard' })}).then(() => 0)`);   // a first showing, so every run below is a warm one
    for (const run of RUNS) {
      const r = JSON.parse(await p.ev(`Spike.play(${JSON.stringify(run)}).then(JSON.stringify)`));
      const key = run.move === 'beat'
        ? `beat | ${poses[run.mode]} | stickers ${run.timing === 'plan' ? 'one after another' : 'both cords at once'}${run.count === 'no' ? ' | no count-up' : ''} | ${speed}x`
        : `drop | ${run.scene} | ${poses[run.mode]} | ${speed}x`;
      all.runs[key] = { ...r, speed };
      if (run.move === 'beat') {
        const ph = r.phases;
        console.log(`${key.padEnd(74)} whole ${s1(r.ms)} s (plan 8)  held ${s1(ph['old order held'])}  stickers ${s1(ph['stickers land'])}  count ${s1(ph['totals count up'])}  slide ${s1(ph['tags slide'])}  held ${s1(ph['board held'])}  longest frame ${r.frames.max} ms`);
      } else console.log(`${key.padEnd(74)} bare table ${String(r.bareMs).padStart(4)} ms (cut ${r.cutMs})  drop ${s1(r.dropMs)} s for ${r.pieces} pieces  longest frame ${r.frames.max} ms`);
      await sleep(200);
    }
    if (p.problems.length) { console.log('PROBLEMS:\n' + p.problems.join('\n')); code = 1; }
    await p.close();
    fs.writeFileSync(file, JSON.stringify(all, null, 1) + '\n');
  }
} catch (e) { console.error(String(e.stack || e)); code = 1; } finally { chrome.close(); server.kill(); }
process.exit(code);
