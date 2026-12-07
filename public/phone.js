// The phone is a thin screen: it joins a room, shows whichever view the TV
// sends (wait, lobby, text, choice, draw) and sends the answer back.
'use strict';

const $ = (sel) => document.querySelector(sel);
const query = new URLSearchParams(location.search);
const store = {
  get(key) { try { return localStorage.getItem(key); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(key, value); } catch {} },
};

let room = (query.get('room') || '').toUpperCase();
let name = store.get('name') || '';
// ?pid= lets several tabs in one browser join as different players when testing.
const pid = query.get('pid') || store.get('pid') || (() => {
  const made = Math.random().toString(36).slice(2, 12);
  store.set('pid', made);
  return made;
})();

let ws = null;
let tvOn = false;
let joined = false;
let seenView = false; // the TV has talked to this phone before
let failures = 0; // connection attempts in a row that never opened
let viewTimer = null;
let viewEnd = 0;
let shownId = null; // id of the question on screen, so a re-sent view keeps what is half done
let outbox = null; // the answer sent for the question on screen, until the TV confirms it
let onRetime = null; // lets the screen on show a new deadline
let heard = Date.now();
let tvOffTimer = null;

// Work in progress survives a reconnect or a reload of this tab.
const drafts = {
  get(id) {
    try { const d = JSON.parse(sessionStorage.getItem('draft') || 'null'); return d && d.id === id ? d.value : null; } catch { return null; }
  },
  set(id, value) { try { sessionStorage.setItem('draft', JSON.stringify({ id, value })); } catch {} },
};

function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') node.className = v;
    else if (k === 'text') node.textContent = v;
    else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v);
  }
  node.append(...children);
  return node;
}

function screen(...children) { $('#main').replaceChildren(...children); $('#main').scrollTop = 0; }

let veilAction = null;
function veil(title, text, canLeave = false, button = null) {
  $('#veil').hidden = !title;
  $('#veil-title').textContent = title || '';
  $('#veil-text').textContent = text || '';
  $('#veil-btn').hidden = !canLeave && !button;
  $('#veil-btn').textContent = button ? button.text : 'Change room code';
  veilAction = button ? button.action : null;
}
$('#veil-btn').addEventListener('click', () => (veilAction || leave)());
function leave() {
  joined = false;
  clearTimeout(tvOffTimer);
  if (ws) ws.close();
  veil(null);
  joinScreen();
}

// ---------- Joining ----------
function joinScreen(error = '') {
  $('#bar').hidden = true;
  $('#hostbar').hidden = true;
  const code = el('input', { class: 'field code', maxlength: '4', placeholder: 'CODE', value: room, autocapitalize: 'characters', autocomplete: 'off', 'aria-label': 'Room code' });
  const who = el('input', { class: 'field', maxlength: '16', placeholder: 'Your name', value: name, autocomplete: 'off', enterkeyhint: 'go', 'aria-label': 'Your name' });
  const problem = el('p', { class: 'error', text: error });
  const go = () => {
    const c = code.value.trim().toUpperCase();
    const n = who.value.trim();
    if (c.length !== 4) { problem.textContent = 'Enter the four-letter code on the TV.'; return; }
    if (!n) { problem.textContent = 'Enter a name first.'; return; }
    room = c;
    name = n;
    store.set('name', name);
    connect();
  };
  who.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
  screen(el('div', { class: 'center' },
    el('h1', { class: 'big display', text: "Santa's Party Pack" }),
    el('p', { class: 'hint', text: 'Enter the room code from the TV.' }),
    code, who, problem,
    el('button', { class: 'btn green', text: 'Join', onclick: go })));
}

function connect() {
  joined = true;
  if (!seenView) veil('Joining', `Room ${room}`);
  const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
  const q = new URLSearchParams({ role: 'phone', room, pid, name });
  const sock = new WebSocket(`${proto}//${location.host}/ws?${q}`);
  let opened = false;
  ws = sock;
  heard = Date.now();
  sock.onopen = () => { opened = true; failures = 0; send({ t: 'hello' }); };
  sock.onmessage = (e) => { heard = Date.now(); try { onMessage(JSON.parse(e.data)); } catch (err) { console.error(err); } };
  sock.onclose = () => {
    if (!joined || ws !== sock) return;
    if (!opened) failures++;
    veil('Reconnecting', failures >= 5
      ? "Can't reach the game. Are you on the same Wi-Fi as the TV?"
      : 'Hold on.', failures >= 5);
    setTimeout(() => { if (joined && ws === sock) connect(); }, 1000);
  };
}

