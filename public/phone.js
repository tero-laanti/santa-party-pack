// The phone is a thin screen: it joins a room, shows whichever view the TV
// sends (wait, deck, text, choice, draw, mission, census, pad, tap, break) and
// sends the answer back. Around the view it shows who you are, your secret
// mission, and for the host the controls.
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
let deckBits = null; // your answers in the lobby game, sent again after a reconnect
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
    if (k === 'class') node.className = v;
    else if (k === 'text') node.textContent = v;
    else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v);
  }
  node.append(...children.filter((c) => c !== null && c !== undefined && c !== false));
  return node;
}
// Markup this page made itself (an ornament), never text from other people.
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
const bauble = (p) => {
  const letters = lettersOf(p);
  return el('span', { class: `bauble${isTwo(letters) ? ' two' : ''}`, style: `--c:${p.color};color:${inkOn(p.color)}` }, el('span', { text: letters }));
};

function screen(...children) {
  // A host bar that went away during the last question gives its space back now.
  if (barGone) { barGone = false; $('#hostbar').hidden = true; $('#hostbar').style.visibility = ''; }
  shiftedAt = -Infinity;
  $('#main').replaceChildren(...children.filter(Boolean));
  $('#main').scrollTop = 0;
}

// The bars above a question can change while you answer it: you become the
// stand-in host, say. The question shouldn't move under your thumb, so main
// scrolls by as much as it moved. When it can't, taps wait a moment.
let barGone = false; // the host bar is gone but keeps its space until the next screen
let shiftedAt = -Infinity; // when the view last moved by itself
function steady(change) {
  const main = $('#main');
  const top = main.getBoundingClientRect().top;
  change();
  const moved = main.getBoundingClientRect().top - top;
  if (!moved) return;
  const want = main.scrollTop + moved;
  main.scrollTop = want;
  if (Math.abs(main.scrollTop - want) >= 1) shiftedAt = performance.now();
}
$('#main').addEventListener('click', (e) => {
  if (performance.now() - shiftedAt < 400) { e.stopPropagation(); e.preventDefault(); }
}, true);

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
  $('#host-break').hidden = true;
  $('#host-note').hidden = true;
  closeSheet();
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
  sock.onopen = () => {
    opened = true;
    failures = 0;
    send({ t: 'hello' });
    if (deckBits) send({ t: 'orn', bits: deckBits });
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
    closeSheet();
    veil('Open in another tab', "You're playing in another tab or window.", false,
      { text: 'Play here instead', action: () => { veil(null); connect(); } });
  } else if (m.t === 'tv') {
    tvOn = m.on;
    clearTimeout(tvOffTimer);
    if (tvOn) {
      veil(null);
      resend();
      if (deckBits) send({ t: 'orn', bits: deckBits });
      return;
    }
    if (!seenView) { veil('Waiting for the TV', `No game is open with the code ${room} right now.`, true); return; }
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

function showMe(m) {
  if (!m) return;
  me = m;
  const h = m.host;
  // A hold is for the question that was open when it started. If that question
  // closes by itself (or you stop being the host), the hold stops too.
  if (skipHold && (!h || h.phase !== 'play' || !h.open || h.step !== holdStep)) stopHold();
  steady(() => showBars(m));
  if (sheet.kind && (!h || h.phase !== sheet.phase)) closeSheet();
  else if (sheet.kind && sheetData(h) !== sheet.data) sheet.refresh();
}
// What the host's sheets show. The TV sends the host controls at every step,
// and an open sheet is only built again when something in it changed, so a tap
// on it isn't lost.
const sheetData = (h) => JSON.stringify(h ? [h.phase, h.people, h.agents, h.players, h.resume, h.games, h.canBreak, h.breakAsked] : null);
function showBars(m) {
  $('#bar').hidden = false;
  $('#me-bauble').style.setProperty('--c', m.color);
  $('#me-bauble').style.color = inkOn(m.color);
  $('#me-bauble').classList.toggle('two', isTwo(lettersOf(m)));
  $('#me-initial').textContent = lettersOf(m);
  $('#me-name').textContent = m.name;
  // Your points, with your place under them, once anyone has points.
  $('#me-points').textContent = m.rank ? String(m.score) : '';
  $('#me-rank').textContent = m.rank || '';
  const chip = $('#me-mission');
  chip.hidden = !m.mission;
  if (m.mission) chip.textContent = m.mission.done ? '✓ Mission' : '🕵 Mission'; // voice-ok: the 🕵 mission chip is a deliberate picture
  if (!m.mission) $('#secret').hidden = true;
  const h = m.host;
  const bar = $('#hostbar');
  if (!h && !bar.hidden && shownId && shownKind !== 'deck') {
    // Mid-question: hide the buttons but keep their space until the next screen.
    bar.style.visibility = 'hidden';
    barGone = true;
  } else {
    bar.hidden = !h;
    bar.style.visibility = '';
    barGone = false;
  }
  // Back to lobby shows once the winners and the awards are up, and takes taps
  // a second later, so a tap meant for something else can't throw the board away.
  // Without the host controls it's hidden too, so it waits that second again
  // when they come back.
  const back = $('#host-back');
  if (!h) back.hidden = true;
  if (h) {
    const lobby = h.phase === 'lobby';
    $('#host-count').textContent = lobby ? `${h.players} in the room` : '';
    $('#host-start').hidden = !lobby;
    $('#host-start').textContent = h.resume ? 'Continue or start' : 'Pick rounds and start';
    const showBack = h.phase === 'final' && !!h.done;
    if (showBack && back.hidden) {
      back.disabled = true;
      clearTimeout(backTimer);
      backTimer = setTimeout(() => { back.disabled = false; }, 1000);
    }
    back.hidden = !showBack;
    $('#host-skip').hidden = h.phase !== 'play';
    if (!skipping) $('#host-skip').textContent = h.open ? 'Hold to skip' : 'Skip';
    $('#host-end').hidden = h.phase !== 'play';
    $('#host-tonttu').hidden = h.phase !== 'play' || !(h.agents && h.agents.length);
  }
  // The break the host asked for stays in sight until the round ends.
  $('#host-break').hidden = !(h && h.phase === 'play' && h.breakAsked);
}

// ---------- Host controls ----------
// Skip is one tap between questions. While a question is open it closes it for
// everyone, so it takes a one-second hold, with the button filling up as you hold.
// The TV numbers its steps, and a skip says which step it is for, so the TV
// can ignore one that arrives after that step is over. When the TV has nothing
// to skip (say, between a question and its reveal), a tap does nothing,
// so the button is ready again as soon as the reveal starts.
const SKIP_HOLD_MS = 1000;
let skipHold = null;
let holdStep = null; // the step a hold is for
let press = null; // when the finger went down: the step, whether it's a hold, and whether there was nothing to skip
let skipping = null; // the label says "Skipping…" for a moment after a skip
function skipNow(step) {
  send({ t: 'host', action: 'skip', step });
  const btn = $('#host-skip');
  btn.textContent = 'Skipping…';
  clearTimeout(skipping);
  skipping = setTimeout(() => { skipping = null; showMe(me); }, 1500);
}
function stopHold() {
  clearTimeout(skipHold);
  skipHold = null;
  $('#host-skip').classList.remove('holding');
}
const skipOpen = () => !!(me && me.host && me.host.open);
const skipIdle = () => !!(me && me.host && me.host.idle);
const stepNow = () => (me && me.host ? me.host.step : null);
$('#host-skip').addEventListener('pointerdown', (e) => {
  press = { step: stepNow(), hold: skipOpen() && !skipping, idle: skipIdle() };
  if (!press.hold) return; // a tap does it (see click)
  e.preventDefault();
  const btn = $('#host-skip');
  try { btn.setPointerCapture(e.pointerId); } catch {}
  btn.classList.add('holding');
  clearTimeout(skipHold);
  holdStep = press.step;
  skipHold = setTimeout(() => { skipHold = null; btn.classList.remove('holding'); skipNow(holdStep); }, SKIP_HOLD_MS);
});
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  $('#host-skip').addEventListener(type, () => { if (skipHold) stopHold(); });
}
$('#host-skip').addEventListener('pointercancel', () => { press = null; });
$('#host-skip').addEventListener('click', () => {
  const p = press;
  press = null;
  // The click that ends a hold does nothing, even if the question closed during it.
  if (p && p.hold) return;
  // So does a tap that starts or ends while there's nothing to skip.
  if (skipIdle() || (p && p.idle)) return;
  if (!skipOpen() && !skipping) skipNow(p ? p.step : stepNow());
});
$('#host-skip').addEventListener('contextmenu', (e) => e.preventDefault());
$('#host-end').addEventListener('click', () => {
  if (confirm('End the game now and show the final scores?')) send({ t: 'host', action: 'end' });
});
$('#host-start').addEventListener('click', () => openSheet('rounds', 'lobby', roundsSheet));
// The final board stays on the TV until the host leaves it.
let backTimer = null; // Back to lobby takes taps a second after it shows
$('#host-back').addEventListener('click', () => send({ t: 'host', action: 'back' }));
$('#host-me').addEventListener('click', () => { if (me && me.host) openSheet('host', me.host.phase, hostSheet); });
// A break after the round in play, asked for on the host sheet. The TV says
// when it's on, and the strip under the host bar shows it until the round ends.
const askBreak = (on) => send({ t: 'host', action: 'break', on });
$('#host-break-off').addEventListener('click', () => askBreak(false));

