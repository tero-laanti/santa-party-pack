// The phone is a thin screen: it joins a room, shows whichever view the TV
// sends (wait, text, choice, draw, intro, break, and the kinds that the files in
// rounds/ add) and sends the answer back. Around the view it shows who you are,
// your secret mission, and for the host the controls.
//
// The look is Paperitonttu (public/paper/): the page is the night table, and the
// screens of this file and the lobby are cut paper. screen() is the plain way in, with
// no paper and no motion, for markup that is not a paper screen.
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
let shownKind = null; // and its kind
let outbox = null; // the answer sent for the question on screen, until the TV confirms it
let onRetime = null; // lets the screen on show a new deadline
let onUpdate = null; // lets the screen on take a newer version of its view (live views)
let heard = Date.now();
let tvOffTimer = null;
let me = null; // about you, from the TV: name, score, mission, host controls
// Your answers to the seven lobby questions (Doll.QUESTIONS), each 0, 1, 2 or null.
// deckAnswers is set while the lobby is on screen, and sent again after a reconnect.
// myAnswers is what your tonttu and your hat are cut from, all night.
let deckAnswers = null;
let myAnswers = null;
let myHat = null; // the hat the TV gave you in the lobby, if it said: { seat } or { colour }
let lastSent = null; // what you sent last, for the wait after it
const sync = { id: null, offset: null, rtt: Infinity }; // the TV's clock, for taps that must be timed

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
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') node.className = v;
    else if (k === 'text') node.textContent = v;
    else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v === true ? '' : v);
  }
  node.append(...children.filter((c) => c !== null && c !== undefined && c !== false));
  return node;
}
// Markup this page made itself (a round's picture), never text from other people.
function art(cls, html) {
  const box = el('div', { class: cls });
  box.innerHTML = html;
  return box;
}
const firstChar = (s) => (Array.from(String(s).trim())[0] || '?').toUpperCase();
const joinAnd = (items) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);
// The letters on a bauble come from the TV, which knows who shares an initial.
const lettersOf = (p) => String(p.initial || '').trim().slice(0, 24) || firstChar(p.name);
const isTwo = (letters) => (typeof Intl !== 'undefined' && Intl.Segmenter ? [...new Intl.Segmenter().segment(letters)] : Array.from(letters)).length > 1;
// The colour of those letters: dark on a light colour, light on a dark one (as on the TV).
function inkOn(color) {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(color || ''));
  if (!m) return 'var(--snow)';
  const hex = m[1].length === 3 ? m[1].replace(/./g, '$&$&') : m[1];
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.18 ? 'var(--ink)' : 'var(--snow)';
}
// A player as the old look draws one, for the rounds that are not converted yet.
const bauble = (p) => {
  const letters = lettersOf(p);
  return el('span', { class: `bauble${isTwo(letters) ? ' two' : ''}`, style: `--c:${p.color};color:${inkOn(p.color)}` }, el('span', { text: letters }));
};