// A heartbeat both ways: the relay drops silent phones, and a phone whose
// Wi-Fi died without a close notices and reconnects.
setInterval(() => {
  if (!joined || !ws || ws.readyState !== 1) return;
  if (Date.now() - heard > 40000) { ws.close(); return; }
  send({ t: 'hb' });
}, 15000);

function send(msg) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(msg)); }

// An answer is kept until the TV confirms it, and sent again whenever the TV
// may have missed it (it was away, or it shows the same question again).
function answer(id, value) {
  outbox = { id, value };
  send({ t: 'answer', id, value });
}
function resend() { if (outbox) send({ t: 'answer', id: outbox.id, value: outbox.value }); }

function onMessage(m) {
  if (m.t === 'replaced') {
    // The same player opened the game in another tab. Stop here instead of
    // taking turns kicking each other out.
    joined = false;
    ws = null;
    veil('Open in another tab', 'You are playing in another tab or window.', false,
      { text: 'Play here instead', action: () => { veil(null); connect(); } });
  } else if (m.t === 'tv') {
    tvOn = m.on;
    clearTimeout(tvOffTimer);
    if (tvOn) { veil(null); resend(); return; }
    if (!seenView) { veil('Waiting for the TV', `No game is open with the code ${room} right now.`, true); return; }
    // Mid-game this is nearly always a blip of the TV's connection.
    veil('The TV lost its connection', 'Hold on, it is coming back.');
    tvOffTimer = setTimeout(() => {
      if (!tvOn) veil('The TV is still away', `No game is open with the code ${room} right now.`, true);
    }, 30000);
  } else if (m.t === 'view') {
    seenView = true;
    veil(null);
    showMe(m.me);
    if (outbox && m.view.id === outbox.id) resend();
    else outbox = null;
    render(m.view);
  }
}

function showMe(me) {
  if (!me) return;
  $('#bar').hidden = false;
  $('#me-bauble').style.setProperty('--c', me.color);
  $('#me-initial').textContent = me.initial || '?';
  $('#me-name').textContent = me.name;
  $('#me-score').textContent = [me.score ? `${me.score} pts` : '', me.rank || ''].filter(Boolean).join(' · ');
  $('#hostbar').hidden = !me.host;
}

// ---------- Host controls during play ----------
$('#host-skip').addEventListener('click', () => send({ t: 'host', action: 'skip' }));
$('#host-end').addEventListener('click', () => {
  if (confirm('End the game now and show the final scores?')) send({ t: 'host', action: 'end' });
});

// ---------- Views ----------
// Counts down the time the TV allows. Just before the TV closes the question,
// onEnd runs so that unfinished work is sent instead of lost.
function countdown(view, onTick, onEnd) {
  if (!view.left) return;
  viewEnd = Date.now() + view.left * 1000;
  const tick = () => {
    const ms = viewEnd - Date.now();
    onTick(Math.max(0, Math.ceil(ms / 1000)));
    if (ms <= 1500) { clearInterval(viewTimer); viewTimer = null; if (onEnd) onEnd(); }
  };
  viewTimer = setInterval(tick, 250);
  tick();
}

function render(view) {
  // The TV re-sends the current view after a reconnect, or with less time when
  // most people have answered. Keep the screen as it is, so a half-done drawing
  // or answer is not wiped, and only fix the clock.
  if (view.id && view.id === shownId) {
    if (viewTimer && view.left) viewEnd = Date.now() + view.left * 1000;
    if (onRetime) onRetime();
    return;
  }
  shownId = view.id || null;
  onRetime = null;
  clearInterval(viewTimer);
  viewTimer = null;
  if (view.kind === 'wait') {
    screen(el('div', { class: 'center' },
      el('h1', { class: 'big display', text: view.title }),
      el('p', { class: 'hint', text: view.text || '' })));
  } else if (view.kind === 'lobby') {
    lobbyView(view);
  } else if (view.kind === 'text') {
    textView(view);
  } else if (view.kind === 'choice') {
    choiceView(view);
  } else if (view.kind === 'draw') {
    drawView(view);
  }
}