// A note over the name bar when the host changes. Tap it to put it away.
let noteTimer = null;
function hostNote(text) {
  const box = $('#host-note');
  box.textContent = text;
  box.style.top = `${Math.max(0, $('#bar').getBoundingClientRect().top)}px`;
  box.hidden = false;
  clearTimeout(noteTimer);
  noteTimer = setTimeout(() => { box.hidden = true; }, 12000);
}
$('#host-note').addEventListener('click', () => { $('#host-note').hidden = true; });
$('#host-tonttu').addEventListener('click', () => openSheet('tonttu', 'play', tonttuSheet));

// A sheet over the screen for the host: pick the rounds, or award a mission.
const sheet = { kind: null, phase: null, data: null, refresh: () => {} };
function openSheet(kind, phase, build) {
  sheet.kind = kind;
  sheet.phase = phase;
  sheet.refresh = () => {
    sheet.data = sheetData(me && me.host);
    $('#sheet').replaceChildren(...build().filter(Boolean));
  };
  sheet.refresh();
  $('#sheet').hidden = false;
  $('#sheet').scrollTop = 0;
}
function closeSheet() {
  sheet.kind = null;
  about = null;
  $('#sheet').hidden = true;
  $('#sheet').replaceChildren();
}
const sheetHead = (title) => el('div', { class: 'sheet-head' },
  el('h2', { class: 'display', text: title }),
  el('button', { class: 'chip big', text: 'Close', onclick: closeSheet }));