// ---------- Paper ----------
// The page is the table. Tiles and fonts load while the first screen is built, and the
// pieces are cut as soon as they are in.
const paper = typeof Parts !== 'undefined' && typeof Paper !== 'undefined';
const moving = () => typeof Motion !== 'undefined';
if (paper) Parts.start({ kind: 'phone', table: document.body }).then(() => { if (!$('#bar').hidden) fitMyName(); }).catch((err) => console.warn('paper', err));
// Asks for pieces to be cut again: ones that were hidden, or that changed size.
function wake(root) {
  if (!paper || !root) return;
  const list = root.classList && root.classList.contains('p-piece') ? [root, ...root.querySelectorAll('.p-piece')] : [...root.querySelectorAll('.p-piece')];
  for (const p of list) if (!p.classList.contains('p-painted') || p.offsetWidth !== p._w || p.offsetHeight !== p._h) Parts.request(p);
}
const painted = () => (paper ? Parts.painted() : Promise.resolve());
// A paper key inside a real button. The button is what a thumb, a keyboard and a
// screen reader use; the key is the paper they see. kind: 'main' for the one big
// straw strip of a screen, 'second' for a birch tag, '' for a square key.
function key(label, o = {}) {
  const attrs = { role: 'none', tabindex: '-1', seed: o.seed, tilt: o.tilt, paper: o.paper, lift: o.lift };
  if (o.kind !== '') attrs[o.kind || 'second'] = true;
  const lab = typeof label === 'string' ? el('span', { class: 'ph-lab', text: label }) : label;
  const face = el('p-key', attrs, ...(Array.isArray(lab) ? lab : [lab]));
  const b = el('button', { class: `ph-btn ${o.cls || ''}`.trim(), type: 'button', id: o.id, 'aria-label': o.aria }, face);
  // A tap on the paper of a key that is off does nothing, whatever the browser does with it.
  b.addEventListener('click', (e) => { if (b.disabled) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  if (o.onclick) b.addEventListener('click', o.onclick);
  b.face = face;
  return b;
}
// o.cls adds classes to the button: it never takes away ph-send and send.
const mainKey = (label, o = {}) => key(label, { kind: 'main', tilt: -0.4, lift: 2, ...o, cls: `ph-send send ${o.cls || ''}`.trim() });
// A short buzz of the phone (ms, or a pattern). Only once someone has touched the page: before that
// Chrome refuses it and says so in the console. A phone that can't buzz just doesn't.
function buzz(pattern) {
  if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(pattern);
}
// A key that can't be pressed lies in the shade. shade: false keeps the paper as it is.
function setOff(b, off, shade = true) {
  b.disabled = !!off;
  if (b.face) b.face.toggleAttribute('disabled', !!off && shade);
}
function setLabel(b, text) {
  const lab = b.querySelector('.ph-lab');
  if (lab && lab.textContent !== text) { lab.textContent = text; if (b.face && !b.face.hasAttribute('main')) wake(b.face); }
}
// Cut letters for a title, one word a piece, so a long one can take two lines, and the
// lines come out even. A long word is cut smaller. A title too long even for that is painted.
function cutTitle(text, cls = '') {
  const t = String(text || '').trim();
  if (!t) return null;
  const words = t.split(/\s+/);
  const longest = Math.max(...words.map((w) => Array.from(w).length));
  // A word of wide letters (sixteen W's) is measured: cut at 30 px it must fit a 360 px phone.
  const wide = paper && Paper.textWidth && words.some((w) => Paper.textWidth(w, 30, Paper.token('--font-cut'), 900) > 312);
  if (t.length > 26 || longest > 16 || wide) return el('h1', { class: `ph-title p-paint ${cls}`.trim(), text: t });
  const size = longest > 12 ? 'small' : longest > 10 ? 'mid' : '';
  const h = el('h1', { class: `ph-cut ${cls} ${size}`.replace(/\s+/g, ' ').trim(), 'aria-label': t });
  words.forEach((w, i) => { if (i) h.append(' '); h.append(el('p-word', { seed: 600 + i * 7 + t.length }, w)); });
  return h;
}
// Painted words on the table.
const paint = (tag, cls, text) => el(tag, { class: `${cls} p-paint`, text });
// What went wrong on a screen, under its answers: pale words on a torn lingonberry slip, as red
// is for losses and failures and lingonberry words can't be read on the night table. Calm news
// that is no failure, such as "Sending…", is soft paint on the table. A nudge, such as "Tap one
// first.", is nothing lost: ink on a birch slip. line.say(text, how): how is true for calm news,
// 'hint' for a nudge, and nothing for a failure.
function statusLine(seed = 366) {
  const words = el('span');
  const slip = el('p-sheet', { class: 'ph-slip', paper: 'lingon', torn: true, tilt: '-0.6', seed: String(seed), hidden: true }, words);
  const calm = el('span', { class: 'ph-calm p-paint', hidden: true });
  const line = el('div', { class: 'ph-error', role: 'status' }, slip, calm);
  line.say = (text, how = false) => {
    const t = String(text || '');
    const quiet = how === true;
    line.classList.toggle('on', !!t);
    calm.hidden = !t || !quiet;
    slip.hidden = !t || quiet;
    if (quiet) { calm.textContent = t; return; }
    const paper = how === 'hint' ? 'birch' : 'lingon';
    if (t && (words.textContent !== t || slip.getAttribute('paper') !== paper)) { slip.setAttribute('paper', paper); words.textContent = t; wake(slip); }
    else if (t) wake(slip);
  };
  return line;
}

// ---------- Screens ----------
// Markup that is not a paper screen: put in as it is, on the night table.
function screen(...children) {
  begin('legacy');
  const main = $('#main');
  main.replaceChildren(...children.filter(Boolean));
  main.scrollTop = 0;
}
// A paper screen: one root element, cut, fitted and dropped onto the table.
// o.after(root) runs once it is in the page and before it is cut: the place to size things.
// o.landed(root) runs once its pieces have landed (at once when nothing moves): the place
// for a piece that comes after them, such as the sticker on your tag.
// o.dock: the Host tab may lie beside the screen's straw strip (see dock).
// o.skip: a selector for pieces that don't drop in with the rest (one that starts hidden and
// comes later); see Motion.scene.
let screenSeq = 0;
function paperScreen(root, o = {}) {
  begin('paper');
  const main = $('#main');
  main.replaceChildren(root);
  main.scrollTop = 0;
  docking = !!o.dock;
  dock();
  if (paper) Parts.fitNames(root);
  if (o.after) o.after(root);
  const seq = ++screenSeq;
  const landed = () => { if (o.landed && seq === screenSeq && root.isConnected) o.landed(root); };
  if (o.drop !== false && paper && moving()) painted().then(() => (seq === screenSeq && root.isConnected ? Motion.scene(root, { max: 560, skip: o.skip }) : null)).then(landed);
  else if (o.landed) (paper ? painted() : Promise.resolve()).then(landed);
  return root;
}
function begin(kind) {
  // A host strip that went away during the last question gives its space back now.
  if (barGone) { barGone = false; $('#hostbar').hidden = true; $('#hostbar').style.visibility = ''; }
  docking = false;
  shiftedAt = -Infinity;
  const main = $('#main');
  main.classList.toggle('ph-paper', kind === 'paper');
  main.classList.toggle('ph-legacy', kind === 'legacy');
  if (paper && moving()) Motion.stopAll(main);
}

// The strips around a question can change while you answer it: you become the
// stand-in host, say. The question shouldn't move under your thumb, so a round
// in the old look scrolls by as much as it moved. When it can't, taps wait a moment.
let barGone = false; // the host strip is gone but keeps its space until the next screen
// The Host tab lies beside the screen's straw strip, in its row, when the host's strip has
// nothing else on it: the screen gets the strip's row back, which a vote of eight long answers
// needs on a small phone. A screen says it may (paperScreen's o.dock). A strip that went away
// mid-question stays docked, so nothing moves under a thumb.
let docking = false;
function dock() {
  const strip = $('#hostbar');
  const send = docking && $('#main > .ph-screen > .ph-send:last-child');
  const alone = !strip.hidden && $('#host-break').hidden && $('#host-start').hidden && $('#host-back').hidden && $('#host-next').hidden;
  document.body.classList.toggle('ph-docked', !!(send && alone));
}
let shiftedAt = -Infinity; // when the view last moved by itself
function steady(change) {
  const main = $('#main');
  const top = main.getBoundingClientRect().top;
  const bottom = main.getBoundingClientRect().bottom;
  change();
  const r = main.getBoundingClientRect();
  const moved = r.top - top;
  if (r.bottom !== bottom) shiftedAt = performance.now();
  if (!moved) return;
  const want = main.scrollTop + moved;
  main.scrollTop = want;
  if (Math.abs(main.scrollTop - want) >= 1) shiftedAt = performance.now();
}
for (const box of [$('#main'), $('#hostbar')]) box.addEventListener('click', (e) => {
  if (performance.now() - shiftedAt < 400) { e.stopPropagation(); e.preventDefault(); }
}, true);
// A paper screen that changes size (the host strip came or went, the keyboard opened) fits
// its tonttu again, and its pieces are cut again at their new size.
if (window.ResizeObserver) {
  new ResizeObserver(() => {
    const main = $('#main');
    if (!main.classList.contains('ph-paper')) return;
    for (const box of main.querySelectorAll('.ph-elfbox')) fitElf(box);
    for (const list of main.querySelectorAll('.ph-options')) if (list.refit) list.refit();
    wake(main);
  }).observe($('#main'));
}

// ---------- Trouble: a slip with a stamp, and a tag to change the room code ----------
const VEIL_STAMPS = { Joining: 'CHECKING IN', Reconnecting: 'NO SIGNAL', 'Waiting for the TV': 'NO GAME YET', 'Open in another tab': 'IN USE' };
let veilAction = null;
function veil(title, text, canLeave = false, button = null) {
  const box = $('#veil');
  box.hidden = !title;
  if (!title) return;
  const word = VEIL_STAMPS[title] || 'ON HOLD';
  const old = $('#veil-stamp');
  if (!old || old.textContent.trim() !== word) {
    const stamp = el('p-stamp', { id: 'veil-stamp', tilt: '-4', seed: '411' }, word);
    if (old) old.replaceWith(stamp); else $('#veil-slip').prepend(stamp);
  }
  $('#veil-title').textContent = title;
  $('#veil-text').textContent = text || '';
  const btn = $('#veil-btn');
  btn.hidden = !canLeave && !button;
  const label = button ? button.text : 'Change room code';
  if (btn.textContent.trim() !== label) {
    const face = el('p-key', { second: true, tilt: '0.9', seed: '412', role: 'none', tabindex: '-1' }, label);
    btn.replaceChildren(face);
    btn.face = face;
  }
  veilAction = button ? button.action : null;
  wake(box);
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
// The bare address opens this page, so a laptop or the TV's computer can land here too.
// A screen with a mouse and no touch, opened without a room code (the QR code has one),
// is asked first whether it is a phone or the TV.
const bigScreen = () => typeof matchMedia === 'function' && matchMedia('(pointer: fine)').matches && !matchMedia('(any-pointer: coarse)').matches;
function whichScreen() {
  paperScreen(el('div', { class: 'ph-screen ph-join ph-which' },
    cutTitle("Santa's Party Pack"),
    el('p-sheet', { class: 'ph-joinsheet', tilt: '-0.5', seed: '120' },
      el('p', { class: 'ph-label', text: 'Is this a phone, or the screen everyone watches?' })),
    el('div', { class: 'ph-grow' }),
    el('div', { class: 'ph-row middle' }, key('Play on this one', { seed: 122, tilt: 0.6, onclick: () => joinScreen() })),
    mainKey('This is the TV', { onclick: () => { location.href = '/index.html'; }, seed: 121 })));
}

function joinScreen(error = '') {
  $('#bar').hidden = true;
  $('#hostbar').hidden = true;
  document.body.classList.remove('ph-hosting');
  $('#host-note').hidden = true;
  closeSheet();
  const code = el('input', { maxlength: '4', value: room, autocapitalize: 'characters', autocomplete: 'off', autocorrect: 'off', spellcheck: 'false', inputmode: 'text', enterkeyhint: 'next', 'aria-label': 'Room code' });
  const cells = [0, 1, 2, 3].map(() => el('span', { class: 'ph-cell', 'aria-hidden': 'true' }));
  const showCode = () => {
    const v = code.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
    if (v !== code.value) code.value = v;
    cells.forEach((c, i) => { c.textContent = v[i] || ''; c.classList.toggle('at', document.activeElement === code && i === Math.min(v.length, 3)); });
  };
  code.addEventListener('input', () => { showCode(); tell(''); if (code.value.length === 4 && !who.value) who.focus(); });
  code.addEventListener('focus', showCode);
  code.addEventListener('blur', showCode);
  const who = el('input', { class: 'ph-field', maxlength: '16', placeholder: 'Your name', value: name, autocomplete: 'off', enterkeyhint: 'go', 'aria-label': 'Your name' });
  const problem = el('p', { class: 'ph-error', role: 'status', text: error });
  // The sheet grows by the line, so it is cut again at its new size.
  const tell = (text) => { if (problem.textContent === text) return; problem.textContent = text; wake(problem.closest('p-sheet')); };
  const go = () => {
    const c = code.value.trim().toUpperCase();
    const n = who.value.trim();
    if (c.length !== 4) { tell('Enter the four-letter code on the TV.'); return; }
    if (!n) { tell('Enter a name first.'); return; }
    room = c;
    name = n;
    store.set('name', name);
    connect();
  };
  who.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
  who.addEventListener('input', () => tell(''));
  paperScreen(el('div', { class: 'ph-screen ph-join' },
    cutTitle("Santa's Party Pack"),
    el('p-sheet', { class: 'ph-joinsheet', tilt: '-0.5', seed: '120' },
      el('p', { class: 'ph-label', text: 'Enter the room code from the TV.' }),
      el('label', { class: 'ph-code' }, code, ...cells),
      who,
      problem),
    // five tonttus cut from one strip wait on the table, until the keyboard needs the room
    el('div', { class: 'ph-garland', 'aria-hidden': 'true' }, el('p-chain', { count: '5', hats: '5', seed: '130' })),
    mainKey('Join', { onclick: go, seed: 121 })));
  showCode();
}

let openedAt = 0; // when the last connection opened
function connect() {
  joined = true;
  if (!seenView) veil('Joining', `Room ${room}`);
  const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
  const q = new URLSearchParams({ role: 'phone', room, pid, name });
  const sock = new WebSocket(`${proto}//${location.host}/ws?${q}`);
  let opened = false;
  ws = sock;
  heard = Date.now();
  sock.onopen = () => {
    opened = true;
    openedAt = Date.now();
    failures = 0;
    send({ t: 'hello' });
    if (deckAnswers) tellAnswers();
  };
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
// Live events go straight to the TV while a view is on screen (taps, a candle held).
const live = (id, v) => send({ t: 'live', id, v });
// Your lobby answers, for the TV to cut your tonttu from.
const tellAnswers = () => { if (deckAnswers) send({ t: 'orn', answers: deckAnswers.slice() }); };

// An answer is kept until the TV confirms it, and sent again whenever the TV
// may have missed it (it was away, or it shows the same question again).
// said, if given, is what the wait after it shows you sent: { label, text },
// such as { label: 'Your answer', text: 'A bucket' }.
function answer(id, value, said) {
  outbox = { id, value };
  send({ t: 'answer', id, value });
  if (said) lastSent = { label: String(said.label || ''), text: String(said.text || '') };
}
function resend() { if (outbox) send({ t: 'answer', id: outbox.id, value: outbox.value }); }

function onMessage(m) {
  if (m.t === 'replaced') {
    // The same player opened the game in another tab. Stop here instead of
    // taking turns kicking each other out.
    joined = false;
    ws = null;
    closeSheet();
    veil('Open in another tab', "You're playing in another tab or window.", false,
      { text: 'Play here instead', action: () => { veil(null); connect(); } });
  } else if (m.t === 'tv') {
    tvOn = m.on;
    clearTimeout(tvOffTimer);
    if (tvOn) {
      veil(null);
      resend();
      tellAnswers();
      return;
    }
    if (!seenView) {
      // Just after joining, the TV can be a moment behind (it may be opening the room too),
      // so it gets two seconds before the phone says there's no game.
      tvOffTimer = setTimeout(() => {
        if (!tvOn && !seenView) veil('Waiting for the TV', `No game is open with the code ${room} right now.`, true);
      }, Math.max(0, openedAt + 2000 - Date.now()));
      return;
    }
    // Mid-game this is nearly always a blip of the TV's connection.
    veil('The TV lost its connection', "Hold on, it's coming back.");
    tvOffTimer = setTimeout(() => {
      if (!tvOn) veil('The TV is still away', `No game is open with the code ${room} right now.`, true);
    }, 30000);
  } else if (m.t === 'me') {
    // Your header or the host controls changed without a new view, maybe with
    // a line about why (you just became the host, say).
    if (seenView) showMe(m.me);
    if (m.note) hostNote(m.note);
  } else if (m.t === 'view') {
    seenView = true;
    veil(null);
    showMe(m.me);
    if (outbox && m.view.id === outbox.id) resend();
    else outbox = null;
    render(m.view);
  } else if (m.t === 'pong') {
    // Keep the ping with the shortest round trip: its halfway point is the best guess of the TV's clock.
    if (m.id !== sync.id) return;
    const rtt = performance.now() - m.t0;
    if (rtt >= 0 && rtt < sync.rtt) { sync.rtt = rtt; sync.offset = m.tv - (m.t0 + rtt / 2); }
  }
}

// ---------- You: your tonttu, your hat and your answers ----------
// Your answers are kept with the room, so a reload keeps your hat as you cut it.
const answersKey = () => `answers-${room}`;
function loadAnswers() {
  try { const a = JSON.parse(store.get(answersKey()) || 'null'); return Array.isArray(a) && typeof Doll !== 'undefined' ? Doll.read(a) : null; } catch { return null; }
}
function saveAnswers(a) {
  myAnswers = a;
  store.set(answersKey(), JSON.stringify(a));
  meChanged();
}
// The hat the lobby view gives: a seat (0 to 15), a token (--hat-3 or hat-3), one of the
// sixteen colours, another colour, or a paper. Anything else is no hat, and the header's
// colour stands.
function hatOf(c) {
  if (c === undefined || c === null || c === '' || typeof Paper === 'undefined') return null;
  if (typeof c === 'number') return Number.isInteger(c) && c >= 0 ? { seat: c % 16 } : null;
  const s = String(c).trim();
  const m = /^(?:--)?hat-(\d{1,2})$/i.exec(s);
  if (m && Number(m[1]) >= 1) return { seat: (Number(m[1]) - 1) % 16 };
  if (/^\d{1,2}$/.test(s)) return { seat: Number(s) % 16 };
  if (/^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(s)) { const seat = Paper.seatOf(s); return seat >= 0 ? { seat } : { colour: s.toLowerCase() }; }
  if (Paper.PAPERS.includes(s)) return { colour: s };
  return null;
}
// You, as the paper pieces know you: player="me". Your hat is your seat's, as on the TV.
let meSig = '';
function meChanged() {
  if (!paper) return;
  const seat = me && me.color ? Paper.seatOf(me.color) : -1;
  const hat = myHat || (seat >= 0 ? { seat } : me && me.color ? { colour: me.color } : { seat: 0 });
  // what this phone cut, or else what the TV kept (another phone, or a reload that lost them)
  const code = myAnswers ? Doll.code(myAnswers) : (me && typeof me.answers === 'string' && me.answers) || '';
  const who = me ? me.name : name;
  const sig = JSON.stringify([hat, code, who]);
  if (sig === meSig) return;
  meSig = sig;
  Paper.setPlayers([{ pid: 'me', name: who, letters: me ? lettersOf(me) : firstChar(who), answers: code || null, ...(hat.colour ? { seat: 0, hat: { colour: hat.colour } } : { seat: hat.seat }) }]);
  // The hat in the header is cut again with the new look.
  // A nightcap's bobble hangs out to the right, so it gets more room before the name.
  const flops = code && Doll.look(code).shape === 'nightcap';
  $('#me-hatbox').replaceChildren(el('p-hat', { class: `ph-me-hat${flops ? ' flops' : ''}`, player: 'me', tilt: '-5', seed: '5745' }));
}

// ---------- The header and the host's strip ----------
function showMe(m) {
  if (!m) return;
  me = m;
  if (!myAnswers) myAnswers = loadAnswers();
  meChanged();
  const h = m.host;
  // A hold is for the question that was open when it started. If that question
  // closes by itself (or you stop being the host), the hold stops too.
  if (skipHold && (!h || h.phase !== 'play' || !h.open || h.step !== holdStep)) stopHold();
  steady(() => showBars(m));
  if (asking.host && (!h || h.phase !== sheet.phase)) unask();
  if (sheet.kind && (!h || h.phase !== sheet.phase)) closeSheet();
  else if (sheetData(h) !== sheet.data) refreshSheet();
}
// What the host's sheets show. The TV sends the host controls at every step,
// and a sheet is only built again when something in it changed, so a tap
// on it isn't lost.
const sheetData = (h) => JSON.stringify(h ? [h.phase, h.people, h.everyone, h.music, h.agents, h.players, h.resume, h.games, h.canBreak, h.breakAsked, h.done] : null);
let shownName = '';
function showBars(m) {
  const bar = $('#bar');
  const was = bar.hidden;
  bar.hidden = false;
  // Your points, with your place under them, once anyone has points.
  const score = $('#me-score');
  const ranked = !!m.rank;
  if (score.hidden === ranked) { score.hidden = !ranked; shownName = ''; }
  $('#me-points').innerHTML = ranked && paper ? Parts.digits(m.score) : ranked ? String(m.score) : '';
  $('#me-rank').textContent = (m.rank || '').replace(/^=/, 'joint ');   // the TV sends a tie as 'joint 3rd'; an older TV wrote =3rd
  const note = $('#me-mission');
  if (note.hidden !== !m.mission) { note.hidden = !m.mission; shownName = ''; }
  if (m.mission) {
    // A mission that is done is a straw note.
    const done = !!m.mission.done;
    if (done && note.getAttribute('paper') !== 'straw') note.setAttribute('paper', 'straw');
    if (!done && note.hasAttribute('paper')) note.removeAttribute('paper');
    note.setAttribute('aria-label', done ? 'Your mission is complete. Hold to see it.' : 'Hold to see your secret mission');
  } else $('#secret').hidden = true;
  if (m.name !== shownName || was) { shownName = m.name; $('#me-name').textContent = m.name; fitMyName(); }
  if (was) wake(bar); else wake(note);
  const h = m.host;
  const strip = $('#hostbar');
  if (!h && !strip.hidden && shownId && shownKind !== 'deck') {
    // Mid-question: the strip goes but keeps its space until the next screen.
    strip.style.visibility = 'hidden';
    barGone = true;
  } else {
    strip.hidden = !h;
    strip.style.visibility = '';
    barGone = false;
  }
  document.body.classList.toggle('ph-hosting', !!h);
  // Back to lobby shows once the winners and the awards are up, and takes taps
  // a second later, so a tap meant for something else can't throw the board away.
  // Without the host controls it's hidden too, so it waits that second again
  // when they come back.
  const back = $('#host-back');
  if (!h) back.hidden = true;
  if (h) {
    const lobby = h.phase === 'lobby';
    if (!skipping) $('#host-count').textContent = lobby ? `${h.players} in the room` : '';
    showStart();
    const skip = $('#host-skip');
    if (skip && !skipHold) {
      setLabel(skip, h.next ? 'Next' : h.open ? 'Hold to skip' : 'Skip this step');
      // Next is the step the screen waits for, so it is the straw key.
      if (skip.face && skip.face.hasAttribute('paper') !== !!h.next) { if (h.next) skip.face.setAttribute('paper', 'straw'); else skip.face.removeAttribute('paper'); }
    }
    const showBack = h.phase === 'final' && !!h.done;
    if (showBack && back.hidden) {
      setOff(back, true, false);
      clearTimeout(backTimer);
      backTimer = setTimeout(() => { setOff(back, false); }, 1000);
    }
    back.hidden = !showBack;
  }
  // A screen that waits for the host (the story, the rules, the scores, the mission
  // slips) has Next on the strip, so moving on never takes a trip to the Host sheet.
  const next = $('#host-next');
  const wants = !!(h && h.next);
  if (next.hidden === wants) { next.hidden = !wants; if (wants) wake(next); }
  // The break the host asked for stays in sight until the break starts.
  $('#host-break').hidden = !(h && h.phase === 'play' && h.breakAsked && shownKind !== 'break');
  document.body.classList.toggle('ph-has-mission', !!m.mission);
  dock();
  if (!strip.hidden) wake(strip);
}
// In the lobby the host's strip has a key to the round picker once your own tonttu is
// done. Before that the Host tab has it, and the questions have the screen to themselves.
function showStart() {
  const h = me && me.host;
  const b = $('#host-start');
  const on = !!(h && h.phase === 'lobby' && shownKind === 'deck' && typeof deckDone === 'function' && deckDone());
  if (b.hidden !== !on) { b.hidden = !on; if (on) wake(b); }
}
// A name that is too long for the header gets smaller, down to 16 px, and only a name
// that is still too long at 16 px takes two lines.
function fitMyName() {
  const box = $('#me-name');
  box.classList.remove('two');
  box.style.fontSize = '';
  if (!paper || $('#bar').hidden) return;
  box.setAttribute('data-fit', '16');
  const misfit = Parts.fitNames($('#bar'));
  box.removeAttribute('data-fit');
  if (!misfit.length) return;
  box.classList.add('two');
  box.style.fontSize = '16px';
}
addEventListener('resize', () => { if (!$('#bar').hidden) fitMyName(); });
// Your name or hat at the top: full screen, where the page could fill it and doesn't, and
// leaving the game (it asks first). Without full screen the tap asks about leaving at once.
// Not while you're out.
for (const id of ['#me-name', '#me-hatbox']) $(id).addEventListener('click', () => { if (me && !$('#main .ph-back')) meMenu(); });
function meMenu() {
  if (!canFill() || filling()) { askLeave(); return; }
  const box = $('#ask');
  asking.yes = null;
  asking.host = false;
  box.replaceChildren(
    el('div', { class: 'ph-grow' }),
    cutTitle(me.name),
    el('div', { class: 'ph-grow' }),
    mainKey('Full screen', { seed: 155, onclick: () => { unask(); fillScreen(); } }),
    el('div', { class: 'ph-row middle' },
      key('Leave the game', { seed: 156, tilt: -0.6, onclick: () => { unask(); askLeave(); } }),
      key('Go back', { seed: 152, tilt: 0.7, onclick: unask })));
  box.hidden = false;
  wake(box);
}

// ---------- Host controls ----------
// Skip is one tap between questions. While a question is open it closes it for
// everyone, so it takes a one-second hold, with the key filling up as you hold.
// The TV numbers its steps, and a skip says which step it is for, so the TV
// can ignore one that arrives after that step is over. When the TV has nothing
// to skip (say, between a question and its reveal), a tap does nothing,
// so the key is ready again as soon as the reveal starts.
const SKIP_HOLD_MS = 1000;
let skipHold = null;
let holdStep = null; // the step a hold is for
let press = null; // when the finger went down: the step, whether it's a hold, and whether there was nothing to skip
let skipping = null; // the strip says "Skipping…" for a moment after a skip
function skipNow(step) {
  send({ t: 'host', action: 'skip', step });
  clearTimeout(skipping);
  skipping = setTimeout(() => { skipping = null; $('#host-count').textContent = ''; }, 1500);
  closeSheet();
  $('#host-count').textContent = 'Skipping…';
}
function stopHold() {
  clearTimeout(skipHold);
  skipHold = null;
  const b = $('#host-skip');
  if (b) b.classList.remove('holding');
}
const skipOpen = () => !!(me && me.host && me.host.open);
const skipIdle = () => !!(me && me.host && me.host.idle);
const skipNext = () => !!(me && me.host && me.host.next); // Next takes a tap, even on an open question
const stepNow = () => (me && me.host ? me.host.step : null);
function skipKey() {
  const b = key([el('i', { class: 'ph-fill' }), el('span', { class: 'ph-lab', text: skipNext() ? 'Next' : skipOpen() ? 'Hold to skip' : 'Skip this step' })], { id: 'host-skip', cls: 'ph-hold', seed: 131, tilt: -0.6, paper: skipNext() ? 'straw' : undefined });
  b.addEventListener('pointerdown', (e) => {
    press = { step: stepNow(), hold: skipOpen() && !skipNext() && !skipping, idle: skipIdle() };
    if (!press.hold) return; // a tap does it (see click)
    e.preventDefault();
    try { b.setPointerCapture(e.pointerId); } catch {}
    b.classList.add('holding');
    clearTimeout(skipHold);
    holdStep = press.step;
    skipHold = setTimeout(() => { skipHold = null; b.classList.remove('holding'); skipNow(holdStep); }, SKIP_HOLD_MS);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(type, () => { if (skipHold) stopHold(); });
  b.addEventListener('pointercancel', () => { press = null; });
  b.addEventListener('click', () => {
    const p = press;
    press = null;
    // The click that ends a hold does nothing, even if the question closed during it.
    if (p && p.hold) return;
    // So does a tap that starts or ends while there's nothing to skip.
    if (skipIdle() || (p && p.idle)) return;
    if ((!skipOpen() || skipNext()) && !skipping) skipNow(p ? p.step : stepNow());
  });
  b.addEventListener('contextmenu', (e) => e.preventDefault());
  return b;
}
$('#host-start').addEventListener('click', () => openSheet('rounds'));
// The final board stays on the TV until the host leaves it.
let backTimer = null; // Back to lobby takes taps a second after it shows
$('#host-back').addEventListener('click', () => send({ t: 'host', action: 'back' }));
$('#host-next').addEventListener('click', () => { if (me && me.host && me.host.next && !skipping) { skipNow(stepNow()); $('#host-next').hidden = true; dock(); } });
$('#host-me').addEventListener('click', () => { if (me && me.host) openSheet('host'); });
// A break after the round in play, asked for on the host sheet. The TV says
// when it's on, and the strip at the bottom shows it until the round ends.
const askBreak = (on) => send({ t: 'host', action: 'break', on });

// A note from the head tonttu when the host changes: spruce, over your name and points,
// never over the Mission note. Tap it to put it away.
let noteTimer = null;
function hostNote(text) {
  const box = $('#host-note');
  box.replaceChildren(el('span', { text }));
  box.hidden = false;
  wake(box);
  clearTimeout(noteTimer);
  noteTimer = setTimeout(() => { box.hidden = true; }, 8000);
}
$('#host-note').addEventListener('click', () => { $('#host-note').hidden = true; });

// ---------- The host's sheets: what the host does, the round picker, a round's story, missions ----------
// The host's own page stays in the page while the sheet is shut, so its keys are
// there for a script that opens it (tools/shots.mjs --host-screens).
const sheet = { kind: null, phase: null, data: null };
function openSheet(kind) {
  if (!me || !me.host) return;
  sheet.kind = kind;
  sheet.phase = me.host.phase;
  if (kind !== 'about') about = null;
  refreshSheet(true);
  $('#sheet').hidden = false;
  wake($('#sheet'));
  if (moving()) for (const p of $('#sheet').querySelectorAll(':scope > p-sheet, .ph-list > *')) Motion.drop(p, 0, { steps: 3, height: 4, turn: 2 });
}
function refreshSheet(force = false) {
  const h = me && me.host;
  const data = sheetData(h);
  if (!force && data === sheet.data && $('#sheet').childElementCount) return;
  sheet.data = data;
  const kind = sheet.kind || 'host';
  const build = { host: hostSheet, rounds: roundsSheet, about: () => aboutRound(), tonttu: tonttuSheet }[kind] || hostSheet;
  const list = $('#sheet .ph-list');
  const scroll = list ? list.scrollTop : 0;
  $('#sheet').replaceChildren(...build().filter(Boolean));
  const again = $('#sheet .ph-list');
  if (again && !force) again.scrollTop = scroll;
  for (const l of $('#sheet').querySelectorAll('.ph-list')) l.after(moreBelow(l));
  if (!$('#sheet').hidden) wake($('#sheet'));
  requestAnimationFrame(() => { for (const m of $('#sheet').querySelectorAll('.ph-more')) m.show(); });
}
// Under a list of the sheet that scrolls: how many of its pieces are below the edge, wholly
// or under the fade. Nothing at all when the list fits.
function moreBelow(list) {
  const line = el('p', { class: 'ph-more', 'aria-hidden': 'true', hidden: '' });
  line.show = () => {
    line.hidden = list.scrollHeight <= list.clientHeight + 2;
    if (line.hidden) return;
    const edge = list.getBoundingClientRect().bottom - 12;
    const below = [...list.children].filter((b) => b.getBoundingClientRect().bottom > edge).length;
    if (below) line.textContent = `Scroll down for ${below} more`;
    line.style.visibility = below ? '' : 'hidden';
  };
  list.addEventListener('scroll', line.show, { passive: true });
  return line;
}
function closeSheet() {
  sheet.kind = null;
  about = null;
  stopHold();
  $('#sheet').hidden = true;
  if (me && me.host) refreshSheet(true); else $('#sheet').replaceChildren();
}
// A question the host answers before something that can't be taken back: a sheet over the
// screen with the question on birch, and two keys at the foot, where the thumb is. The key
// that does it is the straw strip, or a lingonberry one when it ends something (lose: true);
// Go back puts the sheet away and does nothing. host: the question goes with the host
// controls. Any question goes when the next screen comes.
const asking = { yes: null, host: false };
function ask(question, yes, onYes, o = {}) {
  const box = $('#ask');
  asking.yes = onYes;
  asking.host = !!o.host;
  const go = mainKey(yes, { seed: 151, paper: o.lose ? 'lingon' : undefined, cls: o.lose ? 'ph-lose' : '', onclick: () => { const f = asking.yes; unask(); if (f) f(); } });
  box.replaceChildren(
    el('div', { class: 'ph-grow' }),
    el('p-sheet', { class: 'ph-card ph-askcard', tilt: '-0.5', seed: '150', role: 'alertdialog', 'aria-label': question }, el('p', { text: question })),
    el('div', { class: 'ph-grow' }),
    go,
    el('div', { class: 'ph-row middle' }, key('Go back', { seed: 152, tilt: 0.7, onclick: unask })));
  box.hidden = false;
  wake(box);
  if (moving()) painted().then(() => { if (!box.hidden) Motion.drop(box.querySelector('p-sheet'), 0, { steps: 3, height: 4, turn: 2 }); });
}
function unask() {
  asking.yes = null;
  const box = $('#ask');
  if (box.hidden) return;
  box.hidden = true;
  box.replaceChildren();
}

const sheetHead = (title, close = 'Close', action = closeSheet) => el('div', { class: 'sheet-head' },
  el('h2', { text: title }),
  key(close, { onclick: action, seed: 140, tilt: 0.8 }));

let picked = null; // ids of the rounds the host ticked, kept on this phone
let about = null; // the round whose story the host opened with (i)
// A round's minutes with its story: the story waits for the host's Next, so count about as long as it takes to read, 4 seconds plus
// 2.5 words a second, from 8 to 25 seconds (showIntro in tv.js).
function roundMins(g) {
  const story = g.intro || [];
  const words = story.join(' ').split(/\s+/).length;
  return g.mins + (story.length ? Math.min(25, Math.max(8, 4 + words / 2.5)) / 60 : 0);
}
const halfMins = (g) => Math.round(roundMins(g) * 2) / 2; // to the nearest half minute, for one round
function roundsSheet() {
  const h = me && me.host;
  if (!h || h.phase !== 'lobby') return [sheetHead('Pick the rounds')];
  const ids = h.games.map((g) => g.id);
  const recommended = () => new Set(h.games.filter((g) => g.on).map((g) => g.id));
  // Picks are kept with the default pack they were made from. When the pack
  // changes, they go, so the picker opens on the new recommended rounds.
  const pack = [...recommended()].join(' ');
  if (!picked) {
    try {
      const saved = JSON.parse(store.get('rounds') || 'null');
      if (Array.isArray(saved) && store.get('rounds-pack') === pack) picked = new Set(saved.filter((id) => ids.includes(id)));
    } catch {}
    if (!picked || !picked.size) picked = recommended();
  }
  const keep = () => { store.set('rounds', JSON.stringify([...picked])); store.set('rounds-pack', pack); refreshSheet(true); };
  const total = h.games.filter((g) => picked.has(g.id)).reduce((sum, g) => sum + roundMins(g), 0);
  // A round that is in has a straw tick. The straw strip at the foot is the one that starts.
  const rows = h.games.map((g, i) => el('div', { class: 'ph-pick' },
    key([
      el('span', { class: `ph-tick${picked.has(g.id) ? ' on' : ''}`, 'aria-hidden': 'true' }),
      el('span', { class: 'ph-txt' }, el('b', { text: g.name }), el('small', { text: g.blurb })),
      el('span', { class: 'ph-mins', text: `${halfMins(g)} min` }),
    ], { seed: 150 + i * 3, tilt: [-0.5, 0.4, -0.2][i % 3], aria: `${g.name}, ${picked.has(g.id) ? 'in' : 'out'}`,
      onclick: () => { if (picked.has(g.id)) picked.delete(g.id); else picked.add(g.id); keep(); } }),
    key('i', { cls: 'ph-about', seed: 151 + i * 3, tilt: 1, aria: `About ${g.name}`, onclick: () => { about = g.id; sheet.kind = 'about'; refreshSheet(true); wake($('#sheet')); } })));
  const mins = Math.round(total);
  const start = mainKey('Start', { seed: 148, onclick: () => { if (!picked.size) return; send({ t: 'start', games: [...picked] }); closeSheet(); } });
  // With no round ticked there is nothing to start: the strip keeps its place but isn't laid down.
  setOff(start, !picked.size, false);
  if (!picked.size) start.style.visibility = 'hidden';
  return [
    sheetHead('Pick the rounds'),
    h.resume ? key(`Continue the game (${h.resume} ${h.resume === 1 ? 'round' : 'rounds'} left)`, { seed: 147, paper: 'straw', onclick: () => { send({ t: 'continue' }); closeSheet(); } }) : null,
    paint('p', 'ph-sub', `${h.players} ${h.players === 1 ? 'player' : 'players'} in the room. The rounds play in this order.`),
    // The host's list of every round is longer than a phone: it scrolls, and the strip stays.
    el('div', { class: 'ph-list', 'data-fit-ok': 'scroll' }, ...rows,
      el('div', { class: 'ph-row middle' }, key('Reset to recommended', { seed: 149, onclick: () => { picked = recommended(); keep(); } }))),
    paint('p', 'ph-sub ph-center', picked.size ? `About ${mins} ${mins === 1 ? 'minute' : 'minutes'} with these rounds.` : 'Tick at least one round.'),
    start,
  ];
}

// A player as a gift tag with their hat. The pieces know them by pid.
function knowPlayers(list) {
  if (!paper) return;
  const mine = Paper.players.get('me');
  const known = [...(mine ? [mine] : []), ...list.map((q) => ({ pid: q.pid, name: q.name, color: q.color, letters: q.initial, answers: q.answers ?? null }))];
  Paper.setPlayers(known);
}
const personTag = (q, onclick, seed) => {
  const b = el('button', { class: 'ph-btn', type: 'button', 'aria-label': q.name }, el('p-tag', { player: q.pid, seed, tilt: '0' }, el('span', { class: 'name', 'data-fit': '16', text: q.name })));
  b.addEventListener('click', onclick);
  b.addEventListener('pointerdown', () => { if (moving()) Motion.press(b.firstElementChild); });
  return b;
};

// Leave the game, from the host sheet or your name at the top. The TV keeps your points.
function askLeave() {
  ask('Leave the game? Your points stay on the scores, and you can join again.', 'Leave', () => { send({ t: 'leave' }); closeSheet(); }, { lose: true });
}
// The TV's music: what plays, another song, the volume in 3 dB steps, and a pause.
function musicKeys(m) {
  if (!m) return [];
  const say = (op, on) => send({ t: 'host', action: 'music', op, on });
  if (!m.songs) return [paint('h3', 'ph-sub', 'Music'), paint('p', 'ph-sub', 'No songs yet. Put them in public/paper/music on the computer.')];
  const now = m.paused ? 'The music is paused.' : m.genre ? `Now playing: ${m.genre}` : 'Music plays under the scores and while the clock runs.'; // voice-ok: the TV's own wording
  const vol = `${m.db > 0 ? '+' : m.db < 0 ? '−' : ''}${Math.abs(m.db)} dB`;
  return [
    paint('h3', 'ph-sub', 'Music'),
    paint('p', 'ph-sub', now),
    el('div', { class: 'ph-row middle ph-music' },
      key('Quieter', { seed: 210, tilt: -0.5, onclick: () => say('quieter') }),
      paint('span', 'ph-vol', vol),
      key('Louder', { seed: 211, tilt: 0.4, onclick: () => say('louder') })),
    el('div', { class: 'ph-row middle ph-music' },
      m.paused ? null : key('Next song', { seed: 212, tilt: 0.3, onclick: () => say('next') }),
      key(m.paused ? 'Play music' : 'Pause music', { seed: 213, tilt: -0.3, onclick: () => say('pause', !m.paused) })),
  ];
}

// Take someone out of the game: whoever went home, or a name typed twice.
function removeKeys(everyone) {
  if (!everyone.length) return [];
  return [
    paint('h3', 'ph-sub', 'Take someone out of the game'),
    ...everyone.map((q, i) => personTag({ ...q, name: q.away ? `${q.name} (away)` : q.name }, () => ask(`Take ${q.name} out of the game? Their points stay on the scores, and they can join again.`, 'Take out', () => {
      send({ t: 'host', action: 'remove', pid: q.pid });
      closeSheet();
    }, { lose: true, host: true }), String(200 + i))),
  ];
}

// What the host does, and who they can hand the job to.
function hostSheet() {
  const h = me && me.host;
  if (!h) return [sheetHead("You're the host")];
  const people = h.people || [];
  knowPlayers([...people, ...(h.agents || []), ...(h.everyone || [])]);
  const play = h.phase === 'play';
  return [
    sheetHead("You're the host"),
    paint('p', 'ph-sub', 'You start the game and give out the mission points. If a step gets stuck, skip it.'),
    el('div', { class: 'ph-list' },
      h.phase === 'lobby' ? key(h.resume ? 'Continue or start' : 'Pick rounds', { paper: 'straw', seed: 132, onclick: () => openSheet('rounds') }) : null,
      play ? skipKey() : null,
      play && h.canBreak ? el('div', { class: 'ph-pick' }, key([
        el('span', { class: `ph-tick${h.breakAsked ? ' on' : ''}`, 'aria-hidden': 'true' }),
        el('span', { class: 'ph-txt' }, el('b', { text: 'Break after this round' }), el('small', { text: 'The game waits on the scores until you tap Carry on.' })),
      ], { seed: 133, tilt: 0.4, aria: `Break after this round, ${h.breakAsked ? 'on' : 'off'}`, onclick: () => { askBreak(!h.breakAsked); closeSheet(); } })) : null,
      play && h.agents && h.agents.length ? key('Give mission points', { id: 'host-tonttu', seed: 134, tilt: -0.3, onclick: () => openSheet('tonttu') }) : null,
      play ? key('End game', { id: 'host-end', seed: 135, tilt: 0.6, onclick: () => ask('End the game now and show the final scores?', 'End game', () => { send({ t: 'host', action: 'end' }); closeSheet(); }, { lose: true, host: true }) }) : null,
      h.phase === 'final' && h.done ? key('Return to lobby', { seed: 136, onclick: () => { send({ t: 'host', action: 'back' }); closeSheet(); } }) : null,
      ...musicKeys(h.music),
      ...removeKeys(h.everyone || []),
      paint('h3', 'ph-sub', 'Make someone else host'),
      ...people.map((q, i) => personTag(q, () => ask(`Make ${q.name} the host? You'll lose the host controls.`, 'Make host', () => {
        send({ t: 'host', action: 'handover', pid: q.pid });
        closeSheet();
      }, { lose: true, host: true }), String(170 + i))),
      people.length ? null : paint('p', 'ph-sub', 'Nobody else can host yet.'),
      key('Leave the game', { seed: 137, tilt: -0.5, onclick: askLeave })),
  ];
}

// A round's story, as the TV tells it before the round, or its blurb.
function aboutRound() {
  const h = me && me.host;
  const g = h && h.games && h.games.find((x) => x.id === about);
  const back = () => { about = null; sheet.kind = 'rounds'; refreshSheet(true); wake($('#sheet')); };
  if (!g) return [sheetHead('Pick the rounds', 'Back', back)];
  return [
    sheetHead(g.name, 'Back', back),
    el('p-sheet', { class: 'ph-story ph-card', tilt: '-0.4', seed: '160' },
      ...(g.intro && g.intro.length ? g.intro : [g.blurb]).map((t) => el('p', { text: t })),
      el('p', { class: 'ph-soft', text: `About ${halfMins(g)} ${halfMins(g) === 1 ? 'minute' : 'minutes'}.` })),
  ];
}

function tonttuSheet() {
  const h = me && me.host;
  const agents = (h && h.agents) || [];
  knowPlayers([...(h && h.people) || [], ...agents]);
  return [
    sheetHead('Mission points'),
    paint('p', 'ph-sub', 'Who shouted Tonttu? Have them hold Mission to show you the word. Tap their name if their target said it.'),
    el('div', { class: 'ph-list ph-people' }, ...agents.map((a, i) => personTag(a, () => ask(`Give ${a.name} the mission points? Only if their target said the word.`, 'Give points', () => {
      send({ t: 'host', action: 'tonttu', pid: a.pid });
      closeSheet();
    }, { host: true }), String(190 + i))),
    agents.length ? null : paint('p', 'ph-sub', 'Every mission is done.')),
  ];
}

// ---------- Your secret mission: hold the note to unfold it ----------
function holdToShow(node, onShow, onHide) {
  node.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    try { node.setPointerCapture(e.pointerId); } catch {}
    onShow();
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) node.addEventListener(type, onHide);
  node.addEventListener('contextmenu', (e) => e.preventDefault());
}
holdToShow($('#me-mission'), () => {
  const m = me && me.mission;
  if (!m) return;
  // The note is lifted off the table, over the screen: nothing under it fades.
  const note = el('p-sheet', { fold: '0.5', tilt: '-0.8', seed: '250', lift: '3' },
    el('p', { class: 'ph-soft', text: m.done ? 'Mission complete' : 'Your secret mission' }),
    m.done ? el('p', { text: `${m.target} said "${m.word}".` }) : el('p', { text: `Get ${m.target} to say` }),
    m.done ? null : el('p', { class: 'ph-word', text: m.word }));
  $('#secret').replaceChildren(note);
  $('#secret').hidden = false;
  if (paper) Parts.painted().then(() => { if (note.isConnected && moving()) Motion.unfold(note, 0, { from: 0.2 }); });
}, () => { $('#secret').hidden = true; });
// From the keyboard: the note opens while Enter or Space is down.
$('#me-mission').addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) $('#me-mission').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); });
$('#me-mission').addEventListener('keyup', (e) => { if (e.key === 'Enter' || e.key === ' ') $('#secret').hidden = true; });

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
// The small clock on a question, when there is a time limit.
function clockBadge(view) {
  if (!view.left) return null;
  const secs = el('span', { class: 'ph-secs', text: `${Math.ceil(view.left)} s` });
  const badge = el('p-timer', { badge: true, seed: '50' }, secs);
  badge.secs = secs;
  return badge;
}
const tickBadge = (badge) => (s) => { if (badge) badge.secs.textContent = `${s} s`; };

function render(view) {
  // The TV re-sends the current view after a reconnect, with less time when
  // most people have answered, or with news (a live view). Keep the screen as
  // it is, so a half-done drawing or answer is not wiped, and only update it.
  if (view.id && view.id === shownId) {
    if (viewTimer && view.left) viewEnd = Date.now() + view.left * 1000;
    if (onRetime) onRetime();
    if (onUpdate) onUpdate(view);
    return;
  }
  // A question the host was asked about this screen goes with it.
  if (!asking.host && (view.kind !== shownKind || (view.id || null) !== shownId)) unask();
  shownId = view.id || null;
  shownKind = view.kind;
  onRetime = null;
  onUpdate = null;
  clearInterval(viewTimer);
  viewTimer = null;
  if (view.kind !== 'deck') deckAnswers = null;
  // What you sent lies on the wait that comes after it, and on that wait again when the TV
  // sends it again. Anything else ends it: a result, another wait, the next question.
  if (view.kind !== 'wait' || view.tone === 'win' || view.tone === 'loss') lastSent = null;
  else if (lastSent) {
    const sig = `${view.title}\n${view.text}`;
    if (lastSent.wait === undefined) lastSent.wait = sig;
    else if (lastSent.wait !== sig) lastSent = null;
  }
  if (view.kind === 'wait') waitView(view);
  else if (view.kind === 'text') textView(view);
  else if (view.kind === 'choice') choiceView(view);
  else if (view.kind === 'draw') drawView(view);
  else if (view.kind === 'intro') introView(view);
  else if (view.kind === 'break') breakView(view);
  else if (VIEWS[view.kind]) VIEWS[view.kind](view); // the views that the files in public/rounds/ add
}

// Your own tonttu, cut as you answered in the lobby. It waits with you.
function myElf(width) {
  const elf = el('p-elf', { player: 'me', hat: true, seed: '17' });
  if (width) elf.style.width = `${width}px`;
  return elf;
}
// The tonttu takes the room the words leave: with its tallest hat it is about twice as tall as it is wide.
function fitElf(box, most = Number(box && box.dataset.most) || 150) {
  const elf = box && box.querySelector(':scope > p-elf');
  if (!elf) return 0;
  const pad = parseFloat(getComputedStyle(box).paddingTop) || 0;
  const w = Math.max(0, Math.floor(Math.min(box.clientWidth * 0.6, (box.clientHeight - pad) / 1.98, most)));
  elf.hidden = w < 44;
  if (Math.abs((parseFloat(elf.style.width) || 0) - w) >= 2) { elf.style.width = `${w}px`; if (elf._built) Parts.request(elf); }
  return w;
}

// A wait tells you something. A result that is yours has a tone, and lies on your own tag:
// a win is a straw sticker put down on it with what you got, and the line why under it.
// A loss gets no sticker. Red is only for a real loss: points taken (the TV sends points,
// what the round did to your score, or a title of −N) or a failure (fail: a conflict, a
// bust). Then a torn lingonberry slip says what happened (birch with ?loss=birch). A miss,
// a loss that cost nothing, is a plain birch slip: "No points this time.", what the round
// said under it, and the round's title small over it. Anything else is plain, and your
// tonttu waits with you.
const NO_POINTS = 'No points this time.';
function waitView(view) {
  let tone = view.tone === 'win' || view.tone === 'loss' ? view.tone : '';
  let title = String(view.title || '');
  let text = view.text ? String(view.text) : '';
  let kicker = '';
  if (tone === 'loss' && !view.fail && !(Number(view.points) < 0) && !/^\s*[−-]\d/.test(title)) {
    tone = 'miss';
    // The title stays, small, when it says more than that there were no points.
    if (!/^no points\b/i.test(title.trim())) kicker = title;
    title = NO_POINTS;
    if (text.trim().toLowerCase().startsWith(NO_POINTS.toLowerCase())) text = text.trim().slice(NO_POINTS.length).trim();
  }
  if (tone) {
    const len = Array.from(title).length;
    const tag = el('p-tag', { player: 'me', seed: '321', tilt: '-0.6' }, el('span', { class: 'name', 'data-fit': '16', text: me ? me.name : name }));
    // The sticker is cut with the screen, and put down once your tag has landed.
    const sticker = tone === 'win' ? el('p-sticker', { class: len <= 6 ? 'ph-pts' : len <= 11 ? '' : 'ph-wordy', seed: String(322 + len), tilt: '-3.4' }, title) : null;
    const stick = sticker ? el('div', { class: 'ph-stick', style: paper && moving() ? 'opacity:0.001' : null }, sticker) : null;
    paperScreen(el('div', { class: `ph-screen ph-wait ph-won ${tone}` },
      el('div', { class: 'ph-grow' }),
      el('div', { class: `ph-mine${stick ? ' stuck' : ''}` }, tag, stick),
      tone === 'win'
        ? (text ? paint('p', 'ph-said', text) : null)
        : el('p-sheet', { class: `ph-result${tone === 'miss' ? ' ph-miss' : ''}`, tone: tone === 'loss' ? 'loss' : null, tilt: '0.7', seed: String(320 + len) },
          kicker ? el('p', { class: 'ph-kicker', text: kicker }) : null,
          el('h1', { class: `ph-big${len <= 8 ? ' short' : ''}`, text: title }),
          text ? el('p', { class: 'ph-said', text }) : null),
      el('div', { class: 'ph-grow' })),
    { landed: () => { if (!stick) return; stick.style.opacity = ''; if (paper && moving()) Motion.stick(sticker, 0); } });
    return;
  }
  // A plain wait: your tonttu waits with you, and what you sent lies beside it.
  // A drawing you sent lies there small.
  const thumb = lastSent && lastSent.drawing ? el('canvas', { class: 'ph-thumb', 'aria-label': 'Your drawing' }) : null;
  paperScreen(el('div', { class: 'ph-screen ph-wait' },
    el('div', { class: 'ph-elfbox', 'data-most': '132' }, paper ? myElf() : null),
    el('div', { class: 'ph-words' },
      cutTitle(title),
      view.text ? paint('p', 'ph-text', view.text) : null,
      lastSent ? el('p-sheet', { class: `ph-sent${thumb ? ' drawn' : ''}`, dull: true, tilt: '0.6', seed: '330' },
        el('span', { class: 'ph-soft', text: lastSent.label }), thumb || el('span', { text: lastSent.text })) : null),
    // Out of the game (you left, or the host took you out): one tap joins again.
    view.back ? el('div', { class: 'ph-grow' }) : null,
    view.back ? mainKey('Join again', { seed: 331, cls: 'ph-back', onclick: () => send({ t: 'back' }) }) : null),
  { after: (root) => fitElf(root.querySelector('.ph-elfbox')) });
  if (thumb) { const drawing = lastSent.drawing; requestAnimationFrame(() => { if (thumb.isConnected) Draw.render(thumb, drawing); }); }
}

// A round's story, the same text the TV shows before the rules.
function introView(view) {
  paperScreen(el('div', { class: 'ph-screen ph-intro' },
    cutTitle(view.title, 'left'),
    el('div', { class: 'ph-story p-paint' }, ...(view.text || []).map((t) => el('p', { text: t })))));
}

// A break between two rounds: your points and place, and for the host the
// strip that carries on. The TV sends the view again when the scores or the
// host change. The strip takes taps a second after the break starts, so a tap
// meant for the screen before can't end it.
let breakAt = 0; // when this break first showed
function breakView(view) {
  if (!$('#main .ph-break')) breakAt = Date.now();
  $('#host-break').hidden = true; // the break that was asked for is here
  let go = null;
  if (view.go) {
    go = mainKey('Carry on', { seed: 340 });
    const ready = (ms) => { setOff(go, true, false); setTimeout(() => { if (go.isConnected) setOff(go, false); }, ms); };
    if (Date.now() - breakAt < 1000) ready(1000 - (Date.now() - breakAt));
    const carryOn = () => { send({ t: 'host', action: 'carryon' }); ready(2000); };
    // A stand-in has the controls while the host's phone is away, and is asked first.
    go.addEventListener('click', () => { if (view.away) ask(`Carry on without ${view.away}?`, 'Carry on', carryOn); else carryOn(); });
  }
  // Your tag with your points on it, and your place under it.
  const total = el('b', { class: 'total' });
  if (paper) total.innerHTML = Parts.digits(view.score); else total.textContent = String(view.score);
  // The TV sends the break again when the scores or the host change: the same break isn't dropped in again.
  const again = !!$('#main .ph-break');
  paperScreen(el('div', { class: 'ph-screen ph-break' },
    el('div', { class: 'ph-grow' }),
    cutTitle(view.title || 'Break', 'big'),
    el('p-tag', { player: 'me', seed: '341', tilt: '-0.5' }, el('span', { class: 'name', 'data-fit': '16', text: me ? me.name : name }), total),
    view.rank ? paint('p', 'ph-rank', view.rank) : null,
    ...(view.text || []).map((t) => paint('p', 'ph-text ph-center', t)),
    el('div', { class: 'ph-grow' }),
    go), { drop: !again, dock: true });
}

function textView(view) {
  const max = view.max || 80;
  // A one-word answer is a single line, without spaces.
  const box = view.word
    ? el('input', { maxlength: String(max), placeholder: view.placeholder || '', enterkeyhint: 'send', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-label': 'Your word' })
    : el('textarea', { maxlength: String(max), placeholder: view.placeholder || '', enterkeyhint: 'send', rows: '3', 'aria-label': 'Your answer' });
  const count = el('span', { class: 'ph-left', text: `${max} left` });
  const problem = statusLine(366);
  const button = mainKey('Send', { seed: 360 });
  const badge = clockBadge(view);
  const saved = drafts.get(view.id);
  if (typeof saved === 'string') box.value = saved.slice(0, max);
  // view.used: words that can't go in again (Large Elf Model), as the TV keys them.
  const usedKey = (v) => v.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '').replace(/['`\u2018\u2019\u00b4\u02bc]/g, '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();
  const isUsed = (v) => Array.isArray(view.used) && view.used.includes(usedKey(v));
  const changed = () => {
    if (view.word && /\s/.test(box.value)) box.value = box.value.replace(/\s+/g, '');
    count.textContent = `${Math.max(0, max - box.value.length)} left`;
    problem.say(isUsed(box.value) ? 'That word is already used tonight. Try another.' : '');
    drafts.set(view.id, box.value);
  };
  count.textContent = `${Math.max(0, max - box.value.length)} left`;
  box.addEventListener('input', changed);
  const submit = (quiet) => {
    const value = box.value.replace(/\s+/g, ' ').trim();
    if (!value) { if (!quiet) problem.say(!view.word ? 'Write something first.' : view.chips && view.chips.length ? 'Type a word, or tap one below.' : 'Type a word first.'); return; }
    if (isUsed(value)) { if (!quiet) problem.say('That word is already used tonight. Try another.'); return; }
    if (button.disabled) return;
    setOff(button, true, false);
    setLabel(button, 'Sending…');
    answer(view.id, value);
    lastSent = { label: 'Your answer', text: value };
    unstick(view.id, button, 'Send again');
  };
  button.addEventListener('click', () => submit(false));
  // Answers are one line, so Enter sends instead of starting a new line.
  box.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); submit(false); } });
  const long = String(view.prompt || '').length;
  const parts = [];
  // A message to answer, shown above the question (Large Elf Model's caller).
  if (view.quote) parts.push(el('p-sheet', { class: 'ph-quote', tilt: '0.5', seed: '361' }, el('b', { text: view.quote.from || '' }), el('p', { text: view.quote.text || '' })));
  parts.push(el('p-sheet', { class: `ph-question${long > 70 || view.drawing ? ' longer' : long > 44 ? ' long' : ''}`, torn: true, tilt: '-0.5', seed: '362' }, badge, view.prompt));
  // The drawing to write about lies on the table as the TV shows it: a sweater cut from its
  // wool with the drawing on it, or ink and cut-outs on a birch sheet. It takes the room the
  // rest leaves, and goes when the keyboard needs that room.
  const look = view.drawing ? drawingPiece(view.drawing) : null;
  if (look) parts.push(look);
  parts.push(el('p-sheet', { class: `ph-pad${view.word ? ' word' : ''}`, tilt: '0.3', seed: '364' }, box, count));
  // Quick picks send at once, for anyone who would rather not type.
  if (view.chips && view.chips.length) {
    parts.push(el('div', { class: 'ph-chips' }, ...view.chips.map((c, i) => key(c, { seed: 370 + i, tilt: [-0.8, 0.6, -0.3, 0.9][i % 4], onclick: () => { box.value = c; changed(); submit(false); } }))));
  }
  if (view.idea) {
    parts.push(el('div', { class: 'ph-row middle' }, key("Use Santa's idea", { seed: 368, tilt: 0.7, onclick: () => { box.value = view.idea.slice(0, max); changed(); } })));
  }
  paperScreen(el('div', { class: `ph-screen ph-write${look ? ' ph-looking' : ''}` }, ...parts, problem, look ? null : el('div', { class: 'ph-grow' }), button), { dock: true });
  if (look && look.paint) requestAnimationFrame(look.paint);
  countdown(view, tickBadge(badge), () => submit(true));
}