function lobbyView(view) {
  const count = `${view.players} ${view.players === 1 ? 'player' : 'players'} in the room.`;
  const buttons = view.games.map((g) =>
    el('button', { class: 'btn paper', onclick: () => send({ t: 'start', games: [g.id] }) },
      el('div', { text: g.name }),
      el('div', { style: 'font-size:15px;font-weight:400', text: g.blurb })));
  const first = [];
  if (view.resume) {
    first.push(el('button', { class: 'btn green', text: `Continue the game (${view.resume} ${view.resume === 1 ? 'round' : 'rounds'} left)`, onclick: () => send({ t: 'continue' }) }));
  }
  if (view.games.length > 1) {
    first.push(el('button', { class: view.resume ? 'btn' : 'btn green', text: view.resume ? 'Start over' : 'Play the whole pack', onclick: () => send({ t: 'start' }) }));
  }
  screen(el('div', { class: 'center' },
    el('h1', { class: 'big display', text: "You're the host" }),
    el('p', { class: 'hint', text: `${count} Start when everyone is in. During the game you can skip a step or end the game from the bar at the bottom.` }),
    el('div', { class: 'stack' }, ...first, ...buttons)));
}

function textView(view) {
  const max = view.max || 80;
  const box = el('textarea', { class: 'field', maxlength: String(max), placeholder: view.placeholder || '', enterkeyhint: 'send', 'aria-label': 'Your answer' });
  const count = el('div', { class: 'count', text: `0 / ${max}` });
  const problem = el('p', { class: 'error' });
  const button = el('button', { class: 'btn green send', text: 'Send' });
  const saved = drafts.get(view.id);
  if (typeof saved === 'string') box.value = saved.slice(0, max);
  const changed = () => {
    count.textContent = `${box.value.length} / ${max}`;
    problem.textContent = '';
    drafts.set(view.id, box.value);
  };
  count.textContent = `${box.value.length} / ${max}`;
  box.addEventListener('input', changed);
  const submit = (quiet) => {
    const value = box.value.replace(/\s+/g, ' ').trim();
    if (!value) { if (!quiet) problem.textContent = 'Write something first.'; return; }
    button.disabled = true;
    button.textContent = 'Sending…';
    answer(view.id, value);
    unstick(view.id, button, 'Send again');
  };
  button.addEventListener('click', () => submit(false));
  // Answers are one line, so Enter sends instead of starting a new line.
  box.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); submit(false); } });
  const parts = [el('div', { class: view.drawing ? 'card prompt small' : 'card prompt', text: view.prompt })];
  let look = null;
  if (view.drawing) {
    look = el('canvas', { class: 'look', 'aria-label': 'The drawing to write about' });
    parts.push(look);
  }
  parts.push(box, count);
  if (view.idea) {
    parts.push(el('button', { class: 'chip idea', text: "Stuck? Use Santa's idea", onclick: () => { box.value = view.idea.slice(0, max); changed(); } }));
  }
  screen(...parts, problem, button);
  if (look) requestAnimationFrame(() => Draw.render(look, view.drawing));
  countdown(view, (s) => { if (!button.disabled) button.textContent = `Send · ${s}`; }, () => submit(true));
}

// If the TV has not confirmed an answer after a few seconds, let it be sent again.
function unstick(id, button, label) {
  setTimeout(() => {
    if (shownId !== id || !button.isConnected) return;
    button.disabled = false;
    button.textContent = label;
  }, 4000);
}

