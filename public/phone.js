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
let viewTimer = null;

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

function screen(...children) { $('#main').replaceChildren(...children); }

function veil(title, text, canLeave = false) {
  $('#veil').hidden = !title;
  $('#veil-title').textContent = title || '';
  $('#veil-text').textContent = text || '';
  $('#veil-btn').hidden = !canLeave;
}
$('#veil-btn').addEventListener('click', () => {
  joined = false;
  if (ws) ws.close();
  veil(null);
  joinScreen();
});

// ---------- Joining ----------
function joinScreen(error = '') {
  $('#bar').hidden = true;
  const code = el('input', { class: 'field code', maxlength: '4', placeholder: 'CODE', value: room, autocapitalize: 'characters', autocomplete: 'off', 'aria-label': 'Room code' });
  const who = el('input', { class: 'field', maxlength: '16', placeholder: 'Your name', value: name, autocomplete: 'off', 'aria-label': 'Your name' });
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
  screen(el('div', { class: 'center' },
    el('h1', { class: 'big display', text: "Santa's Party Pack" }),
    el('p', { class: 'hint', text: 'Enter the room code from the TV.' }),
    code, who, problem,
    el('button', { class: 'btn green', text: 'Join', onclick: go })));
}

function connect() {
  joined = true;
  veil('Joining', `Room ${room}`);
  const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
  const q = new URLSearchParams({ role: 'phone', room, pid, name });
  ws = new WebSocket(`${proto}//${location.host}/ws?${q}`);
  ws.onopen = () => send({ t: 'hello' });
  ws.onmessage = (e) => { try { onMessage(JSON.parse(e.data)); } catch (err) { console.error(err); } };
  ws.onclose = () => {
    if (!joined) return;
    veil('Reconnecting', 'Hold on.');
    setTimeout(() => { if (joined) connect(); }, 1000);
  };
}

function send(msg) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(msg)); }

function onMessage(m) {
  if (m.t === 'tv') {
    tvOn = m.on;
    if (tvOn) veil(null);
    else veil('Waiting for the TV', `No game is open with the code ${room} right now.`, true);
  } else if (m.t === 'view') {
    veil(null);
    showMe(m.me);
    render(m.view);
  }
}

function showMe(me) {
  if (!me) return;
  $('#bar').hidden = false;
  $('#me-bauble').style.setProperty('--c', me.color);
  $('#me-initial').textContent = me.name.trim().charAt(0).toUpperCase() || '?';
  $('#me-name').textContent = me.name;
  $('#me-score').textContent = me.score ? `${me.score} pts` : '';
}

// ---------- Views ----------
// Counts down the time the TV allows. Just before the TV closes the question,
// onEnd runs so that unfinished work is sent instead of lost.
function countdown(view, onTick, onEnd) {
  if (!view.left) return;
  const end = Date.now() + view.left * 1000;
  const tick = () => {
    const ms = end - Date.now();
    onTick(Math.max(0, Math.ceil(ms / 1000)));
    if (ms <= 1500) { clearInterval(viewTimer); viewTimer = null; onEnd(); }
  };
  viewTimer = setInterval(tick, 250);
  tick();
}

function render(view) {
  clearInterval(viewTimer);
  viewTimer = null;
  if (view.kind === 'wait') {
    screen(el('div', { class: 'center' },
      el('h1', { class: 'big display', text: view.title }),
      el('p', { class: 'hint', text: view.text || '' })));
  } else if (view.kind === 'lobby') {
    const count = `${view.players} ${view.players === 1 ? 'player' : 'players'} in the room.`;
    const buttons = view.games.map((g) =>
      el('button', { class: 'btn paper', onclick: () => send({ t: 'start', games: [g.id] }) },
        el('div', { text: g.name }),
        el('div', { style: 'font-size:15px;font-weight:400', text: g.blurb })));
    screen(el('div', { class: 'center' },
      el('h1', { class: 'big display', text: "You're the host" }),
      el('p', { class: 'hint', text: `${count} Start when everyone is in.` }),
      el('div', { class: 'stack' },
        ...(view.games.length > 1
          ? [el('button', { class: 'btn green', text: 'Play the whole pack', onclick: () => send({ t: 'start' }) })]
          : []),
        ...buttons)));
  } else if (view.kind === 'text') {
    textView(view);
  } else if (view.kind === 'choice') {
    screen(
      el('div', { class: 'card prompt', text: view.prompt }),
      el('div', { class: 'stack' }, ...view.options.map((text, index) =>
        el('button', { class: 'btn paper', text, onclick: () => send({ t: 'answer', id: view.id, value: index }) }))));
  } else if (view.kind === 'draw') {
    drawView(view);
  }
}

function textView(view) {
  const max = view.max || 80;
  const box = el('textarea', { class: 'field', maxlength: String(max), placeholder: view.placeholder || '', 'aria-label': 'Your answer' });
  const count = el('div', { class: 'count', text: `0 / ${max}` });
  const problem = el('p', { class: 'error' });
  const button = el('button', { class: 'btn green', text: 'Send' });
  box.addEventListener('input', () => { count.textContent = `${box.value.length} / ${max}`; problem.textContent = ''; });
  const submit = (quiet) => {
    const value = box.value.trim();
    if (!value) { if (!quiet) problem.textContent = 'Write something first.'; return; }
    send({ t: 'answer', id: view.id, value });
  };
  button.addEventListener('click', () => submit(false));
  const parts = [el('div', { class: view.drawing ? 'card prompt small' : 'card prompt', text: view.prompt })];
  let look = null;
  if (view.drawing) {
    look = el('canvas', { class: 'look', 'aria-label': 'The drawing to write about' });
    parts.push(look);
  }
  screen(...parts, box, count, problem, button);
  if (look) requestAnimationFrame(() => Draw.render(look, view.drawing));
  countdown(view, (s) => { button.textContent = `Send · ${s}`; }, () => submit(true));
}