let picked = null; // ids of the rounds the host ticked, kept on this phone
let about = null; // the round whose story the host opened with (i)
// A round's minutes with its story: the TV shows the story for 4 seconds plus
// 2.5 words a second, from 8 to 25 seconds (showIntro in tv.js).
function roundMins(g) {
  const story = g.intro || [];
  const words = story.join(' ').split(/\s+/).length;
  return g.mins + (story.length ? Math.min(25, Math.max(8, 4 + words / 2.5)) / 60 : 0);
}
const halfMins = (g) => Math.round(roundMins(g) * 2) / 2; // to the nearest half minute, for one round
function roundsSheet() {
  const h = me && me.host;
  if (!h || h.phase !== 'lobby') return [];
  const shown = about && h.games.find((g) => g.id === about);
  if (shown) return aboutRound(shown);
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
  const keep = () => { store.set('rounds', JSON.stringify([...picked])); store.set('rounds-pack', pack); sheet.refresh(); };
  const total = h.games.filter((g) => picked.has(g.id)).reduce((sum, g) => sum + roundMins(g), 0);
  const rows = h.games.map((g) => el('div', { class: 'pick-row' },
    el('button', {
      class: `pick ${picked.has(g.id) ? 'on' : ''}`,
      onclick: () => { if (picked.has(g.id)) picked.delete(g.id); else picked.add(g.id); keep(); },
    },
    el('span', { class: 'tick', text: picked.has(g.id) ? '✓' : '' }),
    el('span', { class: 'txt' }, el('b', { text: g.name }), el('small', { text: g.blurb })),
    el('span', { class: 'mins', text: `${halfMins(g)} min` })),
    el('button', {
      class: 'chip about', text: 'i', 'aria-label': `About ${g.name}`,
      onclick: () => { about = g.id; sheet.refresh(); $('#sheet').scrollTop = 0; },
    })));
  const start = el('button', {
    class: 'btn green',
    text: 'Start',
    onclick: () => { if (!picked.size) return; send({ t: 'start', games: [...picked] }); closeSheet(); },
  });
  start.disabled = !picked.size;
  const mins = Math.round(total);
  return [
    sheetHead('Pick the rounds'),
    h.resume ? el('button', { class: 'btn green', text: `Continue the game (${h.resume} ${h.resume === 1 ? 'round' : 'rounds'} left)`, onclick: () => { send({ t: 'continue' }); closeSheet(); } }) : null,
    el('p', { class: 'hint', text: `${h.players} ${h.players === 1 ? 'player' : 'players'} in the room. The rounds play in this order.` }),
    el('div', { class: 'stack' }, ...rows),
    el('button', { class: 'chip', text: 'Reset to recommended', onclick: () => { picked = recommended(); keep(); } }),
    start,
    el('p', { class: 'hint', text: picked.size ? `About ${mins} ${mins === 1 ? 'minute' : 'minutes'} with these rounds.` : 'Tick at least one round.' }),
  ];
}

// What the host does, and who they can hand the job to.
function hostSheet() {
  const h = me && me.host;
  if (!h) return [];
  const people = h.people || [];
  return [
    sheetHead("You're the host"),
    el('p', { class: 'hint', text: 'You start the game and give out the mission points. If a step gets stuck, skip it.' }),
    h.phase === 'play' && h.canBreak ? el('button', {
      class: `pick ${h.breakAsked ? 'on' : ''}`,
      onclick: () => { askBreak(!h.breakAsked); closeSheet(); },
    },
    el('span', { class: 'tick', text: h.breakAsked ? '✓' : '' }),
    el('span', { class: 'txt' },
      el('b', { text: 'Break after this round' }),
      el('small', { text: 'The game waits on the scores until you tap Carry on.' }))) : null,
    el('h3', { class: 'sheet-sub', text: 'Make someone else host' }),
    el('div', { class: 'stack' }, ...people.map((q) => el('button', {
      class: 'btn paper agent',
      onclick: () => {
        if (!confirm(`Make ${q.name} the host? You'll lose the host controls.`)) return;
        send({ t: 'host', action: 'handover', pid: q.pid });
        closeSheet();
      },
    }, bauble(q), el('span', { text: q.name })))),
    people.length ? null : el('p', { class: 'hint', text: 'Nobody else has joined yet.' }),
  ];
}