function choiceView(view) {
  const clock = el('div', { class: 'clock' });
  const status = el('p', { class: 'error' });
  let retry = null;
  const buttons = view.options.map((text, index) => el('button', {
    class: 'btn paper option',
    onclick: () => {
      // Show at once that the vote is on its way, and let it be tapped again if it gets lost.
      buttons.forEach((b, i) => { b.disabled = true; b.classList.toggle('picked', i === index); });
      status.textContent = 'Sending…';
      answer(view.id, index);
      clearTimeout(retry);
      retry = setTimeout(() => {
        if (shownId !== view.id) return;
        buttons.forEach((b) => { b.disabled = false; b.classList.remove('picked'); });
        status.textContent = 'Not delivered. Tap again.';
        outbox = null;
        if (ws) ws.close();
      }, 3000);
    },
  },
  ...(view.nums ? [el('span', { class: 'num', text: String(view.nums[index]) })] : []),
  el('span', { class: 'label', text })));
  screen(
    el('div', { class: 'card prompt' }, el('span', { text: view.prompt }), clock),
    el('p', { class: 'hint', text: view.nums ? 'The numbers match the TV.' : '' }),
    el('div', { class: 'stack' }, ...buttons),
    status);
  countdown(view, (s) => { clock.textContent = `${s} s`; }, null);
}

