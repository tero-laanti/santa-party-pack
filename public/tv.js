// The TV page runs the whole party: it owns the players, the scores and the
// round in play. Phones only show the view the TV sends them and answer it.
//
// A round (see games.js and the files in rounds/) is an object with id, name, blurb,
// mins, on (plays by default), kind (a 'round' gets a scoreboard after it, and a
// 'quick' one a shorter title card) and run(api). Optional: series, a small
// heading above the name on the title card ("Santa's Stopwatch"), and intro, a
// list of plain-text paragraphs: the round's story, shown on the TV and the
// phones after the title card and behind the (i) in the host's round picker.
// final: true marks the pack's final: it plays last wherever GAMES lists it, and
// its title card and story say "Double points", so its run has to pay double.
// run is an async function built from these calls:
//   api.show(html)                 put a scene on the TV
//   await api.ask(players, view)   show each phone a view and collect the answers
//   api.channel(players, view, onEvent)  a live view: phones send events at any
//                                  time and the TV changes their views on the fly
//   api.step()                     a live view moves on to its next part (say, from
//                                  the grab to the reveal), so a host's Skip meant
//                                  for the last part doesn't cut this one
//   await api.sleep(ms)            wait (the host can skip it)
//   api.score(pid, points)         add points
//   api.votePay(base, voters)      what one vote pays in a round the room votes
//                                  in: the base, or less of it in a room of more
//                                  than 10 voters (base × 10 / voters), to the
//                                  nearest 5. voters is how many got a ballot.
//   api.award(title, pid, detail)  an award for the final board, such as
//                                  ('Best sweater', pid, '5 votes'). One per title:
//                                  winners tied in one run of a round share it.
//   api.sound(name)                play a cue (see Sound below)
//   api.wait(title, text, tone)    a view that only tells a phone something. A
//                                  result says how it went with tone 'win' or
//                                  'loss', and the phone shows the two apart.
//                                  Without a tone, a title that starts with +N
//                                  is a win and one with −N a loss (see toneOf);
//                                  'plain' is neither.
//   api.bauble(player)             the player's bauble as HTML: their colour, with
//                                  the letters that tell them apart from the others
//   api.letters(player), api.ink(colour)  those letters, and the colour to write
//                                  them in on a player's colour, for a round that
//                                  draws its own shape instead of a bauble
// api.ask also takes { seconds, onLive, botLines } (see ask below).
// Views a phone can show: wait, deck (the lobby game), text (optionally under a
// drawing, with quick-pick chips), choice, draw (template 'sweater' or 'blank'),
// mission, census, pad (a timing challenge), tap (one big live button),
// intro (a round's story) and break (the wait while the host holds the pack
// between two rounds).
'use strict';

const $ = (sel) => document.querySelector(sel);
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
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const ordinal = (n) => {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
};
// The first character as a person sees it, so an emoji or a flag stays whole.
const segmenter = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter() : null;
const chars = (s) => (segmenter ? [...segmenter.segment(String(s))].map((x) => x.segment) : Array.from(String(s)));
function initial(name) {
  const first = chars(String(name).trim())[0];
  return first ? first.toUpperCase() : '?';
}
// Names come from phones: drop control characters and stacked accents, and keep them short.
function cleanName(raw) {
  return String(raw || '').normalize('NFC').replace(/\p{C}/gu, '').replace(/(\p{M}{2})\p{M}+/gu, '$1')
    .replace(/\s+/g, ' ').trim().slice(0, 16) || 'Elf';
}
// The letters on each player's bauble. One letter, unless two players share it.
// Then a name in two parts shows both initials (Anna-Kaisa M is AM, Jack Frost is
// JF) and a one-word name its first two letters (Aino is Ai, Anna is An). If those
// are taken too, the second letter is the next one in the name that is free, or
// a number. Whoever joined first chooses first, so a newcomer changes nobody's
// second letter. list: [{ pid, name }] in joining order. Returns a Map of pid -> letters.
function lettersFor(list) {
  const fits = (c) => /[\p{L}\p{N}\p{Extended_Pictographic}]/u.test(c);
  const groups = new Map();
  for (const p of list) {
    const first = initial(p.name);
    if (!groups.has(first)) groups.set(first, []);
    groups.get(first).push(p);
  }
  const out = new Map();
  for (const [first, group] of groups) {
    if (group.length === 1) { out.set(group[0].pid, first); continue; }
    const taken = new Set();
    for (const p of group) {
      const parts = String(p.name).trim().split(/[\s-]+/).filter(Boolean);
      const last = parts.length > 1 ? chars(parts[parts.length - 1]).find(fits) : '';
      const options = [
        ...(last ? [first + last.toUpperCase()] : []),
        ...chars(parts[0] || '').slice(1).filter(fits).map((c) => first + c.toLowerCase()),
        ...[2, 3, 4, 5, 6, 7, 8, 9].map((n) => first + n),
      ];
      const mine = options.find((t) => !taken.has(t.toUpperCase())) || first;
      taken.add(mine.toUpperCase());
      out.set(p.pid, mine);
    }
  }
  return out;
}

// Sixteen colours a room can tell apart and name: red, blue, yellow, green, orange,
// purple, pink and turquoise, then brown, grey, lime, sky, magenta, lavender, tan
// and teal. They differ in lightness as well as hue (which also helps anyone who
// mixes up red and green), so a bauble's letters are dark on a light colour: see
// inkOn. Players get them in this order, and the first eight are the furthest apart.
const COLORS = [
  '#c33347', '#1981f9', '#ffc709', '#40ae1f', '#ff6c00', '#7b30da', '#ff79c0', '#02b9c1',
  '#905a01', '#8c8c8c', '#a3f379', '#94cdff', '#a62295', '#b094f6', '#d0af8b', '#047c77',
];
// The colour of the letters on a player's colour: dark on a light one, light on a dark one.
function inkOn(color) {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(color || ''));
  if (!m) return 'var(--snow)';
  const hex = m[1].length === 3 ? m[1].replace(/./g, '$&$&') : m[1];
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  // Above this brightness the dark ink has more contrast than the snow.
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.18 ? 'var(--ink)' : 'var(--snow)';
}
const BOT_NAMES = ['Rudolph', 'Blitzen', 'Mrs Claus', 'Frosty', 'Tonttu', 'Grinch', 'Comet', 'Vixen',
  'Dasher', 'Cupid', 'Prancer', 'Jack Frost', 'Gingerbread', 'Olaf', 'Donner'];
const BOT_LINES = [
  'A rubber duck that reviews my code', 'Socks. Again.', 'World peace and a faster CI', // voice-ok: an NPC's own wish, said with a sigh
  'One week without meetings', 'Artisanal coal', 'A reindeer with a pilot licence',
  'Glitter that finally leaves', 'A second monitor for my second monitor',
];

const MAX_PLAYERS = 16; // people; test players do not count
const GRACE_MS = 8000; // a dropped phone gets this long to come back before the TV stops waiting for it
const RECENT_MS = 60000; // a phone that dropped this recently is still dealt into new questions
const HURRY_S = 15; // once most have answered, the rest get this long
// ?test: B adds a test player and Space starts. ?practice: practice.html drives the
// same test mode from its own bar (see Practice at the end of this file).
const PRACTICE = new URLSearchParams(location.search).has('practice');
const TEST = PRACTICE || new URLSearchParams(location.search).has('test');

const randomCode = () => Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[Math.floor(Math.random() * 24)]).join('');
// The practice page keeps its room under keys of its own, so a practice room
// and its unfinished pack never turn up on the real TV page in the same tab.
const STORE = PRACTICE ? 'practice-' : '';
const session = {
  get(key) { try { return sessionStorage.getItem(STORE + key); } catch { return null; } },
  set(key, value) { try { sessionStorage.setItem(STORE + key, value); } catch {} },
};
// The room code is on screen for everyone; the key is not. The relay gives the
// room to the first TV key it sees, so nobody else can take the TV over.
let ROOM = session.get('room') || randomCode();
const TV_KEY = session.get('tvkey') || (globalThis.crypto && crypto.randomUUID ? crypto.randomUUID().replace(/-/g, '') : String(Math.random()).slice(2) + String(Math.random()).slice(2));
session.set('room', ROOM);
session.set('tvkey', TV_KEY);
// Ask ids differ between page loads, so a phone never mixes up an old question with a new one.
const LOAD = Math.random().toString(36).slice(2, 6);
const DECK_ID = `${LOAD}deck`; // the lobby game keeps one id, so a phone keeps its place in it

// pid -> {pid, name, color, score, rank, online, leftAt, bot, view, orn, mission}
//   orn: the six answers of the lobby game; mission: {target, word, done} in Undercover Tonttu
const players = new Map();
let phase = 'lobby';
let joinOrigin = location.origin;
let pending = null; // the ask in progress
let askSeq = 0;
// Goes up whenever a question or a live view opens or closes, a wait starts
// outside them, or a live view moves on (api.step). The host's phone sends it
// back with a skip, so a skip that arrives after the step it was meant for has
// ended does not land on the next one.
let skipStep = 0;
let botSeq = 0;
let ending = false; // the host ended the pack early
let plan = []; // ids of the rounds in the pack being played
let played = []; // ids of the rounds already finished
let missionsOver = false; // the rounds are over: the missions are revealed and can no longer be completed
let awards = []; // {title, run, winners: [{pid, name, color}], detail}: the awards of the night, for the final board
let roundRun = ''; // the run of a round in progress, so the winners it awards together share an award
let runSeq = 0;
// The round in progress: {run, gain: pid -> points it has given}. It's saved with
// the scores, so after a reload the round can be played again without its points counting twice.
let current = null;
let finaleRun = 0; // counts finales, so a finale left early stops revealing
let finaleDone = false; // the final board has revealed the winners and the awards
let hostPid = null; // the host: the first person to join, or whoever the host handed over to
let toldHost = null; // the host the phones last heard about

