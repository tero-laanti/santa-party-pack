// A small Chrome DevTools client for the checks: starts a relay for each tree and
// one headless Chrome (muted), and opens pages in it.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function start({ trees, debugPort, name }) {
  const kids = [];
  for (const [tree, port] of trees) {
    if (port === 3030) throw new Error('never port 3030');
    const relay = spawn(process.execPath, ['-r', path.join(HERE, 'bind-loopback.cjs'), path.join(tree, 'server/server.js')],
      { env: { ...process.env, PORT: String(port) }, stdio: ['ignore', 'ignore', 'pipe'] });
    relay.stderr.on('data', (d) => process.stdout.write(`[relay ${port} ERR] ${d}`));
    kids.push(relay);
  }
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), `replay-chrome-${String(name || '').replace(/[^\w-]/g, '')}-`));
  const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [
    '--headless', `--remote-debugging-port=${debugPort}`, `--user-data-dir=${profile}`, '--mute-audio', '--no-first-run',
    '--no-default-browser-check', '--hide-scrollbars', '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', 'about:blank',
  ], { stdio: 'ignore' });
  kids.push(chrome);
  let finished = false;
  const stop = () => {
    if (finished) return;
    finished = true;
    for (const k of kids) { try { k.kill(k === chrome ? 'SIGKILL' : undefined); } catch {} }
    try { fs.rmSync(profile, { recursive: true, force: true }); } catch {}
  };
  process.on('exit', stop);
  process.on('SIGINT', () => { stop(); process.exit(130); });
  process.on('SIGTERM', () => { stop(); process.exit(143); });
  process.on('SIGALRM', () => { console.log('timed out'); stop(); process.exit(142); });

  let ver = null;
  for (let i = 0; i < 100 && !ver; i++) { try { ver = await (await fetch(`http://127.0.0.1:${debugPort}/json/version`)).json(); } catch { await sleep(150); } }
  if (!ver) throw new Error('Chrome did not start');
  const ws = new WebSocket(ver.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let seq = 0;
  const calls = new Map();
  const pages = new Map(); // sessionId -> { name, errors }
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && calls.has(m.id)) { const c = calls.get(m.id); calls.delete(m.id); if (m.error) c.reject(new Error(`${c.method}: ${m.error.message}`)); else c.resolve(m.result); }
    const page = pages.get(m.sessionId);
    if (!page) return;
    if (m.method === 'Runtime.exceptionThrown') page.errors.push(`exception: ${m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text}`);
    if (m.method === 'Runtime.consoleAPICalled' && (m.params.type === 'error' || m.params.type === 'warning')) page.errors.push(`console.${m.params.type}: ${m.params.args.map((a) => a.value ?? a.description).join(' ')}`);
    if (m.method === 'Log.entryAdded' && (m.params.entry.level === 'error' || m.params.entry.level === 'warning')) page.errors.push(`log ${m.params.entry.level}: ${m.params.entry.text} ${m.params.entry.url || ''}`);
    if (m.method === 'Network.loadingFailed' && !m.params.canceled && m.params.blockedReason !== 'inspector') page.errors.push(`load failed: ${m.params.errorText} ${page.urls.get(m.params.requestId) || ''}`);
    // A confirm() would stop the page for good: say yes, and keep what it asked.
    if (m.method === 'Page.javascriptDialogOpening') { page.dialogs.push(`${m.params.type}: ${m.params.message}`); cdp('Page.handleJavaScriptDialog', { accept: true }, m.sessionId).catch(() => {}); }
    if (m.method === 'Network.requestWillBeSent') page.urls.set(m.params.requestId, m.params.request.url);
    // What goes over the page's web socket, for the tools that record a session.
    if (m.method === 'Network.webSocketFrameReceived') page.frames.push(['in', m.params.response.payloadData]);
    if (m.method === 'Network.webSocketFrameSent') page.frames.push(['out', m.params.response.payloadData]);
    if (m.method === 'Network.responseReceived') { page.got.push([m.params.response.status, m.params.response.url]); if (m.params.response.status >= 400) page.errors.push(`HTTP ${m.params.response.status} ${m.params.response.url}`); }
  };
  const cdp = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    const id = ++seq;
    calls.set(id, { resolve, reject, method });
    ws.send(JSON.stringify({ id, method, params, sessionId }));
  });
  // Opens a page. block: URL patterns that must not load (say '*.js' for a page that only shows its CSS).
  async function open(url, { width = 1920, height = 1080, mobile = false, scale = 1, block = null, label = url, before = null } = {}) {
    const { targetId } = await cdp('Target.createTarget', { url: 'about:blank', newWindow: true });
    const { sessionId } = await cdp('Target.attachToTarget', { targetId, flatten: true });
    const page = { name: label, errors: [], urls: new Map(), got: [], frames: [], dialogs: [], sessionId, targetId };
    pages.set(sessionId, page);
    await cdp('Page.enable', {}, sessionId);
    await cdp('Runtime.enable', {}, sessionId);
    await cdp('Log.enable', {}, sessionId);
    await cdp('Network.enable', {}, sessionId);
    if (block) await cdp('Network.setBlockedURLs', { urls: block }, sessionId);
    await cdp('Emulation.setFocusEmulationEnabled', { enabled: true }, sessionId);
    await cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile }, sessionId);
    if (mobile) await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }, sessionId);
    if (before) await cdp('Page.addScriptToEvaluateOnNewDocument', { source: before }, sessionId);
    const loaded = new Promise((r) => { const t = setInterval(async () => { try { if (await ev(sessionId, 'document.readyState') === 'complete') { clearInterval(t); r(); } } catch {} }, 100); });
    await cdp('Page.navigate', { url }, sessionId);
    await loaded;
    page.ev = (expression, awaitPromise = false) => ev(sessionId, expression, awaitPromise);
    page.cdp = (method, params = {}) => cdp(method, params, sessionId);
    page.resize = (w, h, m = mobile, s = scale) => cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: s, mobile: m }, sessionId);
    page.close = () => cdp('Target.closeTarget', { targetId });
    page.shot = async (file) => { const r = await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 80 }, sessionId); fs.writeFileSync(file, Buffer.from(r.data, 'base64')); };
    return page;
  }
  async function ev(sessionId, expression, awaitPromise = false) {
    const r = await cdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise }, sessionId);
    if (r.exceptionDetails) throw new Error(`${r.exceptionDetails.text} ${r.exceptionDetails.exception ? r.exceptionDetails.exception.description : ''}`);
    return r.result.value;
  }
  return { open, cdp, stop };
}

export async function until(page, expression, ms = 20000) {
  const end = Date.now() + ms;
  while (Date.now() < end) { try { if (await page.ev(expression)) return true; } catch {} await sleep(150); }
  throw new Error(`timed out waiting for ${expression} on ${page.name}`);
}