function drawView(view) {
  const blank = view.template === 'blank';
  const drawing = { tpl: blank ? 'blank' : 'sweater', base: 0, ops: [] };
  const saved = drafts.get(view.id);
  if (saved && Array.isArray(saved.ops)) { drawing.ops = saved.ops; drawing.base = saved.base || 0; }
  const keep = () => drafts.set(view.id, { ops: drawing.ops, base: drawing.base });
  let color = blank ? 1 : 0; // ink on paper, white on wool
  let size = 0;
  let stamp = null;
  let stampSize = 1;
  let current = null;
  let pointer = null; // only one finger draws at a time
  let repaint = null;
  let queued = false;
  const paint = () => {
    if (queued || !repaint) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; repaint(); });
  };

  const canvas = el('canvas', { class: 'easel', 'aria-label': 'Your drawing. Draw with your finger.' });
  const problem = el('p', { class: 'error' });
  const button = el('button', { class: 'btn green send', text: 'Done' });
  const full = 'This drawing is full. Undo something first.';

  const dots = Draw.COLORS.map((c, i) => el('button', { class: 'dot', style: `background:${c}`, 'aria-label': `Colour ${i + 1}` }));
  const stamps = view.stamps === false ? [] : STAMPS.map((s) => el('button', { 'aria-label': `Stamp: ${s.label}` }, el('img', { src: s.src, alt: '', draggable: 'false' })));
  const wool = Draw.WOOL.map((c, i) => el('button', { class: 'dot wool', style: `background:${c}`, 'aria-label': `Wool colour ${i + 1}` }));
  const sizeBtn = el('button', { class: 'chip', text: 'Thin pen' });
  const stampBtn = el('button', { class: 'chip', text: 'Stamp: M' });
  const undoBtn = el('button', { class: 'chip big', text: 'Undo' });
  const mark = () => {
    dots.forEach((d, i) => d.classList.toggle('on', stamp === null && i === color));
    stamps.forEach((b, i) => b.classList.toggle('on', STAMPS[i].id === stamp));
    wool.forEach((w, i) => w.classList.toggle('on', i === drawing.base));
  };
  dots.forEach((d, i) => d.addEventListener('click', () => { color = i; stamp = null; mark(); }));
  stamps.forEach((b, i) => b.addEventListener('click', () => { stamp = stamp === STAMPS[i].id ? null : STAMPS[i].id; mark(); }));
  wool.forEach((w, i) => w.addEventListener('click', () => { drawing.base = i; mark(); paint(); keep(); }));
  sizeBtn.addEventListener('click', () => { size = 1 - size; sizeBtn.textContent = size ? 'Thick pen' : 'Thin pen'; });
  stampBtn.addEventListener('click', () => { stampSize = (stampSize + 1) % 3; stampBtn.textContent = `Stamp: ${'SML'[stampSize]}`; });
  const at = (e) => {
    const r = canvas.getBoundingClientRect();
    const unit = (v) => Math.max(0, Math.min(1000, Math.round(v * 1000)));
    return [unit((e.clientX - r.left) / r.width), unit((e.clientY - r.top) / r.height)];
  };
  // The TV keeps at most Draw.MAX_TOTAL numbers of ink, so the phone stops there too, and says so.
  let used = Draw.size(drawing);
  const hasInk = () => drawing.ops.length < Draw.MAX_OPS && used < Draw.MAX_TOTAL - 2;
  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (pointer !== null) return;
    if (!hasInk()) { problem.textContent = full; return; }
    pointer = e.pointerId;
    canvas.setPointerCapture(e.pointerId);
    const [x, y] = at(e);
    current = stamp
      ? { t: 'i', id: stamp, x, y, s: stampSize, r: Math.round(Math.random() * 24 - 12) }
      : { t: 's', c: color, w: size, p: [x, y] };
    if (current.t === 's') used += 2;
    drawing.ops.push(current);
    problem.textContent = '';
    paint();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!current || e.pointerId !== pointer) return;
    const [x, y] = at(e);
    if (current.t === 'i') { current.x = x; current.y = y; }
    else {
      const p = current.p;
      const dx = x - p[p.length - 2];
      const dy = y - p[p.length - 1];
      if (dx * dx + dy * dy < 36) return;
      if (used >= Draw.MAX_TOTAL - 2) { problem.textContent = full; return; }
      if (p.length >= Draw.MAX_STROKE) {
        // A long stroke carries on as a new one instead of stopping mid-line.
        if (drawing.ops.length >= Draw.MAX_OPS) { problem.textContent = full; return; }
        current = { t: 's', c: current.c, w: current.w, p: [p[p.length - 2], p[p.length - 1]] };
        drawing.ops.push(current);
        used += 2;
      }
      current.p.push(x, y);
      used += 2;
    }
    paint();
  });
  const lift = (e) => {
    if (e.pointerId !== pointer) return;
    pointer = null;
    if (current) keep();
    current = null;
  };
  canvas.addEventListener('pointerup', lift);
  canvas.addEventListener('pointercancel', lift);
  undoBtn.addEventListener('click', () => { drawing.ops.pop(); used = Draw.size(drawing); problem.textContent = ''; paint(); keep(); });

  const submit = (quiet) => {
    if (!drawing.ops.length) { if (!quiet) problem.textContent = 'Draw something first.'; return; }
    button.disabled = true;
    button.textContent = 'Sending…';
    answer(view.id, drawing);
    unstick(view.id, button, 'Send again');
  };
  button.addEventListener('click', () => submit(false));

  screen(
    el('p', { class: 'hint', text: view.prompt }),
    canvas,
    el('div', { class: 'tools' }, ...dots),
    el('div', { class: 'tools' }, sizeBtn, undoBtn, ...(blank ? [] : wool)),
    ...(stamps.length ? [el('div', { class: 'tray' }, ...stamps), el('div', { class: 'tools' }, stampBtn)] : []),
    problem,
    button);
  mark();
  requestAnimationFrame(() => { repaint = Draw.render(canvas, drawing); });
  countdown(view, (s) => { if (!button.disabled) button.textContent = `Done · ${s}`; }, () => submit(true));
}

// Keeps the screen awake while playing, where the browser allows it. The lock
// is dropped whenever the page is hidden, so ask again when it is back.
let wakeLock = null;
async function stayAwake() {
  if (!navigator.wakeLock || document.visibilityState !== 'visible' || wakeLock) return;
  try {
    wakeLock = await navigator.wakeLock.request('screen');
    wakeLock.addEventListener('release', () => { wakeLock = null; });
  } catch {}
}
addEventListener('pointerdown', stayAwake);
document.addEventListener('visibilitychange', () => {
  stayAwake();
  // Coming back from another app: reconnect at once if the socket died meanwhile.
  if (document.visibilityState === 'visible' && joined && (!ws || ws.readyState > 1)) connect();
});

// ---------- Start ----------
(async () => {
  // On Slopfest the signed-in person's name comes from the platform.
  if (!name) {
    try {
      const res = await fetch('/.slopfest/me');
      if (res.ok) name = String((await res.json()).name || '').slice(0, 16);
    } catch {}
  }
  if (query.get('name')) name = query.get('name').slice(0, 16);
  if (room.length === 4 && name) connect();
  else joinScreen();
})();
