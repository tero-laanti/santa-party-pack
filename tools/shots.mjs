#!/usr/bin/env node
// Shots: plays rounds of Santa's Party Pack in headless Chrome, with one test phone
// and NPCs, and saves a picture of every TV scene and every phone screen. It runs
// tools/fit-check.js on each of them, and it fails when the game writes an error to
// the console or doesn't come back to the lobby.
//
//   node tools/shots.mjs <package> [--rounds census,letters] [--players 8,16] [more options]
//   node tools/shots.mjs <package> --page styleguide.html
//   node tools/shots.mjs --help
//
// The pictures go to shots/<package>/p<players>/ (shots/ keeps itself out of git):
//   tv/            every TV scene, 1920x1080, numbered in the order they came. A scene
//                  whose pieces arrive one after another gets a second picture when
//                  the last one is in
//   phone-390/     every phone screen at 390x844, numbered the same way. A screen laid
//                  out just like an earlier one, with nothing new for fit-check, is
//                  that screen with other words: it is saved once
//   phone-360/     the same screens at 360x640, under the same numbers
//   sofa/          with --sofa: the TV scenes 720 px wide
//   *-marked/      copies with the fit-check findings drawn on them
//   sheets/        contact sheets of all of the above
//   index.html     every picture in order, with its findings (for people)
//   index.json     the same, with the errors and the facts of the run (for scripts)
//   fit.txt        what fit-check found, the most common first
//
// Chrome is always muted, and the relay listens on this computer only.
// No dependencies: Node 22 or newer and Google Chrome.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const HELP = `Shots: pictures of every TV scene and phone screen, with the checks that go with them.

  node tools/shots.mjs <package> [options]

  <package>            the folder the pictures go to: shots/<package>/
  --rounds a,b         the rounds to play, by id (see public/games.js). Without it, the default pack
  --players 8|12|16    how many play, the test phone included (default 8). "8,16" plays both at once
  --split N            plays the rounds in N rooms at once, each a short game of its own.
                       Much faster, but the rounds no longer follow each other in one
                       game: finish a package with one whole run, without --split
  --intro              with --rounds: also the lobby questions and the pack's opening
  --names long|short   long (default): names as long as the game allows, one of them the widest
                       there is. short: the test players' own names
  --seed N             the seed of the game's random numbers (default 1, and 0 leaves them random)
  --sofa               also save every TV scene 720 px wide, for the sofa check
  --fallback           adds ?fallback to every page, so the fonts are the shipped files
  --page FILE          no game: pictures of one page at the three sizes. FILE is a page of
                       public/ (styleguide.html), a file anywhere, or an address
  --strict             also fail on console warnings and on anything fit-check finds
  --no-marks           don't save the copies with the findings drawn on them
  --sound              turn the game's sound on (Chrome itself stays muted)
  --host-screens       also open the host's sheets and the mission card on the phone
  --phone 360|390      the size the phone lives at (default 390, and 360 with 16 players)
  --repo DIR           play another checkout
  --out DIR            put the pictures somewhere else than shots/
  --port N             the relay's port, 3961 to 3969 (default 3961). Never 3030
  --debug-port N       Chrome's port, 9961 to 9969 (default 9961)
  --timeout MIN        give up after this many minutes
  --self-test          check fit-check.js against a page of known mistakes, and the error
                       gate against pages that break on purpose

