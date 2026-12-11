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
//   await api.hold(ms)             a screen to read, such as the rules: it stays
//                                  until the host taps Next. ms is only how long
//                                  it waits while there is no host (NPCs alone).
//   api.score(pid, points)         add points
//   api.votePay(base, voters)      what one vote pays in a round the room votes
//                                  in: the base, or less of it in a room of more
//                                  than 10 voters (base × 10 / voters), to the
//                                  nearest 5. voters is how many got a ballot.
//   api.award(title, pid, detail)  an award for the final board, such as
//                                  ('Best sweater', pid, '5 votes'). One per title:
//                                  winners tied in one run of a round share it.
//   api.sound(name)                play a cue: paper/sounds/README.md lists them
//   api.wait(title, text, tone)    a view that only tells a phone something. A
//                                  result says how it went with tone 'win' or
//                                  'loss', and the phone shows the two apart.
//                                  Without a tone, a title that starts with +N
//                                  is a win and one with −N a loss (see toneOf);
//                                  'plain' is neither. Red is only for a real
//                                  loss: a 'loss' that cost no points is a miss,
//                                  a plain slip ("No points this time."). 'fail'
//                                  is a loss that is red anyway: a conflict, a
//                                  bust, Krampus.
//   api.bauble(player)             the player's bauble as HTML: their colour, with
//                                  the letters that tell them apart from the others
//   api.letters(player), api.ink(colour)  those letters, and the colour to write
//                                  them in on a player's colour, for a round that
//                                  draws its own shape instead of a bauble
// api.ask also takes { seconds, onLive, botLines, paced, clockless } (see ask below).
// Views a phone can show: wait, deck (the lobby game), text (optionally under a
// drawing, with quick-pick chips), choice, draw (template 'sweater' or 'blank'),
// mission, census, pad (a timing challenge), tap (one big live button),
// intro (a round's story) and break (the wait while the host holds the pack
// between two rounds).
// A choice can also have apart: n, the first n options lie apart under the list, as
// a different tag ("Nobody brought it" under the names), and hats: a colour for each
// option (or null, or { colour, answers: Doll.code(p.answers) } to cut it as they answered).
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

