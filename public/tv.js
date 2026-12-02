// The TV page runs the whole party: it owns the players, the scores and the
// round in play. Phones only show the view the TV sends them and answer it.
//
// A round (see games.js) is an async function built from three calls:
//   api.show(html)                 put a scene on the TV
//   await api.ask(players, view)   show each phone a view and collect the answers
//   api.score(pid, points)         add points
// Views a phone can show: text (optionally under a drawing), choice, and draw
// (template 'sweater' or 'blank').
'use strict';

const $ = (sel) => document.querySelector(sel);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = (list) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const COLORS = [
  '#d62839', '#1f9d55', '#f2a20c', '#3a86ff', '#c9184a', '#2ec4b6', '#9b5de5', '#f3722c',
  '#577590', '#90be6d', '#b5179e', '#bc6c25', '#4cc9f0', '#588157', '#e5383b', '#7209b7',
];
const BOT_NAMES = ['Rudolph', 'Blitzen', 'Mrs Claus', 'Frosty', 'Tonttu', 'Grinch', 'Comet', 'Vixen'];
const BOT_LINES = [
  'A rubber duck that reviews my code', 'Socks. Again.', 'World peace and a faster CI',
  'One week without meetings', 'Artisanal coal', 'A reindeer with a pilot licence',
  'Glitter that finally leaves', 'A second monitor for my second monitor',
];

const ROOM = (() => {
  const make = () => Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[Math.floor(Math.random() * 24)]).join('');
  try {
    let code = sessionStorage.getItem('room');
    if (!code) { code = make(); sessionStorage.setItem('room', code); }
    return code;
  } catch { return make(); }
})();

const players = new Map(); // pid -> {pid, name, color, score, online, bot, view}
let phase = 'lobby';
let joinOrigin = location.origin;
let pending = null; // the ask in progress
let askSeq = 0;
let botSeq = 0;

// ---------- Stage ----------
function fit() {
  const s = Math.min(innerWidth / 1920, innerHeight / 1080);
  $('#stage').style.transform =
    `translate(${(innerWidth - 1920 * s) / 2}px, ${(innerHeight - 1080 * s) / 2}px) scale(${s})`;
}
addEventListener('resize', fit);
fit();

function show(html) { $('#scene').innerHTML = html; }

function bauble(p, cls = '') {
  return `<span class="bauble ${cls}" style="--c:${p.color}"><span>${esc(p.name.trim().charAt(0).toUpperCase() || '?')}</span></span>`;
}

function renderWho(job) {
  $('#who').innerHTML = job
    ? job.expect.map((p) => bauble(p, job.answers.has(p.pid) ? 'done' : '')).join('')
    : '';
}

let timerAnim = null;
function startTimer(seconds) {
  stopTimer();
  $('#timer').classList.add('on');
  timerAnim = $('#timer > i').animate(
    [{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }],
    { duration: seconds * 1000, fill: 'forwards' });
}
function stopTimer() {
  if (timerAnim) timerAnim.cancel();
  timerAnim = null;
  $('#timer').classList.remove('on');
}

// ---------- Network ----------
let ws = null;
function connect() {
  const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
  ws = new WebSocket(`${proto}//${location.host}/ws?role=tv&room=${ROOM}`);
  ws.onmessage = (e) => { try { onMessage(JSON.parse(e.data)); } catch (err) { console.error(err); } };
  ws.onclose = () => setTimeout(connect, 1000);
}
function tell(pid, d) {
  if (ws && ws.readyState === 1) ws.send(JSON.stringify({ to: pid, d }));
}

function onMessage(m) {
  if (m.t === 'join') {
    let p = players.get(m.pid);
    if (!p) {
      p = { pid: m.pid, name: m.name, color: COLORS[players.size % COLORS.length], score: 0, online: true, bot: false, view: null };
      players.set(p.pid, p);
    }
    p.online = true;
    p.name = m.name;
    if (phase === 'lobby') refreshLobby();
    else setView(p, p.view || waitView('Game in progress', 'You join at the next question.'));
  } else if (m.t === 'leave') {
    const p = players.get(m.pid);
    if (!p) return;
    p.online = false;
    if (phase === 'lobby') { players.delete(p.pid); refreshLobby(); }
    else if (pending) checkDone(pending);
  } else if (m.t === 'p') {
    const p = players.get(m.pid);
    if (!p || !m.d) return;
    if (m.d.t === 'hello') setView(p, p.view || waitView('Hello', 'Look at the TV.'));
    else if (m.d.t === 'answer') receive(p, m.d.id, m.d.value);
    else if (m.d.t === 'start' && phase === 'lobby' && p === vip()) runPack(m.d.games);
  }
}