Exit code: 0 all well, 1 an error in a console or a page, or a game that did not
return to the lobby (with --strict also warnings and fit-check findings), 2 wrong use.`;

// ---------- options ----------
function readArgs(argv) {
  const o = { rounds: null, players: [8], intro: false, names: 'long', seed: 1, sofa: false, fallback: false, page: null, strict: false,
    marks: true, sound: false, hostScreens: false, phone: 0, repo: path.join(HERE, '..'), out: null, port: 3961, debugPort: 9961,
    timeout: 0, selfTest: false, pkg: null, child: false, split: 1, part: 0 };
  const need = (i, flag) => { if (i >= argv.length) fail(`${flag} needs a value`); return argv[i]; };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') { console.log(HELP); process.exit(0); }
    else if (a === '--rounds') o.rounds = need(++i, a).split(',').map((s) => s.trim()).filter(Boolean);
    else if (a === '--players') o.players = need(++i, a).split(',').map(Number);
    else if (a === '--intro') o.intro = true;
    else if (a === '--names') o.names = need(++i, a);
    else if (a === '--seed') o.seed = Number(need(++i, a));
    else if (a === '--sofa') o.sofa = true;
    else if (a === '--fallback') o.fallback = true;
    else if (a === '--page') o.page = need(++i, a);
    else if (a === '--strict') o.strict = true;
    else if (a === '--no-marks') o.marks = false;
    else if (a === '--sound') o.sound = true;
    else if (a === '--host-screens') o.hostScreens = true;
    else if (a === '--phone') o.phone = Number(need(++i, a));
    else if (a === '--repo') o.repo = path.resolve(need(++i, a));
    else if (a === '--out') o.out = path.resolve(need(++i, a));
    else if (a === '--port') o.port = Number(need(++i, a));
    else if (a === '--debug-port') o.debugPort = Number(need(++i, a));
    else if (a === '--timeout') o.timeout = Number(need(++i, a));
    else if (a === '--self-test') o.selfTest = true;
    else if (a === '--child') o.child = true;
    else if (a === '--split') o.split = Number(need(++i, a));
    else if (a === '--part') o.part = Number(need(++i, a));
    else if (a.startsWith('--')) fail(`unknown option ${a}`);
    else if (!o.pkg) o.pkg = a;
    else fail(`one package name, please: got "${o.pkg}" and "${a}"`);
  }
  if (o.selfTest) return o;
  if (!o.pkg) fail('which package? The pictures go to shots/<package>/');
  if (!/^[\w.-]+$/.test(o.pkg)) fail('the package name is a folder name: letters, numbers, dots and dashes');
  if (!o.players.length || o.players.some((n) => !Number.isInteger(n) || n < 2 || n > 16)) fail('--players is 8, 12 or 16 (2 to 16 work), or a list such as 8,16');
  if (!['long', 'short'].includes(o.names)) fail('--names is long or short');
  if (!Number.isInteger(o.split) || o.split < 1 || o.split > 9) fail('--split is a number of rooms, 2 to 9');
  if (![0, 360, 390].includes(o.phone)) fail('--phone is 360 or 390');
  if (!Number.isInteger(o.seed) || o.seed < 0) fail('--seed is a whole number');
  for (const p of [o.port, o.debugPort]) if (!Number.isInteger(p) || p === 3030 || p < 1024) fail('ports: the relay on 3961 to 3969 and Chrome on 9961 to 9969, and never 3030');
  return o;
}
function fail(message) {
  console.error(`shots: ${message}\n      node tools/shots.mjs --help shows the options`);
  process.exit(2);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 28) || 'x';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Sixteen names that are longer than the game allows, so each is cut to the longest
// it does allow (16 letters today). One is the widest a name can be.
const LONG_NAMES = ['Wilhelmiina Mäkinen-Wahlroos', 'Maximilian Wolfeschlegel', 'Anna-Kaisa Mustonen-Mäkelä', 'WWWWWWWWWWWWWWWWWWWW',
  'Kristiina Ömmöläinen', 'Bartholomew Applewhite', 'Marja-Leena Väänänen', 'Christopher Wamberg-Holm', 'Guðmundur Þórhallsson',
  'Evangeline Montgomery', 'Aleksanteri Jääskeläinen', 'Maija-Liisa Mömmönen', 'Josefiina Åkerblom-Öst', 'Hieronymus Quackenbush',
  'Ylermi Yrjönpoika Äijälä', 'Tuomas-Petteri Granqvist'];

// ============================== KNOWN CONSOLE LINES ==============================
// The one list of console lines that are let through. They show on every run on this
// computer and are not the game's doing. Each one is counted and the count is
// printed, so nothing hides here in silence.
const KNOWN_CONSOLE = [
  { match: /\/\.slopfest\/me\b/, why: 'The phone asks Slopfest who is holding it. The relay on this computer has no such address, so the browser logs a 404.' },
  { match: /\/favicon\.ico\b/, why: 'No page of the game names an icon, so Chrome asks the relay for favicon.ico, and there is none.' },
];
// ==================================================================================

// mulberry32 in place of Math.random, before any script of the page runs.
const seeded = (seed) => `(() => { let s = ${seed} >>> 0; window.__rnd = 0; Math.random = () => { window.__rnd++; s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();`;

// ====================================================================================
// What runs inside the pages. These functions are sent to Chrome as text.
// ====================================================================================

// Both pages: what is on screen as one number, waiting for a scene to settle, the fit check.
function inPage() {
  if (window.__shots) return 'ok';
  const S = window.__shots = { last: null, at: performance.now() };
  S.hash = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 + s.charCodeAt(i)) | 0; return h; };
  // A clock that counts seconds is the same screen every second.
  S.peek = (html) => {
    const h = S.hash(String(html).replace(/\b\d+ s\b/g, '# s'));
    const now = performance.now();
    if (h !== S.last) { S.last = h; S.at = now; }
    return { h, quiet: Math.round(now - S.at) };
  };
  S.frames = () => Promise.race([
    new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r('ok')))),
    new Promise((r) => setTimeout(() => r('late'), 250)),
  ]);
  // Lets the fonts arrive and the short animations of a scene finish. A page can add
  // its own wait: window.shotsReady, a function that returns a promise.
  S.settle = (ms = 1600) => Promise.race([
    Promise.all([
      document.fonts ? document.fonts.ready : null,
      typeof window.shotsReady === 'function' ? Promise.resolve().then(() => window.shotsReady()).catch(() => {}) : null,
      ...document.getAnimations().filter((a) => {
        if (!a.effect || a.playState !== 'running') return false;
        const t = a.effect.getComputedTiming();
        return t.iterations !== Infinity && t.endTime - (Number(a.currentTime) || 0) <= ms;
      }).map((a) => a.finished.catch(() => {})),
    ]),
    new Promise((r) => setTimeout(r, ms)),
  ]).then(() => S.frames());
  // The pieces that are still on their way: animations that have not finished, however
  // long they wait before they start. A reveal that brings its lines in one after
  // another has some until the last line is in. An animation of more than six seconds
  // is a clock or a bar and not a piece arriving, and one that never ends is decoration.
  S.coming = () => {
    try {
      return document.getAnimations().filter((a) => {
        if (!a.effect || (a.playState !== 'running' && !a.pending)) return false;
        const t = a.effect.getComputedTiming();
        if (t.iterations === Infinity || !(t.activeDuration <= 6000)) return false;
        const left = t.endTime - (Number(a.currentTime) || 0);
        return left > 0 && left <= 30000;
      });
    } catch { return []; }
  };
  S.fit = (device, opts) => {
    try { return window.FitCheck ? window.FitCheck.run({ device, ...(opts || {}) }) : null; } catch (err) { return { error: String(err && err.message), findings: [] }; }
  };
  S.words = (el) => String(el ? el.innerText : '').replace(/\s+/g, ' ').trim();
  return 'ok';
}

// The TV page.
function inTv() {
  const S = window.__shots;
  const $ = (sel) => document.querySelector(sel);
  const has = { pending: typeof pending !== 'undefined', live: typeof liveRoutes !== 'undefined', naps: typeof naps !== 'undefined' };
  S.tv = () => {
    const st = Practice.state();
    const scene = $('#scene'); const banner = $('#banner');
    const html = scene ? scene.innerHTML + (banner && !banner.hidden ? banner.innerHTML : '') : document.body.innerHTML;
    return {
      ...S.peek(html), phase: st.phase, round: st.round, done: st.done, paused: st.paused, bots: st.bots, people: st.people,
      ask: has.pending && pending ? pending.id : null, // eslint-disable-line no-undef
      live: has.live ? liveRoutes.size : 0, // eslint-disable-line no-undef
      naps: has.naps ? naps.size : -1, // eslint-disable-line no-undef
      board: !!(scene && scene.querySelector('.board')), rnd: window.__rnd || 0, left: S.left(),
    };
  };
  // Of the pieces that were on their way when the scene got its picture: how many still are.
  // A scoreboard that is still beating (data-beat: the stickers, the count, the slide) counts as one.
  S.left = () => (S.arriving || []).filter((a) => a.playState === 'running' || a.pending).length + ($('#scene > [data-beat]') ? 1 : 0);
  // again: the second picture of a scene, taken when its last piece is in.
  S.look = (again) => {
    const scene = $('#scene'); const banner = $('#banner');
    const text = (S.words(scene || document.body) + (banner && !banner.hidden ? ` [banner] ${S.words(banner)}` : '')).slice(0, 300);
    if (!again) S.arriving = S.coming();
    return { text, fit: S.fit('tv'), h: S.tv().h, left: S.left() };
  };
  // The driver says so when a scene has its picture. whole: every piece was in.
  // moving: it was taken while the scene moved. The NPCs wait for this, see inTvHold.
  S.shot = (h, whole, moving) => { S.pic = { h, whole: !!whole, moving: !!moving, at: performance.now() }; return 'ok'; };
  // The driver asks, the game moves on, and only then does the driver's next call
  // arrive: a skip sent on old news would end the wait of a scene that has no
  // picture yet. (When a question closes, the game waits 700 ms and then shows the
  // answer. A skip decided in that gap used to land on the answer now and then.)
  // So the last look and the skip are one step, here in the page.
  //   still: the scene on the TV must be the one in the last picture (shot), and
  //          must have stood still for 700 ms.
  //   not still, for a scene that keeps moving: every wait that is on must have been
  //          on already when S.mark() was called, before its picture.
  //   hold:  not while a piece of the scene is still on its way.
  S.mark = () => { S.marked = new Set(has.naps ? naps : []); return S.marked.size; }; // eslint-disable-line no-undef
  S.skip = (shot, still, hold) => {
    const now = S.tv();
    if (now.ask || now.live !== 0 || !(now.naps > 0)) return 'nothing';
    if (still ? (now.h !== shot || now.quiet < 700) : [...naps].some((nap) => !S.marked || !S.marked.has(nap))) return 'changed'; // eslint-disable-line no-undef
    if (hold && now.left > 0) return 'arriving';
    Practice.skip();
    return 'skipped';
  };
  // Closes a question that has been open too long, if it is still the one on.
  S.close = (id) => {
    if (!has.pending || !pending || pending.id !== id) return 'gone'; // eslint-disable-line no-undef
    Practice.skip();
    return 'closed';
  };
  return has;
}

// The TV page: the NPCs wait until the test phone has answered, so its answer is
// always the first one in, whatever the pictures of its screen took. They also wait
// until the scene on the TV has its picture. Their answers close the question, and
// the scene that was up while it was open would be gone before its picture: with a
// question that goes to NPCs only, that took a quarter of a second.
//   holdMs:  the longest an answer waits
//   quickMs: how long an NPC still thinks when it is let go
//   liveMs:  the longest the NPCs of a live view wait. A live view runs on the clock.
function inTvHold(holdMs, quickMs, liveMs) {
  if (typeof botAnswer !== 'function' || typeof pending === 'undefined') return false; // eslint-disable-line no-undef
  const S = window.__shots;
  const answer = botAnswer; // eslint-disable-line no-undef
  const timer = window.setTimeout;
  const held = [];
  const waiting = (job) => job.expect.some((q) => !q.bot && q.online && !job.answers.has(q.pid));
  // Has the scene that is on the TV now got its picture, with every piece in? For a
  // scene that never stands still: has one been taken since this NPC began to wait?
  let scene; // what is on the TV now, read once a turn
  const shown = (since) => {
    if (!S || !S.tv) return true;
    const pic = S.pic;
    if (!pic || !pic.whole) return false;
    if (pic.moving && pic.at > since) return true;
    if (scene === undefined) scene = S.tv().h;
    return pic.h === scene;
  };
  // An NPC thinks for one to five seconds before it answers. Here it has waited
  // already, so its answer goes in at once, and in the order asked.
  let passing = false;
  const quick = (fn) => {
    window.setTimeout = (f, ms, ...rest) => timer(f, Math.min(Number(ms) || 0, quickMs), ...rest);
    passing = true;
    try { fn(); } finally { passing = false; window.setTimeout = timer; }
  };
  botAnswer = (job, p, view) => { held.push({ job, p, view, at: performance.now() }); }; // eslint-disable-line no-undef, no-global-assign
  // A live view (the grab of Merge Conflict) starts its NPCs itself, and each of them
  // acts at a moment of its own. They wait for the picture too and then act together,
  // so the scene is the same one in every run. What they will do is worked out when
  // the game asks, so the random numbers are drawn in the game's own order.
  const live = typeof botLive === 'function' ? botLive : null; // eslint-disable-line no-undef
  const heldLive = [];
  if (live) {
    botLive = (id, p, view, kind) => { // eslint-disable-line no-undef, no-global-assign
      if (passing) live(id, p, view, kind);
      else heldLive.push({ id, p, view, events: kind.live(view, p) || [], at: performance.now() });
    };
  }
  setInterval(() => {
    scene = undefined;
    for (let i = 0; i < held.length;) {
      const h = held[i];
      if (h.job.done) { held.splice(i, 1); continue; }
      if ((waiting(h.job) || !shown(h.at)) && performance.now() - h.at < holdMs) { i++; continue; }
      held.splice(i, 1);
      quick(() => answer(h.job, h.p, h.view));
    }
    for (let i = 0; i < heldLive.length;) {
      const h = heldLive[i];
      if (!shown(h.at) && performance.now() - h.at < liveMs) { i++; continue; }
      heldLive.splice(i, 1);
      quick(() => live(h.id, h.p, h.view, { live: () => h.events }));
    }
  }, 40);
  return true;
}

// The phone page: its screen as numbers, and the hand that taps it.
function inPhone() {
  const S = window.__shots;
  const $ = (sel) => document.querySelector(sel);
  const M = S.hand = { busy: false, done: new WeakSet(), groups: new WeakSet(), idle: new WeakMap(), last: '', id: null, at: performance.now(), typed: 0, digit: 0 };
  S.phone = () => {
    const main = $('#main');
    const fields = [...document.querySelectorAll('input, textarea')].map((i) => String(i.value || '').length).join(',');
    return {
      ...S.peek(`${document.body.innerHTML}|${fields}|${main ? main.scrollTop : 0}`), busy: M.busy,
      id: typeof shownId !== 'undefined' ? shownId : null, kind: typeof shownKind !== 'undefined' ? shownKind : null, // eslint-disable-line no-undef
      rnd: window.__rnd || 0,
    };
  };
  // The layout as one number: every box that is not just a run of text, with its
  // classes and its place. Two screens with the same number look the same but for
  // words of the same shape, so only one of them needs a picture.
  S.geo = () => {
    const moving = new Set();
    for (const a of document.getAnimations()) if (a.effect && a.effect.target && a.effect.getComputedTiming().iterations === Infinity) moving.add(a.effect.target);
    const parts = [`${innerWidth}x${innerHeight}`];
    const walk = (el) => {
      if (moving.has(el) || el.id === 'fit-check-marks') return;
      const cs = getComputedStyle(el);
      if (cs.display === 'none') return;
      if (cs.display !== 'inline') {
        const r = el.getBoundingClientRect();
        if (r.width >= 1 && r.height >= 1 && r.bottom > 0 && r.top < innerHeight) {
          parts.push(`${el.tagName}.${typeof el.className === 'string' ? el.className : ''}|${Math.round(r.left / 2)},${Math.round(r.top / 2)},${Math.round(r.width / 2)},${Math.round(r.height / 2)}${cs.visibility === 'visible' ? '' : 'h'}${'value' in el && el.value ? `v${String(el.value).length}` : ''}`);
        }
      }
      for (const c of el.children) walk(c);
    };
    walk(document.body);
    return S.hash(parts.join(';'));
  };
  S.look = () => {
    const part = (sel, label) => { const el = $(sel); return el && !el.hidden ? `${label}${S.words(el)}` : ''; };
    const text = $('#main')
      ? [part('#veil', '[veil] '), part('#secret', '[secret] '), part('#sheet', '[sheet] '), S.words($('#main')), part('#bar', '[bar] '), part('#hostbar', '[host bar] ')].filter(Boolean).join(' | ')
      : S.words(document.body);
    return { text: text.slice(0, 300), geo: S.geo(), fit: S.fit('phone'), h: S.phone().h };
  };

  // ---- the hand ----
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const visible = (b) => { const r = b.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight + 600; };
  const ptr = (el, type, x, y) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: x, clientY: y, buttons: /up|cancel/.test(type) ? 0 : 1 }));
  const center = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  const tap = (el) => { const [x, y] = center(el); ptr(el, 'pointerdown', x, y); ptr(el, 'pointerup', x, y); el.click(); };
  const setValue = (field, v) => {
    const proto = field.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(field, v);
    field.dispatchEvent(new Event('input', { bubbles: true }));
  };
  const SHORT_WORDS = ['Glögi', 'Salmiakki', 'Joulupukki', 'Piparkakku', 'Sauna'];
  const SHORT_LINES = ['Glögi for the whole team', 'Socks, again', 'A rubber duck that reviews my code', 'More sauna, fewer meetings', 'A reindeer with a pilot licence'];
  const LONG_WORD = 'Joulukuusenkoristelumaailmanmestaruuskilpailut';
  const LONG_LINE = 'Wholeheartedly overcommitted to gingerbread architecture, Wilhelmiina mismanaged the marshmallow warehouse migration. ';
  // Every other answer is as long as the field allows, so the TV has to fit the longest one too.
  const words = (field) => {
    if (field.type === 'number' || field.inputMode === 'numeric') return '42';
    const max = Number(field.getAttribute('maxlength')) || 80;
    const one = field.tagName === 'INPUT';
    const long = M.typed++ % 2 === 0;
    return (long ? (one ? LONG_WORD : LONG_LINE.repeat(4)) : pick(one ? SHORT_WORDS : SHORT_LINES)).slice(0, max).trim();
  };
  async function pad(p) {
    M.busy = true;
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
      } else { ptr(p, 'pointerdown', x, y); await wait(1500); ptr(p, 'pointerup', x, y); }
    } finally { M.busy = false; M.last = 'tap'; }
  }
  async function hold(el) {
    M.busy = true;
    try { const [x, y] = center(el); ptr(el, 'pointerdown', x, y); await wait(2500); ptr(el, 'pointerup', x, y); } finally { M.busy = false; }
  }
  async function draw(c) {
    M.busy = true;
    try {
      const r = c.getBoundingClientRect();
      for (let s = 0; s < 6; s++) {
        let x = r.left + r.width * (0.2 + Math.random() * 0.6); let y = r.top + r.height * (0.2 + Math.random() * 0.6);
        ptr(c, 'pointerdown', x, y);
        for (let i = 0; i < 14; i++) { x += (Math.random() - 0.5) * r.width * 0.14; y += (Math.random() - 0.5) * r.height * 0.14; ptr(c, 'pointermove', x, y); await wait(16); }
        ptr(c, 'pointerup', x, y);
        await wait(120);
      }
    } finally { M.busy = false; M.last = 'tap'; }
  }
  const NEVER = /^(reset|undo|clear|erase|change my|cancel|close|start over|back\b|leave|end game|skip)/i;
  const SENDS = /^(send|done|lock|commit|next|got it|carry on|ok\b|ready|no bet)/i;
  // One move on the screen that is up: fills what is empty, taps once in every group
  // of buttons, and after each tap tries the button that sends. Returns what it did,
  // or null when there is nothing to do. view is the id of the view the driver saw
  // last: when another one has arrived since, the hand waits, so that the new view
  // gets its picture before anything on it is tapped.
  S.step = (view) => {
    if (M.busy) return 'busy';
    if (view !== undefined && typeof shownId !== 'undefined' && shownId !== view) return 'changed'; // eslint-disable-line no-undef
    const veil = $('#veil');
    if (veil && !veil.hidden) return null;
    const main = $('#main') || document.body;
    const id = typeof shownId !== 'undefined' ? shownId : main.firstElementChild; // eslint-disable-line no-undef
    if (id !== M.id) { M.id = id; M.last = ''; M.digit = 0; }
    const p = main.querySelector('.pad');
    if (p && !p.classList.contains('out') && !M.done.has(p)) { M.done.add(p); pad(p); return 'pad'; }
    const h = [...main.querySelectorAll('.hold')].find((x) => !M.done.has(x) && visible(x));
    if (h) { M.done.add(h); hold(h); return 'hold'; }
    const easel = [...main.querySelectorAll('canvas')].find((c) => !M.done.has(c) && c.getBoundingClientRect().width > 50 && (c.classList.contains('easel') || getComputedStyle(c).touchAction === 'none'));
    if (easel) { M.done.add(easel); draw(easel); return 'draw'; }
    const field = [...main.querySelectorAll('input, textarea')].find((i) => !['hidden', 'range', 'checkbox', 'radio'].includes(i.type) && !i.disabled && !i.value && visible(i));
    if (field) { setValue(field, words(field)); M.last = 'type'; M.at = performance.now(); return 'type'; }
    const buttons = [...main.querySelectorAll('button')].filter((b) => !b.disabled && visible(b) && !/\btab\b|-tab\b/.test(b.className));
    if (!buttons.length) return null;
    const label = (b) => b.textContent.trim();
    const send = buttons.find((b) => b.classList.contains('send') || SENDS.test(label(b)));
    const rest = buttons.filter((b) => b !== send && !NEVER.test(label(b)));
    const fresh = rest.filter((b) => !M.groups.has(b.parentElement));
    const act = (b, what) => { M.last = what; M.at = performance.now(); tap(b); return `${what}: ${label(b).slice(0, 30)}`; };
    // A keypad: type 1, 9, 8, 7 and try to send after each, so a small number and a year both get an answer.
    const group = (b) => rest.filter((x) => x.parentElement === b.parentElement);
    const tapIn = (b) => {
      const g = group(b);
      const keys = g.filter((x) => /^\d$/.test(label(x)));
      if (keys.length >= 8) { const want = '1987'[M.digit++ % 4]; return act(keys.find((x) => label(x) === want) || pick(keys), 'tap'); }
      return act(pick(g), 'tap');
    };
    if (send && (M.last === 'tap' || M.last === 'type' || !rest.length)) return act(send, 'send');
    if (fresh.length) { M.groups.add(fresh[0].parentElement); return tapIn(fresh[0]); }
    if (send) {
      // Sent, and the screen is still here: something else was wanted first.
      if (M.last === 'send' && rest.length) return tapIn(pick(rest));
      return act(send, 'send');
    }
    // Nothing sends here and every group has had its tap. After a while, tap again, twice at most.
    const root = main.firstElementChild || main;
    const n = M.idle.get(root) || 0;
    if (rest.length && n < 2 && performance.now() - M.at > 3000) { M.idle.set(root, n + 1); return act(pick(rest), 'tap'); }
    return null;
  };
  return 'ok';
}

// ====================================================================================
// Chrome and the relay
// ====================================================================================
// Whatever ends this script, Chrome and the relay end with it.
const running = new Set();
process.on('exit', () => { for (const stop of running) stop(); });
for (const [sig, code] of [['SIGINT', 130], ['SIGTERM', 143], ['SIGALRM', 142], ['SIGHUP', 129]]) process.on(sig, () => { for (const stop of running) stop(); process.exit(code); });

function startBrowser({ debugPort, relayPort, repo, env = {}, onError, onWarning, onNote }) {
  const kids = [];
  let relay = null;
  let closing = false;
  if (relayPort) {
    relay = spawn(process.execPath, ['-r', path.join(HERE, 'replay', 'bind-loopback.cjs'), path.join(repo, 'server', 'server.js')],
      { env: { ...process.env, ...env, PORT: String(relayPort) }, stdio: ['ignore', 'ignore', 'pipe'] });
    relay.stderr.on('data', (d) => onError({ page: 'relay', kind: 'stderr', text: String(d).trim().slice(0, 500) }));
    relay.on('exit', (code) => { if (!closing) onError({ page: 'relay', kind: 'exit', text: `the relay stopped by itself (code ${code}). Is port ${relayPort} taken?` }); });
    kids.push(relay);
  }
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'shots-chrome-'));
  const chrome = spawn(CHROME, ['--headless', `--remote-debugging-port=${debugPort}`, `--user-data-dir=${profile}`, '--mute-audio', '--no-first-run',
    '--no-default-browser-check', '--hide-scrollbars', '--disable-background-timer-throttling', '--disable-renderer-backgrounding',
    '--disable-backgrounding-occluded-windows', '--window-size=1920,1080', 'about:blank'], { stdio: 'ignore' });
  kids.push(chrome);
  const gone = Promise.all(kids.map((k) => new Promise((r) => { if (k.exitCode !== null || k.signalCode) r(); else k.on('exit', r); })));
  const stop = () => {
    if (!closing) {
      closing = true;
      for (const k of kids) { try { k.kill(k === chrome ? 'SIGKILL' : undefined); } catch { /* gone already */ } }
      try { fs.rmSync(profile, { recursive: true, force: true }); } catch { /* Chrome may still hold it */ }
      gone.then(() => { running.delete(stop); try { fs.rmSync(profile, { recursive: true, force: true }); } catch { /* it stays in the temp folder */ } });
    }
    return gone;
  };
  running.add(stop);

  let ws = null; let seq = 0;
  const calls = new Map();
  const pages = new Map(); // sessionId -> page
  const cdp = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    const id = ++seq;
    calls.set(id, { resolve, reject, method });
    ws.send(JSON.stringify({ id, method, params, sessionId }));
  });
  const text = (args) => args.map((a) => (a.value !== undefined ? (typeof a.value === 'string' ? a.value : JSON.stringify(a.value)) : a.description || a.unserializableValue || a.type)).join(' ').slice(0, 600);
  function onEvent(m) {
    const page = pages.get(m.sessionId);
    if (!page || closing) return;
    const p = m.params;
    if (m.method === 'Runtime.exceptionThrown') onError({ page: page.name, kind: 'page error', text: (p.exceptionDetails.exception && p.exceptionDetails.exception.description) || p.exceptionDetails.text });
    else if (m.method === 'Runtime.consoleAPICalled') {
      if (p.type === 'error' || p.type === 'assert') onError({ page: page.name, kind: 'console.error', text: text(p.args) });
      else if (p.type === 'warning') onWarning({ page: page.name, kind: 'console.warn', text: text(p.args) });
    } else if (m.method === 'Log.entryAdded') {
      // What the browser itself writes to the console: a file that did not load, a blocked request.
      const e = p.entry;
      const line = { page: page.name, kind: `console (${e.source})`, text: `${e.text} ${e.url || ''}`.trim().slice(0, 600) };
      if (e.level === 'error') onError(line);
      else if (e.level === 'warning') onWarning(line);
    } else if (m.method === 'Page.javascriptDialogOpening') {
      // A confirm() would stop the page for good: say yes, and write down what it asked.
      onNote({ page: page.name, kind: p.type, text: p.message });
      cdp('Page.handleJavaScriptDialog', { accept: true }, m.sessionId).catch(() => {});
    }
  }
  async function connect() {
    let ver = null;
    for (let i = 0; i < 100 && !ver; i++) { try { ver = await (await fetch(`http://127.0.0.1:${debugPort}/json/version`)).json(); } catch { await sleep(150); } }
    if (!ver) throw new Error(`Chrome did not start on port ${debugPort}`);
    ws = new WebSocket(ver.webSocketDebuggerUrl);
    await new Promise((r, j) => { ws.onopen = r; ws.onerror = () => j(new Error('no connection to Chrome')); });
    ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.id && calls.has(m.id)) { const c = calls.get(m.id); calls.delete(m.id); if (m.error) c.reject(new Error(`${c.method}: ${m.error.message}`)); else c.resolve(m.result); return; }
      onEvent(m);
    };
    if (relayPort) {
      let up = false;
      for (let i = 0; i < 60 && !up; i++) { try { up = (await fetch(`http://127.0.0.1:${relayPort}/lan.json`)).ok; } catch { await sleep(100); } }
      if (!up) throw new Error(`the relay did not answer on port ${relayPort}`);
    }
  }
  async function open(url, { name, width, height, mobile = false, scale = 1, before = [] }) {
    const { targetId } = await cdp('Target.createTarget', { url: 'about:blank', newWindow: true });
    const { sessionId } = await cdp('Target.attachToTarget', { targetId, flatten: true });
    const page = { name, sessionId, targetId, mobile, scale };
    pages.set(sessionId, page);
    page.cdp = (method, params = {}) => cdp(method, params, sessionId);
    page.ev = async (expression, awaitPromise = false) => {
      const r = await cdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise }, sessionId);
      if (r.exceptionDetails) throw new Error(`${name}: ${r.exceptionDetails.text} ${r.exceptionDetails.exception ? r.exceptionDetails.exception.description : ''}`);
      return r.result.value;
    };
    page.until = async (expression, ms = 20000) => {
      const end = Date.now() + ms;
      while (Date.now() < end) { try { if (await page.ev(expression)) return true; } catch { /* the page is still loading */ } await sleep(100); }
      throw new Error(`${name}: waited ${ms / 1000} s for ${expression}`);
    };
    page.size = (w, h) => cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: scale, mobile }, sessionId);
    page.go = async (to) => { await cdp('Page.navigate', { url: to }, sessionId); await page.until("document.readyState === 'complete'"); };
    page.jpeg = async (file, { quality = 82, clip = null } = {}) => {
      const r = await cdp('Page.captureScreenshot', { format: 'jpeg', quality, ...(clip ? { clip } : {}) }, sessionId);
      if (file) fs.writeFileSync(file, Buffer.from(r.data, 'base64'));
    };
    page.close = () => cdp('Target.closeTarget', { targetId }).catch(() => {});
    for (const domain of ['Page', 'Runtime', 'Log']) await cdp(`${domain}.enable`, {}, sessionId);
    await cdp('Emulation.setFocusEmulationEnabled', { enabled: true }, sessionId);
    await page.size(width, height);
    if (mobile) await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }, sessionId);
    for (const source of before) await cdp('Page.addScriptToEvaluateOnNewDocument', { source }, sessionId);
    if (url) await page.go(url);
    return page;
  }
  return { connect, open, stop, cdp };
}

