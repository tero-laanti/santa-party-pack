/* Drives headless Chrome over its debugging port, with nothing but Node 22.
   Shared by the spike scripts: make-tiles.mjs, parts/measure.mjs, tv/shoot.mjs.

   Each run gets its own Chrome profile under the scratch folder, a debug port
   in 9941 to 9949 and a server port in 4101 to 4109. Port 4100 is left for the
   owner's own `node spikes/serve.js`, and 3030 is never used. */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const SPIKES = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const SCRATCH = process.env.SPIKE_SCRATCH || '/private/tmp/claude-501/s/901040474590/scratchpad/agents/spikes';
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* Starts spikes/serve.js on the given port and waits until it answers. */
export async function serve(port) {
  if (port === 3030 || port === 4100) throw new Error('ports 3030 and 4100 are not for scripts');
  const child = spawn(process.execPath, [path.join(SPIKES, 'serve.js')], { env: { ...process.env, PORT: String(port) }, stdio: 'ignore' });
  for (let i = 0; i < 60; i++) {
    try { const r = await fetch(`http://127.0.0.1:${port}/serve.js`, { method: 'HEAD' }); if (r.ok) return child; } catch { /* not up yet */ }
    await sleep(100);
  }
  child.kill();
  throw new Error(`the server did not start on port ${port}`);
}

/* Starts headless Chrome and returns { cdp, open, close }. */
export async function launch({ debugPort, name = 'run', args = [] }) {
  const profile = path.join(SCRATCH, 'profiles', `${name}-${debugPort}-${process.pid}`);
  fs.rmSync(profile, { recursive: true, force: true });
  fs.mkdirSync(profile, { recursive: true });
  const chrome = spawn(CHROME, [
    '--headless=new', `--remote-debugging-port=${debugPort}`, `--user-data-dir=${profile}`, '--mute-audio', '--no-first-run',
    '--no-default-browser-check', '--hide-scrollbars', '--disable-background-timer-throttling', '--disable-renderer-backgrounding',
    '--disable-backgrounding-occluded-windows', '--enable-precise-memory-info', ...args, 'about:blank',
  ], { stdio: 'ignore' });
  let closed = false;
  const close = () => {
    if (closed) return; closed = true;
    try { chrome.kill('SIGKILL'); } catch { /* already gone */ }
    try { fs.rmSync(profile, { recursive: true, force: true }); } catch { /* still locked, the scratch folder is temporary anyway */ }
  };
  process.on('exit', close);
  process.on('SIGINT', () => { close(); process.exit(130); });
  process.on('SIGTERM', () => { close(); process.exit(143); });

  let ver = null;
  for (let i = 0; i < 100 && !ver; i++) {
    try { ver = await (await fetch(`http://127.0.0.1:${debugPort}/json/version`)).json(); } catch { await sleep(150); }
  }
  if (!ver) { close(); throw new Error(`Chrome did not answer on port ${debugPort}`); }
  const ws = new WebSocket(ver.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  let seq = 0;
  const calls = new Map();
  const listeners = new Set();
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && calls.has(m.id)) {
      const c = calls.get(m.id); calls.delete(m.id);
      if (m.error) c.reject(new Error(`${c.method}: ${m.error.message}`)); else c.resolve(m.result);
    } else if (m.method) for (const f of listeners) f(m);
  };
  const cdp = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    const id = ++seq;
    calls.set(id, { resolve, reject, method });
    ws.send(JSON.stringify({ id, method, params, sessionId }));
  });

  /* Opens a page. o: { width, height, scale, mobile, throttle }. Returns helpers bound to it. */
  async function open(url, o = {}) {
    const { targetId } = await cdp('Target.createTarget', { url: 'about:blank', newWindow: true });
    const { sessionId } = await cdp('Target.attachToTarget', { targetId, flatten: true });
    const send = (method, params = {}) => cdp(method, params, sessionId);
    const problems = [];
    listeners.add((m) => {
      if (m.sessionId !== sessionId) return;
      if (m.method === 'Runtime.exceptionThrown') problems.push(`exception: ${m.params.exceptionDetails.text} ${m.params.exceptionDetails.exception ? m.params.exceptionDetails.exception.description : ''}`);
      if (m.method === 'Runtime.consoleAPICalled' && (m.params.type === 'error' || m.params.type === 'warning')) problems.push(`console.${m.params.type}: ${m.params.args.map((a) => a.value ?? a.description).join(' ')}`);
      if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') problems.push(`log: ${m.params.entry.text} ${m.params.entry.url || ''}`);
    });
    await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable'); await send('Performance.enable');
    await send('Emulation.setFocusEmulationEnabled', { enabled: true });
    await send('Emulation.setDeviceMetricsOverride', { width: o.width || 1920, height: o.height || 1080, deviceScaleFactor: o.scale || 1, mobile: !!o.mobile });
    if (o.mobile) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    if (o.throttle && o.throttle > 1) await send('Emulation.setCPUThrottlingRate', { rate: o.throttle });
    await send('Page.navigate', { url });
    const ev = async (expression, awaitPromise = true) => {
      const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise });
      if (r.exceptionDetails) throw new Error(`${r.exceptionDetails.text} ${r.exceptionDetails.exception ? r.exceptionDetails.exception.description : ''}`);
      return r.result.value;
    };
    const until = async (expression, ms = 30000) => {
      const end = Date.now() + ms;
      let last = '';
      while (Date.now() < end) { try { if (await ev(expression)) return true; } catch (e) { last = String(e.message); } await sleep(100); }
      throw new Error(`timed out waiting for ${expression} ${last}\n${problems.join('\n')}`);
    };
    const shot = async (file, clip) => {
      const jpeg = /\.jpe?g$/i.test(file);   // .jpg for pictures that only need looking at: a tenth of the size
      const r = await send('Page.captureScreenshot', { format: jpeg ? 'jpeg' : 'png', ...(jpeg ? { quality: 90 } : {}), captureBeyondViewport: false, ...(clip ? { clip: { ...clip, scale: 1 } } : {}) });
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, Buffer.from(r.data, 'base64'));
      return file;
    };
    const heap = async () => {
      await send('HeapProfiler.collectGarbage');
      const { metrics } = await send('Performance.getMetrics');
      const get = (n) => (metrics.find((m) => m.name === n) || {}).value;
      return { usedMB: get('JSHeapUsedSize') / 1048576, totalMB: get('JSHeapTotalSize') / 1048576, nodes: get('Nodes') };
    };
    const closePage = () => cdp('Target.closeTarget', { targetId }).catch(() => {});
    return { send, ev, until, shot, heap, problems, close: closePage, sessionId };
  }
  return { cdp, open, close };
}