// ---------- Phone views ----------
const waitView = (title, text) => ({ kind: 'wait', title, text });

function setView(p, view) {
  p.view = view;
  if (p.bot) return;
  // The phone counts down from the time that is left, so it can send unfinished work in time.
  const sent = view.endAt ? { ...view, left: Math.max(0, (view.endAt - Date.now()) / 1000) } : view;
  tell(p.pid, { t: 'view', view: sent, me: { name: p.name, color: p.color, score: p.score } });
}

function active() { return [...players.values()].filter((p) => p.online); }
function vip() { return [...players.values()].find((p) => p.online && !p.bot) || null; }

// Shows each player the view from makeView(player) and resolves with a Map of
// pid -> answer once everyone still connected has answered, or when time is up.
// A player whose makeView returns null is not asked.
// botLines are what test players type for a text view.
function ask(list, makeView, { seconds = 45, botLines = BOT_LINES } = {}) {
  return new Promise((resolve) => {
    const job = { id: `a${++askSeq}`, expect: [], views: new Map(), answers: new Map(), done: false, botLines };
    job.finish = () => {
      if (job.done) return;
      job.done = true;
      clearTimeout(job.timer);
      pending = null;
      stopTimer();
      for (const p of job.expect) {
        if (!job.answers.has(p.pid)) setView(p, waitView('Time is up', 'Look at the TV.'));
      }
      setTimeout(() => { renderWho(null); resolve(job.answers); }, 700);
    };
    for (const p of list) {
      const view = makeView(p);
      if (!view) { setView(p, waitView('Sit this one out', 'Look at the TV.')); continue; }
      const full = { ...view, id: job.id, endAt: Date.now() + seconds * 1000 };
      job.expect.push(p);
      job.views.set(p.pid, full);
      setView(p, full);
      if (p.bot) botAnswer(job, p, full);
    }
    pending = job;
    job.timer = setTimeout(job.finish, seconds * 1000);
    startTimer(seconds);
    renderWho(job);
    checkDone(job);
  });
}

function receive(p, id, value) {
  const job = pending;
  if (!job || job.id !== id || job.answers.has(p.pid)) return;
  const view = job.views.get(p.pid);
  if (!view) return;
  if (view.kind === 'text') {
    value = String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, view.max || 80);
    if (!value) return;
  } else if (view.kind === 'choice') {
    value = Number(value);
    if (!Number.isInteger(value) || value < 0 || value >= view.options.length) return;
  } else if (view.kind === 'draw') {
    value = Draw.clean(value);
    if (!value) return;
  }
  job.answers.set(p.pid, value);
  setView(p, waitView('Got it', 'Look at the TV.'));
  renderWho(job);
  checkDone(job);
}

function checkDone(job) {
  if (job.expect.every((p) => job.answers.has(p.pid) || !p.online)) job.finish();
}

function botAnswer(job, p, view) {
  setTimeout(() => {
    if (view.kind === 'text') receive(p, job.id, job.botLines[Math.floor(Math.random() * job.botLines.length)]);
    else if (view.kind === 'choice') receive(p, job.id, Math.floor(Math.random() * view.options.length));
    else if (view.kind === 'draw') receive(p, job.id, Draw.doodle(view.template));
  }, 1200 + Math.random() * 4000);
}

// ---------- Lobby ----------
function refreshLobby() {
  const list = active();
  const host = vip();
  const joinUrl = `${joinOrigin}/phone.html?room=${ROOM}`;
  show(`
    <div class="row grow">
      <div class="card join">
        <h2 class="display">Join on your phone</h2>
        <canvas id="qr" width="300" height="300"></canvas>
        <div class="url">${esc(joinUrl.replace(/^https?:\/\//, '').replace(/\?.*/, ''))}</div>
        <div class="lbl">Room code</div>
        <div class="code">${ROOM}</div>
      </div>
      <div class="grow" style="display:flex;flex-direction:column;gap:30px">
        <div>
          <div class="tv-title display">Santa's Party Pack</div>
          <div class="tv-sub">${list.length
            ? `${list.length} in the room. ${host ? esc(host.name) + ' starts the game.' : 'Waiting for a phone to start.'}`
            : 'Scan the code to join.'}</div>
        </div>
        <div class="crowd">
          ${list.map((p) => `<div class="elf">${bauble(p)}<span>${esc(p.name)}</span>${p === host ? '<small>host</small>' : ''}</div>`).join('')}
        </div>
      </div>
    </div>`);
  drawQr(joinUrl);
  for (const p of list) {
    setView(p, p === host
      ? { kind: 'lobby', players: list.length, games: GAMES.map((g) => ({ id: g.id, name: g.name, blurb: g.blurb })) }
      : waitView("You're in", `${host ? host.name : 'The host'} starts the game.`));
  }
}