// A drawing someone sent, to look at: a box that takes the room it is given, with the drawing
// as big as fits in it. A sweater is cut whole, as the TV hangs it (<pd-sweater>, paper/draw.js).
// A blank drawing is its ink and cut-outs on a birch sheet (PaperDraw.easel). Without the paper
// drawing, it is the flat picture of draw.js.
function drawingPiece(drawing) {
  const box = el('div', { class: 'ph-look', role: 'img', 'aria-label': 'The drawing to write about' });
  if (paper && typeof PaperDraw !== 'undefined' && drawing.tpl !== 'blank') {
    const sweater = el('pd-sweater', { seed: '363' });
    sweater.drawing = drawing;
    box.append(sweater);
    return box;
  }
  const canvas = el('canvas', { class: 'look' });
  box.append(el('p-sheet', { class: 'ph-look-sheet', tilt: '0.6', seed: '363' }, canvas));
  let repaint = null;
  box.paint = () => {
    if (!canvas.isConnected || !canvas.clientWidth) return;
    if (repaint) { repaint(); return; }
    repaint = paper && typeof PaperDraw !== 'undefined' ? PaperDraw.easel(canvas, drawing) : (Draw.render(canvas, drawing), () => Draw.render(canvas, drawing));
  };
  if (window.ResizeObserver) new ResizeObserver(() => box.paint()).observe(canvas);
  return box;
}