// A round's story, as the TV tells it before the round, or its blurb.
function aboutRound(g) {
  const back = () => { about = null; sheet.refresh(); };
  return [
    el('div', { class: 'sheet-head' },
      el('h2', { class: 'display', text: g.name }),
      el('button', { class: 'chip big', text: 'Back', onclick: back })),
    ...(g.intro && g.intro.length ? g.intro : [g.blurb]).map((t) => el('p', { class: 'story', text: t })),
    el('p', { class: 'hint', text: `About ${halfMins(g)} ${halfMins(g) === 1 ? 'minute' : 'minutes'}.` }),
  ];
}

function tonttuSheet() {
  const h = me && me.host;
  const agents = (h && h.agents) || [];
  return [
    sheetHead('Tonttu!'),
    el('p', { class: 'hint', text: 'Who shouted Tonttu? Have them hold 🕵 Mission to show you the word. Tap their name if their target said it.' }),
    el('div', { class: 'stack' }, ...agents.map((a) => el('button', {
      class: 'btn paper agent',
      onclick: () => {
        if (!confirm(`Give ${a.name} the mission points? Only if their target said the word.`)) return;
        send({ t: 'host', action: 'tonttu', pid: a.pid });
        closeSheet();
      },
    }, bauble(a), el('span', { text: a.name })))),
    agents.length ? null : el('p', { class: 'hint', text: 'Every mission is done.' }),
  ];
}

// ---------- Your secret mission: hold the chip to see it ----------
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
  $('#secret').replaceChildren(el('div', { class: 'card secret-card' },
    el('div', { class: 'hint', text: m.done ? 'Mission complete' : 'Your secret mission' }),
    m.done ? el('p', { text: `${m.target} said "${m.word}".` }) : el('p', { text: `Get ${m.target} to say:` }),
    m.done ? null : el('div', { class: 'word', text: m.word })));
  $('#secret').hidden = false;
}, () => { $('#secret').hidden = true; });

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
  // The TV re-sends the current view after a reconnect, with less time when
  // most people have answered, or with news (a live view). Keep the screen as
  // it is, so a half-done drawing or answer is not wiped, and only update it.
  if (view.id && view.id === shownId) {
    if (viewTimer && view.left) viewEnd = Date.now() + view.left * 1000;
    if (onRetime) onRetime();
    if (onUpdate) onUpdate(view);
    return;
  }
  shownId = view.id || null;
  shownKind = view.kind;
  onRetime = null;
  onUpdate = null;
  clearInterval(viewTimer);
  viewTimer = null;
  if (view.kind !== 'deck') deckBits = null;
  if (view.kind === 'wait') {
    // A result that went well is a gold card, one that didn't a dark card with a
    // red edge. Anything else is plain, as before.
    const tone = view.tone === 'win' || view.tone === 'loss' ? view.tone : '';
    const lines = [
      el('h1', { class: `big display${tone && String(view.title).length <= 8 ? ' short' : ''}`, text: view.title }),
      el('p', { class: 'hint', text: view.text || '' }),
    ];
    screen(el('div', { class: 'center' }, ...(tone ? [el('div', { class: `result ${tone}` }, ...lines)] : lines)));
  } else if (view.kind === 'deck') deckView(view);
  else if (view.kind === 'text') textView(view);
  else if (view.kind === 'choice') choiceView(view);
  else if (view.kind === 'draw') drawView(view);
  else if (view.kind === 'mission') missionView(view);
  else if (view.kind === 'census') censusView(view);
  else if (view.kind === 'pad') padView(view);
  else if (view.kind === 'tap') tapView(view);
  else if (view.kind === 'intro') introView(view);
  else if (view.kind === 'break') breakView(view);
  else if (VIEWS[view.kind]) VIEWS[view.kind](view); // the views of the rounds in public/rounds/
}

// A round's story, the same text the TV shows before the rules.
function introView(view) {
  screen(el('div', { class: 'center' },
    el('h1', { class: 'big display', text: view.title }),
    ...(view.text || []).map((t) => el('p', { class: 'story', text: t }))));
}