function drawQr(text) {
  const canvas = $('#qr');
  if (!canvas || typeof qrcode !== 'function') return;
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  const ctx = canvas.getContext('2d');
  const cell = Math.floor(canvas.width / (n + 2));
  const pad = Math.floor((canvas.width - cell * n) / 2);
  ctx.fillStyle = '#f6f1e7';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#0a1428';
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) if (qr.isDark(r, c)) ctx.fillRect(pad + c * cell, pad + r * cell, cell, cell);
  }
}

// ---------- Pack flow ----------
function scoreboard(title) {
  const list = [...players.values()].sort((a, b) => b.score - a.score);
  show(`
    <div class="center-col">
      <div class="tv-title display" style="font-size:90px">${esc(title)}</div>
      <div class="board">
        ${list.slice(0, 8).map((p, i) => `
          <div class="card line ${i === 0 ? 'first' : ''}" style="animation-delay:${i * 0.12}s">
            ${bauble(p)}<span class="name">${esc(p.name)}</span><span class="pts">${p.score}</span>
          </div>`).join('')}
      </div>
    </div>`);
}

async function runPack(ids) {
  const list = GAMES.filter((g) => !Array.isArray(ids) || ids.includes(g.id));
  if (!list.length || phase !== 'lobby') return;
  phase = 'play';
  for (const p of players.values()) p.score = 0;
  const api = {
    players: active, ask, show, esc, sleep, shuffle, bauble,
    get: (pid) => players.get(pid),
    // Draws list[i].drawing into every <canvas data-i="i"> of the scene.
    paint: (list) => document.querySelectorAll('#scene canvas[data-i]')
      .forEach((c) => Draw.render(c, list[Number(c.dataset.i)].drawing)),
    score: (pid, pts) => { const p = players.get(pid); if (p) p.score += pts; },
  };
  for (let i = 0; i < list.length; i++) {
    const game = list[i];
    show(`<div class="center-col"><div class="tv-title display">${esc(game.name)}</div><div class="tv-sub">${esc(game.blurb)}</div></div>`);
    for (const p of active()) setView(p, waitView(game.name, 'Look at the TV.'));
    await sleep(3500);
    try { await game.run(api); } catch (err) { console.error(err); }
    if (i < list.length - 1) { scoreboard('Scores so far'); await sleep(6000); }
  }
  const top = [...players.values()].sort((a, b) => b.score - a.score)[0];
  scoreboard(top ? `The real Santa is ${top.name}` : 'The end');
  for (const p of active()) setView(p, waitView('The end', `You scored ${p.score}.`));
  await sleep(10000);
  phase = 'lobby';
  for (const p of [...players.values()]) if (!p.online) players.delete(p.pid);
  refreshLobby();
}

// ---------- Keys on the TV, for testing without a full room ----------
$('#keys').textContent = 'B: add a test player   Space: start';
addEventListener('keydown', (e) => {
  if (phase !== 'lobby') return;
  if (e.key === 'b' || e.key === 'B') {
    const n = botSeq++;
    const pid = `bot${n}`;
    players.set(pid, { pid, name: BOT_NAMES[n % BOT_NAMES.length], color: COLORS[players.size % COLORS.length], score: 0, online: true, bot: true, view: null });
    refreshLobby();
  } else if (e.key === ' ') {
    e.preventDefault();
    if (active().length) runPack();
  }
});

// ---------- Start ----------
(async () => {
  if (location.hostname === 'localhost' || location.hostname === '127.0.0.1') {
    try {
      const lan = await (await fetch('/lan.json')).json();
      if (lan.origin) joinOrigin = lan.origin;
    } catch {}
  }
  refreshLobby();
  connect();
})();
