#!/usr/bin/env node
// Tonttu shots: a picture of every board of public/tonttus.html, for the owner to look at,
// and the checks that go with them. No dependencies: Node 22 or newer and Google Chrome.
//
//   node tools/tonttu-shots.mjs                 every board
//   node tools/tonttu-shots.mjs looks chain     only these
//   node tools/tonttu-shots.mjs --keep          leave the server and Chrome running (for a look by hand)
//
// The pictures go to shots/tonttu/ (it keeps itself out of git, as tools/shots.mjs does):
//   sheet-21-looks.png      the 21 looks, one row a question: the contact sheet
//   clashes.png             where two parts meet
//   hoodie.png              the hood and the belt on a hoodie, with every hat and each answer to 4 and 6
//   hoodie-sofa-720.png     the same, 720 wide: what the sofa sees
//   chain-1920.png          sixteen random tonttus in the lobby, at 1920 by 1080
//   chain-sofa-720.png      the same, 720 wide: what the sofa sees
//   faces.png               tokens and name tags of the same sixteen
//   faces-zoom.png          the tokens at twice the size, to see what a small face shows
//   twins.png               two players who answered the same: the hash collision
//   all-2187.png            every tonttu there is, with the check of each (and of every tonttu still being answered)
//   phones.png              the phone after 0, 3 and 7 answers, side by side
//   phone-390-<n>.png       the phone at 390 by 844, 3x, after n answers
//   phone-360-<n>.png       the same at 360 by 640, 3x
// It fails when a page throws or writes an error, when the check of the 2187 finds a problem,
// when a hat covers the initials of a token, or when a board never gets ready.
//
// Ports: the server on 4120, Chrome on 9971 (TONTTU_PORT, TONTTU_DEBUG). Chrome is muted and has its own
// profile, in TONTTU_SCRATCH or the system's temporary folder.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), REPO = path.resolve(HERE, '..');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const SCRATCH = process.env.TONTTU_SCRATCH || path.join(os.tmpdir(), 'tonttu-shots');   // Chrome's own profile goes here
const PORT = Number(process.env.TONTTU_PORT || 4120), DEBUG = Number(process.env.TONTTU_DEBUG || 9971);
const OUT = path.join(REPO, 'shots', 'tonttu');
fs.mkdirSync(OUT, { recursive: true });
if (!fs.existsSync(path.join(OUT, '.gitignore'))) fs.writeFileSync(path.join(OUT, '.gitignore'), '*\n');
const args = process.argv.slice(2), keep = args.includes('--keep'), only = args.filter((a) => !a.startsWith('--'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
if (PORT === 3030 || DEBUG === 3030) throw new Error('3030 is not for scripts');

// [file, board, options]
const SHOTS = [
  ['sheet-21-looks.png', 'looks', { tall: true }],
  ['clashes.png', 'clashes', { tall: true }],
  ['hoodie.png', 'hoodie', { tall: true, sofa: 'hoodie-sofa-720.png' }],
  ['chain-1920.png', 'chain', { sofa: 'chain-sofa-720.png' }],
  ['faces.png', 'faces', { zoom: 'faces-zoom.png' }],
  ['twins.png', 'twins', {}],
  ['all-2187.png', 'all', { tall: true, wait: 240000 }],
  ['phones.png', 'phones', { frames: true }],
  ...[0, 3, 7].flatMap((s) => [[`phone-390-${s}.png`, 'phone', { q: `&step=${s}`, phone: [390, 844] }], [`phone-360-${s}.png`, 'phone', { q: `&step=${s}`, phone: [360, 640] }]]),
];

async function serve() {
  const child = spawn(process.execPath, ['-r', path.join(HERE, 'replay', 'bind-loopback.cjs'), path.join(REPO, 'server', 'server.js')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
  for (let i = 0; i < 80; i++) {
    try { const r = await fetch(`http://127.0.0.1:${PORT}/tonttus.html`); if (r.ok) return child; } catch { /* not up yet */ }
    await sleep(100);
  }
  child.kill();
  throw new Error(`the server did not start on port ${PORT}`);
}

async function chrome() {
  const profile = path.join(SCRATCH, 'profiles', `shots-${DEBUG}-${process.pid}`);
  fs.rmSync(profile, { recursive: true, force: true }); fs.mkdirSync(profile, { recursive: true });
  const proc = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${DEBUG}`, `--user-data-dir=${profile}`, '--mute-audio', '--no-first-run', '--no-default-browser-check',
    '--hide-scrollbars', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', 'about:blank'], { stdio: 'ignore' });
  const close = () => { try { proc.kill('SIGKILL'); } catch { /* gone */ } try { fs.rmSync(profile, { recursive: true, force: true }); } catch { /* locked */ } };
  let ver = null;
  for (let i = 0; i < 100 && !ver; i++) { try { ver = await (await fetch(`http://127.0.0.1:${DEBUG}/json/version`)).json(); } catch { await sleep(150); } }
  if (!ver) { close(); throw new Error(`Chrome did not answer on port ${DEBUG}`); }
  const ws = new WebSocket(ver.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let seq = 0;
  const calls = new Map(), listeners = new Set();
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && calls.has(m.id)) { const c = calls.get(m.id); calls.delete(m.id); if (m.error) c.reject(new Error(`${c.method}: ${m.error.message}`)); else c.resolve(m.result); }
    else if (m.method) for (const f of listeners) f(m);
  };
  const cdp = (method, params = {}, sessionId) => new Promise((resolve, reject) => { const id = ++seq; calls.set(id, { resolve, reject, method }); ws.send(JSON.stringify({ id, method, params, sessionId })); });
  async function open(url, o) {
    const { targetId } = await cdp('Target.createTarget', { url: 'about:blank', newWindow: true });
    const { sessionId } = await cdp('Target.attachToTarget', { targetId, flatten: true });
    const send = (method, params = {}) => cdp(method, params, sessionId);
    const problems = [];
    listeners.add((m) => {
      if (m.sessionId !== sessionId) return;
      if (m.method === 'Runtime.exceptionThrown') problems.push(`exception: ${m.params.exceptionDetails.text} ${m.params.exceptionDetails.exception ? m.params.exceptionDetails.exception.description : ''}`);
      if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') problems.push(`console.error: ${m.params.args.map((a) => a.value ?? a.description).join(' ')}`);
      if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') problems.push(`log: ${m.params.entry.text} ${m.params.entry.url || ''}`);
    });
    await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: o.width, height: o.height, deviceScaleFactor: o.scale || 1, mobile: !!o.mobile });
    if (o.mobile) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await send('Page.navigate', { url });
    const ev = async (expression) => {
      const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      if (r.exceptionDetails) throw new Error(`${r.exceptionDetails.text} ${r.exceptionDetails.exception ? r.exceptionDetails.exception.description : ''}`);
      return r.result.value;
    };
    const until = async (expression, ms = 60000) => {
      const end = Date.now() + ms;
      while (Date.now() < end) { try { if (await ev(expression)) return; } catch { /* not yet */ } await sleep(150); }
      throw new Error(`timed out waiting for ${expression}\n${problems.join('\n')}`);
    };
    const shot = async (file, clip) => {
      const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false, ...(clip ? { clip } : {}) });
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, Buffer.from(r.data, 'base64'));
    };
    return { send, ev, until, shot, problems, close: () => cdp('Target.closeTarget', { targetId }).catch(() => {}) };
  }
  return { open, close };
}