// A break between two rounds: your points and place, and for the host the
// button that carries on. The TV sends the view again when the scores or the
// host change. The button takes taps a second after the break starts, so a tap
// meant for the screen before can't end it.
let breakAt = 0; // when this break first showed
function breakView(view) {
  if (!$('#main .break')) breakAt = Date.now();
  const go = view.go ? el('button', { class: 'btn green', text: 'Carry on' }) : null;
  if (go) {
    const ready = (ms) => { go.disabled = true; setTimeout(() => { go.disabled = false; }, ms); };
    if (Date.now() - breakAt < 1000) ready(1000 - (Date.now() - breakAt));
    go.addEventListener('click', () => {
      // A stand-in has the controls while the host's phone is away.
      if (view.away && !confirm(`Carry on without ${view.away}?`)) return;
      send({ t: 'host', action: 'carryon' });
      ready(2000);
    });
  }
  const points = `${view.score} ${view.score === 1 ? 'point' : 'points'}`;
  screen(el('div', { class: 'center break' },
    el('h1', { class: 'big display', text: view.title }),
    el('div', { class: 'standing' }, el('b', { text: points }), view.rank ? el('small', { text: view.rank }) : null),
    go,
    ...(view.text || []).map((t) => el('p', { class: 'hint', text: t }))));
}

// Ornament Hash, in the lobby: one question at a time, and each answer goes to
// the TV at once, so your ornament changes on the big screen as you tap.
function deckView(view) {
  const bits = Ornament.clean(view.bits);
  deckBits = bits;
  let radar = view.radar;
  const radarText = () => {
    if (!radar) return 'Looking for your twin…';
    if (radar.alone) return 'Nobody else has finished an ornament yet.';
    if (radar.twins) return `Hash collision! ${joinAnd(['You', ...radar.twins])} have the same ornament.`;
    return `Your closest match is ${radar.near}, ${radar.d} ${radar.d === 1 ? 'bit' : 'bits'} away.`;
  };
  const tell = () => send({ t: 'orn', bits });
  const draw = () => {
    const i = bits.findIndex((b) => b === null);
    if (i === -1) {
      screen(
        el('p', { class: 'hint', text: 'Your ornament is on the TV' }),
        art('orn-big', Ornament.svg(bits)),
        el('div', { class: 'hash', text: Ornament.hash(bits) }),
        el('p', { class: 'radar', text: radarText() }),
        el('p', { class: 'hint', text: me && me.host ? 'Start the game from the host bar at the top when everyone is in.' : 'The host starts the game when everyone is in.' }),
        el('button', { class: 'chip big again', text: 'Change my answers', onclick: () => { bits.fill(null); tell(); draw(); } }));
      return;
    }
    const card = Ornament.CARDS[i];
    screen(
      el('p', { class: 'hint', text: `Question ${i + 1} of ${Ornament.CARDS.length} from North Pole HR` }),
      el('div', { class: 'card prompt', text: card.q }),
      el('div', { class: 'stack' }, ...card.a.map((label, k) => el('button', {
        class: 'btn paper option',
        onclick: () => { bits[i] = k; tell(); draw(); },
      }, el('span', { class: 'label', text: label }), el('small', { class: 'effect', text: Ornament.LOOKS[i][k] })))),
      art('orn-small', Ornament.svg(bits)),
      el('p', { class: 'hint', text: 'Each answer changes your ornament on the TV.' }));
  };
  onUpdate = (v) => {
    radar = v.radar;
    const line = $('#main .radar');
    if (line) line.textContent = radarText();
  };
  draw();
}