function drawView(view) {
  const blank = view.template === 'blank';
  const drawing = { tpl: blank ? 'blank' : 'sweater', base: 0, ops: [] };
  let color = blank ? 1 : 0; // ink on paper, white on wool
  let size = 0;
  let stamp = null;
  let stampSize = 1;
  let current = null;
  let repaint = null;
  let queued = false;
  const paint = () => {
    if (queued || !repaint) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; repaint(); });
  };

  const canvas = el('canvas', { class: 'easel', 'aria-label': 'Your drawing. Draw with your finger.' });
  const problem = el('p', { class: 'error' });
  const button = el('button', { class: 'btn green', text: 'Done' });

  const dots = Draw.COLORS.map((c, i) => el('button', { class: 'dot', style: `background:${c}`, 'aria-label': `Colour ${i + 1}` }));
  const stamps = STAMPS.map((s) => el('button', { 'aria-label': `Stamp: ${s.label}` }, el('img', { src: s.src, alt: '' })));
  const wool = Draw.WOOL.map((c, i) => el('button', { class: 'dot wool', style: `background:${c}`, 'aria-label': `Wool colour ${i + 1}` }));
  const sizeBtn = el('button', { class: 'chip', text: 'Thin pen' });
  const stampBtn = el('button', { class: 'chip', text: 'Stamp: M' });
  const undoBtn = el('button', { class: 'chip', text: 'Undo' });
  const mark = () => {
    dots.forEach((d, i) => d.classList.toggle('on', stamp === null && i === color));
    stamps.forEach((b, i) => b.classList.toggle('on', STAMPS[i].id === stamp));
    wool.forEach((w, i) => w.classList.toggle('on', i === drawing.base));
  };
  dots.forEach((d, i) => d.addEventListener('click', () => { color = i; stamp = null; mark(); }));
  stamps.forEach((b, i) => b.addEventListener('click', () => { stamp = stamp === STAMPS[i].id ? null : STAMPS[i].id; mark(); }));
  wool.forEach((w, i) => w.addEventListener('click', () => { drawing.base = i; mark(); paint(); }));
  sizeBtn.addEventListener('click', () => { size = 1 - size; sizeBtn.textContent = size ? 'Thick pen' : 'Thin pen'; });
  stampBtn.addEventListener('click', () => { stampSize = (stampSize + 1) % 3; stampBtn.textContent = `Stamp: ${'SML'[stampSize]}`; });
  undoBtn.addEventListener('click', () => { drawing.ops.pop(); problem.textContent = ''; paint(); });

  const at = (e) => {
    const r = canvas.getBoundingClientRect();
    const unit = (v) => Math.max(0, Math.min(1000, Math.round(v * 1000)));
    return [unit((e.clientX - r.left) / r.width), unit((e.clientY - r.top) / r.height)];
  };
  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (drawing.ops.length >= Draw.MAX_OPS) { problem.textContent = 'This drawing is full. Undo something first.'; return; }
    canvas.setPointerCapture(e.pointerId);
    const [x, y] = at(e);
    current = stamp
      ? { t: 'i', id: stamp, x, y, s: stampSize, r: Math.round(Math.random() * 24 - 12) }
      : { t: 's', c: color, w: size, p: [x, y] };
    drawing.ops.push(current);
    problem.textContent = '';
    paint();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!current) return;
    const [x, y] = at(e);
    if (current.t === 'i') { current.x = x; current.y = y; }
    else {
      const p = current.p;
      const dx = x - p[p.length - 2];
      const dy = y - p[p.length - 1];
      if (dx * dx + dy * dy < 36 || p.length >= Draw.MAX_STROKE) return;
      p.push(x, y);
    }
    paint();
  });
  const lift = () => { current = null; };
  canvas.addEventListener('pointerup', lift);
  canvas.addEventListener('pointercancel', lift);

  const submit = (quiet) => {
    if (!drawing.ops.length) { if (!quiet) problem.textContent = 'Draw something first.'; return; }
    send({ t: 'answer', id: view.id, value: drawing });
  };
  button.addEventListener('click', () => submit(false));

  screen(
    el('p', { class: 'hint', text: view.prompt }),
    canvas,
    el('div', { class: 'tools' }, ...dots),
    el('div', { class: 'tools' }, sizeBtn, undoBtn, ...(blank ? [] : wool)),
    el('div', { class: 'tray' }, ...stamps),
    el('div', { class: 'tools' }, stampBtn, problem),
    button);
  mark();
  requestAnimationFrame(() => { repaint = Draw.render(canvas, drawing); });
  countdown(view, (s) => { button.textContent = `Done · ${s}`; }, () => submit(true));
}

// Keeps the screen awake while playing, where the browser allows it.
addEventListener('pointerdown', () => {
  if (navigator.wakeLock) navigator.wakeLock.request('screen').catch(() => {});
}, { once: true });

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