const server = await serve();
const browser = await chrome();
const failures = [], facts = {};
const done = () => { if (!keep) { browser.close(); server.kill(); } };
process.on('exit', done);
try {
  for (const [file, board, o] of SHOTS) {
    if (only.length && !only.includes(board) && !only.includes(file.replace(/\.png$/, ''))) continue;
    const url = `http://127.0.0.1:${PORT}/tonttus.html?board=${board}${o.q || ''}`;
    const [w, h] = o.phone || [1920, 1080];
    const page = await browser.open(url, { width: w, height: h, scale: o.phone ? 3 : 1, mobile: !!o.phone });
    await page.until(`document.documentElement.dataset.ready === '1'`, o.wait || 60000);
    if (o.frames) await page.until(`[...document.querySelectorAll('iframe')].every((f) => f.contentDocument && f.contentDocument.documentElement.dataset.ready === '1')`, 60000);
    await page.ev('new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))');
    await sleep(300);
    const info = await page.ev('JSON.stringify(window.BOARD || null)').then((s) => JSON.parse(s));
    let H = 1080;
    if (o.tall) {
      H = await page.ev('Math.ceil(document.getElementById("table").getBoundingClientRect().height)');
      await page.send('Emulation.setDeviceMetricsOverride', { width: 1920, height: H, deviceScaleFactor: 1, mobile: false });
      await page.ev('new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))');
      await sleep(400);
    }
    await page.shot(path.join(OUT, file));
    if (o.sofa) await page.shot(path.join(OUT, o.sofa), { x: 0, y: 0, width: 1920, height: H, scale: 0.375 });
    if (o.zoom) await page.shot(path.join(OUT, o.zoom), { x: 60, y: 160, width: 1260, height: 420, scale: 2 });
    if (info) {
      facts[file] = { misfits: info.misfits, failed: info.failed, faces: info.faces, all: info.all ? { checked: info.all.checked, painted: info.all.painted, problems: info.all.problems.length, kinds: info.all.kinds, first: info.all.problems.slice(0, 40), ms: info.all.ms } : undefined };
      if (info.all) for (const [k, n] of Object.entries(info.all.kinds || {})) console.log(`  ${n} x ${k}`);
      if (info.misfits && info.misfits.length) failures.push(`${file}: ${info.misfits.join('; ')}`);
      if (info.faces && info.faces.length) failures.push(`${file}: ${info.faces.join('; ')}`);
      if (info.all && info.all.problems.length) failures.push(`${file}: ${info.all.problems.length} of them have a problem, the first: ${info.all.problems.slice(0, 5).join(' | ')}`);
      if (info.all && info.all.painted !== 2187) failures.push(`${file}: only ${info.all.painted} of 2187 were cut`);
    }
    for (const p of page.problems) failures.push(`${file}: ${p}`);
    console.log(`${file}${info && info.all ? `  (${info.all.checked} checked with the ones still being answered, ${info.all.painted} cut, ${info.all.problems.length} with a problem, ${info.all.ms} ms)` : ''}`);
    await page.close();
  }
} catch (e) {
  failures.push(String(e && e.stack || e));
}
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'checks.json'), JSON.stringify({ failures, facts }, null, 2) + '\n');
if (failures.length) { console.error(`\n${failures.length} problem(s):\n${failures.join('\n')}`); process.exitCode = 1; }
else console.log(`\nAll boards are in ${path.relative(REPO, OUT)}/, and every check passed.`);
if (keep) console.log(`Still running: http://127.0.0.1:${PORT}/tonttus.html (Chrome debug port ${DEBUG}). Stop with Ctrl-C.`);
else done();
