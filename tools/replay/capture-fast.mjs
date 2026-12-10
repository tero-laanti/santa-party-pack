// Plays rounds of Santa's Party Pack in headless Chrome (a TV page and one phone,
// plus NPCs) and saves a screenshot of every TV scene and every phone screen.
//   node tools/replay/capture-fast.mjs <name> <round ids, comma-separated | default> <npcs> <intro 0|1> <relay port> <debug port>
// 7, 11 and 15 NPCs make 8, 12 and 16 players. Never port 3030 (the owner's preview server).
// REPO=<another checkout> plays that tree instead of this one. Output: shots/replay/<name>/ with
// its index.json (OUT=<folder> puts the replays somewhere else).
// tools/shots.mjs grew out of this script and is the check to run on a package. This one stays
// for replays that compare-replays.cjs, exact.cjs and montage.mjs set side by side.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const [worker, idList, npcArg, introArg, portArg, dbgArg] = process.argv.slice(2);
const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(process.env.REPO || path.join(HERE, '..', '..'));
const PORT = Number(portArg);
const DBG = Number(dbgArg);
if (!worker || !idList || !PORT || PORT === 3030 || !DBG) { console.error(`usage: node tools/replay/capture-fast.mjs <name> <round ids|default> <npcs> <intro 0|1> <relay port> <debug port>  (never port 3030)`); process.exit(2); }
const IDS = idList.split(',').filter(Boolean);
const NPCS = Number(npcArg);
const INTRO = introArg === '1';
const SEED = Number(process.env.SEED) || 0;
// mulberry32, put in place of Math.random before any script of the page runs.
const seeded = (seed) => `(() => { let s = ${seed} >>> 0; window.__rnd = []; Math.random = () => { if (window.__rnd.length < 400000) { const st = String(new Error().stack).split('\\n'); window.__rnd.push(Math.round(performance.now()) + '|' + (st[2] || '').trim() + '|' + (st[3] || '').trim()); } s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })()`;
const SHOTS = path.join(HERE, '..', '..', 'shots');
const OUT = path.join(process.env.OUT ? path.resolve(process.env.OUT) : path.join(SHOTS, 'replay'), worker);
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
// shots/ is output: it keeps itself out of git.
if (!process.env.OUT && !fs.existsSync(path.join(SHOTS, '.gitignore'))) fs.writeFileSync(path.join(SHOTS, '.gitignore'), '*\n');
const PROFILE = fs.mkdtempSync(path.join(os.tmpdir(), 'replay-chrome-'));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const t0 = Date.now();
const log = (...a) => console.log(`[${worker} ${((Date.now() - t0) / 1000).toFixed(1)}s]`, ...a);

const relay = spawn(process.execPath, ['-r', path.join(HERE, 'bind-loopback.cjs'), path.join(REPO, 'server/server.js')], { env: { ...process.env, PORT: String(PORT) }, stdio: ['ignore', 'pipe', 'pipe'] });
relay.stdout.on('data', (d) => process.stdout.write(`[relay] ${d}`));
relay.stderr.on('data', (d) => process.stdout.write(`[relay ERR] ${d}`));
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [
  '--headless', `--remote-debugging-port=${DBG}`, `--user-data-dir=${PROFILE}`, '--mute-audio', '--no-first-run',
  '--no-default-browser-check', '--hide-scrollbars', '--disable-background-timer-throttling',
  '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', 'about:blank',
], { stdio: 'ignore' });
let finished = false;
function cleanup() { if (finished) return; finished = true; try { chrome.kill('SIGKILL'); } catch {} try { relay.kill(); } catch {} try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch {} }
process.on('exit', cleanup);
process.on('SIGINT', () => { cleanup(); process.exit(130); });
process.on('SIGTERM', () => { cleanup(); process.exit(143); });