// ====================================================================================
// Pictures, sheets and the index
// ====================================================================================
const SIZES = { 390: { w: 390, h: 844, name: '390x844', dir: 'phone-390' }, 360: { w: 360, h: 640, name: '360x640', dir: 'phone-360' } };
const withQuery = (url, key) => (key ? url + (url.includes('?') ? '&' : '?') + key : url);

// One picture of a page as it is, and a second with the findings drawn on it.
async function picture(page, out, dir, name, fit, marks) {
  fs.mkdirSync(path.join(out, dir), { recursive: true });
  await page.jpeg(path.join(out, dir, name));
  const got = { file: `${dir}/${name}` };
  if (fit) {
    got.fit = { checked: fit.checked, findings: fit.findings || [], ...(fit.error ? { error: fit.error } : {}) };
    if (marks && got.fit.findings.some((f) => f.box)) {
      try {
        await page.ev('FitCheck.mark(); "ok"');
        fs.mkdirSync(path.join(out, `${dir}-marked`), { recursive: true });
        await page.jpeg(path.join(out, `${dir}-marked`, name), { quality: 70 });
        got.marked = `${dir}-marked/${name}`;
      } finally { await page.ev('FitCheck.unmark(); "ok"').catch(() => {}); }
    }
  }
  return got;
}

