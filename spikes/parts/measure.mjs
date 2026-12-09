/* Measures the S2 scenes in headless Chrome, at normal speed and with the CPU slowed 4 times.

   node spikes/parts/measure.mjs                 every case, both speeds
   node spikes/parts/measure.mjs phone           only cases whose name has "phone" in it
   node spikes/parts/measure.mjs --speed=4       only the slowed runs
   node spikes/parts/measure.mjs --shots         also save pictures of each case to parts/results/

   For each case a fresh page is opened and asked for:
     first    show to fully painted, the first time (fonts and sheets are loaded before the clock starts).
              "Painted" is the frame that first has every piece on the glass, as Chrome reports it.
              cut is the part of that in which the script was busy
     again    the same, five more times from an empty table: the middle one and the slowest
     drop     the longest gap between two frames while the whole scene drops in piece by piece
     moves    the longest gap while the scene makes its own moves (the scoreboard beat, answers arriving, taps)
     canvas   how many canvases the screen holds and how many megapixels they add up to
     heap     script memory after a garbage collection
   The numbers go to parts/results/numbers.json and a table is printed.
   Uses server port 4105 and debug port 9945. */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { serve, launch, sleep, SPIKES } from '../tools/chrome.mjs';

const TV = { width: 1920, height: 1080, scale: 1 };
const CASES = [
  { name: 'tv scoreboard, 16 players', page: 'parts/scoreboard.html', view: TV },
  { name: 'tv answering, 16 name tags', page: 'parts/answering.html', view: TV },
  { name: 'tv answering, 16 tokens', page: 'parts/answering.html', query: 'who=tokens', view: TV },
  { name: 'tv lobby, 16 players', page: 'parts/lobby.html', view: TV },
  { name: 'phone census 390x844 at 3x', page: 'parts/phone-census.html', view: { width: 390, height: 844, scale: 3, mobile: true } },
  { name: 'phone census 360x640 at 3x', page: 'parts/phone-census.html', view: { width: 360, height: 640, scale: 3, mobile: true } },
  { name: 'phone census 390x844, canvases at 3x', page: 'parts/phone-census.html', query: 'dpr=3', view: { width: 390, height: 844, scale: 3, mobile: true } },
  { name: 'phone census 390x844, shipped fonts', page: 'parts/phone-census.html', query: 'fallback', view: { width: 390, height: 844, scale: 3, mobile: true } },
  { name: 'tv scoreboard, shipped fonts', page: 'parts/scoreboard.html', query: 'fallback', view: TV },
];
const args = process.argv.slice(2);
const only = args.filter((a) => !a.startsWith('--'));
const speeds = (args.find((a) => a.startsWith('--speed=')) || '--speed=1,4').slice(8).split(',').map(Number);
const shots = args.includes('--shots');
const OUT = path.join(SPIKES, 'parts', 'results');
fs.mkdirSync(OUT, { recursive: true });
const file = path.join(OUT, 'numbers.json');
const all = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : { runs: {} };
const r1 = (n) => Math.round(n * 10) / 10, r0 = (n) => Math.round(n);
const mid = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
const slug = (s) => s.replace(/[^a-z0-9]+/gi, '-').toLowerCase();

const server = await serve(4105);
const chrome = await launch({ debugPort: 9945, name: 'measure' });
let code = 0;
try {
  const ver = await chrome.cdp('Browser.getVersion');
  all.machine = { cpu: os.cpus()[0].model, chrome: ver.product, when: new Date().toISOString().slice(0, 16) };
  for (const c of CASES) {
    if (only.length && !only.some((o) => c.name.includes(o))) continue;
    for (const speed of speeds) {
      const url = `http://127.0.0.1:4105/${c.page}?auto=0${c.query ? '&' + c.query : ''}`;
      const p = await chrome.open(url, { ...c.view, throttle: speed });
      await p.until('window.Spike && Spike.ready', 90000);
      await sleep(400);
      const again = [];
      for (let i = 0; i < 5; i++) { again.push(JSON.parse(await p.ev('Spike.again().then(JSON.stringify)'))); await sleep(250); }
      const poses = JSON.parse(await p.ev('Spike.move().then(JSON.stringify)'));
      await sleep(250);
      const smooth = JSON.parse(await p.ev('(Motion.mode = 0, Spike.move()).then((r) => { Motion.mode = 12; return JSON.stringify(r); })'));
      await sleep(250);
      const n = JSON.parse(await p.ev('JSON.stringify(Spike.numbers)'));
      const heap = await p.heap();
      const row = {
        view: n.view, canvasScale: n.env.scale, fonts: n.fonts, speed,
        loadMs: r0(n.start), firstMs: r0(n.first.glass ?? n.first.shown), firstCutMs: r0(n.first.cut), pieces: n.first.pieces,
        againMs: r0(mid(again.map((a) => a.glass ?? a.shown))), againWorstMs: r0(Math.max(...again.map((a) => a.glass ?? a.shown))), againCutMs: r0(mid(again.map((a) => a.cut))),
        dropPieces: poses.dropPieces, dropMs: poses.dropMs,
        longest: { drop12: poses.drop.max, moves12: poses.own.max, dropSmooth: smooth.drop.max, movesSmooth: smooth.own.max },
        over50: { drop12: poses.drop.over50, moves12: poses.own.over50, dropSmooth: smooth.drop.over50, movesSmooth: smooth.own.over50 },
        movesMs: poses.ownMs, did: poses.did,
        canvases: n.canvas.canvases, megapixels: n.canvas.megapixels, canvasMB: n.canvas.megabytes, sheets: n.canvas.sheets, sheetMB: n.canvas.sheetMB,
        heapMB: r1(heap.usedMB), nodes: heap.nodes, misfits: n.first.misfits, failed: n.env.failed, problems: p.problems.slice(),
      };
      all.runs[`${c.name} | ${speed}x`] = row;
      console.log(`${c.name.padEnd(40)} ${speed}x  first ${String(row.firstMs).padStart(4)} (cut ${String(row.firstCutMs).padStart(3)})  again ${String(row.againMs).padStart(4)} (cut ${String(row.againCutMs).padStart(3)}, worst ${String(row.againWorstMs).padStart(4)})  frames: drop ${String(row.longest.drop12).padStart(5)} moves ${String(row.longest.moves12).padStart(5)} | smooth ${String(row.longest.dropSmooth).padStart(5)} ${String(row.longest.movesSmooth).padStart(5)}  ${row.canvases} canvases ${row.megapixels} MP  heap ${row.heapMB} MB${row.problems.length ? '  PROBLEMS ' + row.problems.join(' / ') : ''}${row.misfits.length ? '  MISFITS ' + row.misfits.join(' / ') : ''}`);
      if (shots && speed === 1) {
        await p.ev('Spike.again().then(() => 0)');
        await sleep(300);
        await p.shot(path.join(OUT, `${slug(c.name)}.jpg`));
      }
      await p.close();
      fs.writeFileSync(file, JSON.stringify(all, null, 1) + '\n');
    }
  }
} catch (e) { console.error(String(e.stack || e)); code = 1; } finally { chrome.close(); server.kill(); }
process.exit(code);