// ---------- Stage ----------
function fit() {
  const s = Math.min(innerWidth / 1920, innerHeight / 1080);
  $('#stage').style.transform =
    `translate(${(innerWidth - 1920 * s) / 2}px, ${(innerHeight - 1080 * s) / 2}px) scale(${s})`;
}
addEventListener('resize', fit);
fit();

function show(html) { $('#scene').innerHTML = html; }

// The letters on p's bauble (see lettersFor), worked out again whenever the
// players or their names have changed. Someone who has left keeps a plain initial.
let lettersKey = '';
let lettersNow = new Map();
function lettersOf(p) {
  const key = [...players.values()].map((q) => `${q.pid}\n${q.name}`).join('\n');
  if (key !== lettersKey) {
    lettersKey = key;
    lettersNow = lettersFor([...players.values()]);
  }
  const live = players.get(p.pid);
  return (live && live.name === p.name && lettersNow.get(p.pid)) || initial(p.name);
}
function bauble(p, cls = '') {
  const letters = lettersOf(p);
  return `<span class="bauble ${cls}${chars(letters).length > 1 ? ' two' : ''}" style="--c:${p.color};color:${inkOn(p.color)}"><span>${esc(letters)}</span></span>`;
}

// Who has answered: a name tag for everyone asked, lit once their answer is in.
// The tags take one row or two, with every name whole. When sixteen long names
// would need a third row, they go into columns that cut the longest names
// (#who.tight in theme.css). Once the room is hurried along, only the ones the TV
// is still waiting for stay up.
function renderWho(job) {
  const who = $('#who');
  who.classList.remove('tight');
  if (!job) { who.innerHTML = ''; return; }
  const tag = (p, cls) => `<span class="one ${cls}">${bauble(p)}<span class="nm">${esc(p.name)}</span></span>`;
  const waiting = job.hurried ? job.expect.filter((p) => !job.answers.has(p.pid) && p.online) : [];
  const n = waiting.length ? waiting.length + 1 : job.expect.length;
  who.style.setProperty('--cols', n > 5 ? Math.ceil(n / 2) : n);
  who.innerHTML = waiting.length
    ? `<span class="waiting">Waiting for</span>${waiting.map((p) => tag(p, 'late')).join('')}`
    : job.expect.map((p) => tag(p, job.answers.has(p.pid) ? 'done' : '')).join('');
  // A third row starts two tag heights below the first.
  const first = who.firstElementChild;
  if (first) who.classList.toggle('tight', who.lastElementChild.offsetTop - first.offsetTop > 1.5 * first.offsetHeight);
}

let timerAnim = null;
function startTimer(seconds, from = 1) {
  stopTimer();
  $('#timer').classList.add('on');
  timerAnim = $('#timer > i').animate(
    [{ transform: `scaleX(${from})` }, { transform: 'scaleX(0)' }],
    { duration: seconds * 1000, fill: 'forwards' });
}
function stopTimer() {
  if (timerAnim) timerAnim.cancel();
  timerAnim = null;
  $('#timer').classList.remove('on');
}

// A strip across the top of the TV for news that must not interrupt the round,
// like a finished secret mission.
let bannerTimer = null;
function banner(html, ms = 8000) {
  const strip = $('#banner');
  strip.innerHTML = html;
  strip.hidden = false;
  strip.classList.remove('pop');
  void strip.offsetWidth; // restart the animation
  strip.classList.add('pop');
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => { strip.hidden = true; }, ms);
}

// ---------- Sound: short cues made with WebAudio, no files ----------
// Browsers only allow sound after someone clicks or presses a key on the page.
const Sound = (() => {
  let ctx = null;
  function unlock() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!ctx) {
      ctx = new AC();
      // The lobby's "click to turn the sound on" goes away once the sound is on,
      // whether the context starts running at once or only after resume().
      ctx.onstatechange = () => { if (phase === 'lobby') refreshLobby(); };
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  }
  function note(freq, at, dur, type = 'triangle', vol = 0.16) {
    const t = ctx.currentTime + at;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }
  const C5 = 523.25, D5 = 587.33, E5 = 659.25, G5 = 783.99, A5 = 880, C6 = 1046.5, B4 = 493.88;
  const CUES = {
    join: () => { note(G5, 0, 0.12); note(C6, 0.08, 0.2); },
    start: () => [C5, E5, G5, C6].forEach((f, i) => note(f, i * 0.12, 0.3)),
    tick: () => note(1400, 0, 0.06, 'square', 0.05),
    allIn: () => { note(E5, 0, 0.12, 'sine', 0.2); note(A5, 0.1, 0.3, 'sine', 0.2); },
    timeUp: () => { note(G5, 0, 0.15); note(C5, 0.15, 0.35); },
    swish: () => note(C6, 0, 0.18, 'sine', 0.08),
    drumroll: () => { for (let i = 0; i < 16; i++) note(110 + (i % 2) * 8, i * 0.06, 0.07, 'square', 0.04 + i * 0.004); },
    fanfare: () => [[C5, 0], [E5, 0.15], [G5, 0.3], [C6, 0.45], [G5, 0.75], [C6, 0.9]]
      .forEach(([f, t]) => note(f, t, t >= 0.9 ? 0.7 : 0.18, 'sawtooth', 0.09)),
    // The opening of a well-known carol, in the public domain.
    jingle: () => [E5, E5, E5, E5, E5, E5, E5, G5, C5, D5, E5]
      .forEach((f, i) => note(f, [0, 0.2, 0.4, 0.7, 0.9, 1.1, 1.4, 1.6, 1.8, 2.0, 2.2][i], i === 10 ? 0.6 : 0.16, 'triangle', 0.12)),
    sad: () => { note(G5, 0, 0.25); note(B4, 0.25, 0.5); },
    pop: () => note(A5, 0, 0.09, 'sine', 0.14),
    crash: () => { note(330, 0, 0.12, 'sawtooth', 0.12); note(196, 0.1, 0.2, 'sawtooth', 0.12); note(98, 0.26, 0.5, 'square', 0.09); },
    bell: () => { note(C6, 0, 0.9, 'sine', 0.16); note(C6 * 1.5, 0.02, 0.6, 'sine', 0.05); },
    go: () => { note(G5, 0, 0.1, 'square', 0.08); note(G5, 0.16, 0.1, 'square', 0.08); note(C6, 0.32, 0.45, 'square', 0.1); },
    lock: () => note(300, 0, 0.05, 'square', 0.05),
  };
  let muted = false; // only the practice page mutes
  return {
    unlock,
    get on() { return !muted && !!ctx && ctx.state === 'running'; },
    get muted() { return muted; },
    mute(flag) {
      muted = !!flag;
      if (muted) { try { speechSynthesis.cancel(); } catch {} }
      if (phase === 'lobby') refreshLobby();
    },
    play(name) { try { if (!muted && ctx && ctx.state === 'running' && CUES[name]) CUES[name](); } catch {} },
  };
})();

// Reads words aloud on the TV and calls onWord(i) as each one comes up. A voice
// that reports word boundaries leads the way; otherwise the words light up at a
// steady pace. Resolves when the reading is over, or after a time limit, since
// not every browser speaks.
function speak(words, onWord) {
  if (ending) return Promise.resolve();
  const reading = new Promise((resolve) => {
    let lit = -1;
    let settled = false;
    let spoken = false; // the voice reports word boundaries
    let voiceDone = true;
    const light = (k) => {
      const next = Math.min(k, words.length - 1);
      if (next > lit) { lit = next; onWord(lit); }
    };
    const done = () => {
      if (settled) return;
      settled = true;
      if (naps.delete(stop)) waitOver();
      clearInterval(timer);
      clearTimeout(limit);
      light(words.length - 1);
      setTimeout(resolve, 700);
    };
    // The host can skip a reading like any other wait, and End game stops it.
    const stop = () => { try { speechSynthesis.cancel(); } catch {} done(); };
    naps.add(stop);
    const limit = setTimeout(stop, 4000 + words.length * 900);
    const timer = setInterval(() => {
      if (!spoken || voiceDone) light(lit + 1);
      if (lit >= words.length - 1 && voiceDone) done();
    }, 430);
    light(0);
    const synth = window.speechSynthesis;
    if (!synth || typeof SpeechSynthesisUtterance !== 'function' || !Sound.on) return;
    const starts = [];
    let at = 0;
    for (const w of words) { starts.push(at); at += w.length + 1; }
    try {
      const say = new SpeechSynthesisUtterance(words.join(' '));
      say.lang = 'en-US';
      say.rate = 0.9;
      say.pitch = 0.4;
      say.onboundary = (e) => {
        if (e.name && e.name !== 'word') return;
        spoken = true;
        let k = 0;
        while (k + 1 < starts.length && starts[k + 1] <= e.charIndex) k++;
        light(k);
      };
      say.onend = () => { voiceDone = true; };
      say.onerror = () => { voiceDone = true; };
      voiceDone = false;
      synth.cancel();
      synth.speak(say);
    } catch { voiceDone = true; }
  });
  waitStep();
  return reading;
}

// ---------- Network ----------
let ws = null;
let stopped = false; // this TV was opened in another tab
let heard = Date.now();
let offlineTimer = null;
let onlineSince = 0; // when the TV's connection last opened
function connect() {
  if (stopped) return;
  const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
  const sock = new WebSocket(`${proto}//${location.host}/ws?role=tv&room=${ROOM}&key=${TV_KEY}`);
  ws = sock;
  heard = Date.now();
  sock.onopen = () => { onlineSince = Date.now(); setOffline(false); };
  sock.onmessage = (e) => { heard = Date.now(); try { onMessage(JSON.parse(e.data)); } catch (err) { console.error(err); } };
  sock.onclose = () => {
    if (ws !== sock) return;
    setOffline(true);
    setTimeout(connect, 1000);
  };
}
function tell(pid, d) {
  if (ws && ws.readyState === 1) ws.send(JSON.stringify({ to: pid, d }));
}
// A heartbeat both ways: the relay drops silent connections, and the TV
// reconnects if the relay has gone quiet without closing.
setInterval(() => {
  if (!ws || ws.readyState !== 1) return;
  if (Date.now() - heard > 40000) { ws.close(); return; }
  ws.send(JSON.stringify({ t: 'hb' }));
}, 15000);