async function json(url) {
  for (let i = 0; i < 100; i++) { try { return await (await fetch(url)).json(); } catch { await sleep(150); } }
  throw new Error(`no answer from ${url}`);
}
const ver = await json(`http://127.0.0.1:${DBG}/json/version`);
const ws = new WebSocket(ver.webSocketDebuggerUrl);
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let seq = 0;
const calls = new Map();
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id && calls.has(m.id)) { const c = calls.get(m.id); calls.delete(m.id); m.error ? c.reject(new Error(m.error.message)) : c.resolve(m.result); }
  // Page errors, so the run can be checked for them.
  const who = pageNames.get(m.sessionId) || m.sessionId;
  if (m.method === 'Runtime.exceptionThrown') console.log(`PAGE EXCEPTION ${who}: ${m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text}`);
  if (m.method === 'Runtime.consoleAPICalled' && (m.params.type === 'error' || m.params.type === 'warning')) console.log(`PAGE console.${m.params.type} ${who}: ${m.params.args.map((a) => a.value ?? a.description).join(' ')}`);
};
const pageNames = new Map();
const cdp = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
  const id = ++seq;
  calls.set(id, { resolve, reject });
  ws.send(JSON.stringify({ id, method, params, sessionId }));
});

async function openPage(url, width, height, mobile, scale) {
  const { targetId } = await cdp('Target.createTarget', { url: 'about:blank', newWindow: true });
  const { sessionId } = await cdp('Target.attachToTarget', { targetId, flatten: true });
  pageNames.set(sessionId, url.includes('phone') ? 'phone' : 'tv');
  await cdp('Page.enable', {}, sessionId);
  await cdp('Runtime.enable', {}, sessionId);
  await cdp('Emulation.setFocusEmulationEnabled', { enabled: true }, sessionId);
  await cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile }, sessionId);
  if (mobile) await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }, sessionId);
  if (SEED) await cdp('Page.addScriptToEvaluateOnNewDocument', { source: seeded(SEED + (url.includes('phone') ? 1 : 0)) }, sessionId);
  await cdp('Page.navigate', { url }, sessionId);
  return sessionId;
}
async function ev(sessionId, expression, awaitPromise = false) {
  const r = await cdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise }, sessionId);
  if (r.exceptionDetails) throw new Error(`${r.exceptionDetails.text} ${r.exceptionDetails.exception ? r.exceptionDetails.exception.description : ''}`);
  return r.result.value;
}
async function until(sessionId, expression, ms = 20000) {
  const end = Date.now() + ms;
  while (Date.now() < end) { try { if (await ev(sessionId, expression)) return true; } catch {} await sleep(200); }
  throw new Error(`timed out waiting for ${expression}`);
}

const index = [];
let shotNo = 0;
// Lets the pop-in animations of a TV scene finish (1.6 s at most), so the picture shows the scene as the room sees it.
const SETTLE = `Promise.race([
  Promise.all(document.getAnimations().filter((a) => a.effect && a.effect.getComputedTiming().iterations !== Infinity && a.playState === 'running').map((a) => a.finished.catch(() => {}))),
  new Promise((r) => setTimeout(r, 1600)),
]).then(() => 'ok')`;
async function shot(sessionId, device, round, text) {
  // A first frame starts any animation that is waiting for one; then they get time to finish.
  if (device === 'tv') { try { await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 5 }, sessionId); await ev(sessionId, SETTLE, true); } catch {} }
  const r = await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 82 }, sessionId);
  const file = path.join(OUT, `${String(++shotNo).padStart(3, '0')}-${device}-${round.replace(/[^a-z0-9]+/gi, '_').slice(0, 30)}.jpg`);
  fs.writeFileSync(file, Buffer.from(r.data, 'base64'));
  // The DOM behind the picture, to lay the same scene over another checkout's CSS.
  try {
    const html = await ev(sessionId, device === 'tv' ? "document.querySelector('#stage').outerHTML"
      : "[...document.body.children].filter((n) => n.tagName !== 'SCRIPT').map((n) => n.outerHTML).join('\\n')");
    fs.writeFileSync(file.replace(/\.jpg$/, '.html'), html);
  } catch (err) { console.log('no DOM snapshot', err && err.message); }
  index.push({ file, worker, device, round, t: Math.round((Date.now() - t0) / 100) / 10, text });
  fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(index, null, 1));
}