// If the TV has not confirmed an answer after a few seconds, let it be sent again.
function unstick(id, button, label) {
  setTimeout(() => {
    if (shownId !== id || !button.isConnected) return;
    if (button.face) { setOff(button, false); setLabel(button, label); return; }
    button.disabled = false;
    button.textContent = label;
  }, 4000);
}

// A choice. A vote (with numbers that match the cards on the TV) is a tap that
// turns the tag to straw and the strip that sends it, and the tag picked is
// sent anyway when the time runs out. Any other choice is quick: the tap sends.
function choiceView(view) {
  const vote = Array.isArray(view.nums);
  const status = statusLine(386);
  const badge = clockBadge(view);
  let retry = null;
  let pick = null;
  const sendKey = vote ? mainKey('Send vote', { seed: 380 }) : null;
  const lock = (on, which) => buttons.forEach((b, i) => {
    setOff(b, on, false);
    const want = i === which ? 'straw' : 'birch';
    if ((b.face.getAttribute('paper') || 'birch') !== want) b.face.setAttribute('paper', want);
  });
  const say = (text, calm) => status.say(text, calm);
  const go = (index) => {
    // Show at once that the answer is on its way, and let it be tapped again if it gets lost.
    lock(true, index);
    if (sendKey) { setOff(sendKey, true, false); setLabel(sendKey, 'Sending…'); }
    say('Sending…', true);
    answer(view.id, index);
    lastSent = { label: vote ? 'Your vote' : 'Your answer', text: String(view.options[index]) };
    clearTimeout(retry);
    retry = setTimeout(() => {
      if (shownId !== view.id) return;
      lock(false, vote ? index : -1);
      if (sendKey) { setOff(sendKey, false); setLabel(sendKey, 'Send vote'); }
      say("That didn't reach the TV. Tap again.");
      outbox = null;
      if (ws) ws.close();
    }, 3000);
  };
  // apart: the first options lie apart under the list, a tag of another kind (not one of the names).
  // hats: an option that is a player has their hat (the colour names the seat, Paper.seatOf).
  const apart = Math.max(0, Math.min(view.options.length - 1, Number(view.apart) || 0));
  // A hat is a colour, or { colour, answers } (Doll.code): then it is cut as that player answered.
  const hatOf = (index) => {
    const v = Array.isArray(view.hats) ? view.hats[index] : null;
    const c = v && typeof v === 'object' ? v.colour : v;
    if (!c || !paper) return null;
    const code = v && typeof v === 'object' && v.answers ? String(v.answers) : null;
    const seat = Paper.seatOf(c), h = seat >= 0 ? Paper.hatFor(seat) : { colour: c, striped: false };
    // players 9 to 16 wear two snow stripes on top of what they answered, 1 to 8 none (plan 2.6)
    return el('p-hat', { class: 'ph-opt-hat', colour: h.colour, answers: code, striped: h.striped ? true : null,
      seed: String(395 + index), 'aria-hidden': 'true' });
  };
  const buttons = view.options.map((text, index) => key([
    ...(view.nums ? [el('span', { class: 'num', text: String(view.nums[index]) })] : []),
    ...(index >= apart && hatOf(index) ? [hatOf(index)] : []),
    el('span', { class: 'label', text: String(text) }),
  ], {
    kind: index < apart ? 'second' : undefined,
    cls: index < apart ? 'option ph-apart' : 'option', seed: 390 + index, tilt: [-0.6, 0.5, -0.3, 0.7, -0.5][index % 5],
    onclick: () => {
      if (!vote) { go(index); return; }
      const first = pick === null;
      pick = index;
      buttons.forEach((b, i) => { if ((i === index) !== (b.face.getAttribute('paper') === 'straw')) b.face.setAttribute('paper', i === index ? 'straw' : 'birch'); });
      setOff(sendKey, false);
      // The strip that sends the vote is laid down with the first pick.
      if (first) { sendKey.style.visibility = ''; if (paper && moving()) Motion.drop(sendKey.face, 0, { steps: 3 }); }
      say('');
    },
  }));
  if (sendKey) {
    // Until a tag is picked the strip keeps its place, but isn't there.
    setOff(sendKey, true, false);
    sendKey.style.visibility = 'hidden';
    sendKey.addEventListener('click', () => { if (pick === null) { say('Tap one first.', 'hint'); return; } go(pick); });
  }
  const options = el('div', { class: 'ph-options' }, ...buttons.slice(apart));
  const aside = apart ? el('div', { class: 'ph-aside' }, ...buttons.slice(0, apart)) : null;
  // A list that has to scroll says how many tags are still below its edge.
  const more = el('p', { class: 'ph-more p-paint', 'aria-hidden': 'true', hidden: true });
  options.showMore = () => {
    if (!options.classList.contains('scroll')) { more.hidden = true; return; }
    more.hidden = false;
    const edge = options.getBoundingClientRect().bottom - 12;
    const below = buttons.filter((b) => b.getBoundingClientRect().bottom > edge).length;   // under the fade counts too
    if (below) more.textContent = `Scroll down for ${below} more`;
    more.style.visibility = below ? '' : 'hidden';
  };
  options.addEventListener('scroll', options.showMore, { passive: true });
  paperScreen(el('div', { class: 'ph-screen ph-choose' },
    el('p-sheet', { class: `ph-question${String(view.prompt).length > 70 ? ' longer' : String(view.prompt).length > 44 ? ' long' : ''}`, torn: true, tilt: '-0.5', seed: '381' }, badge, view.prompt),
    view.note ? paint('p', 'ph-text', String(view.note)) : null,
    view.nums ? paint('p', 'ph-text ph-soft ph-hint', 'The numbers match the TV.') : null,
    options,
    more,
    aside,
    status,
    sendKey ? el('div', { class: 'ph-grow' }) : null,
    sendKey), { after: (root) => fitOptions(root, options, view), dock: true });
  countdown(view, tickBadge(badge), vote ? () => { if (pick !== null && !buttons[0].disabled) go(pick); } : null);
}
// The tags take the room there is, and nothing scrolls while that can be helped. First the
// tags get smaller (still a thumb high, the words at 16 px or more), then the screen round
// them gives room (a slimmer question, closer gaps, no line about the numbers, which the tags
// carry anyway), then short answers go into two columns. Only a list that still doesn't fit,
// such as a vote among sixteen, scrolls, and says how many are below its edge. Two columns
// can be dense first: each tag 44 px high, no more than a thumb needs.
function fitOptions(root, options, view) {
  options.refit = () => {
    options.classList.remove('tight', 'compact', 'two', 'dense', 'scroll');
    root.classList.remove('compact');
    options.removeAttribute('data-fit-ok');
    fitOptions(root, options, view);
  };
  // Measured by the boxes, not the pieces: a piece's shadow reaches past it, and that is no overflow.
  const fits = () => {
    const keys = [...options.children];
    const low = Math.max(...keys.map((b) => b.getBoundingClientRect().bottom));
    const last = root.lastElementChild;
    return low <= options.getBoundingClientRect().bottom + 1 && (!last || last.getBoundingClientRect().bottom <= root.getBoundingClientRect().bottom + 1);
  };
  const done = () => { if (options.showMore) options.showMore(); };
  if (fits()) return done();
  options.classList.add('tight');
  if (fits()) return done();
  options.classList.add('compact');
  root.classList.add('compact');
  if (fits()) return done();
  // Two columns: short answers always, longer ones only if that saves a list of many from scrolling.
  const listed = view.options.slice(Math.max(0, Number(view.apart) || 0));
  const short = listed.length >= 4 && listed.every((o) => Array.from(String(o)).length <= 24);
  if (short || listed.length > 8) {
    options.classList.add('two');
    if (fits()) return done();
    // dense: two columns of tags a thumb high and no more (44 px), so sixteen names fit a small phone
    options.classList.add('dense');
    if (fits()) return done();
    options.classList.remove('dense');
    if (!short) options.classList.remove('two');
  }
  options.classList.add('scroll');
  options.setAttribute('data-fit-ok', 'scroll'); // more answers than a phone holds at 16 px: it scrolls, and says so
  done();
}