const fitsOf = (e) => (e.device === 'tv' || e.device === 'page-tv' ? [['TV', e.fit, e]]
  : Object.entries(e.sizes || {}).map(([size, s]) => [`phone ${size}`, s.fit, s]));
const findingsOf = (e) => fitsOf(e).flatMap(([, fit]) => (fit ? fit.findings : []));

// What fit-check found over a whole run: one line for each rule in each place.
function fitSummary(entries) {
  const groups = new Map();
  for (const e of entries) {
    for (const [device, fit, pic] of fitsOf(e)) {
      for (const f of (fit && fit.findings) || []) {
        const where = f.where.replace(/\d+/g, '0');
        const key = `${device}|${f.rule}|${where}`;
        let g = groups.get(key);
        if (!g) { g = { device, rule: f.rule, where, n: 0, scenes: new Set(), rounds: new Set(), sizes: new Set(), by: 0, text: f.text, file: pic.marked || pic.file }; groups.set(key, g); }
        g.n++; g.scenes.add(e.n); g.rounds.add(e.round);
        if (f.size) g.sizes.add(f.size);
        if (f.by > g.by) { g.by = f.by; g.text = f.text; g.file = pic.marked || pic.file; }
      }
    }
  }
  const order = ['error', 'off', 'cut', 'over', 'ellipsis', 'clamp', 'scroll', 'small'];
  return [...groups.values()].sort((a, b) => a.device.localeCompare(b.device) || order.indexOf(a.rule) - order.indexOf(b.rule) || b.scenes.size - a.scenes.size)
    .map((g) => ({ ...g, scenes: g.scenes.size, rounds: [...g.rounds], sizes: [...g.sizes].sort((a, b) => a - b) }));
}
function fitText(summary, entries) {
  const lines = [];
  const scenes = (device) => entries.filter((e) => fitsOf(e).some(([d, fit]) => d === device && fit && fit.findings.length)).length;
  for (const device of [...new Set(summary.map((g) => g.device))]) {
    const mine = summary.filter((g) => g.device === device);
    const byRule = {};
    for (const g of mine) byRule[g.rule] = (byRule[g.rule] || 0) + g.n;
    lines.push(`== ${device}: ${mine.reduce((a, g) => a + g.n, 0)} findings in ${scenes(device)} pictures (${Object.entries(byRule).map(([r, n]) => `${r} ${n}`).join(', ')})`);
    for (const g of mine) {
      const detail = g.rule === 'small' ? `${g.sizes.slice(0, 4).join('/')} px` : `by up to ${Math.round(g.by)} px`;
      lines.push(`${g.rule.padEnd(8)} ${String(g.scenes).padStart(3)} pictures  ${detail.padEnd(18)} ${g.where}  "${g.text.slice(0, 44)}"  [${g.rounds.slice(0, 3).join(', ')}${g.rounds.length > 3 ? ', …' : ''}]  ${g.file}`);
    }
    lines.push('');
  }
  return lines.join('\n');
}

// Contact sheets: every picture of a run, small, in the order it was taken.
async function makeSheets(browser, out, entries, title) {
  const sheets = [];
  const dir = path.join(out, 'sheets');
  fs.mkdirSync(dir, { recursive: true });
  const page = await browser.open(null, { name: 'sheets', width: 1920, height: 1080 });
  const css = `body{margin:0;background:#161616;color:#eee;font:17px/1.25 -apple-system,Helvetica,Arial,sans-serif}
    h1{font-size:22px;margin:0;padding:10px 12px;font-weight:600}
    .grid{display:grid;gap:10px;padding:0 10px 10px}
    figure{margin:0;background:#262626;min-width:0}
    .pics{display:flex;gap:6px;align-items:flex-start;background:#000}
    img{display:block}
    figcaption{padding:4px 8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    b{color:#ffd60a;font-weight:600}`;
  const cap = (e) => { const n = findingsOf(e).length; return `${String(e.n).padStart(4, '0')} ${esc(e.round)}${n ? ` <b>${n} to fix</b>` : ''} ${esc(e.text.slice(0, 90))}`; };
  const render = async (name, heading, cols, cells) => {
    const html = `<!doctype html><meta charset="utf-8"><style>${css}</style><h1>${esc(heading)}</h1><div class="grid" style="grid-template-columns:repeat(${cols},1fr)">${cells.join('')}</div>`;
    const tmp = path.join(out, '.sheet.html');
    fs.writeFileSync(tmp, html);
    await page.size(1920, 1080);
    await page.go(pathToFileURL(tmp).href);
    await page.ev('Promise.all([...document.images].map((i) => i.decode().catch(() => {}))).then(() => "ok")', true);
    const height = Math.min(16000, Math.ceil(await page.ev('document.documentElement.scrollHeight')));
    await page.size(1920, height);
    await page.ev('new Promise((r) => requestAnimationFrame(() => r("ok")))', true).catch(() => {});
    await page.jpeg(path.join(dir, name), { quality: 80 });
    fs.rmSync(tmp, { force: true });
    sheets.push(`sheets/${name}`);
  };
  const tv = entries.filter((e) => e.device === 'tv');
  for (let i = 0; i < tv.length; i += 12) {
    const part = tv.slice(i, i + 12);
    await render(`tv-${String(i / 12 + 1).padStart(2, '0')}.jpg`, `${title}: TV scenes ${part[0].n} to ${part[part.length - 1].n}`, 3,
      part.map((e) => `<figure><img style="width:100%" src="${esc(e.file)}"><figcaption>${cap(e)}</figcaption></figure>`));
  }
  const phone = entries.filter((e) => e.device === 'phone');
  for (let i = 0; i < phone.length; i += 15) {
    const part = phone.slice(i, i + 15);
    await render(`phone-${String(i / 15 + 1).padStart(2, '0')}.jpg`, `${title}: phone screens ${part[0].n} to ${part[part.length - 1].n}, 360x640 beside 390x844`, 5,
      part.map((e) => `<figure><div class="pics">${['360x640', '390x844'].map((k) => (e.sizes[k] ? `<img style="width:${k === '360x640' ? 168 : 182}px" src="${esc(e.sizes[k].file)}">` : '')).join('')}</div><figcaption>${cap(e)}</figcaption></figure>`));
  }
  const pages = entries.filter((e) => e.device.startsWith('page-'));
  for (const kind of [...new Set(pages.map((e) => e.device))]) {
    const mine = pages.filter((e) => e.device === kind);
    const per = kind === 'page-tv' ? 12 : 16;
    for (let i = 0; i < mine.length; i += per) {
      const part = mine.slice(i, i + per);
      await render(`${kind}-${String(i / per + 1).padStart(2, '0')}.jpg`, `${title}: ${part[0].round}, parts ${i + 1} to ${i + part.length}`, kind === 'page-tv' ? 3 : 8,
        part.map((e) => `<figure><img style="width:100%" src="${esc(e.file)}"><figcaption>${cap(e)}</figcaption></figure>`));
    }
  }
  await page.close();
  return sheets;
}