// Change tracking inside the pages: the time of the last DOM change, and a hash of what is on screen.
const HASH = 'window.__hash = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 + s.charCodeAt(i)) | 0; return h; };';
const HOOK_TV = `${HASH}
  window.__tvChange = performance.now();
  new MutationObserver(() => { window.__tvChange = performance.now(); })
    .observe(document.querySelector('#stage'), { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'class'] });
  'ok'`;
const HOOK_PHONE = `${HASH}
  window.__phChange = performance.now();
  new MutationObserver(() => { window.__phChange = performance.now(); })
    .observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'class'] });
  'ok'`;
// A player that taps around: answers whatever the phone asks, roughly sensibly.
const MONKEY = `(() => {
  window.__act = false;
  const phrases = ['Glögi for the whole team', 'Socks, again', 'A rubber duck that reviews my code', 'Deploy on Friday', 'More sauna, fewer meetings', 'A reindeer with a pilot licence', 'Salmiakki', 'Rudolph broke prod'];
  const visible = (b) => { const r = b.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight + 400; };
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const setValue = (input, v) => {
    const proto = input.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(input, v);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  };
  const ptr = (el, type, x, y) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: x, clientY: y, buttons: type === 'pointerup' ? 0 : 1 }));
  const center = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  let busy = false;
  const done = new WeakSet();
  const seenAt = new WeakMap();
  async function pad(p) {
    busy = true;
    try {
      const [x, y] = center(p);
      if (p.classList.contains('candle')) { ptr(p, 'pointerdown', x, y); await wait(6300 + Math.random() * 1400); ptr(p, 'pointerup', x, y); }
      else if (p.classList.contains('star')) {
        ptr(p, 'pointerdown', x, y);
        for (let k = 0; k < 3; k++) {
          const s = Date.now();
          while (!p.classList.contains('shown') && Date.now() - s < 6000) await wait(30);
          await wait(200 + Math.random() * 250);
          ptr(p, 'pointerdown', x, y);
          await wait(300);
        }
      } else { ptr(p, 'pointerdown', x, y); await wait(22800 + Math.random() * 2600); ptr(p, 'pointerdown', x, y); }
    } finally { busy = false; }
  }
  async function draw(c) {
    busy = true;
    try {
      const r = c.getBoundingClientRect();
      for (let s = 0; s < 6; s++) {
        let x = r.left + r.width * (0.2 + Math.random() * 0.6); let y = r.top + r.height * (0.2 + Math.random() * 0.6);
        ptr(c, 'pointerdown', x, y);
        for (let i = 0; i < 14; i++) { x += (Math.random() - 0.5) * r.width * 0.14; y += (Math.random() - 0.5) * r.height * 0.14; ptr(c, 'pointermove', x, y); await wait(16); }
        ptr(c, 'pointerup', x, y);
        await wait(150);
      }
    } finally { busy = false; }
  }
  setInterval(() => {
    if (!window.__act || busy) return;
    if (!document.querySelector('#veil').hidden) return;
    const main = document.querySelector('#main');
    const p = main.querySelector('.pad');
    if (p && !p.classList.contains('out') && !done.has(p)) { done.add(p); pad(p); return; }
    const c = main.querySelector('canvas');
    if (c && !done.has(c) && c.getBoundingClientRect().width > 50) { done.add(c); draw(c); return; }
    const input = [...main.querySelectorAll('input:not([type=hidden]):not([type=range]), textarea')].find((i) => !i.disabled && !i.value && visible(i));
    if (input) { setValue(input, pick(phrases)); return; }
    const buttons = [...main.querySelectorAll('button')].filter((b) => !b.disabled && visible(b));
    if (!buttons.length) return;
    // A vote stays up for a moment before the tap, so the screenshot loop sees it.
    const opt = main.querySelector('button.option');
    if (opt) { if (!seenAt.has(opt)) seenAt.set(opt, Date.now()); if (Date.now() - seenAt.get(opt) < 0) return; }
    const submit = buttons.find((b) => /^(send|done|lock|commit|next)/i.test(b.textContent.trim()));
    const filled = c || main.querySelector('input, textarea');
    (submit && Math.random() < (filled ? 0.75 : 0.3) ? submit : pick(buttons)).click();
  }, 100);
  return 'ok';
})()`;