// The sixteen seats, by colour, in the order players get them (paper/tokens.css,
// --hat-1 to --hat-16): the plan's eight hat colours, lingonberry, aurora, dandelion,
// violet, sea buckthorn, ice, heather and birch leaf, and then the same eight again,
// one step off, so each colour still names its seat. Players 9 to 16 wear their colour
// with two snow stripes (paper.js hatFor), so no two players share a hat. A bauble's
// letters are dark on a light colour: see inkOn.
const COLORS = [
  '#ba3230', '#26a694', '#f4d454', '#987cde', '#ea8028', '#68b4ea', '#ea8eb4', '#70ae46',
  '#ba3231', '#26a695', '#f4d455', '#987cdf', '#ea8029', '#68b4eb', '#ea8eb5', '#70ae47',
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

const MAX_PLAYERS = 16; // people here at once; test players and those who left do not count
const BOARD_MAX = 16; // tags on a scoreboard: the top 16, as more can have played over the night
const GRACE_MS = 8000; // a dropped phone gets this long to come back before the TV stops waiting for it
const RECENT_MS = 60000; // a phone that dropped this recently is still dealt into new questions
const HURRY_S = 15; // once most have answered, the rest get this long
const HURRY_DRAW_S = 45; // the same for a drawing, which takes longer to finish (owner, 10 Dec)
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

// pid -> {pid, name, color, score, rank, online, leftAt, bot, view, answers, mission}
//   answers: the seven answers of the lobby game, each 0, 1, 2 or null (doll.js), or null
//   before the first; mission: {target, word, done} in Undercover Tonttu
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

// The stage is the paper table (public/paper/). Parts.start loads the paper and
// the two fonts. The lobby waits for them, so every scene is laid out in its own
// fonts; a piece put on the table before they are in is cut once they are.
const paperReady = Parts.start({ kind: 'tv', table: $('#stage') });
const twoFrames = () => Promise.race([
  new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
  new Promise((r) => setTimeout(r, 120)), // a page that is not shown gets no frames
]);
// The candle stands where the scene says (--candle-x and --candle-y on its root), or in its usual place.
function candle(root) {
  const st = $('#stage').style;
  for (const v of ['--candle-x', '--candle-y']) {
    const at = root && root.style ? root.style.getPropertyValue(v) : '';
    if (at) st.setProperty(v, at); else st.removeProperty(v);
  }
}

// Puts a scene on the TV. Markup that is not a paper scene goes in as it is, on the
// bare table, with no motion: every round now sends paper. Markup whose root is a
// <div class="p-scene"> is a paper scene: see showPaper, which gets o and whose
// root comes back.
let sceneSeq = 0;
function show(html, o) {
  if (/^\s*<div class="p-scene\b/.test(html)) return showPaper(html, o);
  sceneSeq++;
  const scene = $('#scene');
  Motion.stopAll(scene);
  scene.className = '';
  scene.innerHTML = html;
  candle(null);
}
// A paper scene fills the table. The names that are too long for their place get
// smaller (data-fit), o.after(root) can lay the scene out further, and once every
// piece is cut the scene drops in, piece by piece (Motion), unless o.still: the
// same board drawn again is simply there. o.skip(root): the pieces the caller
// brings in itself, in o.enter(root, bare), which is called as the scene drops in:
// the first piece of the scene moves after bare steps.
// Returns the root at once. root.arrived resolves with the root when the last
// piece has landed, or with null when another scene came first.
function showPaper(html, o = {}) {
  const seq = ++sceneSeq;
  const scene = $('#scene');
  Motion.stopAll(scene);
  scene.className = 'paper';
  scene.innerHTML = html;
  const root = scene.firstElementChild;
  // The scores and the final board, and each round's briefing: its title card, its story
  // and its rules card.
  boardMusic = !!root && ['sb', 'fn-night', 'tc', 'in', 'kit-rules'].some((c) => root.classList.contains(c));
  music();
  candle(root);
  Parts.fitNames(root);
  if (o.after) o.after(root);
  if (o.still || Motion.still()) {
    root.arrived = Parts.painted().then(() => (seq === sceneSeq ? root : null));
    return root;
  }
  root.style.opacity = '0.001'; // cut out of sight first: a hidden canvas would not be drawn until the drop
  root.arrived = Parts.painted().then(twoFrames).then(() => (seq === sceneSeq ? dropIn(root, o).then(() => (seq === sceneSeq ? root : null)) : null));
  return root;
}
const here = (root) => root && root.isConnected && $('#scene').firstElementChild === root;

// ---------- Music (paper/music.js) ----------
// Music all night once the game starts (the owner's call, 10 Dec): quiet under the
// scores and each round's briefing, and quieter under the rounds themselves, so the
// round's own sounds and the spoken lines stay on top. A Christmas version of some
// genre, with its name in the bottom corner. The lobby has its own loop.
let boardMusic = false; // the scene is a scoreboard, a break, the final board or a round's briefing
function music() {
  if (typeof Music === 'undefined') return;
  const want = phase === 'lobby' || ending ? null : boardMusic ? 'board' : 'quiet';
  if (want) Music.start(want);
  else if (Music.genre) Music.stop();
}
if (typeof Music !== 'undefined') {
  Music.onchange = (genre) => {
    const tag = $('#now-playing');
    if (tag) {
      tag.hidden = !genre;
      if (genre) tag.textContent = `Now playing: ${genre}`; // voice-ok: the radio wording the owner asked for
    }
    refreshHost(); // the host's phone shows what plays, the volume and the pause
  };
}
// The pieces of a scene drop in, in the order of the page, 2 steps apart, closer
// together when there are many, so that the last has landed within --scene-max.
// The bare table comes first, for two steps (BARE): the frame that first puts a new
// scene's canvases on the glass is a long one, and nothing moves in it then.
const BARE = 2; // steps
function dropIn(root, o = {}) {
  const skip = typeof o.skip === 'function' ? o.skip(root) : o.skip || [];
  const items = Motion.dropList(root).filter((it) => !skip.some((el) => el === it.el || el.contains(it.el)));
  const n = items.length;
  const steps = Motion.STEPS.drop;
  const last = Math.max(0, Math.floor((o.max ?? Paper.ms('--scene-max', 1600)) / Motion.STEP) - steps - BARE);
  const gap = Math.min(Motion.STEPS.gap, n > 1 ? last / (n - 1) : 0);
  const moves = items.map((it, i) => (it.kind === 'drop' ? Motion.drop(it.el, BARE + Math.round(i * gap)) : Motion.appear(it.el, BARE + Math.round(i * gap))));
  root.style.opacity = '';
  if (o.enter) o.enter(root, BARE);
  return Promise.all(moves);
}
// The letters of a cut word are laid down one a step, as on a title card.
function layLetters(word, lead = 0) {
  if (!word) return Promise.resolve();
  return Promise.all([...word.querySelectorAll('.p-letter')].map((s, i) => Motion.drop(s, lead + i, { steps: 3, height: 7 })));
}

// The players as the paper pieces know them: a piece with player="pid" wears that
// player's hat, cut as they answered in the lobby, with their letters on a token.
// extra: people who are not in the room any more but still have a place on screen,
// such as the winner of an award who has gone home.
function syncPaper(extra = []) {
  const list = [...players.values()].map((p) => ({ pid: p.pid, name: p.name, color: p.color, letters: lettersOf(p), answers: p.answers }));
  for (const w of extra) if (w && !players.has(w.pid) && !list.some((q) => q.pid === w.pid)) list.push({ pid: w.pid, name: w.name, color: w.color, letters: initial(w.name), answers: null });
  Paper.setPlayers(list);
}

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
// The old bauble, for the rounds that still draw their scenes the old way.
function bauble(p, cls = '') {
  const letters = lettersOf(p);
  return `<span class="bauble ${cls}${chars(letters).length > 1 ? ' two' : ''}" style="--c:${p.color};color:${inkOn(p.color)}"><span>${esc(letters)}</span></span>`;
}

// ---------- The foot: who has answered, and the time ----------
// While phones answer, every player asked has a token on a cord along the bottom.
// A dim face with its hat lying beside it is an answer still out; the hat goes on
// when the answer is in. A phone that dropped out tips its token over. Above the
// tokens: how many are in, the straw strip of the time, and the seconds.
// Once the answers are in, the row stays under the reveal that follows (keepWho): the
// room stays on the table. It goes when a scene reaches into it, at the next question,
// and when the round ends.
let whoJob = null;
let whoKept = null; // the round run the row was kept for
function renderWho(job) {
  const box = $('#f-who');
  const count = $('#f-count');
  whoKept = null;
  if (!job) {
    whoJob = null;
    Motion.stopAll(box);
    box.innerHTML = '';
    count.textContent = '';
    return;
  }
  // in the order the players came, as on every board, so each finds their place
  const seats = [...players.keys()];
  const list = job.expect.slice().sort((a, b) => seats.indexOf(a.pid) - seats.indexOf(b.pid));
  const key = list.map((p) => p.pid).join(' ');
  let cord = box.firstElementChild;
  if (whoJob !== job || !cord || cord.dataset.key !== key) {
    whoJob = job;
    syncPaper();
    // 112 px from token to token, closer when more than sixteen are asked.
    const gap = Math.max(6, Math.min(46, (1752 - list.length * 66) / Math.max(1, list.length - 1)));
    box.innerHTML = `<p-cord seed="900" data-key="${esc(key)}" style="--f-gap:${gap.toFixed(1)}px">${list.map((p, i) => `<p-token player="${esc(p.pid)}" seed="${9100 + i * 13}"${job.answers.has(p.pid) ? ' on' : ''}${p.online ? '' : ' away'}></p-token>`).join('')}</p-cord>`;
    cord = box.firstElementChild;
    const fresh = cord;
    Parts.painted().then(() => { if (fresh.isConnected) dropIn(fresh, { max: 700 }); });
  } else {
    for (const t of cord.children) {
      const p = players.get(t.getAttribute('player'));
      if (!p) continue;
      if (job.answers.has(p.pid) && !t.hasAttribute('on')) {
        t.setAttribute('on', '');
        Parts.painted().then(() => { if (t.isConnected) Motion.land(t._hat); });
      }
      t.toggleAttribute('away', !p.online && !job.answers.has(p.pid));
    }
  }
  const n = list.filter((p) => job.answers.has(p.pid)).length;
  count.textContent = `${n} of ${list.length} are in.`;
}
// The question is over: the time and the count go, the tokens stay as they are (a hat
// still beside its token is an answer that never came) for as long as the scene leaves
// them room.
function keepWho(job) {
  if (pending || whoJob !== job || !current || !$('#f-who').firstElementChild) { if (!pending) renderWho(null); return; }
  $('#f-count').textContent = '';
  whoKept = current.run;
  whoCheck();
}
// Takes the kept row away when the round is over or the scene has a piece where the row
// lies. Positions are read from the layout, so a piece still dropping in counts where it lands.
let whoLook = 0;
function whoCheck() {
  whoLook = 0;
  if (whoKept === null || pending) return;
  const cord = $('#f-who > p-cord');
  const scene = $('#scene');
  const root = scene.firstElementChild;
  if (!cord || !current || current.run !== whoKept || phase !== 'play' || !scene.classList.contains('paper') || !root) { renderWho(null); return; }
  const tokens = cord.children;
  if (!tokens.length) { renderWho(null); return; }
  const foot = $('#foot');
  const hat = 66; // the tallest hat stands about 60 px above the cord's row, and leans out to the side
  const top = foot.offsetTop + cord.offsetTop - hat;
  const left = cord.offsetLeft + tokens[0].offsetLeft - 36;
  const last = tokens[tokens.length - 1];
  const right = cord.offsetLeft + last.offsetLeft + last.offsetWidth + 48;
  const at = (el) => { let x = 0, y = 0; for (let e = el; e && e !== scene; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; } return { x, y }; };
  for (const el of root.querySelectorAll('*')) {
    if (!(el instanceof HTMLElement) || !el.offsetWidth || !el.offsetHeight || el.offsetHeight > 900) continue;
    const { x, y } = at(el);
    if (y + el.offsetHeight > top && x < right && x + el.offsetWidth > left) { renderWho(null); return; }
  }
}
const lookAgain = () => { if (whoKept !== null && !whoLook) whoLook = setTimeout(whoCheck, 120); };
new MutationObserver(lookAgain).observe($('#scene'), { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class', 'hidden'] });

// The time: a straw strip that loses one notch a second, 50 px a second and at
// most 1500 px, with the seconds painted at the right. seconds: the whole time.
let timerRun = null;
// The strip stops 44 px before the words at the right of the foot, at their widest:
// who is in, 44 px of space, and the seconds.
let measuring = null;
function timerRoom(n) {
  measuring = measuring || document.createElement('canvas').getContext('2d');
  const wide = (el, text) => {
    const cs = getComputedStyle(el);
    measuring.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    return measuring.measureText(text).width;
  };
  const k = Math.max(1, players.size);
  const words = wide($('#f-count'), `${k} of ${k} are in.`) + 44 + wide($('#f-secs'), `${n} s`);
  return Paper.num('--tv-w', 1920) - 2 * Paper.num('--tv-edge-x', 64) - 44 - Math.ceil(words);
}
function startTimer(seconds) {
  stopTimer();
  const n = Math.max(1, Math.round(seconds));
  const box = $('#f-time');
  box.innerHTML = `<p-timer seconds="${n}" seed="520" tilt="0.1" style="width:${Math.min(Paper.num('--tv-timer-w', 1500), n * 50, timerRoom(n))}px"></p-timer>`;
  runTimer(box.firstElementChild, seconds);
}
// Hurried or skipped: the strip is cut to the time that is left, in one move.
function cutTimer(left) {
  const el = $('#f-time > p-timer');
  if (!el) { startTimer(left); return; }
  if (timerRun) timerRun.stop();
  runTimer(el, left);
}
function runTimer(el, left) {
  const secs = $('#f-secs');
  secs.textContent = `${Math.ceil(left)} s`;
  timerRun = Motion.timer(el, { endAt: Date.now() + left * 1000, each: (l) => { secs.textContent = `${l} s`; } });
}
function stopTimer() {
  if (timerRun) timerRun.stop();
  timerRun = null;
  const box = $('#f-time');
  Motion.stopAll(box);
  box.innerHTML = '';
  $('#f-secs').textContent = '';
}

// A slip at the top of the TV for news that must not interrupt the round, like a
// finished secret mission. html: what it says, with pieces if it likes (a hat, a sticker).
let bannerTimer = null;
let bannerSeq = 0;
function banner(html, ms = 6000) {
  const strip = $('#banner');
  syncPaper();
  strip.innerHTML = `<p-sheet class="tv-slip" seed="${640 + (++bannerSeq % 7)}" tilt="0.7">${html}</p-sheet>`;
  strip.hidden = false;
  const slip = strip.firstElementChild;
  Parts.painted().then(() => { if (slip.isConnected) Motion.drop(slip); });
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => { strip.hidden = true; strip.innerHTML = ''; }, ms);
}

// ---------- Sound ----------
// The cues are in paper/sound.js, which index.html loads before this file. A cue
// plays its recording from paper/sounds/ when there is one, and the beep it always
// had when there isn't (paper/sounds/README.md). Browsers only allow sound after
// someone clicks or presses a key on the page: the lobby asks for that click, and
// its "click to turn the sound on" goes away once the sound is on.
Sound.onchange = () => { if (phase === 'lobby') refreshLobby(); };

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
    const text = local
      ? 'The TV lost the game server and is trying again. Check that node server/server.js is still running.'
      : "The TV lost the game server and is trying again. Check that it's still running.";
    strip.innerHTML = `<p-sheet class="tv-slip" seed="77" tilt="-0.5"><span>${esc(text)}</span></p-sheet>`;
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
  return [...players.values()].filter((p) => !p.bot && !p.left && (p.online || now - p.leftAt < RECENT_MS)).length;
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

// ---------- Leaving the game ----------
// Anyone can leave from their phone, and the host can take someone out: a phone that
// went home, a name typed twice. Either way they're out until they tap Join again: not
// dealt into questions, not waited for, and not counted toward the room's 16. Their
// points stay on the scores (the top 16 show there). Their phone says they're out.
function goneView(p) {
  const view = waitView(p.left === 'host' ? 'The host took you out' : 'You left the game',
    phase === 'lobby' ? 'Tap Join again to come back.' : 'Your points stay on the scores. Tap Join again to come back.', 'plain');
  return { ...view, back: true };
}
function letGo(p, byHost) {
  if (!p || p.bot || p.left) return;
  p.left = byHost ? 'host' : 'self';
  p.online = false;
  p.leftAt = 0; // long gone: nothing waits for them
  if (hostPid === p.pid) hostPid = null; // the host's job goes to the next person here
  setView(p, goneView(p));
  checkHost();
  if (phase === 'lobby') refreshLobby();
  else if (pending) { renderWho(pending); checkDone(pending); }
  refreshHost();
  save();
}
// Join again: back in with the points they had, if there's a seat.
function comeBack(p, m) {
  if (p && !p.left) return;
  if (p) {
    if (seats() >= MAX_PLAYERS) {
      setView(p, { ...waitView('The room is full', `${MAX_PLAYERS} is all the sleigh takes. Try again when someone leaves.`, 'plain'), back: true });
      return;
    }
    delete p.left;
  }
  onMessage({ t: 'join', pid: m.pid, name: m.name || (p ? p.name : '') });
}

function onMessage(m) {
  if (m.t === 'join') {
    let p = players.get(m.pid);
    // Someone who left stays out, phone or no phone, until they tap Join again.
    if (p && p.left) { setView(p, goneView(p)); return; }
    if (!p) {
      if (phase === 'lobby') {
        // Free the seats of people who left the lobby a while ago.
        for (const q of [...players.values()]) if (!q.online && !q.bot && !q.left && Date.now() - q.leftAt >= RECENT_MS) players.delete(q.pid);
      }
      if (seats() >= MAX_PLAYERS) {
        tell(m.pid, { t: 'view', view: waitView('The room is full', `${MAX_PLAYERS} is all the sleigh takes. Get a glögi and heckle.`) });
        return;
      }
      p = { pid: m.pid, name: '', color: pickColor(), score: 0, rank: '', online: true, leftAt: 0, bot: false, view: null, answers: null, mission: null };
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
          ? "You're in from the next question. Hold Mission at the top to see your secret mission."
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
    showPaper(`<div class="p-scene mv" style="--candle-x:30%;--candle-y:40%">
      <p-word class="p-title" seed="41">This TV moved</p-word>
      <p-sheet class="mv-note" paper="birch" tilt="1.1" seed="2203">The game is open in another tab or window. Close this one.</p-sheet>
    </div>`);
  } else if (m.t === 'taken') {
    // Another TV owns this room code. Start a fresh room rather than fight over it.
    ROOM = randomCode();
    session.set('room', ROOM);
    if (phase === 'lobby') refreshLobby();
  } else if (m.t === 'p') {
    const p = players.get(m.pid);
    if (m.d && m.d.t === 'back') { comeBack(p, m); return; }
    if (!p || !m.d || p.left) return;
    const d = m.d;
    if (d.t === 'hello') {
      // A page that keeps saying hello would make the TV re-send big drawings.
      if (Date.now() - (p.helloAt || 0) < 2000) return;
      p.helloAt = Date.now();
      setView(p, p.view || waitView('Hello', 'Look at the TV.'));
    } else if (d.t === 'answer') receive(p, d.id, d.value);
    else if (d.t === 'live') onLive(p, d);
    else if (d.t === 'orn') { if (phase === 'lobby') setAnswers(p, Array.isArray(d.answers) ? d.answers : answersFromBits(d.bits)); }
    else if (d.t === 'leave') letGo(p, false);
    else if (p !== vip()) return;
    else if (d.t === 'host' && d.action === 'music' && typeof Music !== 'undefined') {
      if (d.op === 'next') Music.next();
      else if (d.op === 'louder') Music.louder(1);
      else if (d.op === 'quieter') Music.louder(-1);
      else if (d.op === 'pause') Music.pause(!!d.on);
    }
    else if (d.t === 'host' && d.action === 'remove') { const q = players.get(d.pid); if (q && q !== p) letGo(q, true); }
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
  if (tone === 'fail') return { kind: 'wait', title, text, tone: 'loss', fail: true };
  const t = tone === 'win' || tone === 'loss' ? tone : tone === 'plain' ? '' : toneOf(title);
  return t ? { kind: 'wait', title, text, tone: t } : { kind: 'wait', title, text };
}
// A loss goes to the phone with what the round has done to that player's score so far
// (points), so the phone can tell a real loss (red) from a miss (a plain slip).
const withPoints = (p, view) => (view && view.kind === 'wait' && view.tone === 'loss' && !('points' in view)
  ? { ...view, points: current ? current.gain[p.pid] || 0 : 0 } : view);

function setView(p, view) {
  if (p.left && !(view && view.back)) return; // out of the game: their phone keeps saying so
  view = withPoints(p, view);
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
      .map((q) => ({ pid: q.pid, name: q.name, color: q.color, initial: lettersOf(q), answers: codeOf(q) }));
    // Who the host can take out of the game: every other person, here or not.
    const everyone = [...players.values()].filter((q) => !q.bot && !q.left && q !== p)
      .sort((a, b) => a.name.localeCompare(b.name, 'fi'))
      .map((q) => ({ pid: q.pid, name: q.name, color: q.color, initial: lettersOf(q), answers: codeOf(q), away: !q.online }));
    // The music, for the host's controls: what plays, the volume and the pause.
    const tunes = typeof Music !== 'undefined' ? { songs: Music.songs().length, genre: Music.genre, db: Music.db, paused: Music.paused } : null;
    host = phase === 'lobby'
      ? {
        people, everyone, music: tunes,
        phase, players: active().length,
        resume: plan.filter((id) => !played.includes(id)).length,
        games: GAMES.map((g) => ({ id: g.id, name: g.name, blurb: g.blurb, mins: g.mins, on: !!g.on, intro: introOf(g) })),
      }
      : {
        phase, people, everyone, music: tunes,
        // Skip throws away unsent work while a question or a live view is open,
        // so the phone asks for a hold then.
        open: !!pending || liveRoutes.size > 0,
        // Nothing to skip, as in the moment between a question and its reveal:
        // a tap then does nothing, and the button is ready again for the reveal.
        idle: !pending && !liveRoutes.size && !naps.size,
        // The screen waits for the host: the key says Next and takes a tap.
        next: hostNext(),
        step: skipStep,
        // The final board has revealed everything, so Back to lobby can show.
        done: phase === 'final' && finaleDone,
        // A break after the round in play: the host can ask for one until the
        // rounds are over, and call it off until that round ends.
        canBreak: phase === 'play' && !missionsOver && !onBreak,
        breakAsked,
        // In name order, so the host finds the one who shouted quickly.
        agents: missionsOver ? [] : [...players.values()].filter((q) => q.mission && !q.mission.done && !q.left)
          .sort((a, b) => a.name.localeCompare(b.name, 'fi'))
          .map((q) => ({ pid: q.pid, name: q.name, color: q.color, initial: lettersOf(q), answers: codeOf(q) })),
      };
  }
  const board = onBoard();
  return {
    name: p.name, initial: lettersOf(p), color: p.color, score: p.score, answers: codeOf(p),
    // From the scores as they are now, so it's never a scoreboard behind.
    // A tie goes to the phone in words: 'joint 3rd of 12' ('=3rd' is for the board).
    rank: board.includes(p) && board.some((q) => q.score > 0) ? inWords(placeIn(board, p)) : '',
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
// A screen to read: it stays until the host taps Next (a skip). With no host here,
// only NPCs, it moves on by itself after ms, counted while there's no host.
const holds = new Set();
function hold(ms) {
  if (ending) {
    const now = Promise.resolve();
    now.end = () => {};
    return now;
  }
  let done;
  const wait = new Promise((resolve) => {
    let left = ms;
    const tick = setInterval(() => { if (!vip() && (left -= 1000) <= 0) done(); }, 1000);
    done = () => {
      clearInterval(tick);
      holds.delete(done);
      if (naps.delete(done)) waitOver();
      // Inside an open question or a live view (Gift Race's rules), waitOver says nothing,
      // so the host's phone hears here that Next is gone.
      if (pending || liveRoutes.size) refreshHost();
      resolve();
    };
    naps.add(done);
    holds.add(done);
  });
  wait.end = done;
  waitStep();
  // The same the other way: the host's phone hears that this screen waits for Next.
  if (pending || liveRoutes.size) refreshHost();
  return wait;
}
// The host's key says Next: a screen waits for them, or a paced question is open.
const hostNext = () => holds.size > 0 || !!(pending && pending.paced);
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
  Sound.play('start');
  await wait;
  onBreak = null;
  // No phone comes back to a break that's over, after a nap or a reload of its
  // page. What plays next gives the phones that are here their view.
  for (const p of players.values()) if (p.view && p.view.kind === 'break') p.view = null;
  save();
}
// The round that plays next, or nothing once the rounds are over.
const nextRound = () => GAMES.find((g) => g.id === plan.find((id) => !played.includes(id)));
// The TV and the phones during a break: the scores with a slip at the top that says
// it is a break, and on each phone the player's points and place. The host's phone
// gets Carry on. It's drawn again when a mission is completed or the host changes,
// since the scores, the count on the slip and the phone with the button change.
// board: draw the scores too. pop: let them drop in, as a new scene does.
// phones: send every phone its view. Without it only the TV is drawn again,
// for someone who joins: the other phones keep the screen they have.
function showBreak(board = true, pop = false, phones = true) {
  if (!onBreak) return;
  const next = nextRound();
  const host = vip();
  // The phones name the host the room knows, even while someone stands in for a
  // phone that's asleep in a pocket. The TV doesn't name the host.
  const boss = players.get(hostPid) || host;
  if (board) {
    boardStill = !pop;
    try { if (next) scoreboard('Scores so far'); else sealedBoard(); } finally { boardStill = false; }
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
  const onTv = !next && scored ? 'The top three places stay covered until the host says so.' : `${what} ${starts} when the host says so.`;
  // The missions that are still open, as the plan has it.
  const open = agents.length - done;
  const missions = !agents.length ? ''
    : open ? `${open} secret ${open === 1 ? 'mission is' : 'missions are'} still open`
      : agents.length === 1 ? 'The secret mission is done' : `All ${agents.length} secret missions are done`;
  const root = $('#scene').firstElementChild;
  if (root && $('#scene').classList.contains('paper')) {
    const old = root.querySelector(':scope > .br-slip');
    if (old) old.remove();
    root.classList.add('on-break');
    root.insertAdjacentHTML('beforeend', `<div class="br-slip"><p-sheet seed="${pop ? 650 : 651}" tilt="-0.8"><b>Glögi break.</b> ${esc(onTv)}${missions ? `<span class="soft">${missions}</span>` : ''}</p-sheet></div>`);
    const slip = root.querySelector(':scope > .br-slip > p-sheet');
    Parts.fitNames(root);
    if (pop) Parts.painted().then(() => { if (slip.isConnected) Motion.drop(slip, board ? 14 : 0); });
  }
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
      rank: scored && list.includes(p) ? inWords(placeIn(list, p)) : '',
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
// The scores after the last round, with the top three lying face down as on the
// final board, so a break before the finale doesn't give the winner away.
function sealedBoard() {
  const all = onBoard().sort((a, b) => b.score - a.score);
  for (const p of all) p.rank = placeIn(all, p);
  const list = all.slice(0, BOARD_MAX); // everyone has a place; the board shows the top 16
  const top = list.length ? list[0].score : 0;
  const rows = list.map((p) => {
    const covered = top > 0 && list.filter((q) => q.score > p.score).length < 3;
    return { p, rank: placeOnly(p.rank), place: placeOnly(p.rank), total: p.score, final: p.score, plus: 0, lead: !covered && top > 0 && p.score === top, covered };
  });
  showPaper(boardScene('sealed', 'Scores so far', `After round ${played.length} of ${plan.length}`, rows), { still: boardStill, after: twoLines });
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
// paced: no clock while there's a host. It closes when everyone has answered or
// the host taps Next. With only NPCs it has the clock of seconds.
// clockless: the deadline holds, but nothing shows it: no strip on the TV, no ticks.
// early(job): asked after each answer; true ends the ask then (the extra-round vote).
function ask(list, makeView, { seconds = 45, botLines = BOT_LINES, onLive = null, paced = false, clockless = false, early = null } = {}) {
  if (ending) return Promise.resolve(new Map());
  return new Promise((resolve) => {
    paced = paced && !!vip();
    const endAt = paced ? null : Date.now() + seconds * 1000;
    const job = { id: `${LOAD}${++askSeq}`, expect: [], views: new Map(), answers: new Map(), done: false, botLines, seconds, endAt, paced, clockless, early, ticks: [] };
    job.finish = () => {
      if (job.done) return;
      job.done = true;
      clearTimeout(job.timer);
      job.ticks.forEach(clearTimeout);
      liveRoutes.delete(job.id);
      pending = null;
      skipStep++;
      stopTimer();
      music();
      const missing = job.expect.filter((p) => !job.answers.has(p.pid));
      for (const p of missing) setView(p, waitView(job.skipped ? 'The host moved on' : "Time's up", 'Look at the TV.'));
      Sound.play(missing.length ? 'timeUp' : 'allIn');
      refreshHost();
      setTimeout(() => { keepWho(job); resolve(job.answers); }, 700);
    };
    if (onLive) liveRoutes.set(job.id, (p, v) => { if (job.views.has(p.pid)) onLive(p, v); });
    pending = job;
    skipStep++;
    music();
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
    if (!paced) clock(job);
    if (!paced && !clockless) startTimer(seconds);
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
  if (job.clockless) return;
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

// Once three quarters of the room has answered, the rest get HURRY_S seconds (HURRY_DRAW_S
// for a drawing), so one slow phone does not hold up fifteen people.
function hurry(job) {
  if (job.hurried || job.done || job.paced || job.expect.length < 4) return;
  if (job.answers.size < Math.ceil(job.expect.length * 0.75)) return;
  const draw = [...job.views.values()].some((v) => v && v.kind === 'draw');
  const secs = draw ? HURRY_DRAW_S : HURRY_S;
  const left = job.endAt - Date.now();
  if (left <= (secs + 3) * 1000) return;
  job.hurried = true;
  job.endAt = Date.now() + secs * 1000;
  clock(job);
  if (!job.clockless) cutTimer(secs);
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
  if (job.endAt != null && job.endAt - Date.now() <= SKIP_S * 1000) return;
  job.endAt = Date.now() + SKIP_S * 1000;
  clock(job);
  if (!job.clockless) cutTimer(SKIP_S);
  for (const p of job.expect) {
    if (job.answers.has(p.pid)) continue;
    const view = { ...job.views.get(p.pid), endAt: job.endAt };
    job.views.set(p.pid, view);
    setView(p, view);
  }
}

function checkDone(job) {
  if (job.done) return;
  if (job.early && job.early(job)) { job.finish(); return; }
  const now = Date.now();
  if (job.expect.every((p) => job.answers.has(p.pid) || (!p.online && now - p.leftAt >= GRACE_MS))) job.finish();
}

// ---------- Extra round? ----------
// After a round's own rounds, the room votes on one more, in 7 seconds. Half the room
// or more on Extra round plays it; more than half on No ends it. Either ends the vote
// at once, and when the time runs out the yes votes decide: half the room or more.
const EXTRA_S = 7;
function extraScene(title, line, yes, no) {
  return `<div class="p-scene xv">
    <p-word class="p-title" seed="71">${esc(title)}</p-word>
    <div class="p-corner"><div class="p-paint">Vote on your phone.</div></div>
    <div class="xv-body">
      ${line ? `<div class="xv-say p-paint">${esc(line)}</div>` : ''}
      <div class="xv-row">
        <p-sheet class="xv-side" paper="straw" seed="72" tilt="-1.2"><span class="xv-what">${esc(yes)}</span><b class="xv-n">0</b></p-sheet>
        <p-sheet class="xv-side" seed="73" tilt="1.1"><span class="xv-what">${esc(no)}</span><b class="xv-n">0</b></p-sheet>
      </div>
      <div class="xv-rule p-paint">Half the room is enough for one more.</div>
    </div>
  </div>`;
}
async function extraVote({ title = 'Extra round?', line = '', yes = 'Extra round', no = 'No more' } = {}) {
  const voters = inPlay();
  if (!voters.length || ending) return false;
  const tally = (answers) => { const c = [0, 0]; for (const v of answers.values()) if (v === 0 || v === 1) c[v]++; return c; };
  const root = show(extraScene(title, line, yes, no));
  const counts = () => (root && root.isConnected ? root.querySelectorAll('.xv-n') : []);
  const got = await ask(voters, () => ({ kind: 'choice', prompt: title, options: [yes, no] }), {
    seconds: EXTRA_S,
    early: (job) => {
      const [y, n] = tally(job.answers);
      counts().forEach((el, i) => { el.textContent = String(i ? n : y); });
      const k = job.expect.length;
      return k > 0 && (y * 2 >= k || n * 2 > k);
    },
  });
  const [y, n] = tally(got);
  counts().forEach((el, i) => { el.textContent = String(i ? n : y); });
  const won = y * 2 >= voters.length;
  const rule = root && root.querySelector('.xv-rule');
  if (rule) rule.textContent = won ? `${yes}!` : 'That was the last one.';
  if (root) root.classList.add(won ? 'xv-yes' : 'xv-no');
  if (!ending) Sound.play(won ? 'fanfare' : 'slide');
  await nap(1800);
  return won && !ending;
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
  banner(`<p-hat player="${esc(p.pid)}"></p-hat><span><b>Mission complete!</b> ${esc(p.name)} got
    ${esc(target ? target.name : 'their target')} to say "${esc(p.mission.word)}"</span><p-sticker>${Parts.signed(MISSION_POINTS)}</p-sticker>`);
  Sound.play('win');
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
      .map(({ pid, name, color, score, answers, mission, left }) => ({ pid, name, color, score, answers, mission, ...(left ? { left } : {}) })),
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
      // A page from before the elves kept the six cards of the old game as orn.
      const answers = Array.isArray(p.answers) ? Doll.read(p.answers) : answersFromBits(p.orn);
      const { orn, ...kept } = p;
      players.set(p.pid, { mission: null, ...kept, answers: answers && answers.some((x) => x !== null) ? answers : null, score, rank: '', online: false, leftAt: p.left ? 0 : Date.now(), bot: false, view: null });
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

// ---------- Lobby: join, and cut out an elf while the others arrive ----------
// The lobby game (paper/doll.js): seven questions on each phone, three answers
// each, and no points. Each answer cuts a part of the player's elf, and the elves
// hold hands in a chain across the TV, each with its name tag under it. Two people
// who answer all seven alike cut out the same elf: a hash collision. When the pack
// starts, rounds/lobby.js looks at the elves. The messages between the phones and
// the TV are in public/paper/README.md.
// The old six-card game, for a phone page from before the elves: which card decided
// each answer (the pattern had no card), and whether that card's 1 is answer 0.
const BIT_OF = [null, 5, 4, 2, 1, 3, 0];
const BIT_FLIP = [0, 0, 1, 1, 0, 1, 0];
// An old phone's six cards as answers, as doll.js reads the old bits (Doll.fromBits),
// except that a card not answered yet stays a question not answered.
function answersFromBits(bits) {
  const b = Array.isArray(bits) ? bits.slice(0, 6).map((x) => (x === 0 || x === 1 ? x : null)) : [];
  if (!b.some((x) => x !== null)) return null;
  return BIT_OF.map((i, k) => (i === null ? 0 : b[i] === null || b[i] === undefined ? null : BIT_FLIP[k] ? 1 - b[i] : b[i]));
}
// And back, for an old phone's cards. An answer the old game had no card for is left open.
function legacyBits(answers) {
  if (!answers) return null;
  const a = Doll.read(answers);
  const bits = [null, null, null, null, null, null];
  BIT_OF.forEach((i, k) => { if (i !== null && (a[k] === 0 || a[k] === 1)) bits[i] = BIT_FLIP[k] ? 1 - a[k] : a[k]; });
  return bits;
}
const seatOf = (p) => Math.max(0, COLORS.indexOf(p.color));
const finished = (p) => !!p.answers && Doll.complete(p.answers);
// A player's lobby answers as a code ("0211021"), for a phone to cut their hat from, or null.
const codeOf = (p) => (p.answers ? Doll.code(p.answers) : null);

// A phone sent its answers: all seven every time, and seven nulls to start over.
function setAnswers(p, raw) {
  const read = raw == null ? null : Doll.read(raw);
  const next = read && read.some((x) => x !== null) ? read : null;
  if ((next ? Doll.code(next) : '') === (p.answers ? Doll.code(p.answers) : '')) return;
  p.answers = next;
  refreshLobby();
  save();
}

const andList = (names) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`);
// The players who cut out the same elf, the biggest group first.
function twinGroups(list) {
  const by = new Map();
  for (const p of list.filter(finished)) {
    const k = Doll.code(p.answers);
    if (!by.has(k)) by.set(k, []);
    by.get(k).push(p);
  }
  return [...by.values()].filter((g) => g.length > 1).sort((a, b) => b.length - a.length);
}
// The two finished elves that are nearest alike, and how many answers apart they are.
function closestPair(list) {
  const done = list.filter(finished);
  let best = null;
  for (let i = 0; i < done.length; i++) {
    for (let j = i + 1; j < done.length; j++) {
      const d = Doll.distance(done[i].answers, done[j].answers);
      if (!best || d < best.d) best = { a: done[i], b: done[j], d };
    }
  }
  return best;
}
// What the note beside the join sheet says under its first line, as HTML. A name
// goes onto the next line whole.
function lobbyNews(list) {
  if (list.filter(finished).length < 2) return 'Two people who answer alike cut out the same tonttu.';
  const names = (g) => andList(g.map((p) => `<span class="nw">${esc(p.name)}</span>`));
  const groups = twinGroups(list);
  if (groups.length) {
    return groups.slice(0, 2).map((g, i) => `${i ? 'So did ' : ''}${names(g)}${i ? '.' : ' cut out the same tonttu.'}`).join(' ');
  }
  const near = closestPair(list);
  return `No two people have the same tonttu yet. ${names([near.a, near.b])} are ${near.d} ${near.d === 1 ? 'answer' : 'answers'} apart.`;
}
// Who has the same elf as you, or the nearest one, for your phone.
function radar(p, list) {
  if (!finished(p)) return null;
  const others = list.filter((q) => q !== p && finished(q));
  if (!others.length) return { alone: true };
  const twins = others.filter((q) => Doll.same(q.answers, p.answers)).map((q) => q.name);
  if (twins.length) return { twins };
  const near = others.reduce((a, q) => (Doll.distance(q.answers, p.answers) < Doll.distance(a.answers, p.answers) ? q : a));
  return { near: near.name, d: Doll.distance(near.answers, p.answers) };
}

// The join sheet: the code, and beside it the address and the room code. Its code is
// as big as the room the elves and their tags leave (room, in px): 15 px modules when
// there is room, smaller when the room is filling up and the names are long. A code
// under 400 px gets smaller words beside it, and no line in Finnish.
const JOIN_TOP = 140;
const HAT_ROOM = 62; // between the join sheet and the chain, for the tallest hat
const LOBBY_LOW = 1040; // where the last row of tags ends
const qrQuiet = () => Paper.num('--qr-quiet', 36);
function qrModule(url, room) {
  const modules = (Paper.qrRows(url) || []).length || 33;
  return Math.max(7, Math.min(Paper.num('--qr-module', 15), Math.floor(Math.min(435, room) / modules)));
}
function joinSheet(url, m) {
  const rows = Paper.qrRows(url) || [];
  const modules = rows.length || 33;
  const quiet = qrQuiet();
  const side = modules * m;
  const compact = side < 400;
  const textX = quiet + side + 48;
  const colW = Paper.num('--tv-join-w', 1040) - textX - quiet;
  const where = url.replace(/^https?:\/\//, '').replace(/\?.*/, '').replace(/\/$/, ''); // the bare address: phones land on /
  // The address on one line if it fits. If not, it breaks after a dot or before a slash, as
  // santas-party-pack. / slopfest.dev, and a line that still doesn't fit gets smaller letters.
  const urlAt = compact ? 48 : Paper.num('--tv-address', 54);
  const wide = (s) => Paper.textWidth(s, urlAt, Paper.token('--font-text'), 700);
  const lines = [];
  for (const piece of where.split(/(?<=\.)|(?=\/)/)) {
    if (lines.length && wide(lines[lines.length - 1] + piece) <= colW) lines[lines.length - 1] += piece;
    else lines.push(piece);
  }
  const widest = Math.max(...lines.map(wide));
  const urlSize = widest > colW ? Math.floor(urlAt * colW / widest) : 0;
  const address = lines.map(esc).join('<br>');
  // A code of wide letters (WMRM) gets smaller letters, so it stays on the card.
  const codeAt = Paper.num('--tv-code', 120);
  const codeW = Paper.textWidth(ROOM, codeAt, Paper.token('--font-cut'), 900) * 1.06 + 0.18 * codeAt; // with its letter spacing
  const codeSize = codeW > colW ? Math.floor(codeAt * colW / codeW) : 0;
  // Opened on this computer, the address is one the phones can't reach.
  const warn = LOCAL_HOSTS.test(new URL(url).hostname)
    ? `<p-sheet class="lb-warn" seed="131" tilt="-2.2" style="left:${quiet + 8}px;top:${quiet + Math.round(side / 2) - 160}px;width:${side - 16}px"><b class="lb-warn-h">LOCALHOST</b>Phones can't open this address. Connect this computer to the Wi-Fi the phones use.</p-sheet>`
    : '';
  return {
    bottom: JOIN_TOP + side + 2 * quiet,
    compact,
    html: `<p-sheet class="lb-join${compact ? ' compact' : ''}" seed="120" lift="3" tilt="0" style="height:${side + 2 * quiet}px">
      <p-qr text="${esc(url)}" module="${m}" style="left:${quiet}px;top:${quiet}px"></p-qr>
      <div class="lb-txt" style="left:${textX}px;width:${colW}px">
        <div class="lb-how">Join on your phone</div>
        <div class="lb-url"${urlSize ? ` style="font-size:${urlSize}px"` : ''}>${address}</div>
        <div class="lb-lbl">Room code</div>
        <div class="lb-code"${codeSize ? ` style="font-size:${codeSize}px"` : ''}>${esc(ROOM)}</div>
        <div class="lb-fi">Onko täällä kilttejä lapsia?</div>
      </div>${warn}
    </p-sheet>`,
  };
}

// The lobby is built once, and then changed piece by piece: a new player's elf
// unfolds at the end of the chain and their tag drops in, an answer cuts that one
// elf again, and the rest of the table stays as it lies.
let lobbyNow = null;
function refreshLobby() {
  const list = active();
  const host = vip();
  const left = plan.filter((id) => !played.includes(id));
  const joinUrl = `${joinOrigin}/?room=${ROOM}`;
  syncPaper();
  let L = lobbyNow;
  if (!L || !here(L.root)) {
    findJoinOrigin(); // the Wi-Fi may have changed since the lobby was last up
    const root = showPaper(`<div class="p-scene lb" id="lobby" style="--candle-x:31%;--candle-y:40%">
      <p-word class="p-title" seed="41">Santa's Party Pack</p-word>
      <div class="lb-count p-paint"></div>
      <div class="lb-host p-paint soft"></div>
      <div class="lb-join-at"></div>
      <div class="lb-news"><p-sheet class="lb-note" paper="spruce" tilt="1.4" seed="2203"><div class="lb-note-txt"></div></p-sheet></div>
      <div class="lb-chain"></div>
      <div class="lb-rows"></div>
    </div>`);
    L = lobbyNow = { root, url: '', m: 0, compact: null, news: null, twins: false, elfW: 0, elves: new Map(), tags: new Map(), rowsKey: '', shown: false, bottom: 0 };
    const mine = L;
    root.arrived.then(() => { mine.shown = true; });
  }
  const { root } = L;
  // A piece that comes once the scene is in drops in on its own.
  const arrive = (el, move = (x) => Motion.drop(x)) => {
    if (!L.shown) return;
    Parts.painted().then(() => { if (el.isConnected) move(el); });
  };
  const n = list.length;
  root.querySelector('.lb-count').textContent = n ? `${n} in the room.` : 'Scan the code to join.';
  root.querySelector('.lb-host').textContent = host
    ? (left.length ? 'The host can continue the game.' : 'The host starts the game.')
    : n ? 'Join on a phone to start the game.' : '';

  // How the table is shared out, from the bottom up: the rows of tags the names need,
  // the chain over them, and the join sheet as big as what is left allows.
  const elfW = n > 12 ? Paper.num('--tv-elf-small', 108) : Paper.num('--tv-elf', 130);
  const elfH = Math.round(elfW * Paper.DOLL_H / Paper.CW);
  const rows = planRows(list);
  const m = qrModule(joinUrl, LOBBY_LOW - rows.height - 12 - elfH - HAT_ROOM - 2 * qrQuiet() - JOIN_TOP);
  // The join sheet, cut again when the address changes or the code has to shrink or may grow.
  if (joinUrl !== L.url || m !== L.m) {
    L.url = joinUrl;
    L.m = m;
    const sheet = joinSheet(joinUrl, m);
    L.compact = sheet.compact;
    const at = root.querySelector('.lb-join-at');
    at.innerHTML = sheet.html;
    L.bottom = sheet.bottom;
    arrive(at.firstElementChild);
  }
  const compact = n > 12;
  root.classList.toggle('compact', compact);

  // The note: how to play, the news of the elves, and until the sound is on, how to turn it on.
  const note = root.querySelector('.lb-note');
  const hint = !Sound.on && !Sound.muted ? '<p class="lb-hint">Click anywhere on this screen to turn the sound on.</p>' : '';
  const news = `<p>Answer seven questions on your phone to cut out your tonttu.</p><p>${lobbyNews(list)}</p>${hint}`;
  if (news !== L.news) {
    const first = L.news === null;
    L.news = news;
    note.querySelector('.lb-note-txt').innerHTML = news;
    if (!first) note.repaint();
  } else if (L.noteCompact !== compact && L.noteCompact !== undefined) note.repaint();
  L.noteCompact = compact;
  const twins = twinGroups(list).length > 0;
  if (twins !== L.twins) {
    L.twins = twins;
    const old = note.querySelector('.lb-slip');
    if (old) old.remove();
    if (twins) {
      note.insertAdjacentHTML('beforeend', '<p-sheet class="lb-slip" tilt="-1.8" seed="610"><p-stamp tilt="1.4" seed="90">HASH COLLISION</p-stamp></p-sheet>');
      const slip = note.querySelector('.lb-slip');
      arrive(slip, (s) => { Motion.drop(s); Motion.stamp(s.querySelector('p-stamp'), 6); });
    }
  }
  Sound.bed(phase === 'lobby'); // the lobby's music: it starts once the sound is on

  // The chain: one elf for each player, in the order they came. The newest unfolds at the end.
  const chain = root.querySelector('.lb-chain');
  const chainTop = L.bottom + HAT_ROOM;
  chain.style.top = `${chainTop}px`;
  chain.style.setProperty('--elf-w', `${elfW}px`);
  if (elfW !== L.elfW) {
    L.elfW = elfW;
    for (const el of L.elves.values()) el.remove();
    L.elves.clear();
  }
  for (const [pid, el] of L.elves) if (!list.some((p) => p.pid === pid)) { el.remove(); L.elves.delete(pid); }
  list.forEach((p, i) => {
    const code = Doll.code(p.answers);
    const turned = i % 2 === 1;
    const el = L.elves.get(p.pid);
    if (el && el.dataset.code === code) {
      if (el.hasAttribute('turned') !== turned) { el.toggleAttribute('turned', turned); el.repaint(); }
      if (chain.children[i] !== el) chain.insertBefore(el, chain.children[i] || null);
      return;
    }
    const fresh = document.createElement('p-elf');
    fresh.setAttribute('player', p.pid);
    if (turned) fresh.setAttribute('turned', '');
    fresh.dataset.code = code;
    L.elves.set(p.pid, fresh);
    // A new elf opens out from the fold it shares with the elf before it; one whose answers changed hops.
    if (el) { el.replaceWith(fresh); arrive(fresh, (x) => Motion.hop(x)); } else { chain.insertBefore(fresh, chain.children[i] || null); arrive(fresh, (x) => Motion.elf(x)); }
  });

  // The name tags, in rows under the chain, each as near under its own elf as the others allow.
  const rowsTop = chainTop + elfH + 8;
  const rowsKey = `${elfW} ${rowsTop} ${list.map((p) => `${p.pid}:${p.name}:${Doll.code(p.answers)}`).join('|')}`;
  if (rowsKey !== L.rowsKey) {
    L.rowsKey = rowsKey;
    layLobbyRows(L, list, rows, elfW, rowsTop, arrive);
  }
  for (const [pid, t] of L.tags) {
    const p = players.get(pid);
    const off = !(p && finished(p));
    if (t.hasAttribute('off') !== off) { t.toggleAttribute('off', off); if (!off) arrive(t, (x) => Motion.hop(x)); }
  }

  for (const p of list) setView(p, { kind: 'deck', id: DECK_ID, answers: p.answers ? Doll.read(p.answers) : null, radar: radar(p, list), colour: seatOf(p), bits: legacyBits(p.answers) });
}

// The rows of name tags under the chain: one for a few players, two up to twelve,
// three above, and a row more, up to four, while some row's names don't fit even at
// 34 px. Each name takes turns down the rows, in the order the players came.
const TAG_GAP = 10;
const TAG_EXTRA = 102; // a small tag's hat, its hole and its margins around the name
function planRows(list) {
  const lo = Paper.num('--tv-edge-x', 64);
  const font = Paper.token('--font-text');
  const width = (p, size) => Paper.textWidth(p.name, size, font, 700) + TAG_EXTRA;
  const rowsOf = (k) => Array.from({ length: k }, (_, r) => list.filter((_, i) => i % k === r));
  const fits = (row, size) => row.reduce((a, p) => a + width(p, size), 0) + TAG_GAP * (row.length - 1) <= 1920 - 2 * lo;
  if (!list.length) return { rows: [], tagH: 66, pitch: 76, height: 0 };
  let k = list.length <= 6 ? 1 : list.length <= 12 ? 2 : 3;
  while (k < 4 && rowsOf(k).some((row) => !fits(row, 34))) k++;
  const tagH = k <= 2 ? 66 : k === 3 ? 60 : 56;
  const rowGap = k <= 2 ? 6 : k === 3 ? 6 : 4;
  return { rows: rowsOf(k), tagH, pitch: tagH + rowGap, height: k * tagH + (k - 1) * rowGap };
}
// A row whose names don't fit at 40 px gets smaller letters, down to the 34 px floor.
function layLobbyRows(L, list, plan, elfW, top, arrive) {
  const box = L.root.querySelector('.lb-rows');
  const lo = Paper.num('--tv-edge-x', 64);
  const hi = 1920 - lo;
  const gap = TAG_GAP;
  const extra = TAG_EXTRA;
  const font = Paper.token('--font-text');
  const { rows, tagH, pitch } = plan;
  box.style.top = `${top}px`;
  box.style.setProperty('--row-h', `${tagH}px`);
  // Each row is a cord of its own. The tags of the players who are still there move over.
  const kept = new Map();
  for (const p of list) {
    const t = L.tags.get(p.pid);
    if (t && t.dataset.key === `${p.name}:${Doll.code(p.answers)}`) kept.set(p.pid, t);
  }
  for (const [pid, t] of L.tags) if (!kept.has(pid)) t.remove();
  L.tags = kept;
  const old = [...box.children];
  const fresh = [];
  const cords = rows.map((row, r) => {
    const cord = document.createElement('p-cord');
    cord.setAttribute('loose', '');
    cord.setAttribute('seed', String(6500 + r * 19));
    cord.style.top = `${r * pitch}px`;
    // the biggest size the row's names fit at
    const sum40 = row.reduce((a, p) => a + Paper.textWidth(p.name, 40, font, 700), 0);
    const room = hi - lo - extra * row.length - gap * (row.length - 1);
    const size = Math.max(34, Math.min(40, Math.floor(40 * room / Math.max(1, sum40))));
    cord.style.setProperty('--row-name', `${size}px`);
    for (const p of row) {
      let t = L.tags.get(p.pid);
      if (!t) {
        t = document.createElement('p-tag');
        t.className = 'small';
        t.setAttribute('player', p.pid);
        t.setAttribute('dimmable', '');
        if (!finished(p)) t.setAttribute('off', '');
        t.dataset.key = `${p.name}:${Doll.code(p.answers)}`;
        t.innerHTML = `<span class="name">${esc(p.name)}</span>`;
        L.tags.set(p.pid, t);
        fresh.push(t);
      } else if (t.dataset.size && t.dataset.size !== String(size)) t.repaint();
      t.dataset.size = String(size);
      t.dataset.i = String(list.indexOf(p));
      t.style.top = `${Paper.RNG(6100 + list.indexOf(p) * 13).sym(2.5).toFixed(1)}px`;
      cord.append(t);
    }
    return cord;
  });
  box.append(...cords);
  for (const el of old) el.remove();
  // Under its elf, as near as the tags beside it allow: from the left, then back from the right.
  for (const cord of cords) {
    const items = [...cord.children].map((t) => ({ t, w: t.offsetWidth, want: 96 + (Number(t.dataset.i) + 0.5) * elfW }));
    let x = lo;
    for (const it of items) { it.x = Math.max(x, it.want - it.w / 2); x = it.x + it.w + gap; }
    let edge = hi;
    for (let i = items.length - 1; i >= 0; i--) { const it = items[i]; if (it.x + it.w > edge) it.x = edge - it.w; edge = it.x - gap; }
    for (const it of items) {
      const moved = it.t.style.left && Math.abs(parseFloat(it.t.style.left) - it.x) > 1;
      it.t.style.left = `${it.x.toFixed(1)}px`;
      if (moved && !fresh.includes(it.t)) it.t.repaint();
    }
  }
  for (const t of fresh) arrive(t);
}

// The small join sheet for someone who comes late, in the corner of the title cards, the
// stories and the scoreboards. It goes once the room is full. tall: the one that stands
// upright beside a scoreboard of one cord.
// Its words are a column as wide as "Join on your phone", so a long address doesn't widen
// the sheet over what lies beside it: it breaks after a dot or before a slash, as
// santas-party-pack. / slopfest.dev. Only a piece wider than that widens the column.
function lateText() {
  const url = `${joinOrigin}/?room=${ROOM}`;
  const where = url.replace(/^https?:\/\//, '').replace(/\?.*/, '').replace(/\/$/, ''); // the bare address: phones land on /
  const label = Paper.num('--tv-label', 34);
  const wide = (s) => Paper.textWidth(s, label, Paper.token('--font-text'), 700);
  const col = Math.ceil(wide('Join on your phone'));
  const lines = [];
  for (const piece of where.split(/(?<=\.)|(?=\/)/)) {
    if (lines.length && wide(lines[lines.length - 1] + piece) <= col) lines[lines.length - 1] += piece;
    else lines.push(piece);
  }
  const code = Paper.textWidth(ROOM, 62, Paper.token('--font-cut'), 900) * 1.06 + 0.18 * 62; // .late-code, with its letter spacing
  return { url, lines, w: Math.ceil(Math.max(col, code, ...lines.map(wide))) };
}
// How wide the late slip lies: the padding and the gap of .late-slip in tv-frame.css, the code and the words.
function lateSlipW() {
  const t = lateText();
  return 22 + (Paper.qrRows(t.url) || []).length * Paper.num('--qr-module-small', 7) + 26 + t.w + 30;
}
function lateSlip(tall = false) {
  if (seats() >= MAX_PLAYERS) return '';
  const t = lateText();
  return `<p-sheet class="late-slip${tall ? ' tall' : ''}" seed="130" lift="2.4" tilt="0">
    <p-qr text="${esc(t.url)}" module="${Paper.num('--qr-module-small', 7)}"></p-qr>
    <div class="late-txt" style="width:${t.w}px"><span>Join on your phone</span><span class="late-url">${t.lines.map(esc).join('<br>')}</span><span class="late-lbl">Room code</span><span class="late-code">${esc(ROOM)}</span></div>
  </p-sheet>`;
}
// The top right of a card or a board: the himmeli of the night, one straw unit a
// round with the rounds played built, beside one painted line.
function corner(line, himmeli = true) {
  const units = Math.max(1, plan.length);
  return `<div class="p-corner">${himmeli ? `<p-himmeli units="${units}" done="${Math.min(units, played.length)}" seed="1" style="width:${Math.min(460, units * 46)}px"></p-himmeli>` : ''}<div class="p-paint">${esc(line)}</div></div>`;
}
// A name in cut letters as big as it may be, on one line or broken into two, so
// that each line fits max px. Returns the lines and the size they are cut at.
function cutLines(text, max, size, floor) {
  const font = Paper.token('--font-cut');
  const w = (s) => Paper.textWidth(s, size, font, 900);
  if (w(text) <= max) return { lines: [text], size };
  const words = text.split(' ');
  let best = { lines: [text], m: w(text) };
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' ');
    const b = words.slice(i).join(' ');
    const m = Math.max(w(a), w(b));
    if (m < best.m) best = { lines: [a, b], m };
  }
  return { lines: best.lines, size: Math.max(floor, Math.min(size, Math.floor(size * max / best.m))) };
}
// What lies on the right of a round's title card and its story.
// Each is cut in the colours of plan 2.2 (shapes.js): birch for things, straw only for
// points and winners, red only for a loss.
const PROPS = {
  tonttu: 'hat-santa', race: 'sleigh', sweater: 'sweater', merge: 'presents', memory: 'laptop', chain: 'chimney',
  candle: 'candle', rooftop: 'roof', elf: 'keyboard', fetch: 'sack', casino: 'gem', wishes: 'gift', star: 'straw-star',
  census: 'tally', derby: 'reindeer-run', letters: 'envelope',
};
const propOf = (game) => (Shapes.get(PROPS[game.id]) ? PROPS[game.id] : 'gift');
// A round's prop, as wide as width allows when its top is at top: a tall one, such
// as the candle, ends 30 px above the late slip in the corner, or above the margin.
const LATE_SLIP_TOP = 1080 - 60 - 290;
// A narrower prop keeps the middle of its place: right is where the widest one ends.
function propHtml(cls, game, width, top, right, slip) {
  const name = propOf(game);
  const sh = Shapes.get(name);
  const bottom = slip ? LATE_SLIP_TOP - 30 : 1080 - Paper.num('--tv-edge-y', 44);
  const w = sh ? Math.min(width, Math.floor((bottom - top) * sh.w / sh.h)) : width;
  return `<p-shape class="${cls}" name="${name}" size="${w}" style="right:${right + Math.round((width - w) / 2)}px"></p-shape>`;
}
// The pack's final pays double, and its title card and story say so on a straw slip:
// straw is for points, and red only for losses and conflicts.
const finalStamp = (game, cls) => (game.final ? `<p-sheet class="${cls}" paper="straw" seed="62" tilt="-1.2"><span class="dbl">DOUBLE POINTS</span></p-sheet>` : '');
const roundOf = () => `Round ${Math.min(plan.length, played.length + 1)} of ${plan.length}`;
// A round's title card: its name in big cut letters low on the left, a letter a step,
// what it is about under it, and the round's picture on the right. With the late slip in
// the corner, the name and the line under it end 56 px short of it.
function titleCard(game) {
  const { series, name } = nameParts(game);
  const slip = lateSlip();
  const edge = Paper.num('--tv-edge-x', 64);
  const lowW = slip ? Math.min(1180, 1920 - 2 * edge - lateSlipW() - 56) : 1180;
  const cut = cutLines(name, lowW, Paper.num('--tv-round', 150), 96);
  return `<div class="p-scene tc" style="--candle-x:34%;--candle-y:60%">
    ${corner(roundOf())}
    ${propHtml('tc-prop', game, 380, 200, 150, slip)}
    <div class="tc-low" style="width:${lowW}px">
      ${finalStamp(game, 'tc-stamp')}
      ${series ? `<div class="tc-series p-paint soft">${esc(series)}</div>` : ''}
      <div class="tc-name" style="--tc-size:${cut.size}px">${cut.lines.map((l, k) => `<p-word seed="${77 + k}">${esc(l)}</p-word>`).join('')}</div>
      <div class="tc-blurb p-paint">${esc(game.blurb)}</div>
    </div>
    ${slip}
  </div>`;
}
// A long story reaches down into the late slip's corner. Then this card goes without the
// slip: the title card before it and the scoreboard after it have one.
function clearOfNote(root) {
  const note = root && root.querySelector('.in-note'), slip = root && root.querySelector('.late-slip');
  if (!note || !slip) return;
  const n = note.getBoundingClientRect(), s = slip.getBoundingClientRect(), gap = 24 * (s.width / slip.offsetWidth || 1);
  if (n.right + gap > s.left && n.bottom + gap > s.top) slip.remove();
}
// A round's story: a list of plain-text paragraphs, or nothing.
function introOf(game) {
  const raw = Array.isArray(game.intro) ? game.intro : typeof game.intro === 'string' ? [game.intro] : [];
  return raw.map((t) => String(t).trim()).filter(Boolean);
}
// The story before a round's rules, on the TV and on every phone, until the host
// taps Next. With no host, only NPCs, it stays for about as long as it takes to
// read: 4 seconds plus 2.5 words a second, from 8 to 25 seconds. On the TV it is the head
// tonttu's note: a spruce sheet with the story on it.
async function showIntro(game, name) {
  const text = introOf(game);
  const words = text.join(' ').split(/\s+/).length;
  const ms = Math.min(25000, Math.max(8000, 4000 + (words / 2.5) * 1000));
  // The himmeli stays in the corner when the name leaves it room.
  const roomy = Paper.textWidth(name, Paper.num('--tv-title', 82), Paper.token('--font-cut'), 900) <= 1792 - 820;
  const slip = lateSlip();
  showPaper(`<div class="p-scene in" style="--candle-x:30%;--candle-y:42%">
    <p-word class="p-title" seed="41">${esc(name)}</p-word>
    ${corner(roundOf(), roomy)}
    <p-sheet class="in-note${text.join(' ').length > 300 ? ' long' : ''}" paper="spruce" tilt="0.8" seed="2203">${text.map((t) => `<p>${esc(t)}</p>`).join('')}</p-sheet>
    ${finalStamp(game, 'in-stamp')}
    ${propHtml('in-prop', game, 300, 250, 170, slip)}
    ${slip}
  </div>`, { after: clearOfNote });
  for (const p of active()) setView(p, { kind: 'intro', title: name, text });
  await hold(ms);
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
// A board drawn again, as during a break, stands still: no drop, no beat.
let boardStill = false;
// A scoreboard of paper: a cord of name tags for every eight players, each tag with
// the player's hat, name and total, the places painted to the left of the tags, and
// beside a tag a sticker of what that player got since the board before. The leader's
// tag is straw. rows: { p, place, total, final, plus, lead, covered, hold } in the order
// they hang: place is what is painted beside the tag, total what the tag says now and
// final what it says at the end of the beat. hold: the sticker waits out of sight.
// The hidden .board under it lists the final places for the tools in tools/replay.
// How many tags hang on the first cord. Up to 16, the cords come out as even as they can
// while the second keeps to five tags up to 13 players, where the late slip lies under it,
// and the first to eight: 9 players hang 5 and 4, not 8 and a lonely 1.
const perCord = (n) => (n <= 16 ? Math.min(8, Math.max(Math.ceil(n / 2), n - 5)) : Math.ceil(n / 2));
function boardScene(cls, title, line, rows, o = {}) {
  const n = rows.length;
  const one = n <= 8;
  const per = perCord(n);
  const cols = one ? [rows] : [rows.slice(0, per), rows.slice(per)];
  const slip = o.slip === false ? '' : one ? lateSlip(true) : n <= 13 ? lateSlip() : '';
  const tag = (r) => `<p-tag class="${[one ? 'large' : '', r.covered ? 'line covered' : ''].join(' ').trim()}" player="${esc(r.p.pid)}" seed="${8200 + seatOf(r.p) * 23}"${r.lead && !r.covered ? ' paper="straw"' : ''} data-pid="${esc(r.p.pid)}" data-total="${r.total}" data-final="${r.final}">`
    + `<span class="name" data-fit="34">${esc(r.p.name)}</span><b class="total">${Parts.digits(r.fit ?? r.total)}</b>`
    + (r.plus ? `<span class="plus"${r.hold ? ' style="visibility:hidden"' : ''}><p-sticker${r.plus < 0 ? ' tone="loss"' : ''} seed="${8600 + seatOf(r.p)}">${Parts.signed(r.plus)}</p-sticker></span>` : '')
    + '</p-tag>';
  return `<div class="p-scene sb ${cls}${one ? ' sb-one' : ''}${n > 16 ? ' sb-many' : ''}"${o.beat ? ' data-beat' : ''} style="--candle-x:29%;--candle-y:37%">
    <p-word class="p-title" seed="41"${o.titleId ? ` id="${o.titleId}"` : ''}>${esc(title)}</p-word>
    ${corner(line)}
    ${slip}
    ${cols.map((col, ci) => `<div class="sb-col sb-col-${ci}">
      ${o.label && col.some((r) => r.plus) ? `<div class="sb-this p-paint">${esc(o.label)}</div>` : ''}
      <div class="sb-ranks p-paint">${col.map((r) => `<div class="sb-rank" data-pid="${esc(r.p.pid)}">${esc(r.place)}</div>`).join('')}</div>
      <p-cord dir="column" seed="${8100 + ci * 31}">${col.map(tag).join('')}</p-cord>
    </div>`).join('')}
    ${o.extra || ''}
    <div class="board" hidden>${rows.map((r) => `<div class="line"><span class="place">${esc(r.rank)}</span><span class="name">${esc(r.p.name)}</span>${r.plus ? `<span class="change">${Parts.signed(r.plus).replace(/<[^>]*>/g, '')}</span>` : ''}<span class="pts">${r.final}</span></div>`).join('')}</div>
  </div>`;
}
const placeOnly = (rank) => String(rank || '').replace(/ of .*/, '');
// The wider of two totals, as Parts.digits sets them: a cell for every figure, one for
// every gap of a thousand, and the minus sign.
const cellsOf = (n) => { const v = Math.round(Number(n) || 0); return String(Math.abs(v)).replace(/\B(?=(\d{3})+$)/g, ' ').length + (v < 0 ? 0.6 : 0); };
const widerOf = (a, b) => (cellsOf(a) > cellsOf(b) ? a : b);
// A board that beats is cut with each tag's wider total (r.fit), so its name is fitted
// to the room it has all through the count. Then the total keeps that width, and the
// tag shows the total it starts from.
function fitForBeat(root) {
  twoLines(root);
  for (const t of root.querySelectorAll('p-cord > p-tag')) {
    const el = t.querySelector(':scope > .total');
    if (!el) continue;
    el.style.minWidth = `${el.offsetWidth}px`;
    el.innerHTML = Parts.digits(Number(t.dataset.total));
  }
}
// A name that is too wide for its place even at 34 px goes onto two lines: on a tag, or
// on a step of the finale (Parts.twoLines).
const twoLines = (root) => Parts.twoLines(root);
// Everyone on the board, in two cords above eight, with shared places for ties.
// Each player's place also goes to their phone. The board first hangs as it did after
// the board before (on a pack's first board: everyone at 0, in the order they came),
// the stickers of what each player got since then land, the totals count up, and the
// tags slide to their new places (Motion.beat). Every round in between counts (the
// quick ones get no board of their own), and so do the mission points. No change
// shows no sticker.
function scoreboard(title) {
  const all = onBoard().sort((a, b) => b.score - a.score);
  for (const p of all) p.rank = placeIn(all, p);
  const list = all.slice(0, BOARD_MAX); // everyone has a place; the board shows the top 16
  const scores = Object.create(null);
  for (const p of players.values()) scores[p.pid] = p.score;
  const again = !!boards && boards.after === played.length;
  const rounds = again ? boards.rounds || 0 : boards ? played.length - boards.after : played.length;
  boards = again ? { ...boards, scores } : { after: played.length, base: boards ? boards.scores : {}, scores, rounds };
  save();
  const { base } = boards;
  // Someone who joined after the last board gained all they have.
  const was = (p) => (base && Object.hasOwn(base, p.pid) ? Number(base[p.pid]) || 0 : 0);
  const since = (p) => (base ? p.score - was(p) : 0);
  const top = list.length ? list[0].score : 0;
  const still = again || boardStill;
  const beat = !!base && !still && list.some((p) => since(p)) && !Motion.still();
  // Before the beat: the order and the places of the board before.
  const came = [...players.keys()];
  const before = beat ? [...list].sort((a, b) => was(b) - was(a) || came.indexOf(a.pid) - came.indexOf(b.pid)) : list;
  const wasTop = all.reduce((most, q) => Math.max(most, was(q)), 0); // the top before, shown or not
  const rows = before.map((p) => ({
    p, rank: placeOnly(p.rank), final: p.score, plus: since(p), hold: beat,
    place: beat ? (wasTop > 0 ? placeOnly(placeIn(all.map((q) => ({ score: was(q) })), { score: was(p) })) : '') : placeOnly(p.rank),
    total: beat ? was(p) : p.score,
    fit: beat ? widerOf(was(p), p.score) : p.score,
    lead: beat ? wasTop > 0 && was(p) === wasTop : top > 0 && p.score === top,
  }));
  // over the stickers: what they count, the points since the board before
  const label = rounds > 1 ? `Points from the last ${rounds} rounds` : 'Points from this round';
  // data-beat: the board is still beating. The check tools wait for it to go before they skip
  // the board, so their pictures show the stickers and the new order.
  const root = showPaper(boardScene('', title, `After round ${played.length} of ${plan.length}`, rows, { label, beat }), { still, after: beat ? fitForBeat : twoLines });
  if (beat) {
    root.arrived.then((scene) => {
      if (!scene) return;
      const byPid = new Map([...scene.querySelectorAll('p-cord > p-tag')].map((t) => [t.dataset.pid, t]));
      const ranks = [...scene.querySelectorAll('.sb-rank')];
      Motion.beat(scene, {
        order: list.map((p) => byPid.get(p.pid)).filter(Boolean), perCord: perCord(list.length), before: 400, hold: 0,
        after: (order) => {
          list.forEach((p, i) => { if (ranks[i]) ranks[i].textContent = placeOnly(p.rank); });
          // every leader is straw, and nobody is while nobody has scored
          order.forEach((t, i) => { const p = list[i]; const lead = top > 0 && p.score === top; if (lead !== (t.getAttribute('paper') === 'straw')) { if (lead) t.setAttribute('paper', 'straw'); else t.removeAttribute('paper'); } });
        },
      }).finally(() => scene.removeAttribute('data-beat'));
    });
  }
  return list;
}

// Once the host ends the game, a round still runs to its end, but in no time:
// every ask and wait returns at once. Its scenes, sounds and phone views are
// dropped meanwhile, so the TV does not flash through the rest of the round.
function makeApi() {
  return {
    players: inPlay, all: () => [...players.values()], host: vip,
    ask, esc, sleep: nap, hold,
    // An extra-round vote: resolves true when the room wants one more. o: { title, line, yes, no }.
    extra: (o) => (ending ? Promise.resolve(false) : extraVote(o)), shuffle, pick, bauble, initial, letters: lettersOf, ink: inkOn, ordinal, andList, speak, banner,
    // A scene: the old markup of a round, or a paper scene (see showPaper). Returns a paper scene's root.
    show: (html, o) => (ending ? null : show(html, o)),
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
// intro: false skips the look at the lobby game's elves (practice runs of one round).
// held: the pack comes back to a break after a reload, maybe with no rounds
// left. It's the list of who that break's scores showed.
async function runPack(ids, { resume = false, intro = true, held = null } = {}) {
  const list = GAMES.filter((g) => (Array.isArray(ids) ? ids.includes(g.id) : g.on));
  if ((!list.length && !held) || phase !== 'lobby') return;
  phase = 'play';
  Sound.bed(false); // the lobby's music fades out
  ending = false;
  missionsOver = false;
  breakAsked = false;
  for (const p of [...players.values()]) if (!p.online && !p.left && Date.now() - p.leftAt >= RECENT_MS) players.delete(p.pid);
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
  // The lobby game ends with a look at everyone's elves.
  if (!resume && intro) { syncPaper(); try { await ornamentCheck(api); } catch (err) { console.error(err); } }
  if (held) await takeBreak(false, held);
  for (let i = 0; i < list.length && !ending; i++) {
    const game = list[i];
    const { name } = nameParts(game);
    syncPaper();
    const words = (root) => [...root.querySelectorAll('.tc-name p-word')];
    showPaper(titleCard(game), {
      skip: words,
      // the name is laid down a letter a step, once the card is on the table
      enter: (root, bare) => { let lead = bare + 4; for (const w of words(root)) { layLetters(w, lead); lead += w.querySelectorAll('.p-letter').length + 1; } },
    });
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
    if (!pending) renderWho(null); // the row kept under the last reveal goes with the round
    save();
    // The scores after each big round; the quick ones go straight on.
    if (!ending && game.kind === 'round' && i < list.length - 1) {
      scoreboard('Scores so far');
      for (const p of active()) setView(p, waitView('Scores so far', `You're ${inWords(p.rank)} with ${Parts.figure(p.score)} points.`));
      await hold(6000);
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

// A detail shared by tied winners: "3 votes each", "320 points each in the census".
const each = (detail) => {
  const lead = /^[\d.,\u00a0\u2009\u202f]+\s+\S+/.exec(detail); // a figure may have thin spaces: 1 250 spirit
  return lead ? `${lead[0]} each${detail.slice(lead[0].length)}` : `${detail} each`;
};
// The steps of the finale: 2nd on the left, 1st in the middle, 3rd on the right,
// each with its elves standing on it and its place and names on the paper. The winner's
// own elf stands on the first step at about three times its size in the lobby, in Santa's
// hat (plan 3.6). The steps are low, so the big elf and its hat stay under the title.
function podium(list, place) {
  const at = (n) => list.filter((p) => place(p) === n);
  const step = (n, x, h) => {
    const who = at(n);
    if (!who.length) return '';
    const elves = who.slice(0, 2);
    return `<div class="fn-step" style="left:${x}px;--step-h:${h}px">
      <div class="fn-elves${n === 1 ? ' first' : ''}${elves.length > 1 ? ' two' : ''}">${elves.map((p, i) => `<p-elf player="${esc(p.pid)}"${i % 2 ? ' turned' : ''}${n === 1 ? ' santa' : ''}></p-elf>`).join('')}</div>
      <p-sheet class="fn-block"${n === 1 ? ' paper="straw"' : ''} seed="${700 + n}" tilt="0">
        <b class="fn-place">${ordinal(n)}</b>
        <span class="fn-who">${who.slice(0, 2).map((w) => `<span class="nw" data-fit="34">${esc(w.name)}</span>`).join('')}${who.length > 2 ? `<span class="nw">and ${who.length - 2} more</span>` : ''}</span>
      </p-sheet>
    </div>`;
  };
  return `<div class="fn-podium">${step(2, 0, 250)}${step(1, 310, 300)}${step(3, 620, 220)}</div>`;
}
// One award: a straw rosette, the title on a birch strip, and each winner on a straw
// name tag with their hat, as every name in the game hangs on a tag. Every winner is
// named: the tags wrap onto as many lines as they need.
function awardHtml(a, i) {
  const winners = a.winners;
  const detail = a.detail ? (winners.length > 1 ? each(a.detail) : a.detail) : '';
  return `<div class="fn-award" data-i="${i}">
    <p-shape class="fn-rosette" name="rosette" size="86" seed="${7300 + i * 11}"></p-shape>
    <p-sheet class="fn-what" paper="birch" seed="${7400 + i * 11}" tilt="-0.6"><span data-fit="34">${esc(a.title)}</span></p-sheet>
    <div class="fn-winners">${winners.map((w, k) => `<p-tag class="small" player="${esc(w.pid)}" paper="straw" seed="${7500 + i * 11 + k * 5}"><span class="name" data-fit="34">${esc(w.name)}</span></p-tag>`).join('')}</div>
    ${detail ? `<div class="fn-detail p-paint soft" data-fit="34">${esc(detail)}</div>` : ''}
  </div>`;
}

// The awards roll up beside the podium like the credits of a film, all of them, slowly
// and round and round. When they all fit, they stand still. The roll is cut twice (a
// copy of paper pieces would come without their paint): the second lies under the
// first, so the top comes back up as the bottom goes by, with no gap.
const ROLL_PX_S = 45; // how fast the credits roll, px a second
function rollAwards(root) {
  const box = root.querySelector('.fn-awards');
  const [roll, again] = box ? box.querySelectorAll('.fn-roll') : [];
  if (!roll || !again) return;
  // the second lies below the edge, out of sight, until the roll brings it up
  if (roll.offsetHeight <= box.clientHeight) { again.remove(); return; }
  const span = roll.offsetHeight;
  const move = [{ transform: 'translateY(0)' }, { transform: `translateY(${-span}px)` }];
  // A few seconds to read the first awards before they start to move.
  for (const r of [roll, again]) r.animate(move, { duration: (span / ROLL_PX_S) * 1000, iterations: Infinity, delay: 4000 });
}
// The winners' line in cut letters, as big as the width of the table allows.
const CROWN_FLOOR = 44;
function crownSize(text) {
  const size = Paper.num('--tv-title', 82);
  return Math.max(CROWN_FLOOR, Math.min(size, Math.floor(size * 1792 / Paper.textWidth(text, size, Paper.token('--font-cut'), 900))));
}
// Who won, for the top of the TV. Names that would not fit on one line even at the
// smallest size make way for a line without them: they stand on the first step anyway.
function winnersLine(leaders) {
  if (!leaders.length) return 'Nobody scored';
  const text = leaders.length === 1 ? `The real Santa is ${leaders[0].name}` : `The real Santas are ${andList(leaders.map((p) => p.name))}`;
  if (Paper.textWidth(text, CROWN_FLOOR, Paper.token('--font-cut'), 900) <= 1792) return text;
  return leaders.length === 1 ? 'The real Santa' : 'The real Santas share first place';
}
// The final board stays up until the host taps Back to lobby. It hangs with the top
// three lying face down, and turns over 3rd, 2nd and 1st with a drumroll each (ties
// share a place, so there can be fewer steps). Then the winners stand on the steps,
// beside the awards of the night, four at a time.
async function finale() {
  phase = 'final';
  const run = ++finaleRun;
  finaleDone = false;
  save();
  refreshHost();
  const all = onBoard().sort((a, b) => b.score - a.score);
  for (const p of all) p.rank = placeIn(all, p);
  const list = all.slice(0, BOARD_MAX); // everyone has a place; the board shows the top 16
  const top = list.length ? list[0].score : 0;
  const place = (p) => list.filter((q) => q.score > p.score).length + 1;
  const steps = top > 0 ? [...new Set(list.map(place).filter((n) => n <= 3))].sort((a, b) => b - a) : [];
  const leaders = top > 0 ? list.filter((p) => p.score === top) : [];
  const winners = winnersLine(leaders);
  const shown = awards; // every award of the night: they roll up like credits
  syncPaper(shown.flatMap((a) => a.winners));
  // A tag that lies face down has no place beside it yet: the place comes with the tag.
  const rows = list.map((p) => {
    const covered = top > 0 && place(p) <= 3;
    return { p, rank: placeOnly(p.rank), place: covered ? '' : placeOnly(p.rank), total: p.score, final: p.score, plus: 0, lead: false, covered };
  });
  // The awards wait under the board until the reveal is over (.later), so the tools
  // in tools/replay can tell when the finale has settled.
  const later = shown.length ? '<div class="awards later" id="awards"></div>' : '';
  showPaper(boardScene('finale fn', steps.length ? 'Final scores' : winners, 'After the last round', rows, { slip: false, titleId: 'final-title', extra: later }), { after: twoLines });
  for (const p of active()) setView(p, waitView('Final scores', 'Look at the TV.'));
  // At the last drumroll the title says who won, across the whole top of the board.
  const crown = () => {
    const title = $('#final-title');
    if (!title) return;
    const cornerEl = $('#scene .p-corner');
    if (cornerEl) cornerEl.style.visibility = 'hidden';
    title.style.fontSize = `${crownSize(winners)}px`;
    title.text = winners;
  };
  const reveal = (n) => {
    for (const p of list) {
      if (place(p) !== n) continue;
      const tag = document.querySelector(`#scene p-tag[data-pid="${CSS.escape(p.pid)}"]`);
      if (!tag) continue;
      tag.classList.remove('covered', 'line');
      if (p.score === top) tag.setAttribute('paper', 'straw');
      Motion.hop(tag);
      const rank = document.querySelector(`#scene .sb-rank[data-pid="${CSS.escape(p.pid)}"]`);
      if (rank) rank.textContent = placeOnly(p.rank);
    }
  };
  for (const n of steps) {
    Sound.play('drumroll');
    if (n === 1) setTimeout(() => { if (run === finaleRun) Sound.play('drumroll'); }, 950);
    await nap(n === 1 ? 2400 : 1600);
    if (run !== finaleRun) return;
    reveal(n);
    if (n === 1) { crown(); Sound.play('fanfare'); } else Sound.play('reveal');
    await nap(n === 1 ? 2500 : 1800);
    if (run !== finaleRun) return;
  }
  if (!steps.length) Sound.play('fanfare');
  // The winners on the steps, and the awards of the night beside them.
  if (shown.length) {
    const root = showPaper(`<div class="p-scene fn-night finale" style="--candle-x:28%;--candle-y:48%">
      <p-word class="p-title" seed="41" style="font-size:${crownSize(winners)}px">${esc(winners)}</p-word>
      ${top > 0 ? podium(list, place) : ''}
      <div class="fn-awards awards" id="awards">${[0, 1].map((k) => `<div class="fn-roll"${k ? ' aria-hidden="true"' : ''}>${shown.map((a, i) => awardHtml(a, i)).join('')}</div>`).join('')}</div>
    </div>`, { after: (r) => { twoLines(r); rollAwards(r); } });
    Sound.play('knock');
  }
  // Now the host can leave the board: the host's phone hears it with this view.
  finaleDone = true;
  // The winner's phone goes gold, and so does each phone that shares first place.
  for (const p of active()) setView(p, waitView('Hyvää joulua', `You came ${inWords(p.rank)} with ${Parts.figure(p.score)} points.`, p.score > 0 && /^=?1st\b/.test(p.rank) ? 'win' : 'plain'));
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
  players.set(pid, { pid, name: uniqueName(BOT_NAMES[n % BOT_NAMES.length], pid), color: pickColor(), score: 0, rank: '', online: true, leftAt: 0, bot: true, view: null, answers: Doll.random(), mission: null });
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
        next: !onBreak && hostNext(), // a screen waits for the host's Next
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
  // Every scene is laid out in its own fonts, so nothing is shown before they are in.
  await Promise.all([findJoinOrigin(), Promise.race([paperReady, new Promise((r) => setTimeout(r, 5000))])]);
  // Back to the final board: when the phones are back, or in 3 seconds without them.
  if (resumeFinal) setTimeout(finaleAgain, 3000);
  else if (resumeBreak) breakAgain(); // back to the break at once: the phones find it as they return
  else refreshLobby();
  connect();
})();