// The index for people: every picture in order, with what fit-check found on it.
function writeHtml(out, run, entries) {
  const list = (fit) => (fit && fit.findings.length ? `<ul>${fit.findings.slice(0, 12).map((f) => `<li><i>${f.rule}</i> ${f.rule === 'small' ? `${f.size} px` : f.by ? `${Math.round(f.by)} px` : ''} ${esc(f.text.slice(0, 60))} <code>${esc(f.where)}</code></li>`).join('')}${fit.findings.length > 12 ? `<li>and ${fit.findings.length - 12} more</li>` : ''}</ul>` : '');
  const pic = (p, w) => `<a href="${esc(p.file)}"><img loading="lazy" style="width:${w}px" src="${esc(p.file)}"></a>${p.marked ? `<a class="m" href="${esc(p.marked)}">findings drawn</a>` : ''}`;
  const items = entries.map((e) => {
    const pics = e.sizes ? Object.entries(e.sizes).sort().map(([k, s]) => `<div>${pic(s, k === '360x640' ? 180 : 195)}<small>${k}</small>${list(s.fit)}</div>`).join('')
      : `<div>${pic(e, e.device === 'tv' || e.device === 'page-tv' ? 640 : 195)}${e.sofa ? `<a class="m" href="${esc(e.sofa)}">720 px wide</a>` : ''}${list(e.fit)}</div>`;
    return `<section><h3>${String(e.n).padStart(4, '0')} ${esc(e.device)} · ${esc(e.round)} · ${e.t} s${e.moving ? ' · still moving' : ''}${e.staged ? ' · every piece in' : ''}</h3><p>${esc(e.text)}</p><div class="row">${pics}</div></section>`;
  });
  const problems = [...run.errors.map((x) => `<li class="err">${esc(x.kind)} on ${esc(x.page)} in ${esc(x.round || '')}: ${esc(x.text)}</li>`),
    ...run.warnings.map((x) => `<li>warning, ${esc(x.kind)} on ${esc(x.page)}: ${esc(x.text)}</li>`)];
  fs.writeFileSync(path.join(out, 'index.html'), `<!doctype html><meta charset="utf-8"><title>Shots: ${esc(run.title)}</title><style>
    body{margin:16px;background:#161616;color:#eee;font:16px/1.4 -apple-system,Helvetica,Arial,sans-serif}
    a{color:#8ecbff} h1{font-size:24px} h3{margin:22px 0 2px;font-size:16px} p{margin:0 0 6px;color:#bbb;max-width:1100px}
    .row{display:flex;gap:12px;align-items:flex-start;flex-wrap:wrap} img{display:block;background:#000} small{display:block;color:#999}
    ul{margin:4px 0;padding-left:18px;max-width:640px;font-size:14px} li i{color:#ffd60a;font-style:normal} code{color:#999;font-size:12px}
    .m{display:block;font-size:13px} .err{color:#ff7a8a} pre{white-space:pre-wrap;font-size:13px;color:#ccc}
  </style><h1>${esc(run.title)}</h1>
  <p>${esc(run.summary.join(' · '))}</p>
  ${problems.length ? `<ul>${problems.join('')}</ul>` : ''}
  <p>Contact sheets: ${run.sheets.map((s) => `<a href="${esc(s)}">${esc(path.basename(s, '.jpg'))}</a>`).join(' ')}</p>
  <details><summary>What fit-check found (fit.txt)</summary><pre>${esc(run.fitText)}</pre></details>
  ${items.join('\n')}`);
}