function textView(view) {
  const max = view.max || 80;
  // A one-word answer is a single line, without spaces.
  const box = view.word
    ? el('input', { class: 'field', maxlength: String(max), placeholder: view.placeholder || '', enterkeyhint: 'send', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-label': 'Your word' })
    : el('textarea', { class: 'field', maxlength: String(max), placeholder: view.placeholder || '', enterkeyhint: 'send', 'aria-label': 'Your answer' });
  const count = el('div', { class: 'count', text: `${max} left` });
  const problem = el('p', { class: 'error' });
  const button = el('button', { class: 'btn green send', text: 'Send' });
  const clock = el('div', { class: 'clock' });
  const saved = drafts.get(view.id);
  if (typeof saved === 'string') box.value = saved.slice(0, max);
  const changed = () => {
    if (view.word && /\s/.test(box.value)) box.value = box.value.replace(/\s+/g, '');
    count.textContent = `${Math.max(0, max - box.value.length)} left`;
    problem.textContent = '';
    drafts.set(view.id, box.value);
  };
  count.textContent = `${Math.max(0, max - box.value.length)} left`;
  box.addEventListener('input', changed);
  const submit = (quiet) => {
    const value = box.value.replace(/\s+/g, ' ').trim();
    if (!value) { if (!quiet) problem.textContent = !view.word ? 'Write something first.' : view.chips && view.chips.length ? 'Type a word, or tap one below.' : 'Type a word first.'; return; }
    if (button.disabled) return;
    button.disabled = true;
    button.textContent = 'Sending…';
    answer(view.id, value);
    unstick(view.id, button, 'Send again');
  };
  button.addEventListener('click', () => submit(false));
  // Answers are one line, so Enter sends instead of starting a new line.
  box.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); submit(false); } });
  const parts = [el('div', { class: view.drawing ? 'card prompt small' : 'card prompt' }, el('span', { text: view.prompt }), clock)];
  // A message to answer, shown above the prompt (Large Elf Model's caller).
  if (view.quote) parts.unshift(el('div', { class: 'quote' }, el('b', { text: view.quote.from || '' }), el('p', { text: view.quote.text || '' })));
  let look = null;
  if (view.drawing) {
    look = el('canvas', { class: 'look', 'aria-label': 'The drawing to write about' });
    parts.push(look);
  }
  parts.push(box, count);
  // Quick picks send at once, for anyone who would rather not type.
  if (view.chips && view.chips.length) {
    parts.push(el('div', { class: 'chips' }, ...view.chips.map((c) => el('button', {
      class: 'chip big', text: c, onclick: () => { box.value = c; changed(); submit(false); },
    }))));
  }
  if (view.idea) {
    parts.push(el('button', { class: 'chip idea', text: "Use Santa's idea", onclick: () => { box.value = view.idea.slice(0, max); changed(); } }));
  }
  screen(...parts, problem, button);
  if (look) requestAnimationFrame(() => Draw.render(look, view.drawing));
  countdown(view, (s) => { clock.textContent = `${s} s`; }, () => submit(true));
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
        status.textContent = "That didn't reach the TV. Tap again.";
        outbox = null;
        if (ws) ws.close();
      }, 3000);
    },
  },
  ...(view.nums ? [el('span', { class: 'num', text: String(view.nums[index]) })] : []),
  el('span', { class: 'label', text })));
  screen(
    el('div', { class: 'card prompt' }, el('span', { text: view.prompt }), clock),
    view.note ? el('p', { class: 'hint strong', text: String(view.note) }) : null,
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
  const problem = el('p', { class: 'error over', role: 'status' });
  const button = el('button', { class: 'btn green send', text: 'Done' });
  const clock = el('span', { class: 'clock' });
  const full = 'This drawing is full. Undo something first.';

  const dots = Draw.COLORS.map((c, i) => el('button', { class: 'dot', style: `background:${c}`, 'aria-label': `Colour ${i + 1}` }));
  const stamps = view.stamps === false ? [] : STAMPS.map((s) => el('button', { 'aria-label': `${s.label} stamp` }, el('img', { src: s.src, alt: '', draggable: 'false' })));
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
  stampBtn.addEventListener('click', () => { stampSize = (stampSize + 1) % 3; stampBtn.textContent = `Stamp: ${'SML'[stampSize]}`; }); // voice-ok: a size label on a tight chip, S, M or L as on a shirt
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
    disarm();
    if (pointer !== null) return;
    if (!hasInk()) { problem.textContent = full; return; }
    pointer = e.pointerId;
    try { canvas.setPointerCapture(e.pointerId); } catch {}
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

  // With more than 10 seconds left, Done asks for a second tap, so a thumb
  // that slips while reaching for the stamps doesn't send the drawing early.
  let armed = null;
  let sent = false;
  const label = () => {
    if (button.disabled) return;
    button.textContent = armed ? 'Tap again to send' : 'Done';
  };
  function disarm() {
    if (!armed) return;
    clearTimeout(armed);
    armed = null;
    label();
  }
  const submit = (quiet) => {
    if (!drawing.ops.length) { if (!quiet) problem.textContent = 'Draw something first.'; return; }
    clearTimeout(armed);
    armed = null;
    sent = true;
    button.disabled = true;
    button.textContent = 'Sending…';
    answer(view.id, drawing);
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

  // The easel takes the height the tools leave, and the stamps scroll
  // sideways in one row, so nothing hides under Done on a short phone.
  screen(el('div', { class: 'draw' },
    el('p', { class: 'hint' }, `${view.prompt} `, clock),
    el('div', { class: 'easel-box' }, canvas, problem),
    el('div', { class: 'tools' }, ...dots),
    el('div', { class: 'tools' }, sizeBtn, undoBtn, ...(blank ? [] : wool)),
    ...(stamps.length ? [el('div', { class: 'stamps' }, stampBtn, el('div', { class: 'tray' }, ...stamps))] : []),
    button));
  mark();
  requestAnimationFrame(() => { repaint = Draw.render(canvas, drawing); });
  // A new easel size (the phone turned, the toolbar hid) needs a sharp repaint.
  if (window.ResizeObserver) new ResizeObserver(() => paint()).observe(canvas);
  countdown(view, (n) => { clock.textContent = `${n} s`; }, () => submit(true));
}

// Undercover Tonttu: the mission is shown only while you hold the card, so
// the people next to you don't see it.
function missionView(view) {
  const card = el('div', { class: 'card secret-card hold' });
  const cover = () => card.replaceChildren(el('div', { class: 'eye', text: '🕵' }), el('p', { text: 'Press and hold to see your mission' }));
  holdToShow(card, () => card.replaceChildren(
    el('p', { text: `Get ${view.target} to say:` }),
    el('div', { class: 'word', text: view.word })), cover);
  cover();
  const button = el('button', { class: 'btn green send', text: 'Got it' });
  const clock = el('span', { class: 'clock' });
  button.addEventListener('click', () => {
    button.disabled = true;
    button.textContent = 'Sending…';
    answer(view.id, 'ok');
    unstick(view.id, button, 'Got it');
  });
  screen(
    el('h1', { class: 'big display', text: 'Your secret mission' }),
    card,
    // No names out here: the screen next to you is in plain view.
    el('p', { class: 'hint', text: `Never say the word. When your target does, shout "Tonttu!", then hold 🕵 Mission and show the host for ${view.points} points.` }),
    el('p', { class: 'hint' }, clock),
    button);
  countdown(view, (s) => { clock.textContent = `${s} s`; }, null);
}

// Santa's Census: an anonymous yes or no, and a guess of how many said yes.
function censusView(view) {
  let yes = null;
  let guess = null;
  const problem = el('p', { class: 'error' });
  const button = el('button', { class: 'btn green send', text: 'Send' });
  const clock = el('div', { class: 'clock' });
  const yesBtn = el('button', { class: 'btn paper yn', text: 'YES' });
  const noBtn = el('button', { class: 'btn paper yn', text: 'NO' });
  const nums = Array.from({ length: view.n + 1 }, (_, k) => el('button', { class: 'n', text: String(k) }));
  const mark = () => {
    yesBtn.classList.toggle('on', yes === true);
    noBtn.classList.toggle('on', yes === false);
    nums.forEach((b, k) => b.classList.toggle('on', k === guess));
    problem.textContent = '';
  };
  yesBtn.addEventListener('click', () => { yes = true; mark(); });
  noBtn.addEventListener('click', () => { yes = false; mark(); });
  nums.forEach((b, k) => b.addEventListener('click', () => { guess = k; mark(); }));
  const submit = (quiet) => {
    if (button.disabled) return;
    if (yes === null || guess === null) {
      // Out of time: send whatever half is done.
      if (quiet && (yes !== null || guess !== null)) answer(view.id, { yes, guess });
      else if (!quiet) {
        problem.textContent = yes === null ? 'Tap YES or NO first.' : 'Now guess how many said yes.';
        // The line sits just above Send: on a short phone, scroll down to it.
        const main = $('#main');
        main.scrollTop = main.scrollHeight;
      }
      return;
    }
    button.disabled = true;
    button.textContent = 'Sending…';
    answer(view.id, { yes, guess });
    unstick(view.id, button, 'Send again');
  };
  button.addEventListener('click', () => submit(false));
  screen(
    el('div', { class: 'card prompt' }, el('span', { text: view.prompt }), clock),
    el('div', { class: 'yesno' }, yesBtn, noBtn),
    el('p', { class: 'hint', text: 'Nobody sees your answer, only the count.' }),
    el('p', { class: 'hint strong', text: `How many of the ${view.n} of you said yes?` }),
    el('div', { class: view.n > 11 ? 'nums many' : 'nums' }, ...nums),
    problem,
    button);
  countdown(view, (s) => { clock.textContent = `${s} s`; }, () => submit(true));
}

// The moment of a touch, on this phone's clock.
const touchTime = (e) => (e && e.timeStamp > 0 && Math.abs(e.timeStamp - performance.now()) < 1000 ? e.timeStamp : performance.now());

// Santa's Stopwatch: the phone times you itself, so the network makes no difference.
//   candle: hold, and let go at 7.00 s   star: three reaction times
function padView(view) {
  const pad = el('button', { class: `pad ${view.mode}` });
  const status = el('p', { class: 'hint' });
  let sent = false;
  const say = (...children) => pad.replaceChildren(...children);
  const finish = (value, text) => {
    sent = true;
    pad.classList.add('out');
    status.textContent = text;
    answer(view.id, value);
  };
  pad.addEventListener('contextmenu', (e) => e.preventDefault());
  let onEnd = null;

  if (view.mode === 'candle') {
    let start = null;
    let retried = false;
    const idle = () => { pad.className = 'pad candle'; say(el('span', { class: 'wick' }), el('b', { text: 'Press and hold' })); };
    const up = (e) => {
      if (sent || start === null) return;
      const held = touchTime(e) - start;
      start = null;
      live(view.id, { up: 1 });
      // A slip of the finger in the first second gets one more go.
      if (held < 1000 && !retried) { retried = true; idle(); status.textContent = 'Too quick! One more go.'; return; }
      pad.className = 'pad candle';
      say(el('b', { class: 'face', text: `${(held / 1000).toFixed(2)} s` }));
      finish({ ms: Math.round(held) }, 'Look at the TV.');
    };
    pad.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (sent || start !== null) return;
      try { pad.setPointerCapture(e.pointerId); } catch {}
      start = touchTime(e);
      pad.className = 'pad candle lit';
      say(el('span', { class: 'flame' }), el('span', { class: 'wick' }), el('b', { text: 'Let go at 7.00 s' }));
      status.textContent = '';
      live(view.id, { down: 1 });
    });
    pad.addEventListener('pointerup', up);
    pad.addEventListener('pointercancel', up);
    // Still holding when time is up: the candle burnt out. That is no result,
    // since the moment it went out was not yours.
    onEnd = () => {
      if (sent || start === null) return;
      start = null;
      sent = true;
      live(view.id, { up: 1 });
      pad.className = 'pad candle out';
      say(el('b', { text: 'Burnt out' }));
      status.textContent = 'Time ran out before you let go.';
    };
    idle();
  } else if (view.mode === 'star') {
    const tries = [];
    let state = 'idle';
    let shownAt = 0;
    let timer = null;
    const arm = () => {
      state = 'waiting';
      shownAt = 0; // a tap before the star is painted must not use the last try's time
      pad.className = 'pad star dark';
      say(el('b', { text: 'Wait for the star…' }));
      timer = setTimeout(() => {
        state = 'shown';
        pad.className = 'pad star shown';
        say(el('span', { class: 'big-star', text: '★' }));
        requestAnimationFrame(() => { shownAt = performance.now(); });
      }, 1500 + Math.random() * 2500);
    };
    // The middle of the three tries is the score, so one slip doesn't spoil it.
    const done = () => {
      const sorted = [...tries].sort((a, b) => a - b);
      pad.className = 'pad star';
      say(el('b', { class: 'face', text: `${sorted[1]} ms` }));
      finish({ ms: sorted[1], tries }, `Your tries were ${joinAnd(sorted)} ms, so ${sorted[1]} ms counts.`);
    };
    const record = (ms, text) => {
      tries.push(Math.round(ms));
      status.textContent = `${joinAnd(tries)} ms`;
      if (tries.length >= 3) { done(); return; }
      state = 'pause';
      pad.className = 'pad star';
      say(el('b', { text }));
      setTimeout(arm, 1400);
    };
    pad.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (sent) return;
      if (state === 'idle') arm();
      else if (state === 'waiting') { clearTimeout(timer); record(999, 'Too early! 999 ms'); }
      else if (state === 'shown' && shownAt) record(Math.max(0, touchTime(e) - shownAt), `${Math.round(touchTime(e) - shownAt)} ms`);
    });
    onEnd = () => {
      if (sent || !tries.length) return;
      clearTimeout(timer);
      while (tries.length < 3) tries.push(999);
      done();
    };
    say(el('b', { text: 'Tap to start' }));
    status.textContent = 'You get three tries, and the middle one counts.';
  }
  screen(el('div', { class: 'card prompt', text: view.prompt }), pad, status);
  countdown(view, () => {}, () => { if (onEnd) onEnd(); });
}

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