// A short blip is not worth a message; a real outage is. The reconnect attempts
// call this about once a second, so the 2-second timer starts once per outage.
function setOffline(off) {
  const strip = $('#status');
  if (!strip) return;
  if (!off) {
    clearTimeout(offlineTimer);
    offlineTimer = null;
    strip.hidden = true;
    return;
  }
  if (offlineTimer || !strip.hidden) return;
  offlineTimer = setTimeout(() => {
    offlineTimer = null;
    // Run locally, the server is the node process on this computer or the LAN.
    const local = /^(localhost|127\.|\[::1\]$|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(location.hostname);
    strip.textContent = local
      ? 'The TV lost the game server and is trying again. Check that node server/server.js is still running.'
      : "The TV lost the game server and is trying again. Check that it's still running.";
    strip.hidden = false;
  }, 2000);
}

function pickColor() {
  const used = new Set([...players.values()].map((p) => p.color));
  return COLORS.find((c) => !used.has(c)) || COLORS[players.size % COLORS.length];
}
// Two people called Anna become "Anna" and "Anna 2".
function uniqueName(name, pid) {
  const taken = (n) => [...players.values()].some((q) => q.pid !== pid && q.name.toLowerCase() === n.toLowerCase());
  let out = name;
  for (let n = 2; taken(out); n++) out = `${name.slice(0, 13)} ${n}`;
  return out;
}
// People who count toward the cap: here now, or dropped a moment ago.
function seats() {
  const now = Date.now();
  return [...players.values()].filter((p) => !p.bot && (p.online || now - p.leftAt < RECENT_MS)).length;
}

function goOffline(p) {
  if (!p.online) return;
  p.online = false;
  p.leftAt = Date.now();
  checkHost();
  if (phase === 'lobby') { refreshLobby(); return; }
  // Give the phone a moment to come back before the question stops waiting for it.
  setTimeout(() => { if (pending) checkDone(pending); }, GRACE_MS + 100);
  if (pending) renderWho(pending);
}

function onMessage(m) {
  if (m.t === 'join') {
    let p = players.get(m.pid);
    if (!p) {
      if (phase === 'lobby') {
        // Free the seats of people who left the lobby a while ago.
        for (const q of [...players.values()]) if (!q.online && !q.bot && Date.now() - q.leftAt >= RECENT_MS) players.delete(q.pid);
      }
      if (seats() >= MAX_PLAYERS) {
        tell(m.pid, { t: 'view', view: waitView('The room is full', `${MAX_PLAYERS} is all the sleigh takes. Get a glögi and heckle.`) });
        return;
      }
      p = { pid: m.pid, name: '', color: pickColor(), score: 0, rank: '', online: true, leftAt: 0, bot: false, view: null, orn: null, mission: null };
      players.set(p.pid, p);
      if (phase === 'lobby') Sound.play('join');
    }
    p.online = true;
    p.name = uniqueName(cleanName(m.name), p.pid);
    if (phase === 'lobby') { refreshLobby(); checkHost(); } else {
      const dealt = lateMission(p);
      // An old question's view is no use any more; the current one is.
      const stale = p.view && p.view.id && !(pending && pending.id === p.view.id) && !liveRoutes.has(p.view.id);
      if (phase === 'final') setView(p, p.view || waitView('Final scores', 'Look at the TV. The next game starts from the lobby.'));
      else {
        setView(p, !p.view || stale ? waitView('Game in progress', dealt
          ? "You're in from the next question. Hold 🕵 Mission at the top to see your secret mission."
          : "You're in from the next question.") : p.view);
      }
      if (pending) renderWho(pending);
      checkHost();
      showBreak(true, false, false); // during a break, the scores list whoever joins at once
    }
    save();
  } else if (m.t === 'leave') {
    const p = players.get(m.pid);
    if (p) goOffline(p);
  } else if (m.t === 'roster') {
    const here = new Set(m.pids || []);
    for (const p of [...players.values()]) if (!p.bot && p.online && !here.has(p.pid)) goOffline(p);
    finaleAgain();
  } else if (m.t === 'replaced') {
    stopped = true;
    ws = null;
    setOffline(false);
    show(`<div class="center-col"><div class="tv-title display">This TV moved</div>
      <div class="tv-sub">The game is open in another tab or window. Close this one.</div></div>`);
  } else if (m.t === 'taken') {
    // Another TV owns this room code. Start a fresh room rather than fight over it.
    ROOM = randomCode();
    session.set('room', ROOM);
    if (phase === 'lobby') refreshLobby();
  } else if (m.t === 'p') {
    const p = players.get(m.pid);
    if (!p || !m.d) return;
    const d = m.d;
    if (d.t === 'hello') {
      // A page that keeps saying hello would make the TV re-send big drawings.
      if (Date.now() - (p.helloAt || 0) < 2000) return;
      p.helloAt = Date.now();
      setView(p, p.view || waitView('Hello', 'Look at the TV.'));
    } else if (d.t === 'answer') receive(p, d.id, d.value);
    else if (d.t === 'live') onLive(p, d);
    else if (d.t === 'orn') { if (phase === 'lobby') setOrnament(p, d.bits); }
    else if (p !== vip()) return;
    else if (d.t === 'host' && d.action === 'handover') handOver(p, d.pid);
    else if (d.t === 'host' && d.action === 'back' && phase === 'final' && finaleDone) backToLobby();
    else if (d.t === 'start' && phase === 'lobby') runPack(Array.isArray(d.games) ? d.games.filter((id) => typeof id === 'string') : null);
    else if (d.t === 'continue' && phase === 'lobby') runPack(plan.filter((id) => !played.includes(id)), { resume: true });
    else if (d.t === 'host' && phase === 'play') {
      if (d.action === 'skip') { if (d.step === skipStep) skip(); }
      else if (d.action === 'end') endPack();
      else if (d.action === 'tonttu') { completeMission(d.pid); showBreak(); }
      else if (d.action === 'break') askBreak(!!d.on);
      else if (d.action === 'carryon') carryOn();
    }
  }
}

// ---------- Phone views ----------
// A wait view tells a phone something. When it's a result, the phone shows a win
// and a loss differently (tone 'win' or 'loss'). A round can say which it means.
// Without that, the title decides: +N is a win, and −N or one of the titles
// below is a loss. 'plain' is neither, whatever the title says.
const LOSS_TITLES = new Set(['No votes', 'No points', 'Too slow', "Time's up"]);
function toneOf(title) {
  const t = String(title).trim();
  if (/^\+\d/.test(t)) return 'win';
  if (/^[−-]\d/.test(t) || LOSS_TITLES.has(t)) return 'loss';
  return '';
}
function waitView(title, text, tone) {
  const t = tone === 'win' || tone === 'loss' ? tone : tone === 'plain' ? '' : toneOf(title);
  return t ? { kind: 'wait', title, text, tone: t } : { kind: 'wait', title, text };
}

function setView(p, view) {
  p.view = view;
  if (p.bot) return;
  // The phone counts down from the time that is left, so it can send unfinished work in time.
  const sent = view.endAt ? { ...view, left: Math.max(0, (view.endAt - Date.now()) / 1000) } : view;
  tell(p.pid, { t: 'view', view: sent, me: aboutMe(p) });
}

// What a phone shows around the view: who you are, your secret mission, and for
// the host the controls (the rounds to pick from in the lobby, and the agents
// who can still complete a mission during play).
function aboutMe(p) {
  const m = p.mission;
  const target = m && players.get(m.target);
  let host = null;
  if (p === vip()) {
    // Who the host can hand over to: the other people here, not the NPCs.
    const people = [...players.values()].filter((q) => q.online && !q.bot && q !== p)
      .sort((a, b) => a.name.localeCompare(b.name, 'fi'))
      .map((q) => ({ pid: q.pid, name: q.name, color: q.color, initial: lettersOf(q) }));
    host = phase === 'lobby'
      ? {
        people,
        phase, players: active().length,
        resume: plan.filter((id) => !played.includes(id)).length,
        games: GAMES.map((g) => ({ id: g.id, name: g.name, blurb: g.blurb, mins: g.mins, on: !!g.on, intro: introOf(g) })),
      }
      : {
        phase, people,
        // Skip throws away unsent work while a question or a live view is open,
        // so the phone asks for a hold then.
        open: !!pending || liveRoutes.size > 0,
        // Nothing to skip, as in the moment between a question and its reveal:
        // a tap then does nothing, and the button is ready again for the reveal.
        idle: !pending && !liveRoutes.size && !naps.size,
        step: skipStep,
        // The final board has revealed everything, so Back to lobby can show.
        done: phase === 'final' && finaleDone,
        // A break after the round in play: the host can ask for one until the
        // rounds are over, and call it off until that round ends.
        canBreak: phase === 'play' && !missionsOver && !onBreak,
        breakAsked,
        // In name order, so the host finds the one who shouted quickly.
        agents: missionsOver ? [] : [...players.values()].filter((q) => q.mission && !q.mission.done)
          .sort((a, b) => a.name.localeCompare(b.name, 'fi'))
          .map((q) => ({ pid: q.pid, name: q.name, color: q.color, initial: lettersOf(q) })),
      };
  }
  const board = onBoard();
  return {
    name: p.name, initial: lettersOf(p), color: p.color, score: p.score,
    // From the scores as they are now, so it's never a scoreboard behind.
    rank: board.includes(p) && board.some((q) => q.score > 0) ? placeIn(board, p) : '',
    mission: m ? { target: target ? target.name : 'your target', word: m.word, done: m.done } : null,
    host,
  };
}

function active() { return [...players.values()].filter((p) => p.online); }
// The host is the first person to join, or whoever the host handed over to.
// While the host's phone is away, the first person here stands in.
function vip() {
  const chosen = players.get(hostPid);
  if (chosen && chosen.online && !chosen.bot) return chosen;
  return [...players.values()].find((p) => p.online && !p.bot) || null;
}
// Runs whenever someone comes or goes. When the host changes, the new host's
// phone gets the controls with a line that says why, and the last one loses them.
function checkHost() {
  if (!players.has(hostPid)) {
    const first = vip();
    hostPid = first ? first.pid : null;
  }
  const h = vip();
  const was = players.get(toldHost);
  if ((h ? h.pid : null) === toldHost) return;
  toldHost = h ? h.pid : null;
  if (was && was !== h) pushMe(was);
  showBreak(false); // during a break, Carry on goes to the phone that has the controls
  if (!h) return;
  const chosen = players.get(hostPid);
  // Just after the TV (re)connects, the phones come back in any order: no news then.
  const quiet = Date.now() - onlineSince < 10000;
  let note;
  if (h !== chosen) note = `${chosen.name}'s phone dropped out, so you're the host until it's back.`;
  else if (was && was.online) note = "You're the host again.";
  else if (!was) note = "You joined first, so you're the host.";
  pushMe(h, quiet ? null : note);
  if (was && was.online && h === chosen) pushMe(was, quiet ? null : `${h.name} is back and is the host again.`);
  save();
}
function handOver(from, pid) {
  const to = players.get(pid);
  if (!to || to === from || !to.online || to.bot) return;
  hostPid = to.pid;
  toldHost = to.pid;
  if (phase === 'lobby') refreshLobby();
  showBreak(false); // during a break, the card names the new host, who gets Carry on
  pushMe(to, `${from.name} made you the host.`);
  pushMe(from, `${to.name} is the host now.`);
  save();
}
// Who gets the next question: everyone here, plus anyone who dropped a moment
// ago, so a phone that is reconnecting is not left out of a whole round.
function inPlay() {
  const now = Date.now();
  return [...players.values()].filter((p) => p.online || now - p.leftAt < RECENT_MS);
}

// ---------- Host controls: skip a step, or end the pack ----------
const naps = new Set(); // ways to end the waits in progress early
// A new step: the host's phone hears its number, and a skip for the last one is ignored.
function nextStep() {
  skipStep++;
  refreshHost();
}
// A wait outside a question and a live view is a step of its own. One inside
// them is part of that step: a live view marks its parts with api.step().
function waitStep() {
  if (!pending && !liveRoutes.size) nextStep();
}
// The last wait is over and nothing else is open: the host's phone hears that
// there's nothing to skip until the next step.
function waitOver() {
  if (!naps.size && !pending && !liveRoutes.size) refreshHost();
}
// A wait the host can skip. The round can also end it itself: wait.end().
function nap(ms) {
  if (ending) {
    const now = Promise.resolve();
    now.end = () => {};
    return now;
  }
  let done;
  const wait = new Promise((resolve) => {
    done = () => { clearTimeout(timer); if (naps.delete(done)) waitOver(); resolve(); };
    const timer = setTimeout(done, ms);
    naps.add(done);
  });
  wait.end = done;
  waitStep();
  return wait;
}
function skip() {
  if (pending) closeEarly(pending);
  else for (const done of [...naps]) done();
}
function endPack() {
  ending = true;
  if (pending) { pending.skipped = true; pending.finish(); }
  for (const done of [...naps]) done();
}
// What the host's phone shows changes when a question opens or closes, or the
// host changes, without a new view: send it on its own.
function pushMe(p, note) {
  if (p && !p.bot && p.online) tell(p.pid, { t: 'me', me: aboutMe(p), ...(note ? { note } : {}) });
}
function refreshHost() { pushMe(vip()); }

// ---------- A break between rounds ----------
// The host can ask for a break after the round in play: for a speech, the
// food, or to give the secret missions time. The pack then stops on the
// scores, and nothing moves until the host taps Carry on. Skip carries on
// too, and End game ends the pack as it does anywhere else. There's no break
// unless the host asks, and each one has to be asked for again.
let breakAsked = false; // the host asked for a break after the round in play
// The break in progress: {end(), on}. Phones fall asleep during a break, so
// its scores keep everyone they have listed (on, their pids) until it's over.
let onBreak = null;
function askBreak(on) {
  if (phase !== 'play' || missionsOver || onBreak || breakAsked === on) return;
  breakAsked = on;
  refreshHost();
}
function carryOn() { if (onBreak) onBreak.end(); }
// up: the "Scores so far" board is on the TV already, and stays as it is.
// on: who the scores listed before a reload of the TV page.
async function takeBreak(up = false, on = []) {
  breakAsked = false;
  let end;
  const wait = new Promise((resolve) => { end = () => { if (naps.delete(end)) resolve(); }; });
  naps.add(end); // so Skip and End game end the break, as they end any wait
  onBreak = { end, on: new Set([...on, ...onBoard().map((p) => p.pid)]) };
  save(); // a reload from here on comes back to the break
  nextStep(); // a step of its own, so a Skip meant for the scores doesn't end the break
  showBreak(!up, true);
  Sound.play('bell');
  await wait;
  onBreak = null;
  // No phone comes back to a break that's over, after a nap or a reload of its
  // page. What plays next gives the phones that are here their view.
  for (const p of players.values()) if (p.view && p.view.kind === 'break') p.view = null;
  save();
}
// The round that plays next, or nothing once the rounds are over.
const nextRound = () => GAMES.find((g) => g.id === plan.find((id) => !played.includes(id)));
// The TV and the phones during a break: the scores with a break card under
// them, and on each phone the player's points and place. The host's phone gets
// Carry on. It's drawn again when a mission is completed or the host changes,
// since the scores, the count on the card and the phone with the button change.
// board: draw the scores too. pop: let them pop in, as on a new scene.
// phones: send every phone its view. Without it only the TV is drawn again,
// for someone who joins: the other phones keep the screen they have.
function showBreak(board = true, pop = false, phones = true) {
  if (!onBreak) return;
  const next = nextRound();
  const host = vip();
  // The card names the host the room knows, even while someone stands in for
  // a phone that's asleep in a pocket.
  const boss = players.get(hostPid) || host;
  if (board) {
    if (next) scoreboard('Scores so far');
    else sealedBoard();
    if (!pop) $('#scene .board').classList.add('still');
  }
  const list = onBoard();
  for (const p of list) onBreak.on.add(p.pid); // whoever joined since stays listed too
  const scored = list.some((p) => p.score > 0);
  const agents = [...players.values()].filter((p) => p.mission);
  const done = agents.filter((p) => p.mission.done).length;
  const what = next ? nameParts(next).name : 'The final scores';
  const starts = next ? 'starts' : 'come';
  const when = boss ? `${what} ${starts} when ${boss.name} says so.` : `${what} ${starts} after the break.`;
  // After the last round the top three are covered, as on the final board.
  const sealed = boss ? `The top 3 stay covered until ${boss.name} says so.` : 'The top 3 stay covered until the break is over.';
  const old = $('#scene .break-card');
  if (old) old.remove();
  $('#scene').insertAdjacentHTML('beforeend', `
    <div class="break-card ${next ? '' : 'mid'} ${pop ? 'new' : ''}">
      <b class="display">Break</b>
      <div class="txt">
        <span>${esc(!next && scored ? sealed : when)}</span>
        ${agents.length ? `<span class="missions">${done} of ${agents.length} secret ${agents.length === 1 ? 'mission' : 'missions'} done</span>` : ''}
      </div>
    </div>`);
  // The host's phone still hears who has a mission, to pay a newcomer's.
  if (!phones) { refreshHost(); return; }
  // Everyone gets the view, the phones that are away too: a phone that slept
  // through the start of the break finds it there when it wakes.
  for (const p of players.values()) {
    const mine = p === host;
    setView(p, {
      kind: 'break',
      title: 'Break',
      score: p.score,
      rank: scored && list.includes(p) ? placeIn(list, p) : '',
      // The host's phone gets Carry on. A stand-in is asked first, by the host's name.
      go: mine,
      away: mine && boss !== p ? boss.name : '',
      text: [
        mine ? `${what} ${next ? 'is' : 'are'} next.` : when,
        ...(p.mission && !p.mission.done ? ['Your secret mission still counts.'] : []),
      ],
    });
  }
}
// The scores after the last round, with the top three covered as on the final
// board, so a break before the finale doesn't give the winner away.
function sealedBoard() {
  const list = onBoard().sort((a, b) => b.score - a.score);
  for (const p of list) p.rank = placeIn(list, p);
  const top = list.length ? list[0].score : 0;
  const cols = list.length > 8 ? 2 : 1;
  show(`
    <div class="center-col">
      <div class="tv-title display" style="font-size:90px">Scores so far</div>
      <div class="board sealed" style="--cols:${cols};--rows:${Math.ceil(list.length / cols)}">
        ${list.map((p, i) => `
          <div class="card line ${top > 0 && list.filter((q) => q.score > p.score).length < 3 ? 'covered' : ''}" style="animation-delay:${i * 0.08}s">
            <span class="place">${esc(p.rank.replace(/ of .*/, ''))}</span>${bauble(p)}<span class="name">${esc(p.name)}</span><span class="pts">${p.score}</span>
          </div>`).join('')}
      </div>
    </div>`);
}
// After a reload of the TV page during a break, the break comes back, and the
// pack carries on from there with the rounds that were left.
let resumeBreak = null; // who the scores of that break listed
function breakAgain() {
  if (!resumeBreak) return;
  const held = resumeBreak;
  resumeBreak = null;
  runPack(plan.filter((id) => !played.includes(id)), { resume: true, held });
}

// Shows each player the view from makeView(player) and resolves with a Map of
// pid -> answer once everyone still connected has answered, or when time is up.
// A player whose makeView returns null is not asked.
// botLines are what test players type for a text view. onLive(player, value)
// gets the live events phones send while the question is open.
function ask(list, makeView, { seconds = 45, botLines = BOT_LINES, onLive = null } = {}) {
  if (ending) return Promise.resolve(new Map());
  return new Promise((resolve) => {
    const endAt = Date.now() + seconds * 1000;
    const job = { id: `${LOAD}${++askSeq}`, expect: [], views: new Map(), answers: new Map(), done: false, botLines, seconds, endAt, ticks: [] };
    job.finish = () => {
      if (job.done) return;
      job.done = true;
      clearTimeout(job.timer);
      job.ticks.forEach(clearTimeout);
      liveRoutes.delete(job.id);
      pending = null;
      skipStep++;
      stopTimer();
      const missing = job.expect.filter((p) => !job.answers.has(p.pid));
      for (const p of missing) setView(p, waitView(job.skipped ? 'The host moved on' : "Time's up", 'Look at the TV.'));
      Sound.play(missing.length ? 'timeUp' : 'allIn');
      refreshHost();
      setTimeout(() => { renderWho(null); resolve(job.answers); }, 700);
    };
    if (onLive) liveRoutes.set(job.id, (p, v) => { if (job.views.has(p.pid)) onLive(p, v); });
    pending = job;
    skipStep++;
    for (const p of list) {
      const view = makeView(p);
      if (!view) { setView(p, waitView('Sit this one out', 'Look at the TV.')); continue; }
      const full = { ...view, id: job.id, endAt };
      job.expect.push(p);
      job.views.set(p.pid, full);
      setView(p, full);
      if (p.bot) botAnswer(job, p, full);
    }
    refreshHost();
    clock(job);
    startTimer(seconds);
    renderWho(job);
    checkDone(job);
  });
}

// (Re)starts the deadline of an ask, with a tick for each of the last five seconds.
function clock(job) {
  clearTimeout(job.timer);
  job.ticks.forEach(clearTimeout);
  const left = job.endAt - Date.now();
  job.timer = setTimeout(() => timeUp(job), left);
  job.ticks = [5, 4, 3, 2, 1].filter((s) => left > s * 1000).map((s) => setTimeout(() => Sound.play('tick'), left - s * 1000));
}

// Time is up. But while the TV itself is offline, or only just back, the
// answers the phones sent at the last second are still on their way (they send
// them again when the TV is back): wait for the connection, up to 10 seconds.
function timeUp(job) {
  if (job.done) return;
  const now = Date.now();
  if (!job.overtime) job.overtime = now + 10000;
  const wait = ws && ws.readyState === 1 ? onlineSince + 2000 - now : 500;
  if (wait > 0 && now < job.overtime) {
    job.timer = setTimeout(() => timeUp(job), Math.min(wait, job.overtime - now));
    return;
  }
  job.finish();
}

function receive(p, id, value) {
  const job = pending;
  // A phone that re-sends an answer the TV already has just needs to hear "Got it" again.
  if (!job || job.id !== id || job.answers.has(p.pid)) { if (p.view && p.view.kind === 'wait') setView(p, p.view); return; }
  const view = job.views.get(p.pid);
  if (!view) return;
  if (view.kind === 'text') {
    value = String(value ?? '').replace(/\p{C}/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, view.max || 80);
    if (!value) return;
  } else if (view.kind === 'choice') {
    value = Number(value);
    if (!Number.isInteger(value) || value < 0 || value >= view.options.length) return;
  } else if (view.kind === 'draw') {
    value = Draw.clean(value);
    if (!value) return;
  } else if (view.kind === 'mission') {
    value = true;
  } else if (view.kind === 'census') {
    const yes = value && typeof value.yes === 'boolean' ? value.yes : null;
    const guess = value && Number.isInteger(value.guess) && value.guess >= 0 && value.guess <= view.n ? value.guess : null;
    if (yes === null && guess === null) return;
    value = { yes, guess };
  } else if (view.kind === 'pad') {
    const ms = Number(value && value.ms);
    if (!Number.isFinite(ms) || ms < 0 || ms > 600000) return;
    const tries = Array.isArray(value.tries) ? value.tries.slice(0, 3).map(Number).filter(Number.isFinite).map(Math.round) : [];
    value = { ms: Math.round(ms), tries };
  } else if (KINDS[view.kind]) {
    // A view kind that a round in public/rounds/ adds.
    try { value = KINDS[view.kind].clean(value, view); } catch { value = undefined; }
    if (value === undefined) return;
  }
  job.answers.set(p.pid, value);
  setView(p, waitView(pick(['Got it', 'Noted', 'Sent north', 'Wrapped']), 'Look at the TV.'));
  hurry(job);
  renderWho(job);
  checkDone(job);
}

// Once three quarters of the room has answered, the rest get HURRY_S seconds,
// so one slow phone does not hold up fifteen people.
function hurry(job) {
  if (job.hurried || job.done || job.expect.length < 4) return;
  if (job.answers.size < Math.ceil(job.expect.length * 0.75)) return;
  const left = job.endAt - Date.now();
  if (left <= (HURRY_S + 3) * 1000) return;
  job.hurried = true;
  job.endAt = Date.now() + HURRY_S * 1000;
  clock(job);
  startTimer(HURRY_S, HURRY_S / job.seconds);
  for (const p of job.expect) {
    if (job.answers.has(p.pid)) continue;
    const view = { ...job.views.get(p.pid), endAt: job.endAt };
    job.views.set(p.pid, view);
    setView(p, view);
  }
}

// The host skips an open question. It closes the way the hurry rule does,
// with a few seconds left, so the phones send what they have first.
const SKIP_S = 3;
function closeEarly(job) {
  if (job.done || job.skipped) return;
  job.skipped = true;
  if (job.endAt - Date.now() <= SKIP_S * 1000) return;
  job.endAt = Date.now() + SKIP_S * 1000;
  clock(job);
  startTimer(SKIP_S, Math.min(1, SKIP_S / job.seconds));
  for (const p of job.expect) {
    if (job.answers.has(p.pid)) continue;
    const view = { ...job.views.get(p.pid), endAt: job.endAt };
    job.views.set(p.pid, view);
    setView(p, view);
  }
}

function checkDone(job) {
  if (job.done) return;
  const now = Date.now();
  if (job.expect.every((p) => job.answers.has(p.pid) || (!p.online && now - p.leftAt >= GRACE_MS))) job.finish();
}

// Test players answer by themselves, with a believable spread.
const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
function botAnswer(job, p, view) {
  const kind = KINDS[view.kind];
  if (kind && kind.live) botLive(job.id, p, view, kind);
  setTimeout(() => {
    if (view.kind === 'text') receive(p, job.id, view.chips && view.chips.length ? pick(view.chips) : pick(job.botLines));
    else if (view.kind === 'choice') receive(p, job.id, Math.floor(Math.random() * view.options.length));
    else if (view.kind === 'draw') receive(p, job.id, Draw.doodle(view.template));
    else if (view.kind === 'mission') receive(p, job.id, 'ok');
    else if (view.kind === 'census') receive(p, job.id, { yes: Math.random() < 0.5, guess: Math.floor(Math.random() * (view.n + 1)) });
    else if (view.kind === 'pad') {
      const ms = view.mode === 'star' ? 230 + Math.random() * 200 : 7000 + gauss() * 1200;
      receive(p, job.id, { ms: Math.max(0, ms) });
    } else if (kind && kind.bot) receive(p, job.id, kind.bot(view, p));
  }, 1200 + Math.random() * 4000);
}
// The live events a test player sends for a view kind from public/rounds/,
// for as long as that view is open.
function botLive(id, p, view, kind) {
  for (const [ms, v] of kind.live(view, p) || []) {
    setTimeout(() => {
      const route = liveRoutes.get(id);
      if (route && p.view && p.view.id === id) route(p, v);
    }, ms);
  }
}

// ---------- Live views: phones send events while the TV changes their views ----------
const liveRoutes = new Map(); // view id -> handler(player, value)
function onLive(p, d) {
  const v = d.v;
  if (!v || typeof v !== 'object' || !liveRoutes.has(d.id)) return;
  // A phone measures the TV's clock with a few pings, so its taps can carry TV time.
  if (typeof v.ping === 'number') { tell(p.pid, { t: 'pong', id: d.id, t0: v.ping, tv: performance.now() }); return; }
  liveRoutes.get(d.id)(p, v);
}
// Shows each player makeView(player) and passes their events to onEvent(player, value)
// until close(). update(player, changes) changes a player's view in place.
function channel(list, makeView, onEvent) {
  const id = `${LOAD}${++askSeq}`;
  const views = new Map();
  const put = (p, view) => {
    const full = { ...view, id };
    views.set(p.pid, full);
    if (!ending) setView(p, full); // see makeApi: nothing new reaches the phones once the game is ending
  };
  liveRoutes.set(id, (p, v) => { if (views.has(p.pid)) onEvent(p, v); });
  skipStep++;
  for (const p of list) {
    put(p, makeView(p));
    const kind = KINDS[views.get(p.pid).kind];
    if (p.bot && kind && kind.live) botLive(id, p, views.get(p.pid), kind);
  }
  refreshHost();
  return {
    id,
    view: (p) => views.get(p.pid),
    update(p, changes) { const old = views.get(p.pid); if (old) put(p, { ...old, ...changes }); },
    close() { if (liveRoutes.delete(id)) { skipStep++; refreshHost(); } },
  };
}

// ---------- Undercover Tonttu: secret missions that run through the whole pack ----------
const missionsLive = () => [...players.values()].some((p) => p.mission);
function dealMissions(deal) {
  for (const p of players.values()) p.mission = null;
  for (const [pid, m] of deal) {
    const p = players.get(pid);
    if (p) p.mission = { target: m.target, word: m.word, done: false };
  }
  save();
}
// Someone who joins mid-game still gets a mission, with a target picked at
// random. Returns true when it deals one.
function lateMission(p) {
  if (p.mission || missionsOver || !missionsLive()) return false;
  const others = [...players.values()].filter((q) => q !== p && q.online);
  if (!others.length) return false;
  const used = new Set([...players.values()].map((q) => q.mission && q.mission.word));
  const words = MISSION_WORDS.filter((w) => !used.has(w));
  p.mission = { target: pick(others).pid, word: pick(words.length ? words : MISSION_WORDS), done: false };
  return true;
}
// The host says an agent's target said the word.
function completeMission(pid) {
  const p = players.get(pid);
  if (!p || !p.mission || p.mission.done || missionsOver) return;
  p.mission.done = true;
  p.score += MISSION_POINTS;
  const target = players.get(p.mission.target);
  banner(`<span class="spy">🕵</span><span><b>Mission complete!</b> ${bauble(p)} ${esc(p.name)} got
    ${esc(target ? target.name : 'their target')} to say "${esc(p.mission.word)}" <span class="plus">+${MISSION_POINTS}</span></span>`);
  Sound.play('fanfare');
  if (p.view) setView(p, p.view);
  const host = vip();
  if (host && host !== p && host.view) setView(host, host.view);
  save();
}

// ---------- Keeping the pack across a reload of the TV page ----------
function save() {
  session.set('pack', JSON.stringify({
    plan, played, host: hostPid, awards,
    // The rounds are over, so after a reload the final board comes back.
    final: phase === 'final' || (phase === 'play' && missionsOver),
    // A break is on, so after a reload the break comes back, with its scores.
    hold: onBreak ? [...onBreak.on] : null,
    current,
    players: [...players.values()].filter((p) => !p.bot)
      .map(({ pid, name, color, score, orn, mission }) => ({ pid, name, color, score, orn, mission })),
    // What the scoreboards remember, so the next one still shows the change since the last.
    boards,
  }));
}
function restore() {
  try {
    const saved = JSON.parse(session.get('pack') || 'null');
    if (!saved) return;
    // A round that was still in play starts again from the beginning when the
    // pack continues, so the points and awards it had given so far go.
    const cut = saved.current && typeof saved.current === 'object' ? saved.current : null;
    const undo = cut && cut.gain && typeof cut.gain === 'object' ? cut.gain : {};
    // The phones rejoin by themselves and come back online with their scores.
    for (const p of saved.players || []) {
      const score = (Number(p.score) || 0) - (Object.hasOwn(undo, p.pid) ? Number(undo[p.pid]) || 0 : 0);
      players.set(p.pid, { orn: null, mission: null, ...p, score, rank: '', online: false, leftAt: Date.now(), bot: false, view: null });
    }
    plan = saved.plan || [];
    played = saved.played || [];
    const b = saved.boards;
    boards = b && typeof b === 'object' && b.scores && typeof b.scores === 'object'
      ? { after: Number(b.after) || 0, base: b.base && typeof b.base === 'object' ? b.base : null, scores: b.scores } : null;
    hostPid = saved.host || null;
    // An award saved by an older TV page has one winner.
    awards = (Array.isArray(saved.awards) ? saved.awards : [])
      .map((a) => (a.winners ? a : { title: a.title, run: '', winners: [{ pid: a.pid, name: a.name, color: a.color }], detail: a.detail }))
      .filter((a) => !cut || a.run !== cut.run);
    if (saved.final) {
      phase = 'final';
      missionsOver = true;
      resumeFinal = true;
    } else if (Array.isArray(saved.hold)) resumeBreak = saved.hold.filter((pid) => typeof pid === 'string');
  } catch {}
}
// After a reload during the finale (or the mission debrief just before it), the
// final board starts again once the phones are back. The relay names them as
// soon as the TV connects, and ends the list with a roster.
let resumeFinal = false;
function finaleAgain() {
  if (!resumeFinal) return;
  resumeFinal = false;
  finale();
}

// ---------- Lobby: join, and play Ornament Hash while the others arrive ----------
let lobbyUrl = '';
let lobbyShown = new Set(); // players already on screen, so only newcomers pop in
function refreshLobby() {
  const list = active();
  const host = vip();
  const joinUrl = `${joinOrigin}/phone.html?room=${ROOM}`;
  const left = plan.filter((id) => !played.includes(id));
  if (!$('#lobby')) {
    lobbyUrl = '';
    lobbyShown = new Set();
    findJoinOrigin(); // the Wi-Fi may have changed since the lobby was last up
    show(`
      <div class="row grow" id="lobby">
        <div class="card join">
          <h2 class="display">Join on your phone</h2>
          <canvas id="qr" width="480" height="480"></canvas>
          <div class="url" id="join-url"></div>
          <div class="url-warn" id="join-warn" hidden>Phones can't open this address. Connect this computer to the Wi-Fi the phones use.</div>
          <div class="lbl">Room code</div>
          <div class="code" id="join-code"></div>
        </div>
        <div class="grow lobby-main">
          <div>
            <div class="tv-title display">Santa's Party Pack</div>
            <div class="tv-sub" id="lobby-sub"></div>
            <div class="sound-hint" id="lobby-sound"></div>
          </div>
          <div class="crowd" id="crowd"></div>
          <div class="hash-news" id="hash-news"></div>
          <div class="tally" id="tally"></div>
        </div>
      </div>`);
  }
  if (joinUrl !== lobbyUrl) {
    lobbyUrl = joinUrl;
    $('#join-url').textContent = joinUrl.replace(/^https?:\/\//, '').replace(/\?.*/, '');
    $('#join-warn').hidden = !LOCAL_HOSTS.test(new URL(joinUrl).hostname);
    $('#join-code').textContent = ROOM;
    drawQr(joinUrl);
  }
  $('#lobby-sub').textContent = list.length
    ? `${list.length} in the room. ${host ? host.name + (left.length ? ' can continue the game.' : ' starts the game.') : 'Join on a phone to start the game.'}`
    : 'Welcome to the pikkujoulut. Scan the code to join.';
  $('#lobby-sound').textContent = Sound.on || Sound.muted ? '' : 'Click anywhere on this screen to turn the sound on.';
  const crowd = $('#crowd');
  // Up to eight: each ornament above its bauble and name. More: side by side, four
  // to a row, so sixteen names fit at a size the room can read (the hash codes make way).
  crowd.classList.toggle('many', list.length > 8);
  crowd.innerHTML = list.map((p) => `
    <div class="elf ${lobbyShown.has(p.pid) ? '' : 'new'}">
      ${Ornament.svg(p.orn)}
      <span class="tagname">${bauble(p)}<span class="nm">${esc(p.name)}</span></span>
      <small>${p === host ? '<span class="host-tag">Host</span>' : ''}<span class="hash">${Ornament.complete(p.orn) ? Ornament.hash(p.orn) : 'hashing…'}</span></small>
    </div>`).join('');
  for (const p of list) lobbyShown.add(p.pid);
  $('#hash-news').innerHTML = hashNews(list);
  $('#tally').innerHTML = tally(list);
  for (const p of list) setView(p, { kind: 'deck', id: DECK_ID, bits: p.orn || null, radar: radar(p, list) });
}

function setOrnament(p, raw) {
  const bits = Ornament.clean(raw);
  if (p.orn && bits.every((b, i) => b === p.orn[i])) return;
  p.orn = bits;
  refreshLobby();
  save();
}

const andList = (names) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`);
function hashNews(list) {
  const done = list.filter((p) => Ornament.complete(p.orn));
  if (done.length < 2) return 'Answer six quick questions on your phone to make your ornament. When the game starts, twin ornaments get 50 points each and the rarest gets 100.';
  const groups = Ornament.collisions(done);
  if (groups.length) {
    return groups.slice(0, 2).map((g) => `<b>Hash collision!</b> ${esc(andList(g.map((p) => p.name)))} are ${g.length > 2 ? 'all' : 'both'} ${Ornament.hash(g[0].orn)}.`).join('<br>');
  }
  const near = Ornament.closest(done);
  return `No hash collisions yet. ${esc(near.a.name)} and ${esc(near.b.name)} are closest, ${near.d} ${near.d === 1 ? 'bit' : 'bits'} apart.`;
}
// How the room answers each question so far.
function tally(list) {
  return Ornament.CARDS.map((card, i) => {
    const n = [0, 0];
    for (const p of list) { const b = Ornament.bit(p.orn, i); if (b !== null) n[b]++; }
    if (!n[0] && !n[1]) return '';
    const lead = n[0] === n[1] ? -1 : n[0] > n[1] ? 0 : 1;
    return `<span class="t">${[0, 1].map((k) => `<span class="${k === lead ? 'lead' : ''}">${esc(card.short[k])} ${n[k]}</span>`).join('')}</span>`;
  }).join('');
}
// Who has the same ornament as you, or the nearest one.
function radar(p, list) {
  if (!Ornament.complete(p.orn)) return null;
  const others = list.filter((q) => q !== p && Ornament.complete(q.orn));
  if (!others.length) return { alone: true };
  const twins = others.filter((q) => Ornament.distance(q.orn, p.orn) === 0).map((q) => q.name);
  if (twins.length) return { twins };
  const near = others.reduce((a, q) => (Ornament.distance(q.orn, p.orn) < Ornament.distance(a.orn, p.orn) ? q : a));
  return { near: near.name, d: Ornament.distance(near.orn, p.orn) };
}

function drawQr(text, canvas = $('#qr')) {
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

// A small join card in the corner of title cards and scoreboards, for people who
// arrive late: the lobby's QR code, address and room code.
function showWithJoin(html) {
  const url = `${joinOrigin}/phone.html?room=${ROOM}`;
  show(`${html}
    <div class="join-strip">
      <canvas width="156" height="156"></canvas>
      <div class="txt">
        <b>Join on your phone</b>
        <span class="url">${esc(url.replace(/^https?:\/\//, '').replace(/\?.*/, ''))}</span>
        <span>Room code <b class="code">${esc(ROOM)}</b></span>
      </div>
    </div>`);
  drawQr(url, $('#scene .join-strip canvas'));
}

// The pack's final pays double, and its title card and story say so.
const finalTag = (game) => (game.final ? '<div class="tv-tag">Double points</div>' : '');
// A round's story: a list of plain-text paragraphs, or nothing.
function introOf(game) {
  const raw = Array.isArray(game.intro) ? game.intro : typeof game.intro === 'string' ? [game.intro] : [];
  return raw.map((t) => String(t).trim()).filter(Boolean);
}
// The story before a round's rules, on the TV and on every phone, for about as
// long as it takes to read: 4 seconds plus 2.5 words a second, from 8 to 25
// seconds. The host's Skip ends it with one tap.
async function showIntro(game, name) {
  const text = introOf(game);
  const words = text.join(' ').split(/\s+/).length;
  const ms = Math.min(25000, Math.max(8000, 4000 + (words / 2.5) * 1000));
  showWithJoin(`
    <div class="center-col intro">
      <div class="tv-title display">${esc(name)}</div>${finalTag(game)}
      <div class="card intro-card">${text.map((t) => `<p>${esc(t)}</p>`).join('')}</div>
    </div>`);
  for (const p of active()) setView(p, { kind: 'intro', title: name, text });
  await nap(ms);
}

// ---------- Pack flow ----------
// The board lists everyone here and anyone who left with points. A place reads
// '3rd of 12', or '=3rd of 12' when tied. A break keeps everyone it has listed.
function onBoard() { return [...players.values()].filter((p) => p.online || p.score > 0 || (onBreak && onBreak.on.has(p.pid))); }
function placeIn(list, p) {
  const above = list.filter((q) => q.score > p.score).length;
  const tied = list.filter((q) => q.score === p.score).length > 1;
  return `${tied ? '=' : ''}${ordinal(above + 1)} of ${list.length}`;
}
// In a sentence a tie is 'joint 3rd of 12'; '=3rd' is for the board.
const inWords = (rank) => String(rank || '').replace(/^=/, 'joint ');
// A round in a series shows the series above its name: "Santa's Stopwatch" over
// 'Hold the Candle'. A round can say so with series, or with a name like
// "Santa's Stopwatch: Hold the candle".
function nameParts(game) {
  if (game.series) return { series: game.series, name: game.name };
  const at = game.name.indexOf(': ');
  return at > 0 ? { series: game.name.slice(0, at), name: game.name.slice(at + 2) } : { series: '', name: game.name };
}
// What the scoreboards remember, to show beside each total the points since the
// scoreboard before: the scores then (base, null on a pack's first board), the
// scores now, and how many rounds had been played. A board drawn again before
// another round ends keeps its base, so it shows the same change.
let boards = null; // { after, base, scores }
// Everyone on the board, in two columns above eight, with shared places for ties.
// Each player's place also goes to their phone. From a pack's second board on,
// a small +N or −N beside a total is what that player gained or lost since the
// board before: every round in between counts (the quick ones get no board of
// their own), and so do the mission points. No change shows nothing.
function scoreboard(title) {
  const list = onBoard().sort((a, b) => b.score - a.score);
  for (const p of list) p.rank = placeIn(list, p);
  const cols = list.length > 8 ? 2 : 1;
  const top = list.length ? list[0].score : 0;
  const scores = Object.create(null);
  for (const p of players.values()) scores[p.pid] = p.score;
  boards = boards && boards.after === played.length ? { ...boards, scores }
    : { after: played.length, base: boards ? boards.scores : null, scores };
  save();
  const { base } = boards;
  // Someone who joined after the last board gained all they have.
  const since = (p) => (base ? p.score - (Object.hasOwn(base, p.pid) ? Number(base[p.pid]) || 0 : 0) : 0);
  const change = (n) => (n ? `<span class="change ${n < 0 ? 'down' : ''}">${n < 0 ? '−' : '+'}${Math.abs(n)}</span>` : '');
  const moved = list.some((p) => since(p));
  showWithJoin(`
    <div class="center-col">
      <div class="tv-title display" style="font-size:${title.length > 40 ? 70 : 90}px">${esc(title)}</div>
      ${moved ? '<div class="board-note">The small numbers are the points since the last scoreboard.</div>' : ''}
      <div class="board ${moved ? 'since' : ''}" style="--cols:${cols};--rows:${Math.ceil(list.length / cols)}">
        ${list.map((p, i) => `
          <div class="card line ${top > 0 && p.score === top ? 'first' : ''}" style="animation-delay:${i * 0.08}s">
            <span class="place">${esc(p.rank.replace(/ of .*/, ''))}</span>${bauble(p)}<span class="name">${esc(p.name)}</span>${change(since(p))}<span class="pts">${p.score}</span>
          </div>`).join('')}
      </div>
    </div>`);
  return list;
}

// Once the host ends the game, a round still runs to its end, but in no time:
// every ask and wait returns at once. Its scenes, sounds and phone views are
// dropped meanwhile, so the TV does not flash through the rest of the round.
function makeApi() {
  return {
    players: inPlay, all: () => [...players.values()], host: vip,
    ask, esc, sleep: nap, shuffle, pick, bauble, initial, letters: lettersOf, ink: inkOn, ordinal, andList, speak, banner,
    show: (html) => { if (!ending) show(html); },
    channel,
    step: () => { if (!ending) nextStep(); },
    sound: (name) => { if (!ending) Sound.play(name); },
    get: (pid) => players.get(pid),
    view: (p, view) => { if (!ending) setView(p, view); },
    wait: waitView,
    now: () => performance.now(),
    timer: (seconds) => (seconds && !ending ? startTimer(seconds) : stopTimer()),
    deal: dealMissions,
    // Draws list[i].drawing into every <canvas data-i="i"> of the scene.
    paint: (list) => document.querySelectorAll('#scene canvas[data-i]')
      .forEach((c) => Draw.render(c, list[Number(c.dataset.i)].drawing)),
    score: (pid, pts) => {
      const p = players.get(pid);
      if (!p) return;
      p.score += pts;
      if (current) current.gain[pid] = (current.gain[pid] || 0) + pts;
    },
    // What one vote pays in a round the room votes in. A big room casts more
    // votes, so above 10 voters each is worth less (base × 10 / voters), and the
    // round weighs about the same in any room. Rounded to the nearest 5.
    // voters is how many players got a ballot in that vote.
    votePay: (base, voters) => Math.round((base * Math.min(1, 10 / (Number(voters) || 1))) / 5) * 5,
    // A round calls this once for each tied winner: in the same run they share
    // the award. A later run of a round replaces it.
    award: (title, pid, detail = '') => {
      const p = players.get(pid);
      if (!p || !title) return;
      const what = String(title).slice(0, 40);
      const who = { pid, name: p.name, color: p.color };
      const old = awards.find((a) => a.title === what);
      if (old && old.run === roundRun) {
        if (!old.winners.some((w) => w.pid === pid)) old.winners.push(who);
      } else {
        awards = awards.filter((a) => a !== old);
        awards.push({ title: what, run: roundRun, winners: [who], detail: String(detail || '').slice(0, 60) });
      }
      save();
    },
  };
}

// ids: the rounds the host picked; without a list, the recommended ones.
// intro: false skips the look at the lobby game's ornaments (practice runs of one round).
// held: the pack comes back to a break after a reload, maybe with no rounds
// left. It's the list of who that break's scores showed.
async function runPack(ids, { resume = false, intro = true, held = null } = {}) {
  const list = GAMES.filter((g) => (Array.isArray(ids) ? ids.includes(g.id) : g.on));
  if ((!list.length && !held) || phase !== 'lobby') return;
  phase = 'play';
  ending = false;
  missionsOver = false;
  breakAsked = false;
  for (const p of [...players.values()]) if (!p.online && Date.now() - p.leftAt >= RECENT_MS) players.delete(p.pid);
  checkHost();
  list.sort((a, b) => !!a.final - !!b.final); // the final plays last, wherever GAMES lists it
  if (!resume) {
    for (const p of players.values()) { p.score = 0; p.rank = ''; p.mission = null; }
    plan = list.map((g) => g.id);
    played = [];
    awards = [];
    boards = null;
  }
  save();
  const api = makeApi();
  // The lobby game ends with a look at everyone's ornaments.
  if (!resume && intro) { try { await ornamentCheck(api); } catch (err) { console.error(err); } }
  if (held) await takeBreak(false, held);
  for (let i = 0; i < list.length && !ending; i++) {
    const game = list[i];
    const { series, name } = nameParts(game);
    showWithJoin(`<div class="center-col">${series ? `<div class="tv-series">${esc(series)}</div>` : ''}<div class="tv-title display">${esc(name)}</div><div class="tv-sub">${esc(game.blurb)}</div>${finalTag(game)}</div>`);
    Sound.play(i === 0 ? 'jingle' : 'start');
    for (const p of active()) setView(p, waitView(name, 'Look at the TV.'));
    await nap(game.kind === 'quick' ? 2500 : 3500);
    if (!ending && introOf(game).length) await showIntro(game, name);
    roundRun = `${LOAD}${++runSeq}`;
    current = { run: roundRun, gain: Object.create(null) };
    try { await game.run(api); } catch (err) { console.error(err); }
    stopTimer();
    played.push(game.id);
    current = null;
    save();
    // The scores after each big round; the quick ones go straight on.
    if (!ending && game.kind === 'round' && i < list.length - 1) {
      scoreboard('Scores so far');
      for (const p of active()) setView(p, waitView('Scores so far', `You're ${inWords(p.rank)} with ${p.score} points.`));
      await nap(6000);
    }
    // The break the host asked for: on those scores, or on scores it shows itself.
    if (breakAsked && !ending) await takeBreak(game.kind === 'round' && i < list.length - 1);
  }
  breakAsked = false;
  // From here on a mission can't be completed: the reveal and the final scores are about to show.
  missionsOver = true;
  save(); // a reload from here on goes back to the final board
  refreshHost(); // hides the 🕵 Tonttu! button
  if (!ending && missionsLive()) { try { await missionDebrief(api); } catch (err) { console.error(err); } }
  ending = false;
  await finale();
}

// An award's winners on the awards card: the baubles and names of the first k,
// and how many more. Each name (and "and Aino") stays on one line.
function winnersHtml(winners, k) {
  const names = winners.slice(0, k).map((w) => esc(w.name));
  const one = (html) => `<span>${html}</span>`;
  const more = winners.length - k;
  const text = more ? `${names.map(one).join(', ')} ${one(`and ${more}\u00a0more`)}`
    : names.length < 2 ? names.map(one).join('')
      : `${names.slice(0, -1).map(one).join(', ')} ${one(`and ${names[names.length - 1]}`)}`;
  return `${winners.slice(0, k).map((w) => bauble(w)).join('')}<b>${text}</b>`;
}
// A detail shared by tied winners: "3 votes each", "320 points each in the census".
const each = (detail) => {
  const lead = /^[\d.,]+\s+\S+/.exec(detail);
  return lead ? `${lead[0]} each${detail.slice(lead[0].length)}` : `${detail} each`;
};

// The final board stays up until the host taps Back to lobby. It reveals 3rd,
// 2nd and 1st with a drumroll each (ties share a place, so there can be fewer
// steps), then the awards of the night next to the board.
async function finale() {
  phase = 'final';
  const run = ++finaleRun;
  finaleDone = false;
  save();
  refreshHost();
  const list = onBoard().sort((a, b) => b.score - a.score);
  for (const p of list) p.rank = placeIn(list, p);
  const top = list.length ? list[0].score : 0;
  const place = (p) => list.filter((q) => q.score > p.score).length + 1;
  const steps = top > 0 ? [...new Set(list.map(place).filter((n) => n <= 3))].sort((a, b) => b - a) : [];
  const leaders = top > 0 ? list.filter((p) => p.score === top) : [];
  const winners = leaders.length === 1 ? `The real Santa is ${leaders[0].name}`
    : leaders.length > 1 ? `The real Santas are ${andList(leaders.map((p) => p.name))}`
      : 'Nobody scored';
  const shown = awards.slice(-8);
  const cols = list.length > 8 ? 2 : 1;
  show(`
    <div class="center-col finale ${shown.length ? 'with-awards' : ''}">
      <div class="tv-title display" id="final-title">${esc(steps.length ? 'Final scores' : winners)}</div>
      <div class="final-row">
        <div class="board final-board" style="--cols:${cols};--rows:${Math.ceil(list.length / cols)}">
          ${list.map((p, i) => `
            <div class="card line ${place(p) <= 3 && top > 0 ? 'covered' : ''}" data-pid="${esc(p.pid)}" style="animation-delay:${i * 0.06}s">
              <span class="place">${esc(p.rank.replace(/ of .*/, ''))}</span>${bauble(p)}<span class="name">${esc(p.name)}</span><span class="pts">${p.score}</span>
            </div>`).join('')}
        </div>
        ${shown.length ? `
        <div class="card awards later" id="awards">
          <h3 class="display">Awards of the night</h3>
          ${shown.map((a, i) => `
            <div class="award ${a.winners.length > 1 ? 'tie' : ''}" data-i="${i}">
              <span class="what">${esc(a.title)}</span>
              ${a.detail ? `<small>${esc(a.winners.length > 1 ? each(a.detail) : a.detail)}</small>` : ''}
              <span class="who">${winnersHtml(a.winners, a.winners.length)}</span>
            </div>`).join('')}
        </div>` : ''}
      </div>
    </div>`);
  // Tied winners share a row, on up to two lines that never break inside a name:
  // all of them when they fit, or as many as fit and how many more.
  shown.forEach((a, i) => {
    const who = document.querySelector(`#awards .award[data-i="${i}"] .who`);
    const over = () => { const b = who.querySelector('b'); return b.scrollHeight > b.clientHeight + 1 || b.scrollWidth > b.clientWidth + 1; };
    for (let k = a.winners.length - 1; who && k >= 1 && over(); k--) who.innerHTML = winnersHtml(a.winners, k);
  });
  for (const p of active()) setView(p, waitView('Final scores', 'Look at the TV.'));
  const reveal = (n) => {
    for (const p of list) {
      if (place(p) !== n) continue;
      const line = document.querySelector(`#scene .final-board [data-pid="${CSS.escape(p.pid)}"]`);
      if (line) line.className = `card line shown ${p.score === top ? 'first' : ''}`;
    }
  };
  for (const n of steps) {
    Sound.play('drumroll');
    if (n === 1) setTimeout(() => { if (run === finaleRun) Sound.play('drumroll'); }, 950);
    await nap(n === 1 ? 2400 : 1600);
    if (run !== finaleRun) return;
    reveal(n);
    if (n === 1) { $('#final-title').textContent = winners; Sound.play('fanfare'); } else Sound.play('pop');
    await nap(n === 1 ? 2500 : 1800);
    if (run !== finaleRun) return;
  }
  if (!steps.length) Sound.play('fanfare');
  // The awards' place is kept from the start, so the board doesn't move when they come in.
  const card = $('#awards');
  if (card) { card.classList.remove('later'); Sound.play('bell'); }
  // Now the host can leave the board: the host's phone hears it with this view.
  finaleDone = true;
  // The winner's phone goes gold, and so does each phone that shares first place.
  for (const p of active()) setView(p, waitView('Hyvää joulua', `You came ${inWords(p.rank)} with ${p.score} points.`, p.score > 0 && /^=?1st\b/.test(p.rank) ? 'win' : 'plain'));
}

// The host leaves the final board for the lobby, where a new game can start.
function backToLobby() {
  if (phase !== 'final') return;
  finaleRun++;
  for (const done of [...naps]) done();
  phase = 'lobby';
  plan = [];
  played = [];
  for (const p of [...players.values()]) {
    p.mission = null;
    if (!p.online) players.delete(p.pid);
  }
  checkHost();
  save();
  refreshLobby();
}

// ---------- Test players, for trying the game without a full room ----------
// They answer by themselves (botAnswer) and never become the host.
function makeBot() {
  const n = botSeq++;
  const pid = `bot${n}`;
  const orn = Ornament.CARDS.map(() => (Math.random() < 0.5 ? 0 : 1));
  players.set(pid, { pid, name: uniqueName(BOT_NAMES[n % BOT_NAMES.length], pid), color: pickColor(), score: 0, rank: '', online: true, leftAt: 0, bot: true, view: null, orn, mission: null });
}
const bots = () => [...players.values()].filter((p) => p.bot);

// Keys on the TV (open with ?test): B adds a test player, Space starts.
if (TEST && !PRACTICE) $('#keys').textContent = 'Press B to add a test player and Space to start.';
addEventListener('keydown', (e) => {
  if (TEST && phase === 'final' && e.key === ' ') { e.preventDefault(); if (finaleDone) backToLobby(); return; }
  if (!TEST || phase !== 'lobby') return;
  if (e.key === 'b' || e.key === 'B') {
    makeBot();
    refreshLobby();
  } else if (e.key === ' ') {
    e.preventDefault();
    if (active().length) runPack();
  }
});

// What practice.html reads and calls in the TV page it shows (same origin).
if (TEST) {
  globalThis.Practice = {
    state() {
      const next = phase === 'play' ? GAMES.find((g) => g.id === plan.find((id) => !played.includes(id))) : null;
      return {
        room: ROOM, phase, round: next ? next.name : '', done: phase === 'final' && finaleDone,
        paused: !!onBreak, // a break is on, until the host carries on
        bots: bots().length, people: active().filter((p) => !p.bot).length, muted: Sound.muted,
        games: GAMES.map((g) => ({ id: g.id, name: g.name, blurb: g.blurb, mins: g.mins, on: !!g.on, intro: introOf(g) })),
      };
    },
    // Test players come and go between games, and the room holds 16 in all.
    // They aren't kept across a reload, so a break that came back gets new ones.
    setBots(n) {
      if (phase !== 'lobby' && !onBreak) return;
      while (bots().length < n && active().length < MAX_PLAYERS) makeBot();
      for (const p of bots().slice(Math.max(0, n))) players.delete(p.pid);
      if (onBreak) showBreak();
      else refreshLobby();
    },
    // One round starts at once; without ids, the rounds that are on by default, as from the host's phone.
    play(ids) {
      if (phase !== 'lobby' || !active().length) return;
      runPack(ids, { intro: !Array.isArray(ids) });
    },
    skip, end: endPack, back: backToLobby,
    mute: (flag) => Sound.mute(flag),
    unlock: () => Sound.unlock(),
  };
}

// ---------- Keep the TV awake, and allow sound ----------
// The lock is dropped whenever the page is hidden, so ask again when it is back.
let wakeLock = null;
async function stayAwake() {
  if (!navigator.wakeLock || document.visibilityState !== 'visible' || wakeLock) return;
  try {
    wakeLock = await navigator.wakeLock.request('screen');
    wakeLock.addEventListener('release', () => { wakeLock = null; });
  } catch {}
}
document.addEventListener('visibilitychange', stayAwake);
for (const type of ['pointerdown', 'keydown']) addEventListener(type, () => { stayAwake(); Sound.unlock(); });
stayAwake();

// ---------- The join address ----------
// Opened on this computer (localhost), the TV asks the server for its address on
// the Wi-Fi, and JOIN_URL on the server wins wherever the TV is opened. The lobby
// asks again now and then, since the laptop may join the party Wi-Fi after the
// TV page is open.
const LOCAL_HOSTS = /^(localhost|127\.\d+\.\d+\.\d+|\[::1\])$/;
let lanAskedAt = 0;
async function findJoinOrigin() {
  if (Date.now() - lanAskedAt < 4000) return;
  lanAskedAt = Date.now();
  try {
    const lan = await (await fetch('/lan.json', { cache: 'no-store' })).json();
    const local = LOCAL_HOSTS.test(location.hostname);
    const origin = lan && typeof lan.origin === 'string' && (lan.fixed || local) ? lan.origin : location.origin;
    if (origin === joinOrigin) return;
    joinOrigin = origin;
    if (phase === 'lobby') refreshLobby();
  } catch {}
}
setInterval(() => { if (phase === 'lobby') findJoinOrigin(); }, 10000);

// ---------- Start ----------
(async () => {
  restore();
  await findJoinOrigin();
  // Back to the final board: when the phones are back, or in 3 seconds without them.
  if (resumeFinal) setTimeout(finaleAgain, 3000);
  else if (resumeBreak) breakAgain(); // back to the break at once: the phones find it as they return
  else refreshLobby();
  connect();
})();