// ====================================================================================
// One game
// ====================================================================================
async function playGame(o, players) {
  const t0 = Date.now();
  const room = `p${players}${o.part ? `-${o.part}` : ''}`;
  const out = path.join(o.out || path.join(HERE, '..', 'shots'), o.pkg, room);
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  const tag = `[${o.pkg} ${room}]`;
  const secs = () => Math.round((Date.now() - t0) / 100) / 10;
  const log = (...a) => console.log(`${tag} ${String(secs().toFixed(1)).padStart(6)}s`, ...a);
  const run = { title: `${o.pkg}, ${players} players${o.part ? `, room ${o.part}` : ''}`, package: o.pkg, players, rounds: o.rounds || 'default pack', seed: o.seed, names: o.names,
    fallback: o.fallback, repo: o.repo, errors: [], warnings: [], known: [], notes: [], sheets: [], returned: false, summary: [], fitText: '' };
  let roundNow = 'start';
  const said = new Set();
  const problem = (list, word) => (x) => {
    const item = { ...x, round: roundNow, t: secs() };
    if (KNOWN_CONSOLE.some((k) => k.match.test(x.text))) { run.known.push(item); return; }
    list.push(item);
    const key = `${word}|${x.page}|${x.kind}|${x.text}`;
    if (!said.has(key) && said.size < 60) { said.add(key); log(`${word} ${x.kind} on ${x.page}: ${x.text}`); }
  };
  const browser = startBrowser({ debugPort: o.debugPort, relayPort: o.port, repo: o.repo,
    onError: problem(run.errors, 'ERROR'), onWarning: problem(run.warnings, 'warning'), onNote: (x) => run.notes.push({ ...x, round: roundNow, t: secs() }) });
  const entries = [];
  const taken = { tv: 0, phone: 0 }; // the TV's pictures and the phone's are numbered apart, so a number means the same scene on the next run
  const fitSource = fs.readFileSync(path.join(HERE, 'fit-check.js'), 'utf8');
  const home = SIZES[o.phone || (players >= 16 ? 360 : 390)];
  const away = SIZES[home.w === 390 ? 360 : 390];
  run.phoneHome = home.name;
  const base = `http://localhost:${o.port}`;
  let failure = null;

  try {
    await browser.connect();
    const before = (n) => [...(o.seed ? [seeded(o.seed + n)] : []), fitSource];
    const tv = await browser.open(withQuery(`${base}/?practice`, o.fallback ? 'fallback' : ''), { name: 'tv', width: 1920, height: 1080, before: before(0) });
    await tv.until("typeof Practice === 'object' && !!document.querySelector('#scene')");
    await tv.ev(`(${inPage})()`);
    const hooks = await tv.ev(`(${inTv})()`);
    if (o.sound) await tv.cdp('Runtime.evaluate', { expression: 'Practice.unlock()', userGesture: true });
    else await tv.ev('Practice.mute(true); "ok"');
    const games = await tv.ev('Practice.state().games');
    const idOf = new Map(games.map((g) => [g.name, g.id]));
    if (o.rounds) for (const id of o.rounds) if (!games.some((g) => g.id === id)) fail(`no round called "${id}". The rounds are ${games.map((g) => g.id).join(', ')}`);
    const playing = games.filter((g) => (o.rounds ? o.rounds.includes(g.id) : g.on));
    const minutes = o.timeout || Math.max(6, 5 + playing.reduce((a, g) => a + (Number(g.mins) || 3), 0) * 0.75);
    // Long names: the test players take them from the list, cut the way the game cuts a name.
    let names = null;
    if (o.names === 'long') {
      names = await tv.ev(`(() => { const cut = typeof cleanName === 'function' ? cleanName : (s) => s.slice(0, 16); const names = ${JSON.stringify(LONG_NAMES)}.map((n) => cut(n));
        if (typeof BOT_NAMES !== 'undefined' && Array.isArray(BOT_NAMES)) { BOT_NAMES.splice(0, BOT_NAMES.length, ...names.slice(1)); return names; } return [names[0]]; })()`);
      if (names.length < 2) run.notes.push({ page: 'tv', kind: 'names', text: 'The test players kept their own names: BOT_NAMES is not there to change.' });
    }
    const held = await tv.ev(`(${inTvHold})(20000, 200, 6000)`);
    run.hooks = { ...hooks, held };
    if (!hooks.pending || !hooks.naps) run.notes.push({ page: 'tv', kind: 'speed', text: 'tv.js does not show its waits (pending, naps), so nothing is skipped and the game plays at its own speed.' });
    const room = await tv.ev('Practice.state().room');
    const me = names ? names[0] : 'Tester';
    const phoneUrl = withQuery(`${base}/phone.html?room=${room}&pid=shots&name=${encodeURIComponent(me)}`, o.fallback ? 'fallback' : '');
    const phone = await browser.open(phoneUrl, { name: 'phone', width: home.w, height: home.h, mobile: true, scale: 2, before: before(1) });
    await phone.until("!!document.querySelector('#bar') && !document.querySelector('#bar').hidden");
    await phone.ev(`(${inPage})()`);
    await phone.ev(`(${inPhone})()`);
    // A player has tapped the phone to get this far. The hand's taps are made by a
    // script, so Chrome is told once that a person is here: a buzz is not blocked then.
    await phone.cdp('Runtime.evaluate', { expression: '"a person is here"', userGesture: true });
    await tv.ev(`Practice.setBots(${players - 1}); "ok"`);
    await tv.until(`Practice.state().bots === ${players - 1} && Practice.state().people === 1`, 10000);
    log(`room ${room}, ${players} players, ${playing.length} ${playing.length === 1 ? 'round' : 'rounds'} (${playing.map((g) => g.id).join(', ')}), phone at ${home.name}, up to ${Math.round(minutes)} min`);

    // ---- pictures ----
    const label = (n, round) => `${String(n).padStart(4, '0')}-${slug(round)}.jpg`;
    let tvShot = null; let tvShotAt = 0; let tvShotMoving = false;
    let tvLeft = 0; // the pieces that were still on their way in the last picture
    async function shootTv(round, extra = {}) {
      // A first frame starts any animation that waits for one. Then they get time to finish.
      await tv.jpeg(null, { quality: 5 }).catch(() => {});
      let look = null;
      // When the scene is replaced while it settles, the new one gets its time too.
      // A second picture that finds another scene in its place is that scene's first.
      let second = !!extra.staged;
      for (let pass = 0; pass < (extra.moving ? 1 : 3); pass++) {
        const was = await tv.ev('__shots.tv().h');
        if (second && was !== tvShot) second = false;
        await tv.ev('__shots.settle(1600)', true);
        look = await tv.ev(`__shots.look(${second})`);
        if (look.h === was) break;
        second = false;
      }
      const flags = { ...extra };
      if (extra.staged && !second) delete flags.staged;
      const n = ++taken.tv;
      const name = label(n, round);
      const pic = await picture(tv, out, 'tv', name, look.fit, o.marks);
      if (o.sofa) {
        fs.mkdirSync(path.join(out, 'sofa'), { recursive: true });
        await tv.jpeg(path.join(out, 'sofa', name), { quality: 80, clip: { x: 0, y: 0, width: 1920, height: 1080, scale: 0.375 } });
        pic.sofa = `sofa/${name}`;
      }
      entries.push({ n, device: 'tv', round, t: secs(), text: look.text, ...pic, ...flags });
      tvShot = look.h; tvShotAt = Date.now(); tvShotMoving = !!extra.moving;
      tvLeft = second ? 0 : look.left;
      // The NPCs have waited for this picture with their answers (see inTvHold).
      await tv.ev(`__shots.shot(${JSON.stringify(look.h)}, ${tvLeft === 0 || !!extra.moving}, ${!!extra.moving})`);
    }
    const seenGeo = new Set(); const seenFit = new Set();
    // A phone screen gets its pictures when its layout is new, or fit-check finds something new on it.
    async function shootPhone(round, always = false) {
      await phone.ev('__shots.settle(1200)', true);
      const look = await phone.ev('__shots.look()');
      const keys = ((look.fit && look.fit.findings) || []).map((f) => `${f.rule}|${f.where}|${f.size || ''}`);
      if (!always && seenGeo.has(look.geo) && keys.every((k) => seenFit.has(k))) return false;
      seenGeo.add(look.geo);
      for (const k of keys) seenFit.add(k);
      const n = ++taken.phone;
      const name = label(n, round);
      const entry = { n, device: 'phone', round, t: secs(), text: look.text, sizes: {} };
      entry.sizes[home.name] = await picture(phone, out, home.dir, name, look.fit, o.marks);
      try {
        await phone.size(away.w, away.h);
        await phone.ev('__shots.settle(700)', true);
        entry.sizes[away.name] = await picture(phone, out, away.dir, name, await phone.ev("__shots.fit('phone')"), o.marks);
      } finally {
        await phone.size(home.w, home.h);
        await phone.ev('__shots.frames()', true);
      }
      entries.push(entry);
      return true;
    }
    // The hand on the phone: when the screen has changed and stands still, it gets
    // its pictures, and then the hand makes one move.
    const hand = { seen: null, due: true, stepAt: 0, on: false };
    async function phoneTick(round, may = true) {
      const p = await phone.ev('__shots.phone()');
      if (p.h !== hand.seen) { hand.seen = p.h; hand.due = true; }
      if (hand.due && p.quiet >= 150) {
        await shootPhone(round);
        hand.due = false;
        if (hand.on && may) { await phone.ev(`__shots.step(${JSON.stringify(p.id)})`); hand.stepAt = Date.now(); }
        return true;
      }
      if (hand.on && may && !hand.due && !p.busy && Date.now() - hand.stepAt > 500) { await phone.ev(`__shots.step(${JSON.stringify(p.id)})`); hand.stepAt = Date.now(); }
      return false;
    }

    // ---- the lobby ----
    roundNow = 'lobby';
    await sleep(1200);
    await shootTv('lobby');
    await phoneTick('lobby');
    const intro = o.intro || !o.rounds;
    if (intro) {
      // The lobby game: six questions, each answer changes the ornament on the TV.
      hand.on = true;
      const end = Date.now() + 25000;
      while (Date.now() < end) {
        await sleep(80);
        await phoneTick('lobby');
        if (await phone.ev("/Change my answers/.test(document.querySelector('#main') ? document.querySelector('#main').innerText : '')")) break;
      }
      hand.on = false;
      await sleep(600);
      await phoneTick('lobby');
      await shootTv('lobby');
    }
    if (o.hostScreens) await hostScreens('lobby');

    // The host's sheets and the mission card open on a tap, so a game never shows them by itself.
    async function hostScreens(when) {
      const tries = when === 'lobby' ? [['#host-me', 'host sheet'], ['#host-start', 'rounds sheet']] : [['#host-me', 'host sheet'], ['#host-tonttu', 'tonttu sheet']];
      for (const [sel, what] of tries) {
        const opened = await phone.ev(`(() => { const b = document.querySelector(${JSON.stringify(sel)}); if (!b || b.hidden || b.disabled) return false; b.click(); const s = document.querySelector('#sheet'); return !!s && !s.hidden; })()`);
        if (!opened) continue;
        await sleep(250);
        await shootPhone(`${when} ${what}`, true);
        await phone.ev("(() => { const b = document.querySelector('#sheet .sheet-head button'); if (b) b.click(); const s = document.querySelector('#sheet'); return !!s && s.hidden; })()");
        await sleep(150);
      }
      if (when !== 'lobby') {
        const down = await phone.ev("(() => { const b = document.querySelector('#me-mission'); if (!b || b.hidden) return false; b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'touch', isPrimary: true })); return true; })()");
        if (down) {
          await sleep(250);
          await shootPhone(`${when} mission card`, true);
          await phone.ev("document.querySelector('#me-mission').dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 7, pointerType: 'touch', isPrimary: true })); 'ok'");
        }
      }
      hand.seen = null;
    }

    // ---- the game ----
    if (o.rounds && o.intro) {
      if (!(await tv.ev("typeof runPack === 'function'"))) throw new Error('--intro with --rounds needs runPack in tv.js, and it is not there');
      await tv.ev(`runPack(${JSON.stringify(o.rounds)}, { intro: true }); 'ok'`);
    } else await tv.ev(`Practice.play(${o.rounds ? JSON.stringify(o.rounds) : ''}); 'ok'`);
    hand.on = true;
    const deadline = Date.now() + minutes * 60e3;
    let askId = null; let askAt = 0; let waitSince = 0; let tryAt = 0; let wasPlay = false; let finalAt = 0; let hostDone = false;
    run.skips = { skipped: 0, changed: 0, nothing: 0, arriving: 0, moving: 0, movingIn: [] };
    let moved = Date.now(); let lastTvH = null; let lastPhoneH = null;
    while (true) {
      await sleep(80);
      if (Date.now() > deadline) { failure = `the game did not return to the lobby in ${Math.round(minutes)} minute${Math.round(minutes) === 1 ? '' : 's'} (it stopped in ${roundNow})`; break; }
      const s = await tv.ev('__shots.tv()');
      if (s.phase === 'play') wasPlay = true;
      if (wasPlay && s.phase === 'lobby') {
        roundNow = 'lobby-after';
        await sleep(1200);
        await shootTv('lobby-after');
        hand.on = false; hand.seen = null;
        await phoneTick('lobby-after');
        run.returned = true;
        break;
      }
      const name = s.phase === 'final' ? 'final' : s.phase === 'lobby' ? 'lobby' : s.board ? 'scores' : s.round ? (idOf.get(s.round) || s.round) : 'debrief';
      if (name !== roundNow) { roundNow = name; log(name); }
      if (s.h !== lastTvH || hand.seen !== lastPhoneH) { lastTvH = s.h; lastPhoneH = hand.seen; moved = Date.now(); }
      if (Date.now() - moved > 150e3) { failure = `the game did not return to the lobby: nothing changed on the TV or the phone for 150 seconds (in ${roundNow})`; break; }
      // The final board stays until Back to lobby: let the winners and the awards come up, then go back.
      if (s.phase === 'final') {
        if (!finalAt) finalAt = Date.now();
        // Back when the board is done and its last scene has its pictures, with every piece in.
        if ((s.done && s.quiet >= 1500 && s.h === tvShot && !(tvLeft > 0)) || Date.now() - finalAt > 90e3) {
          if (!s.done) run.notes.push({ page: 'tv', kind: 'final', text: 'The final board never said it was done.', round: roundNow, t: secs() });
          if (s.h !== tvShot) await shootTv('final');
          hand.seen = null;
          await phoneTick('final');
          await tv.ev('Practice.back(); "ok"');
          continue;
        }
      }
      // A scene gets its picture when it has stood still for a moment. One that never
      // stands still (a race, a countdown) gets one every four seconds.
      if (s.h !== tvShot && (s.quiet >= 700 || Date.now() - tvShotAt > 4000)) await shootTv(name, s.quiet >= 700 ? {} : { moving: true });
      // The last piece is in: the scene gets its second picture, with everything on it.
      else if (s.h === tvShot && tvLeft > 0 && s.left === 0) await shootTv(name, { staged: true });
      if (s.ask !== askId) { askId = s.ask; askAt = Date.now(); }
      // While a question is open, the hand answers only when the TV's scene has its
      // picture, with every piece in: its answer closes the question, and the scene
      // with it. A TV that never stands still gets its picture as it moves, and the
      // hand goes on after that one, or after eight seconds at most.
      const may = !s.ask || (s.h === tvShot && !(tvLeft > 0)) || (tvShotMoving && tvShotAt > askAt) || Date.now() - askAt > 8000;
      const shot = await phoneTick(name, may);
      if (o.hostScreens && !hostDone && s.phase === 'play' && !s.ask && !s.live) { hostDone = true; await hostScreens('play'); }
      if (s.ask && Date.now() - askAt > 34000) {
        run.notes.push({ page: 'phone', kind: 'no answer', text: `A question stayed open for 34 seconds in ${name}, so it was closed the way the host's Skip closes one.`, round: roundNow, t: secs() });
        await tv.ev(`__shots.close(${JSON.stringify(s.ask)})`);
        askAt = Date.now();
        continue;
      }
      // Waits and reveals: on to the next one as soon as this one has its pictures.
      // A scene that keeps moving through its wait gets a picture as it is after seven
      // seconds, and then goes the same way. S.skip in the page has the last word.
      const waiting = hooks.pending && hooks.naps && !s.ask && s.live === 0 && s.naps > 0 && (s.phase === 'play' || (s.phase === 'final' && !s.done));
      if (!waiting) waitSince = 0;
      else if (!waitSince) waitSince = Date.now();
      if (waiting && !shot && !hand.due) {
        const still = s.h === tvShot && s.quiet >= 700;
        // Pieces that are still on their way hold the skip, for 25 seconds at most.
        const hold = Date.now() - waitSince < 25000;
        if (still ? !(hold && tvLeft > 0) : Date.now() - Math.max(waitSince, tryAt) > 7000) {
          if (!still) {
            await tv.ev('__shots.mark()');
            if (s.h !== tvShot) await shootTv(name, { moving: true });
          } else if (tvLeft > 0) {
            run.notes.push({ page: 'tv', kind: 'arriving', text: `Pieces were still on their way after 25 seconds in ${name}, so the scene went on without a last picture.`, round: roundNow, t: secs() });
            tvLeft = 0;
            await tv.ev(`__shots.shot(${JSON.stringify(tvShot)}, true, false)`);
          }
          const did = await tv.ev(`__shots.skip(${JSON.stringify(tvShot)}, ${still}, ${still && hold})`);
          if (did in run.skips) run.skips[did]++;
          // A scene that was cut while it still moved: counted, so it can be looked at.
          if (did === 'skipped' && !still) { run.skips.moving++; if (!run.skips.movingIn.includes(name)) run.skips.movingIn.push(name); }
          tryAt = Date.now();
          if (did === 'skipped') waitSince = 0;
        }
      }
    }
    run.random = { tv: await tv.ev('window.__rnd || 0').catch(() => 0), phone: await phone.ev('window.__rnd || 0').catch(() => 0) };
    await sleep(300); // anything the pages still had to say
  } catch (err) {
    failure = `the run broke: ${err && err.message}`;
  }

  // ---- what came of it ----
  if (failure) { run.errors.push({ page: 'shots', kind: 'run', text: failure, round: roundNow, t: secs() }); log(`ERROR ${failure}`); }
  const summary = fitSummary(entries);
  run.fitText = fitText(summary, entries);
  const tvN = entries.filter((e) => e.device === 'tv').length; const phoneN = entries.filter((e) => e.device === 'phone').length;
  const fitN = entries.reduce((a, e) => a + findingsOf(e).length, 0);
  try { run.sheets = await makeSheets(browser, out, entries, run.title); } catch (err) { run.errors.push({ page: 'shots', kind: 'sheets', text: String(err && err.message), round: '', t: secs() }); }
  await browser.stop();
  run.seconds = secs();
  run.fit = { findings: fitN, places: summary.length, pictures: entries.filter((e) => findingsOf(e).length).length };
  run.ok = !run.errors.length && run.returned && !(o.strict && (run.warnings.length || fitN));
  run.why = whyNot(run, o, fitN);
  run.summary = [`${tvN} TV scenes`, `${phoneN} phone screens at ${home.name} and ${away.name}`, `${run.sheets.length} contact sheets`,
    `fit-check: ${fitN} findings in ${summary.length} places`, `console: ${run.errors.length} errors, ${run.warnings.length} warnings${run.known.length ? ` (${run.known.length} known let through)` : ''}`,
    run.returned ? 'back in the lobby' : 'NOT back in the lobby', `${Math.round(run.seconds)} s`];
  fs.writeFileSync(path.join(out, 'fit.txt'), run.fitText || 'fit-check found nothing.\n');
  fs.writeFileSync(path.join(out, 'index.json'), JSON.stringify({ ...run, fitText: undefined, fitSummary: summary, shots: entries }, null, 1));
  writeHtml(out, run, entries);
  log(run.summary.join(', '));
  if (run.known.length) {
    const byLine = new Map();
    for (const x of run.known) { const k = KNOWN_CONSOLE.find((q) => q.match.test(x.text)); byLine.set(k.why, (byLine.get(k.why) || 0) + 1); }
    for (const [why, n] of byLine) log(`let through ${n} times: ${why}`);
  }
  if (summary.length) console.log(run.fitText.split('\n').slice(0, 14).map((l) => `${tag}      | ${l}`).join('\n') + (summary.length > 12 ? `\n${tag}      | … all of it is in ${path.join(out, 'fit.txt')}` : ''));
  log(`${run.ok ? 'PASS' : 'FAIL'}  ${path.join(out, 'index.html')}${run.why}`);
  return run.ok ? 0 : 1;
}