// Gift Race Condition: one big button. The TV says when it is ready, locked,
// done or in conflict; the phone sends the moment of the tap in TV time.
function tapView(view) {
  let state = view.state;
  let retry = null;
  const prompt = el('div', { class: 'card prompt' });
  const button = el('button', { class: 'commit' });
  const note = el('p', { class: 'hint' });
  const looks = {
    wait: ['wait', 'Get ready…', 'Read the rules on the TV.'],
    ready: ['ready', 'COMMIT', 'Pick a moment when nobody else is tapping.'],
    sending: ['wait', '…', ''],
    done: ['done', '✓', 'You loaded a present.'],
    locked: ['locked', '🔒', 'Locked for a second after each present.'],
    bounced: ['ready', 'COMMIT', 'Too soon after the last present. Tap again.'],
    conflict: ['conflict', 'CONFLICT', 'Merge conflict! Starting again…'],
  };
  const paint = () => {
    const look = looks[state] || looks.wait;
    prompt.textContent = `Everyone taps once to load ${view.target} presents. Two taps together and the sleigh tips over.`;
    button.className = `commit ${look[0]}`;
    button.textContent = state === 'done' && view.n ? `#${view.n}` : look[1];
    note.textContent = state === 'done' && view.n ? `You loaded present #${view.n}.`
      : state === 'conflict' && view.note ? view.note : look[2];
    button.disabled = !(state === 'ready' || state === 'bounced');
  };
  button.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (!(state === 'ready' || state === 'bounced')) return;
    const tap = { a: view.attempt, at: tvTime(e) };
    live(view.id, tap);
    state = 'sending';
    paint();
    if (navigator.vibrate) navigator.vibrate(25);
    // No word from the TV: send the same tap again. It is still the same moment.
    clearTimeout(retry);
    retry = setTimeout(() => { if (shownId === view.id && state === 'sending') live(view.id, tap); }, 1500);
  });
  button.addEventListener('contextmenu', (e) => e.preventDefault());
  onUpdate = (v) => {
    view = v;
    state = v.state;
    if (state === 'conflict' && navigator.vibrate) navigator.vibrate([80, 60, 80]);
    paint();
  };
  screen(prompt, button, note);
  paint();
  startSync(view.id);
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