// ---------- The drawing ----------
// Ugly Sweater and Chimney Whispers draw here (the view kind 'draw'). The easel is a birch
// sheet: a sweater lies on it, cut from its wool, or a blank drawing is ink on the sheet
// itself. Under it the tools lie in a tray, two rows of keys, and paper tabs say which tray:
// Pens, Stamps and Sweater, as many as the drawing has. The pens are keys with a swatch of
// their ink on them, with Thin and Thick beside them; each stamp is a key with the paper
// cut-out it glues on, with their size beside them; each wool is a key with a little
// sweater cut from it. So every key is at least a thumb wide; only the stamps, more than
// two rows hold, scroll sideways in their tray.
// The trays and their tabs fold away with one tap on Tools, beside Undo, and the easel
// grows into the room they leave, out to the edges of the screen. Another tap brings them
// back. Undo and Done stay where they are, so Done can always be reached. The phone keeps
// the choice for the next drawing.
// The easel shows only the part of the drawing that can be drawn on: the sweater with a
// little wool-free room round it, or the sheet inside its margin. The canvas under that
// window is the whole 1000 by 1000 units, so the drawing is the same data at any size and
// the TV shows it as before; a bigger easel is a bigger view, not other numbers.
// Two fingers pinch the view up to four times bigger and drag it about; one finger draws.
// A second finger that lands takes back what the first had begun, so a pinch never leaves
// a mark. Fit, in the easel's corner while it is zoomed, shows the whole drawing again.
// How drawing works is as it always was: the tools, the stamps, undo, the second tap that
// Done asks for, the timings, and the drawing that goes to the TV (draw.js says what it is).
// The paper drawing is PaperDraw (paper/draw.js), its stamps are cut from paper/shapes.js
// (and stamps.js, which draws its own), and this view's look is in rounds/sweater.css, under "Phone".
let dwFolded = false;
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
  const paintNow = () => {
    if (queued || !repaint) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; repaint(); });
  };
  const full = 'This drawing is full. Undo something first.';
  const shapes = typeof Shapes !== 'undefined';
  const woolPaper = typeof PaperDraw !== 'undefined' ? PaperDraw.WOOL : Draw.WOOL;

  // The prompt on a torn strip, with the clock. What the thumb is told takes the prompt's
  // place on the strip for a moment, so nothing on the screen moves.
  const badge = clockBadge(view);
  const told = el('span', { class: 'dw-told', role: 'status', 'aria-live': 'polite' });
  const ask = el('p-sheet', { class: 'ph-question longer dw-ask', torn: true, tilt: '-0.4', seed: '421' },
    badge, el('span', { class: 'dw-say' }, el('span', { text: view.prompt || '' }), told));
  const say = (text) => {
    told.textContent = text || '';
    ask.classList.toggle('dw-telling', !!text);
  };

  // The easel: the birch sheet, as big as the room left, and a window in it onto the canvas.
  // VIEW is the part of the drawing's units the window shows: the sweater's box (x 35 to
  // 965, y 123 to 880) and a little room round it, or the blank sheet (20 to 980) and a hair.
  const VIEW = blank ? { x: 12, y: 12, w: 976, h: 976 } : { x: 18, y: 104, w: 964, h: 794 };
  const canvas = el('canvas', { class: 'easel', 'aria-label': 'Your drawing. Draw with your finger.' });
  const win = el('div', { class: 'dw-window' }, canvas);
  const sheet = el('p-sheet', { class: 'dw-sheet', seed: '422', tilt: '0', lift: '2.2' }, win);
  const fitKey = key('Fit', { cls: 'dw-fit', seed: 491, aria: 'Show the whole drawing' });
  const easel = el('div', { class: 'dw-easel' }, sheet, fitKey);
  const box = el('div', { class: 'dw-box' }, easel);

  // A key whose paper says it is the one in use: straw, as a picked answer is.
  const pick = (b, on) => {
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    const want = on ? 'straw' : 'birch';
    if ((b.face.getAttribute('paper') || 'birch') !== want) b.face.setAttribute('paper', want);
  };
  const pens = Draw.COLORS.map((c, i) => key(el('p-sheet', { class: 'dw-swatch', paper: c, cut: '2', lift: '1.1', seed: String(440 + i) }),
    { kind: '', cls: 'dw-pen', seed: 430 + i, aria: `Pen colour ${i + 1}` }));
  // a wool's key holds a blank sweater cut from it (pd-sweater, in paper/draw.js)
  const cutWool = typeof customElements !== 'undefined' && customElements.get('pd-sweater');
  const wool = blank ? [] : Draw.WOOL.map((c, i) => key(cutWool ? el('pd-sweater', { base: String(i), seed: String(456 + i) })
    : shapes ? el('p-shape', { name: 'sweater', paper: woolPaper[i], seed: String(456 + i) }) : el('i', { class: 'dw-wool-flat', style: `background:${c}` }),
  { kind: '', cls: 'dw-wool', seed: 450 + i, aria: `Wool colour ${i + 1}` }));
  const stamps = view.stamps === false ? [] : STAMPS.map((s, i) => key(shapes && Shapes.get(s.id)
    ? el('p-shape', { name: s.id, seed: String(470 + i) })
    : el('img', { class: 'dw-pic', src: s.src, alt: '', draggable: 'false' }),
  { kind: '', cls: 'dw-stamp', seed: 460 + i, aria: `${s.label} stamp` }));
  const SIZE_WORDS = ['Small', 'Medium', 'Big'];
  const thin = key('Thin', { cls: 'dw-size', seed: 480, aria: 'Thin pen' });
  const thick = key('Thick', { cls: 'dw-size', seed: 484, aria: 'Thick pen' });
  // the stamps' size, which a tap changes: what it is over the size in use
  const stampKey = key([el('span', { class: 'dw-cap ph-soft', text: 'Stamp size' }), el('span', { class: 'ph-lab', text: SIZE_WORDS[stampSize] })], { cls: 'dw-size dw-ssize', seed: 481 });
  const undoKey = key('Undo', { cls: 'dw-undo', seed: 482 });
  // folds the tools away and back: it says what a tap does
  const foldKey = key(dwFolded ? 'Tools' : 'Hide', { cls: 'dw-fold', seed: 489 });
  const button = mainKey('Done', { seed: 483 });
  // The trays, and a tab for each when there is more than one.
  const trays = { pens: el('div', { class: 'dw-tray', role: 'group', 'aria-label': 'Pens' }, el('div', { class: 'dw-grid dw-pens' }, ...pens), el('div', { class: 'dw-side' }, thin, thick)) };
  if (stamps.length) trays.stamps = el('div', { class: 'dw-tray', role: 'group', 'aria-label': 'Stamps' }, el('div', { class: 'dw-grid dw-stamps' }, ...stamps), el('div', { class: 'dw-side' }, stampKey));
  if (wool.length) trays.wool = el('div', { class: 'dw-tray', role: 'group', 'aria-label': 'Wool' }, el('div', { class: 'dw-grid dw-wools' }, ...wool));
  const TRAY_WORDS = { pens: 'Pens', stamps: 'Stamps', wool: 'Sweater' };
  const names = Object.keys(trays);
  const tabs = names.length > 1 ? names.map((name, i) => key(TRAY_WORDS[name], { cls: 'dw-tab', seed: 486 + i, aria: `${TRAY_WORDS[name]}: show them` })) : [];
  let tray = 'pens';
  const mark = () => {
    pens.forEach((b, i) => pick(b, stamp === null && i === color));
    stamps.forEach((b, i) => pick(b, STAMPS[i].id === stamp));
    wool.forEach((b, i) => pick(b, i === drawing.base));
    pick(thin, size === 0);
    pick(thick, size === 1);
    tabs.forEach((b, i) => pick(b, names[i] === tray));
    names.forEach((name) => trays[name].classList.toggle('dw-shown', name === tray));
  };
  pens.forEach((b, i) => b.addEventListener('click', () => { color = i; stamp = null; mark(); }));
  stamps.forEach((b, i) => b.addEventListener('click', () => { stamp = stamp === STAMPS[i].id ? null : STAMPS[i].id; mark(); }));
  wool.forEach((b, i) => b.addEventListener('click', () => { drawing.base = i; mark(); paintNow(); keep(); }));
  thin.addEventListener('click', () => { size = 0; mark(); });
  thick.addEventListener('click', () => { size = 1; mark(); });
  stampKey.addEventListener('click', () => {
    stampSize = (stampSize + 1) % 3;
    setLabel(stampKey, SIZE_WORDS[stampSize]);
  });
  // The pens' tab takes the pen up again; the others leave the pen or stamp in use as it is.
  tabs.forEach((b, i) => b.addEventListener('click', () => { tray = names[i]; if (tray === 'pens') stamp = null; mark(); }));
  const at = (e) => {
    const r = canvas.getBoundingClientRect();
    const unit = (v) => Math.max(0, Math.min(1000, Math.round(v * 1000)));
    return [unit((e.clientX - r.left) / r.width), unit((e.clientY - r.top) / r.height)];
  };
  // The TV keeps at most Draw.MAX_TOTAL numbers of ink, so the phone stops there too, and says so.
  let used = Draw.size(drawing);
  const hasInk = () => drawing.ops.length < Draw.MAX_OPS && used < Draw.MAX_TOTAL - 2;
  // Every finger on the easel, and the pinch two of them make. One finger draws; a second
  // that lands takes back what the first began and pinches, and nothing is drawn again until
  // every finger is up. The listeners are on the box round the sheet, so a pinch that starts
  // on the sheet's edge is a pinch too, and the page itself neither zooms nor scrolls there.
  const touches = new Map(); // pointer id: [clientX, clientY]
  let pinch = null; // where the view was when the pinch began, and the fingers then
  let held = false; // a pinch happened: no drawing until every finger is up
  const two = () => {
    const [a, b] = [...touches.values()];
    return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1 };
  };
  const drop = () => {
    if (!current) return;
    const i = drawing.ops.lastIndexOf(current);
    if (i >= 0) drawing.ops.splice(i, 1);
    used = Draw.size(drawing);
    current = null;
    pointer = null;
    paintNow();
  };
  box.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.ph-btn')) return; // Fit
    e.preventDefault();
    disarm();
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    touches.set(e.pointerId, [e.clientX, e.clientY]);
    try { box.setPointerCapture(e.pointerId); } catch {}
    if (touches.size === 2) {
      drop();
      held = true;
      canvas.style.transition = '';
      const g = two(), w = win.getBoundingClientRect();
      pinch = { z, ox, oy, x: g.x - w.left, y: g.y - w.top, d: g.d };
      return;
    }
    if (touches.size > 2 || held || pointer !== null || e.target !== canvas) return;
    if (!hasInk()) { say(full); return; }
    pointer = e.pointerId;
    const [x, y] = at(e);
    current = stamp
      ? { t: 'i', id: stamp, x, y, s: stampSize, r: Math.round(Math.random() * 24 - 12) }
      : { t: 's', c: color, w: size, p: [x, y] };
    if (current.t === 's') used += 2;
    drawing.ops.push(current);
    say('');
    paintNow();
  });
  box.addEventListener('pointermove', (e) => {
    if (!touches.has(e.pointerId)) return;
    touches.set(e.pointerId, [e.clientX, e.clientY]);
    if (pinch && touches.size >= 2) {
      // the point of the drawing that lay between the fingers stays between them
      const g = two(), w = win.getBoundingClientRect();
      const ux = (pinch.x - pinch.ox) / pinch.z, uy = (pinch.y - pinch.oy) / pinch.z;
      z = Math.min(ZMAX, Math.max(1, pinch.z * g.d / pinch.d));
      ox = g.x - w.left - ux * z;
      oy = g.y - w.top - uy * z;
      clamp();
      place();
      return;
    }
    if (!current || e.pointerId !== pointer) return;
    const [x, y] = at(e);
    if (current.t === 'i') { current.x = x; current.y = y; }
    else {
      const p = current.p;
      const dx = x - p[p.length - 2];
      const dy = y - p[p.length - 1];
      if (dx * dx + dy * dy < 36) return;
      if (used >= Draw.MAX_TOTAL - 2) { say(full); return; }
      if (p.length >= Draw.MAX_STROKE) {
        // A long stroke carries on as a new one instead of stopping mid-line.
        if (drawing.ops.length >= Draw.MAX_OPS) { say(full); return; }
        current = { t: 's', c: current.c, w: current.w, p: [p[p.length - 2], p[p.length - 1]] };
        drawing.ops.push(current);
        used += 2;
      }
      current.p.push(x, y);
      used += 2;
    }
    paintNow();
  });
  const lift = (e) => {
    if (!touches.delete(e.pointerId)) return;
    if (touches.size < 2) pinch = null;
    if (e.pointerId === pointer) {
      pointer = null;
      if (current) keep();
      current = null;
    }
    if (!touches.size) { held = false; sharpen(); }
  };
  box.addEventListener('pointerup', lift);
  box.addEventListener('pointercancel', lift);
  // Safari's own pinch and the page's scroll, which touch-action alone doesn't always stop.
  box.addEventListener('gesturestart', (e) => e.preventDefault());
  box.addEventListener('touchstart', (e) => { if (!e.target.closest('.ph-btn')) e.preventDefault(); }, { passive: false });
  box.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
  undoKey.addEventListener('click', () => { drawing.ops.pop(); used = Draw.size(drawing); say(''); paintNow(); keep(); });

  // With more than 10 seconds left, Done asks for a second tap, so a thumb
  // that slips while reaching for the stamps doesn't send the drawing early.
  let armed = null;
  let sent = false;
  const label = () => {
    if (button.disabled) return;
    setLabel(button, armed ? 'Tap again to send' : 'Done');
  };
  function disarm() {
    if (!armed) return;
    clearTimeout(armed);
    armed = null;
    label();
  }
  const submit = (quiet) => {
    if (!drawing.ops.length) { if (!quiet) say('Draw something first.'); return; }
    clearTimeout(armed);
    armed = null;
    sent = true;
    setOff(button, true, false);
    setLabel(button, 'Sending…');
    answer(view.id, drawing);
    lastSent = { label: 'Your drawing', drawing: { tpl: drawing.tpl, base: drawing.base, ops: drawing.ops.slice() } };
    unstick(view.id, button, 'Send again');
  };
  button.addEventListener('click', () => {
    const early = !viewTimer || viewEnd - Date.now() > 10000;
    if (drawing.ops.length && early && !armed && !sent) {
      armed = setTimeout(disarm, 4000);
      label();
      return;
    }
    submit(false);
  });

  // The easel takes the height the tools leave, so nothing hides under Done on a short
  // phone. The trays lie in one place: the one in use is seen, the others wait under it,
  // already cut. The trays and the tabs are the panel that folds away.
  const panel = el('div', { class: 'dw-panel', id: `dw-panel-${view.id}` },
    el('div', { class: 'dw-trays' }, ...names.map((name) => trays[name])),
    tabs.length ? el('div', { class: 'dw-row dw-tabs' }, ...tabs) : null);
  foldKey.setAttribute('aria-controls', panel.id);
  const root = el('div', { class: 'ph-screen dw-screen' },
    ask,
    box,
    panel,
    el('div', { class: 'dw-row dw-end' }, undoKey, foldKey, button));
  mark();
  // The sheet is as big as the box lets it be, in the shape of the view, and the canvas
  // under its window as big as all 1000 units at that size (edge px). The drawing is painted
  // again at its size.
  // The zoom: z is how much bigger than that the canvas is seen (1 to ZMAX), and ox, oy where
  // its corner lies in the window, in px. It is painted at r times edge (1, or 2 once zoomed,
  // so it stays sharp without a canvas too big for a phone) and a transform shows it at z.
  // at() reads the canvas's box on the screen, transform and all, so a touch lands on the same
  // units at any zoom. The view can't leave the window: the part that can be drawn on covers it.
  const ZMAX = 4;
  let edge = 0;
  let z = 1, r = 1, ox = 0, oy = 0;
  const place = () => {
    canvas.style.transform = `translate(${ox.toFixed(2)}px, ${oy.toFixed(2)}px) scale(${(z / r).toFixed(4)})`;
    fitKey.classList.toggle('dw-zoomed', z > 1.01);
  };
  const clamp = () => {
    const K = edge * z / 1000;
    const lim = (o, from, span, room) => {
      const hi = -from * K, lo = room - (from + span) * K;
      return lo > hi ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, o));
    };
    ox = lim(ox, VIEW.x, VIEW.w, win.clientWidth);
    oy = lim(oy, VIEW.y, VIEW.h, win.clientHeight);
  };
  // once the fingers are up: painted again at the resolution the zoom wants
  const sharpen = () => {
    const want = z > 1.25 ? 2 : 1;
    if (want === r || !edge) return;
    r = want;
    canvas.style.width = `${edge * r}px`;
    canvas.style.height = `${edge * r}px`;
    place();
    paintNow();
  };
  fitKey.addEventListener('click', () => {
    z = 1;
    clamp();
    canvas.style.transition = 'transform 220ms cubic-bezier(0.2, 0.7, 0.2, 1)';
    place();
    setTimeout(() => { if (z === 1) { canvas.style.transition = ''; sharpen(); } }, 240);
  });
  const fit = () => {
    if (!box.isConnected) return;
    const s = Math.floor(Math.min(box.clientWidth * 1000 / VIEW.w, box.clientHeight * 1000 / VIEW.h));
    if (s > 0 && s !== edge) {
      const was = edge;
      edge = s;
      const u = (n) => `${Math.round(n * s / 1000)}px`;
      sheet.style.width = u(VIEW.w);
      sheet.style.height = u(VIEW.h);
      canvas.style.width = `${s * r}px`;
      canvas.style.height = `${s * r}px`;
      // the same part of the drawing stays in view at the new size
      if (was) { ox *= s / was; oy *= s / was; } else { ox = -VIEW.x * s / 1000; oy = -VIEW.y * s / 1000; }
      clamp();
      place();
      if (paper && sheet._built) Parts.request(sheet);
    }
    if (!repaint) repaint = typeof PaperDraw !== 'undefined' ? PaperDraw.easel(canvas, drawing) : Draw.render(canvas, drawing);
    else paintNow();
  };
  // Folding: the panel goes or comes back, the easel is fitted to its new room at once,
  // and it eases there from where it was (a FLIP), then lies sharp at its new size. That is
  // the one thing that moves: the strip, the tabs and Undo, Hide and Done stay put, and
  // the trays lie in a space of their own height, so changing them moves nothing either.
  const fold = (folded, animate) => {
    dwFolded = folded;
    root.classList.toggle('dw-folded', folded);
    foldKey.setAttribute('aria-expanded', folded ? 'false' : 'true');
    foldKey.setAttribute('aria-label', folded ? 'Show the tools' : 'Hide the tools for a bigger drawing');
    setLabel(foldKey, folded ? 'Tools' : 'Hide');
    if (!animate) return;
    const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const from = easel.getBoundingClientRect();
    fit();
    const to = easel.getBoundingClientRect();
    if (still || !easel.animate || !to.width) return;
    const k = from.width / to.width;
    easel.animate([
      { transformOrigin: '0 0', transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${k})` },
      { transformOrigin: '0 0', transform: 'none' },
    ], { duration: 240, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' });
    // the panel comes back where it lies: it fades in, and nothing slides or bounces
    if (!folded) panel.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: 'ease-out' });
  };
  foldKey.addEventListener('click', () => { disarm(); fold(!dwFolded, true); });
  fold(dwFolded, false);
  paperScreen(root, { after: fit });
  // A new easel size (the phone turned, the toolbar hid) needs a sharp repaint.
  if (window.ResizeObserver) new ResizeObserver(fit).observe(box);
  countdown(view, tickBadge(badge), () => submit(true));
}

// The moment of a touch, on this phone's clock.
const touchTime = (e) => (e && e.timeStamp > 0 && Math.abs(e.timeStamp - performance.now()) < 1000 ? e.timeStamp : performance.now());

// The phone's guess of the TV's clock, from the pings at the start of a live view.
function startSync(id) {
  sync.id = id;
  sync.offset = null;
  sync.rtt = Infinity;
  let n = 0;
  const ping = () => {
    if (shownId !== id || n++ >= 8) return;
    live(id, { ping: performance.now() });
    setTimeout(ping, 300);
  };
  ping();
}
const tvTime = (e) => (sync.offset === null ? null : touchTime(e) + sync.offset);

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

// The page fills the screen, with no address bar or system bars, where the browser lets a page
// do that (Android does; an iPhone lets only a video). Your name or hat offers it (meMenu).
const fullDoc = document.documentElement;
const canFill = () => !!(document.fullscreenEnabled || document.webkitFullscreenEnabled) && !!(fullDoc.requestFullscreen || fullDoc.webkitRequestFullscreen);
const filling = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
function fillScreen() {
  const ask = fullDoc.requestFullscreen ? fullDoc.requestFullscreen({ navigationUI: 'hide' }) : fullDoc.webkitRequestFullscreen();
  if (ask && ask.catch) ask.catch(() => {});
}

// The keyboard covers the bottom of the screen. Where the browser doesn't make the
// page shorter for it (Safari), the table is made as tall as the part above it, so
// the strip that sends stays in sight.
if (window.visualViewport) {
  const vv = window.visualViewport;
  const fit = () => {
    const short = innerHeight - vv.height > 80;
    document.body.style.setProperty('--vvh', short ? `${Math.round(vv.height)}px` : '');
    if (short) window.scrollTo(0, 0);
  };
  vv.addEventListener('resize', fit);
}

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
  else if (!room && bigScreen()) whichScreen();
  else joinScreen();
})();