// Why a run failed, in a few words, for the last line it prints.
function whyNot(run, o, fitN) {
  const why = [];
  const many = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
  if (run.errors.length) why.push(many(run.errors.length, 'error'));
  if (o.strict && run.warnings.length) why.push(`${many(run.warnings.length, 'warning')}, which --strict counts`);
  if (o.strict && fitN) why.push(`${many(fitN, 'fit-check finding')}, which --strict counts`);
  return why.length ? `  (${why.join('; ')})` : '';
}

// The rounds of the default pack, asked of the game itself.
async function defaultRounds(o) {
  const browser = startBrowser({ debugPort: o.debugPort, relayPort: o.port, repo: o.repo, onError: () => {}, onWarning: () => {}, onNote: () => {} });
  try {
    await browser.connect();
    const tv = await browser.open(`http://localhost:${o.port}/?practice`, { name: 'tv', width: 1920, height: 1080 });
    await tv.until("typeof Practice === 'object' && Practice.state().games.length > 0");
    return await tv.ev('Practice.state().games.filter((g) => g.on).map((g) => g.id)');
  } finally { await browser.stop(); }
}

// ====================================================================================
// One plain page at the three sizes
// ====================================================================================
async function shootPage(o, file = o.page, expect = null) {
  const t0 = Date.now();
  const out = path.join(o.out || path.join(HERE, '..', 'shots'), o.pkg, 'page');
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  const tag = `[${o.pkg} page]`;
  const run = { title: `${o.pkg}: ${file}`, package: o.pkg, page: file, fallback: o.fallback, errors: [], warnings: [], known: [], notes: [], sheets: [], summary: [], fitText: '' };
  const problem = (list, word) => (x) => {
    if (KNOWN_CONSOLE.some((k) => k.match.test(x.text))) { run.known.push(x); return; }
    list.push({ ...x, round: file, t: 0 });
    if (!expect) console.log(`${tag} ${word} ${x.kind} on ${x.page}: ${x.text}`);
  };
  const isUrl = /^(https?|file):/.test(file);
  const local = !isUrl && fs.existsSync(path.resolve(file)) && !fs.existsSync(path.join(o.repo, 'public', file.replace(/[?#].*/, '')));
  const browser = startBrowser({ debugPort: o.debugPort, relayPort: isUrl || local ? 0 : o.port, repo: o.repo,
    onError: problem(run.errors, 'ERROR'), onWarning: problem(run.warnings, 'warning'), onNote: (x) => run.notes.push(x) });
  const url = withQuery(isUrl ? file : local ? pathToFileURL(path.resolve(file)).href : `http://localhost:${o.port}/${file.replace(/^\//, '')}`, o.fallback ? 'fallback' : '');
  const fitSource = fs.readFileSync(path.join(HERE, 'fit-check.js'), 'utf8');
  const entries = [];
  const results = {};
  let opened = Date.now();
  try {
    await browser.connect();
    for (const v of [{ key: 'tv', device: 'tv', w: 1920, h: 1080, scale: 1, mobile: false, dir: 'tv' },
      { key: '360x640', device: 'phone', w: 360, h: 640, scale: 2, mobile: true, dir: 'phone-360' },
      { key: '390x844', device: 'phone', w: 390, h: 844, scale: 2, mobile: true, dir: 'phone-390' }]) {
      opened = Date.now();
      const page = await browser.open(url, { name: v.key, width: v.w, height: v.h, mobile: v.mobile, scale: v.scale, before: [...(o.seed ? [seeded(o.seed)] : []), fitSource] });
      await page.ev(`(${inPage})()`);
      await page.ev('__shots.settle(3000)', true);
      // The whole page is checked at once, then it gets a picture for every screenful.
      const total = await page.ev('Math.max(document.documentElement.scrollHeight, innerHeight)');
      const tall = Math.min(total, 30000);
      await page.size(v.w, tall);
      await page.ev('__shots.settle(800)', true);
      const fit = await page.ev(`__shots.fit(${JSON.stringify(v.device)}, { page: true })`);
      results[v.key] = fit;
      const parts = Math.ceil(tall / v.h);
      const marked = o.marks && fit && fit.findings.some((f) => f.box);
      for (let i = 0; i < parts; i++) {
        const y = Math.min(i * v.h, Math.max(0, tall - v.h));
        const name = `${slug(path.basename(file).replace(/[?#].*/, ''))}-${String(i + 1).padStart(2, '0')}.jpg`;
        const clip = { x: 0, y, width: v.w, height: v.h, scale: 1 };
        fs.mkdirSync(path.join(out, v.dir), { recursive: true });
        await page.jpeg(path.join(out, v.dir, name), { clip });
        const mine = { checked: fit ? fit.checked : 0, findings: ((fit && fit.findings) || []).filter((f) => f.box && f.box[1] + f.box[3] / 2 >= y && f.box[1] + f.box[3] / 2 < y + v.h) };
        const entry = { n: i + 1, device: v.device === 'tv' ? 'page-tv' : `page-${v.key}`, round: `${path.basename(file)} at ${v.key === 'tv' ? '1920x1080' : v.key}`, t: Math.round((Date.now() - t0) / 100) / 10,
          text: `part ${i + 1} of ${parts}`, file: `${v.dir}/${name}`, fit: mine };
        if (marked && mine.findings.length) {
          await page.ev('FitCheck.mark(); "ok"');
          fs.mkdirSync(path.join(out, `${v.dir}-marked`), { recursive: true });
          await page.jpeg(path.join(out, `${v.dir}-marked`, name), { clip, quality: 70 });
          await page.ev('FitCheck.unmark(); "ok"');
          entry.marked = `${v.dir}-marked/${name}`;
        }
        entries.push(entry);
      }
    }
    await sleep(Math.max(0, 1500 - (Date.now() - opened))); // the pages stay open to the end: an error that comes a moment after loading still counts
  } catch (err) {
    problem(run.errors, 'ERROR')({ page: 'shots', kind: 'run', text: String(err && err.message) });
  }
  run.fitText = Object.entries(results).map(([key, fit]) => `== ${file} at ${key === 'tv' ? '1920x1080' : key}: ${fit ? fit.findings.length : 0} findings among ${fit ? fit.checked : 0} pieces of text\n${((fit && fit.findings) || []).map((f) => `${f.rule.padEnd(8)} ${f.rule === 'small' ? `${f.size} px` : `by ${Math.round(f.by || 0)} px`}  ${f.where}  "${f.text.slice(0, 50)}"`).join('\n')}`).join('\n\n');
  try { run.sheets = await makeSheets(browser, out, entries, run.title); } catch (err) { run.errors.push({ page: 'shots', kind: 'sheets', text: String(err && err.message), round: '', t: 0 }); }
  await browser.stop();
  const fitN = Object.values(results).reduce((a, fit) => a + (fit ? fit.findings.length : 0), 0);
  run.seconds = Math.round((Date.now() - t0) / 100) / 10;
  run.ok = !run.errors.length && !(o.strict && (run.warnings.length || fitN));
  run.why = whyNot(run, o, fitN);
  run.summary = [`${entries.length} pictures at 1920x1080, 360x640 and 390x844`, `fit-check: ${fitN} findings`, `console: ${run.errors.length} errors, ${run.warnings.length} warnings`, `${Math.round(run.seconds)} s`];
  fs.writeFileSync(path.join(out, 'fit.txt'), `${run.fitText}\n`);
  fs.writeFileSync(path.join(out, 'index.json'), JSON.stringify({ ...run, fitText: undefined, fit: results, shots: entries }, null, 1));
  writeHtml(out, run, entries);
  if (!expect) {
    console.log(`${tag} ${run.summary.join(', ')}`);
    if (fitN) console.log(run.fitText.split('\n').slice(0, 30).map((l) => `${tag}      | ${l}`).join('\n'));
    console.log(`${tag} ${run.ok ? 'PASS' : 'FAIL'}  ${path.join(out, 'index.html')}${run.why}`);
  }
  return { code: run.ok ? 0 : 1, results, run };
}

// ====================================================================================
// The self-test: fit-check against a page of known mistakes, and the error gate
// against pages that break on purpose. node tools/shots.mjs --self-test
// ====================================================================================
// Every section is one case. data-expect names the rules fit-check must report inside
// it, and nothing else may be reported there. data-phone says the same for a phone,
// where it differs.
const FIXTURE = `<!doctype html><html><head><meta charset="utf-8"><title>fit-check: a page of known mistakes</title>
<style>
  html, body { margin: 0; background: #14213d; color: #fff; }
  html.tv, html.tv body { height: 100%; overflow: hidden; }
  html.phone { overflow-x: hidden; }
  body { font: 36px/1.2 Helvetica, Arial, sans-serif; display: flex; flex-wrap: wrap; align-content: flex-start; gap: 12px; padding: 12px; box-sizing: border-box; }
  section { width: 300px; min-height: 110px; position: relative; }
  .card { background: #f4efe4; color: #111; width: 280px; padding: 6px; box-sizing: border-box; }
  .tagged::before { content: 'Tiny tag '; font-size: 12px; }
  @keyframes pop { from { transform: scale(0.2); opacity: 0; } to { transform: none; opacity: 1; } }
  .pop { animation: pop 500ms both; }
</style></head><body>
<section id="ok-plain" data-expect=""><div class="card">Fits fine</div></section>
<section id="small" data-expect="small" data-phone=""><div class="card" style="font-size:20px">Too small on a TV</div></section>
<section id="small-anywhere" data-expect="small"><div class="card" style="font-size:12px">Too small anywhere</div></section>
<section id="ellipsis" data-expect="ellipsis"><div class="card" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">A name far too long for its card</div></section>
<section id="clamp" data-expect="clamp"><div class="card" style="display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden">Line after line after line after line after line</div></section>
<section id="cut" data-expect="cut"><div class="card" style="height:56px;overflow:hidden">Two lines that the box cuts</div></section>
<section id="over" data-expect="over"><div class="card" style="white-space:nowrap;width:150px">Runs over the edge</div></section>
<section id="off" data-expect="off"><div style="position:fixed;right:-150px;bottom:6px;white-space:nowrap">Runs off the screen</div></section>
<section id="scroller" data-expect="scroll"><div class="card" style="height:70px;overflow:auto">Line one<br>line two<br>line three<br>line four</div></section>
<section id="scaled" data-expect="small" data-phone=""><div style="transform:scale(0.5);transform-origin:0 0"><div class="card">Shown at half size</div></div></section>
<section id="pseudo" data-expect="small"><div class="card tagged">after a tag</div></section>
<section id="field" data-expect="small"><input value="Typed words" style="font-size:12px;width:200px"></section>
<section id="drawn" data-expect="small"><canvas width="200" height="40" data-fit-size="12" data-fit-text="words drawn on a canvas"></canvas></section>
<section id="flight" data-expect="small"><div class="card pop" style="font-size:12px">Small when it has landed</div></section>
<section id="ok-marked" data-expect=""><div class="card" data-fit-ok style="font-size:12px;white-space:nowrap;width:150px">Small and over the edge, and marked as fine</div></section>
<section id="ok-one-rule" data-expect="over"><div class="card" data-fit-ok="small" style="font-size:12px;white-space:nowrap;width:150px">Small is let through here, over the edge is not</div></section>
<section id="ok-bauble" data-expect=""><div class="card"><span class="bauble"><span style="font-size:12px">WM</span></span> Mäki</div></section>
<section id="ok-keys" data-expect=""><div id="keys" style="font-size:12px">Space skips, P pauses</div></section>
<section id="ok-seat" data-expect=""><div class="card rt-seat"><span class="rt-badge" style="font-size:12px">2</span> seats</div></section>
<section id="ok-min" data-expect=""><div class="card" data-fit-min="10" style="font-size:12px">A sample with a minimum of its own</div></section>
<section id="ok-label" data-expect=""><div style="position:relative;width:200px;height:4px;background:#fff;margin-top:70px"><span style="position:absolute;left:0;top:-52px;white-space:nowrap">A label by a line</span></div></section>
<section id="ok-turned" data-expect=""><div class="card" style="rotate:4deg;margin:14px 0 0 8px">Turned and fine</div></section>
<section id="ok-picture" data-expect=""><div class="card" style="font-size:12px">&#9733; &rarr; &#10003; &hellip;</div></section>
<section id="ok-hidden" data-expect=""><div class="card" style="visibility:hidden;font-size:12px">Not shown</div><div class="card" style="opacity:0;font-size:12px">Not shown</div><div class="card" style="display:none;font-size:12px">Not shown</div></section>
<script>document.documentElement.classList.add(location.search.includes('phone') ? 'phone' : 'tv');</script>
</body></html>`;

async function selfTest(o) {
  const t0 = Date.now();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'shots-self-test-'));
  let bad = 0; let n = 0;
  const say = (ok, name, detail = '') => { n++; if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`); };
  const fixture = path.join(dir, 'fit-fixture.html');
  fs.writeFileSync(fixture, FIXTURE);
  const fitSource = fs.readFileSync(path.join(HERE, 'fit-check.js'), 'utf8');
  const errors = [];
  const browser = startBrowser({ debugPort: o.debugPort, relayPort: 0, repo: o.repo, onError: (x) => errors.push(x), onWarning: () => {}, onNote: () => {} });
  try {
    await browser.connect();
    for (const device of ['tv', 'phone']) {
      const page = await browser.open(`${pathToFileURL(fixture).href}?${device}`, device === 'tv'
        ? { name: device, width: 1920, height: 1080, before: [fitSource] } : { name: device, width: 390, height: 844, mobile: true, scale: 2, before: [fitSource] });
      await page.ev(`(${inPage})()`);
      await page.ev('__shots.settle(2000)', true);
      if (device === 'phone') { await page.size(390, Math.ceil(await page.ev('document.documentElement.scrollHeight'))); await page.ev('__shots.settle(600)', true); }
      const fit = await page.ev(`FitCheck.run({ device: '${device}' })`);
      const cases = await page.ev(`[...document.querySelectorAll('section[id]')].map((s) => ({ id: s.id, want: s.getAttribute('data-${device}') ?? s.getAttribute('data-expect') ?? '' }))`);
      const inCase = (f, id) => f.where.split(' > ').includes(`section#${id}`);
      for (const c of cases) {
        const got = [...new Set(fit.findings.filter((f) => inCase(f, c.id)).map((f) => f.rule))].sort().join(' ');
        const want = c.want.split(' ').filter(Boolean).sort().join(' ');
        say(got === want, `fit-check on a ${device}, ${c.id}`, got === want ? `reports ${want || 'nothing'}` : `it should report ${want || 'nothing'}, and it reports ${got || 'nothing'}`);
      }
      const stray = fit.findings.filter((f) => !cases.some((c) => inCase(f, c.id)));
      say(!stray.length, `fit-check on a ${device}, nothing outside the cases`, stray.map((f) => `${f.rule} at ${f.where}`).join('; '));
      await page.ev('FitCheck.mark(); "ok"');
      await page.jpeg(path.join(dir, `fit-fixture-${device}.jpg`));
      await page.ev('FitCheck.unmark(); "ok"');
      // A piece is let through while it flies in, and only then.
      const flying = await page.ev(`new Promise((done) => { const el = document.querySelector('#flight .card'); el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
        setTimeout(() => { const r = FitCheck.run({ device: '${device}' }); done({ found: r.findings.filter((f) => f.where.includes('section#flight')).length, flight: r.flight }); }, 200); })`, true);
      say(flying.found === 0 && flying.flight >= 1, `fit-check on a ${device}, a piece in flight is let through`, `${flying.found} findings on it, ${flying.flight} in flight`);
      await page.close();
    }
    say(!errors.length, 'the fixture itself has a clean console', errors.map((x) => x.text).join('; '));
  } catch (err) {
    say(false, 'the fit-check self-test ran', String(err && err.message));
  } finally { await browser.stop(); }

  // The error gate, on pages that break in one way each.
  const gate = [
    ['clean', '<p style="font-size:40px">Nothing wrong here</p>', {}, 0],
    ['console-error', '<p style="font-size:40px">Logs an error</p><script>console.error("an error written on purpose")</script>', {}, 1],
    ['exception', '<p style="font-size:40px">Throws</p><script>throw new Error("an exception thrown on purpose")</script>', {}, 1],
    ['rejection', '<p style="font-size:40px">Rejects</p><script>Promise.reject(new Error("a promise rejected on purpose"))</script>', {}, 1],
    ['missing-file', '<p style="font-size:40px">Asks for a file that is not there</p><img src="no-such-file.png">', {}, 1],
    ['late-error', '<p style="font-size:40px">Logs an error after a second</p><script>setTimeout(() => console.error("a late error written on purpose"), 1000)</script>', {}, 1],
    ['warning', '<p style="font-size:40px">Warns</p><script>console.warn("a warning written on purpose")</script>', {}, 0],
    ['warning-strict', '<p style="font-size:40px">Warns</p><script>console.warn("a warning written on purpose")</script>', { strict: true }, 1],
    ['small-text', '<p style="font-size:12px">Small words</p>', {}, 0],
    ['small-text-strict', '<p style="font-size:12px">Small words</p>', { strict: true }, 1],
  ];
  for (const [name, body, extra, want] of gate) {
    const file = path.join(dir, `${name}.html`);
    fs.writeFileSync(file, `<!doctype html><meta charset="utf-8"><title>${name}</title><body style="margin:0;background:#14213d;color:#fff;font-family:Helvetica,Arial,sans-serif">${body}`);
    try {
      const got = await shootPage({ ...o, pkg: `gate-${name}`, out: dir, page: file, marks: false, ...extra }, file, true);
      say(got.code === want, `the error gate, ${name}`, `exit code ${got.code}${got.code === want ? '' : `, and it should be ${want}`}${got.run.errors.length ? `: ${got.run.errors[0].kind}` : ''}`);
    } catch (err) { say(false, `the error gate, ${name}`, String(err && err.message)); }
  }
  console.log(`\n${n - bad} of ${n} checks passed in ${Math.round((Date.now() - t0) / 1000)} s. ${bad ? 'FAIL' : 'PASS'}. The pictures of the fixture are in ${dir}`);
  return bad ? 1 : 0;
}

// ====================================================================================
// The start
// ====================================================================================
const o = readArgs(process.argv.slice(2));
if (!fs.existsSync(CHROME)) fail(`Google Chrome is not at ${CHROME}. Set CHROME to where it is.`);
if (!o.selfTest && !fs.existsSync(path.join(o.repo, 'server', 'server.js'))) fail(`${o.repo} is not a checkout of the game: no server/server.js`);
const shotsDir = o.out || path.join(HERE, '..', 'shots');
fs.mkdirSync(shotsDir, { recursive: true });
// shots/ is output: it keeps itself out of git.
if (!o.out && !fs.existsSync(path.join(shotsDir, '.gitignore'))) fs.writeFileSync(path.join(shotsDir, '.gitignore'), '*\n');

if (o.selfTest) {
  process.exit(await selfTest(o));
} else if (o.page) {
  process.exit((await shootPage(o)).code);
} else if ((o.players.length > 1 || o.split > 1) && !o.child) {
  // Several rooms at once: one copy of this script for each, on ports of its own.
  const t0 = Date.now();
  let parts = [null];
  if (o.split > 1) {
    const ids = o.rounds || await defaultRounds(o);
    const n = Math.min(o.split, ids.length);
    parts = Array.from({ length: n }, (_, i) => ids.filter((_, k) => k % n === i)); // dealt like cards, so each room keeps the pack's order
  }
  const jobs = o.players.flatMap((players) => parts.map((rounds, i) => ({ players, rounds, part: parts.length > 1 ? i + 1 : 0 })));
  if (jobs.length > 9) fail(`that is ${jobs.length} rooms at once, and there are ports for 9`);
  if (o.port + jobs.length - 1 > 3969 && o.port >= 3961 && o.port <= 3969) fail(`${jobs.length} rooms from port ${o.port} go past 3969: start lower`);
  let rest = process.argv.slice(2);
  for (const [flag, takesValue] of [['--players', 1], ['--port', 1], ['--debug-port', 1], ['--split', 1], ['--rounds', 1], ['--intro', 0]]) {
    const i = rest.indexOf(flag);
    if (i >= 0) rest = [...rest.slice(0, i), ...rest.slice(i + 1 + takesValue)];
  }
  const codes = await Promise.all(jobs.map((job, i) => new Promise((resolve) => {
    const args = [...rest, '--players', String(job.players), '--port', String(o.port + i), '--debug-port', String(o.debugPort + i), '--child'];
    if (job.rounds) args.push('--rounds', job.rounds.join(','), '--part', String(job.part));
    else if (o.rounds) args.push('--rounds', o.rounds.join(','));
    // The lobby questions and the pack's opening are played once: in the first room.
    if (job.rounds ? job.part === 1 && (o.intro || !o.rounds) : o.intro) args.push('--intro');
    const kid = spawn(process.execPath, [fileURLToPath(import.meta.url), ...args], { stdio: 'inherit' });
    kid.on('exit', (code) => resolve(code === null ? 1 : code));
  })));
  const failed = codes.filter((c) => c !== 0).length;
  console.log(`[${o.pkg}] ${jobs.length} rooms in ${Math.round((Date.now() - t0) / 1000)} s: ${failed ? `${failed} FAIL` : 'all PASS'}`);
  process.exit(Math.max(...codes));
} else {
  process.exit(await playGame(o, o.players[0]));
}