const tvText = `(document.querySelector('#scene').innerText + (document.querySelector('#banner').hidden ? '' : ' [banner] ' + document.querySelector('#banner').innerText)).replace(/\\s+/g, ' ').trim().slice(0, 300)`;
const phoneText = `([document.querySelector('#bar').hidden ? '' : document.querySelector('#bar').innerText, document.querySelector('#veil').hidden ? '' : '[veil] ' + document.querySelector('#veil').innerText, document.querySelector('#main').innerText, document.querySelector('#sheet').hidden ? '' : '[sheet] ' + document.querySelector('#sheet').innerText, document.querySelector('#hostbar').hidden ? '' : '[host bar] ' + document.querySelector('#hostbar').innerText].join(' | ')).replace(/\\s+/g, ' ').trim().slice(0, 300)`;

try {
  const tv = await openPage(`http://localhost:${PORT}/?practice`, 1920, 1080, false, 1);
  await until(tv, "typeof Practice === 'object' && document.querySelector('#lobby')");
  await ev(tv, 'Practice.mute(true); "ok"');
  await ev(tv, HOOK_TV);
  const room = await ev(tv, 'Practice.state().room');
  const phone = await openPage(`http://localhost:${PORT}/phone.html?room=${room}&pid=tero&name=Tero`, 390, 844, true, 2);
  await until(phone, "document.querySelector('#bar') && !document.querySelector('#bar').hidden");
  await ev(phone, HOOK_PHONE);
  await ev(phone, MONKEY);
  await ev(tv, `Practice.setBots(${NPCS}); "ok"`);
  await sleep(2500);
  const roundName = async () => ev(tv, "(() => { const s = Practice.state(); return s.phase === 'lobby' ? 'lobby' : (s.round || 'final'); })()");
  await shot(tv, 'tv', 'lobby', await ev(tv, tvText));
  await shot(phone, 'phone', 'lobby', await ev(phone, phoneText));
  if (INTRO) {
    // Answer the lobby game's six questions, a screenshot of each.
    await ev(phone, 'window.__act = true');
    let last = '';
    const end = Date.now() + 14000;
    while (Date.now() < end) {
      await sleep(400);
      const h = await ev(phone, "__hash(document.querySelector('#main').innerHTML)");
      if (h !== last) { last = h; await sleep(350); await shot(phone, 'phone', 'lobby', await ev(phone, phoneText)); }
      if (await ev(phone, "/Change my answers/.test(document.querySelector('#main').innerText)")) break;
    }
    await ev(phone, 'window.__act = false');
    await sleep(1500);
    await shot(tv, 'tv', 'lobby', await ev(tv, tvText));
    await shot(phone, 'phone', 'lobby', await ev(phone, phoneText));
  }
  // Test-only: log every api.score and api.votePay call, with the round in play.
  await ev(tv, `(() => {
    window.__scoreLog = [];
    const orig = makeApi;
    makeApi = () => {
      const api = orig();
      const round = () => plan.find((id) => !played.includes(id)) || '';
      const score = api.score;
      api.score = (pid, pts) => { const p = players.get(pid); __scoreLog.push({ t: 'score', round: round(), who: p ? p.name : pid, pts }); score(pid, pts); };
      if (api.votePay) { const pay = api.votePay; api.votePay = (base, voters) => { const r = pay(base, voters); __scoreLog.push({ t: 'votePay', round: round(), base, voters, pays: r }); return r; }; }
      return api;
    };
    // Every scoreboard, as drawn: the lines with their small numbers, and the note.
    const board0 = scoreboard;
    scoreboard = (title) => {
      const r = board0(title);
      __scoreLog.push({ t: 'board', after: played.length, note: (document.querySelector('#scene .board-note') || {}).textContent || '',
        lines: [...document.querySelectorAll('#scene .board .line')].map((l) => ({ place: l.querySelector('.place').textContent, name: l.querySelector('.name').textContent, change: (l.querySelector('.change') || {}).textContent || '', pts: l.querySelector('.pts').textContent })) });
      return r;
    };
    // Every mission the host confirms.
    const mission0 = completeMission;
    completeMission = (pid) => {
      const p = players.get(pid); const was = p ? p.score : 0;
      mission0(pid);
      if (p && p.score !== was) __scoreLog.push({ t: 'mission', who: p.name, pts: p.score - was });
    };
    return 'ok';
  })()`);
  if (process.env.PRE) await ev(tv, process.env.PRE);
  await ev(tv, `runPack(${IDS[0] === 'default' ? 'null' : JSON.stringify(IDS)}, { intro: ${INTRO} }); 'started'`);
  await ev(phone, 'window.__act = true');
  log('started', IDS.join(','));
  log('GAMES order', await ev(tv, 'GAMES.map((g) => g.id).join(",")'));
  log('plan', await ev(tv, 'plan.join(",")'));

  let votedShot = null; let missionAt = false; let shotAsk = null;
  let lastTv = null; let lastPhone = null; let askId = null; let askAt = 0; let lastSkip = Date.now(); let wasPlay = false; let finalAt = 0;
  const deadline = Date.now() + 40 * 60e3;
  while (Date.now() < deadline) {
    await sleep(250);
    const s = await ev(tv, `({ phase, ask: pending ? pending.id : null, live: liveRoutes.size, holds: typeof holds === 'object' ? holds.size : 0, quiet: performance.now() - window.__tvChange, h: __hash(document.querySelector('#scene').innerHTML + (document.querySelector('#banner').hidden ? '' : document.querySelector('#banner').innerHTML)) })`);
    if (s.phase === 'play') wasPlay = true;
    if (wasPlay && s.phase === 'lobby') { await sleep(1500); await shot(tv, 'tv', 'lobby-after', await ev(tv, tvText)); await shot(phone, 'phone', 'lobby-after', await ev(phone, phoneText)); break; }
    // The final board stays until Back to lobby: let the reveal and the awards play out, then go back.
    if (s.phase === 'final') {
      if (!finalAt) finalAt = Date.now();
      const settled = await ev(tv, "!!document.querySelector('#scene .finale') && !document.querySelector('#scene .awards.later') && ![...document.querySelectorAll('#scene .line.covered')].length");
      if (settled && s.quiet >= 2500) {
        if (s.h !== lastTv) { lastTv = s.h; await shot(tv, 'tv', 'final', await ev(tv, tvText)); }
        await shot(phone, 'phone', 'final', await ev(phone, phoneText));
        log('final board settled after', ((Date.now() - finalAt) / 1000).toFixed(1), 's; back to lobby');
        await ev(tv, 'backToLobby(); "ok"');
        continue;
      }
      if (Date.now() - finalAt > 60000) { log('final board never settled'); await ev(tv, 'backToLobby(); "ok"'); continue; }
    }
    const round = await roundName();
    // Test-only: when the named round starts, the host confirms one mission, as from the host's phone.
    // MISSION_ASK=1 waits until the round's first question has its picture, so the slip lies over a foot with tokens in it.
    if (process.env.MISSION_AT && round === process.env.MISSION_AT && !missionAt && (!process.env.MISSION_ASK || (s.ask && shotAsk === s.ask))) {
      missionAt = true;
      log('mission', await ev(tv, `(() => { const p = [...players.values()].find((q) => q.mission && !q.mission.done); if (!p) return 'nobody has one'; completeMission(p.pid); return p.name + ' now has ' + p.score; })()`));
    }
    if (s.h !== lastTv && s.quiet >= 900) { lastTv = s.h; if (s.ask) shotAsk = s.ask; await shot(tv, 'tv', round, await ev(tv, tvText)); }
    const p = await ev(phone, `({ quiet: performance.now() - window.__phChange, h: __hash(document.body.innerHTML.replace(/\\b\\d+ s\\b/g, '')) })`);
    if (p.h !== lastPhone && p.quiet >= 600) { lastPhone = p.h; await shot(phone, 'phone', round, await ev(phone, phoneText)); }
    // A vote's clock redraws too often for the phone to look quiet: take it once per question.
    if (s.ask && s.ask !== votedShot && Date.now() - askAt > 900 && await ev(phone, "!!document.querySelector('#main button.option')")) {
      votedShot = s.ask;
      await shot(phone, 'phone', round, await ev(phone, phoneText));
    }
    if (s.ask !== askId) { askId = s.ask; askAt = Date.now(); }
    if (s.ask && Date.now() - askAt > 34000) { log('stuck ask, skipping', s.ask); await ev(tv, 'skip(); "ok"'); askAt = Date.now(); continue; }
    // Waits and reveals: fast-forward once the scene has been captured and has settled.
    // The last look and the skip are one step in the page. When a question closes, the
    // game waits 700 ms before it shows the answer: a skip sent on the news of that gap
    // used to arrive after the answer was up now and then, and the answer was gone
    // before its picture. So a skip needs a wait that is on, and for a scene that
    // stood still, the same scene as in the picture.
    // A screen that waits for the host's Next (holds) is skipped as the host would, even with a live view open under it.
    if (!s.ask && (s.live === 0 || s.holds > 0) && s.phase === 'play' && ((s.quiet >= 900 && s.h === lastTv) || Date.now() - lastSkip > 7000)) {
      const still = s.quiet >= 900 && s.h === lastTv;
      if (s.h !== lastTv) { lastTv = s.h; await shot(tv, 'tv', round, await ev(tv, tvText)); }
      const sceneNow = "__hash(document.querySelector('#scene').innerHTML + (document.querySelector('#banner').hidden ? '' : document.querySelector('#banner').innerHTML))";
      // A scoreboard that is still beating (data-beat) is let finish, so its picture has the stickers.
      await ev(tv, `(!pending && (!liveRoutes.size || holds.size) && naps.size && !document.querySelector('#scene > [data-beat]') && (${!still} || ${sceneNow} === ${JSON.stringify(s.h)}) ? (skip(), 'skipped') : 'nothing')`);
      lastSkip = Date.now();
    }
  }
  try {
    const dump = await ev(tv, "JSON.stringify({ log: window.__scoreLog || [], players: [...players.values()].map((p) => ({ name: p.name, score: p.score, bot: p.bot })) })");
    fs.writeFileSync(path.join(OUT, 'scores.json'), dump);
    fs.writeFileSync(path.join(OUT, 'rnd-tv.json'), await ev(tv, 'JSON.stringify(window.__rnd || [])'));
    fs.writeFileSync(path.join(OUT, 'rnd-phone.json'), await ev(phone, 'JSON.stringify(window.__rnd || [])'));
  } catch (err) { console.error('no score dump', err && err.message); }
  log('done', index.length, 'shots');
} catch (err) {
  console.error(`[${worker}] failed:`, err && err.stack);
  process.exitCode = 1;
} finally {
  fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(index, null, 1));
  cleanup();
  process.exit();
}
