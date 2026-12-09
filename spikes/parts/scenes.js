/* The scenes the spikes build from the parts.

   A scene is a string of HTML: custom elements with plain words inside them.
   Scenes.show() puts one on a table, waits until every piece is painted and
   says how long that took. The moves of each scene (answers arriving, the
   scoreboard beat, taps on the phone) are here too, so that the S2 pages, the
   motion page and the TV slides all use the same ones. */
const Scenes = (() => {
'use strict';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// A number with each figure in its own cell, so that totals line up in any font.
const dg = (n) => [...String(n)].map((c) => (c >= '0' && c <= '9' ? `<i class="dg">${c}</i>` : esc(c))).join('');
const frame = () => new Promise((r) => requestAnimationFrame(r));
const zoomOf = (table) => (table && table.offsetWidth ? table.getBoundingClientRect().width / table.offsetWidth : 1);

/* ---------- TV: the scoreboard ---------- */
/* stage 'after' is the board as it stands. stage 'before' is the old order with the old totals,
   and what the round added waits out of sight on each tag, ready for the beat. */
function scoreboard(o = {}) {
  const count = o.count || 16, before = o.stage === 'before';
  const rows = Cast.board(before ? 'before' : 'after', count);
  const cols = count > 8 ? [rows.slice(0, 8), rows.slice(8)] : [rows];
  const tag = (r, first) => `<p-tag player="${r.p.pid}" seed="${8200 + r.p.n * 23}"${first ? ' paper="straw"' : ''} data-total="${r.total}" data-final="${r.final}">`
    + `<span class="name" data-fit="40">${esc(r.p.name)}</span><span class="total">${dg(r.total)}</span>`
    + (r.plus ? `<span class="sb-plus"${before ? ' style="visibility:hidden"' : ''}><p-sticker${r.plus < 0 ? ' class="loss" paper="lingon"' : ''} seed="${8600 + r.p.n}">${r.plus < 0 ? '\u2212' + -r.plus : '+' + r.plus}</p-sticker></span>` : '')
    + '</p-tag>';
  return `<div class="p-scene sb${cols.length === 1 ? ' sb-one' : ''}" style="--candle-x:29%;--candle-y:37%">
  <p-word class="tv-title" seed="41">Scores so far</p-word>
  <p-himmeli class="tv-himmeli" units="10" done="5" seed="1"></p-himmeli>
  <div class="tv-where p-paint">After round 5 of 10</div>
  ${o.late && cols.length === 1 ? lateSlip() : ''}
  ${cols.map((col, ci) => `<div class="sb-col sb-col-${ci}">
    <div class="sb-this p-paint">this round</div>
    <div class="sb-ranks p-paint">${col.map((r) => `<div class="sb-rank">${r.rank}</div>`).join('')}</div>
    <p-cord dir="column" seed="${8100 + ci * 31}">${col.map((r, i) => tag(r, ci === 0 && i === 0)).join('')}</p-cord>
  </div>`).join('\n  ')}
</div>`;
}

/* The scoreboard beat, as the plan times it: the old order is held, what the round added lands
   on each tag, the totals count up, the tags slide to their new places, and the board is held.
   timing 'plan': stickers land one after another down the whole board, 2 steps apart.
   timing 'cords': both cords at once, 2 steps apart on each. */
async function beat(scene, o = {}) {
  const t0 = performance.now(), phases = {};
  let t = t0;
  const mark = (name) => { const now = performance.now(); phases[name] = Math.round(now - t); t = now; };
  const cords = [...scene.querySelectorAll('.sb-col > p-cord')];
  const tags = cords.flatMap((c) => [...c.querySelectorAll(':scope > p-tag')]);
  const byPid = new Map(tags.map((tag) => [tag.getAttribute('player'), tag]));

  await Motion.steps(o.lead ?? 12);
  mark('old order held');

  const gap = o.gap ?? 2, jobs = [];
  const lands = (list, from) => { let lead = from; for (const tag of list) { const plus = tag.querySelector('.sb-plus'); if (!plus) continue; plus.style.visibility = ''; jobs.push(Motion.stick(plus.firstElementChild, lead)); lead += gap; } };
  if (o.timing === 'cords') cords.forEach((c) => lands([...c.querySelectorAll(':scope > p-tag')], 0)); else lands(tags, 0);
  await Promise.all(jobs);
  mark('stickers land');

  // o.count false is the plan's way out if the beat feels long: the new totals are simply there
  if (o.count === false) for (const tag of tags) tag.querySelector('.total').innerHTML = dg(Number(tag.dataset.final));
  else await Promise.all(tags.map((tag) => Motion.count(tag.querySelector('.total'), Number(tag.dataset.total), Number(tag.dataset.final), (el, v) => { el.innerHTML = dg(v); })));
  mark('totals count up');

  // Each tag is put where it belongs, and is shown coming from where it was.
  const zoom = zoomOf(Paper.env.table), was = new Map(tags.map((tag) => [tag, tag.getBoundingClientRect()]));
  const rows = Cast.board('after', tags.length), home = new Map(tags.map((tag) => [tag, tag.parentElement]));
  rows.forEach((r, i) => cords[Math.floor(i / 8)].append(byPid.get(r.p.pid)));
  const moved = [], crossed = [];
  for (const tag of tags) {
    const a = was.get(tag), b = tag.getBoundingClientRect(), dx = (a.left - b.left) / zoom, dy = (a.top - b.top) / zoom;
    if (Math.abs(dx) + Math.abs(dy) < 1) continue;
    const far = home.get(tag) !== tag.parentElement;
    if (far) crossed.push(tag);
    tag.style.zIndex = far ? '6' : '5';
    moved.push(Motion.from(tag, dx, dy, o.slide ?? 9, { lift: far ? 6 : 2.5 }).then(() => { tag.style.zIndex = ''; }));
  }
  await Promise.all(moved);
  // At rest again: the places are written anew, the new leader gets the straw tag, and a tag that
  // changed cords is cut again, because the candle is somewhere else from where it now lies.
  const ranks = [...scene.querySelectorAll('.sb-rank')];
  rows.forEach((r, i) => { if (ranks[i]) ranks[i].textContent = r.rank; });
  rows.forEach((r, i) => { const tag = byPid.get(r.p.pid); if (i === 0) tag.setAttribute('paper', 'straw'); else if (tag.hasAttribute('paper')) tag.removeAttribute('paper'); });
  for (const tag of crossed) for (const el of [tag, ...tag.querySelectorAll('.p-piece')]) Parts.request(el);
  for (const c of cords) Parts.request(c);
  await Parts.painted();
  mark('tags slide');

  await Motion.wait(o.hold ?? 4000);
  mark('board held');
  return { ms: Math.round(performance.now() - t0), phases, moved: moved.length, crossed: crossed.length };
}

/* ---------- TV: while phones answer ---------- */
const OUT = [4, 8, 10, 12, 14];   // who has not answered yet, by place in the joining order
function answering(o = {}) {
  const who = o.who === 'tokens' ? 'tokens' : 'tags', list = Cast.players.slice(0, 16);
  const out = new Set(OUT.map((i) => list[i].pid)), n = list.length - out.size;
  const row = who === 'tokens'
    ? list.map((p) => `<p-token player="${p.pid}" seed="${9100 + p.n * 13}"${out.has(p.pid) ? '' : ' on'}></p-token>`).join('')
    : list.map((p) => `<p-tag class="small" player="${p.pid}" seed="${9200 + p.n * 13}" dimmable${out.has(p.pid) ? ' off' : ''}><span class="name">${esc(p.name)}</span></p-tag>`).join('');
  return `<div class="p-scene an" style="--candle-x:22%;--candle-y:44%">
  <p-word class="tv-title" seed="41">Santa's Census</p-word>
  <p-himmeli class="tv-himmeli five" units="5" done="4" seed="1"></p-himmeli>
  <div class="tv-where p-paint">Question 4 of 5</div>
  <p-sheet class="an-question" torn tilt="-0.32" seed="301"><span class="q">Have you ever said "it works on my machine"?</span><p-stamp tilt="-5.5" seed="88">ANONYMOUS</p-stamp></p-sheet>
  <p-timer class="an-timer" seconds="30" left="18" seed="520" tilt="0.1"></p-timer>
  <div class="an-seconds p-paint">18 s</div>
  <div class="an-do p-paint">Answer on your phone, then guess how many of the 16 of you said yes.</div>
  <p-chain class="an-chain" count="16" seed="0" tilt="0.25"></p-chain>
  <div class="an-in ${who}">
    <div class="an-count p-paint">${n} of 16 are in.</div>
    <p-cord class="an-who ${who}" seed="900"${who === 'tags' ? ' loose' : ''}>${row}</p-cord>
  </div>
</div>`;
}
// Sixteen long names must stay on three lengths of twine. If they do not, the gaps go first, then the size.
function fitWho(scene) {
  const cord = scene.querySelector('.an-who.tags');
  if (!cord) return [];
  const lines = () => new Set([...cord.children].map((c) => c.offsetTop)).size;
  if (lines() > 3) cord.classList.add('tight');
  if (lines() > 3) cord.classList.add('tighter');
  return lines() > 3 ? [`who-is-in row: ${lines()} lines of name tags, more than the three there is room for`] : [];
}
/* The five answers still out arrive one by one: the tag or face brightens, the hat goes on,
   the count goes up, and the timer loses a second. */
async function answersArrive(scene, o = {}) {
  const waiting = [...scene.querySelectorAll('.an-who > p-tag[off], .an-who > p-token:not([on])')];
  const count = scene.querySelector('.an-count'), timer = scene.querySelector('p-timer'), secs = scene.querySelector('.an-seconds');
  let n = 16 - waiting.length, left = Number(timer.getAttribute('left'));
  for (const el of waiting) {
    await Motion.steps(o.gap ?? 6);
    if (el.localName === 'p-tag') { el.removeAttribute('off'); Motion.hop(el._hat); } else {
      el.setAttribute('on', '');
      await Parts.painted();   // the hat is cut again for where it now stands: one piece, 60 px wide
      Motion.land(el._hat);
    }
    count.textContent = `${++n} of 16 are in.`;
    timer.setAttribute('left', String(--left));
    secs.textContent = `${left} s`;
  }
  await Motion.steps(8);
  return { arrived: waiting.length };
}

/* ---------- TV: the lobby ---------- */
/* count: 12 or 16 players.
   qr: 'plan' is 15 px modules with 36 px of quiet paper. 'm16' is 16 px modules with the same quiet
   paper, on a sheet 29 px taller. 'tight' is 16 px modules on the plan's sheet, with 21 px of quiet paper. */
const QR = { plan: 15, m16: 16, tight: 16 };
const roomOf = (code) => (Paper.qrText[code].match(/room=(\w+)/) || [])[1];
const hostOf = (code) => Paper.qrText[code].replace(/^http:\/\//, '').replace(/\/.*$/, '');
function lobby(o = {}) {
  const count = o.count || 16, code = QR[o.qr] ? o.qr : 'plan';
  const list = Cast.players.slice(0, count), nRows = count > 12 ? 3 : 2, pitch = count > 12 ? 72 : 76;
  const rows = Array.from({ length: nRows }, () => []);
  list.forEach((p, i) => rows[i % nRows].push(`<p-tag class="small" player="${p.pid}" seed="${6200 + p.n * 17}" data-i="${i}" style="top:${(Paper.RNG(6100 + i * 13).sym(2.5)).toFixed(1)}px"><span class="name">${esc(p.name)}</span></p-tag>`));
  return `<div class="p-scene lb${count > 12 ? '' : ' twelve'}${code === 'plan' ? '' : ' ' + code}" style="--candle-x:33%;--candle-y:40%">
  <p-word class="tv-title" seed="41">Santa's Party Pack</p-word>
  <div class="lb-count p-paint">${count} in the room.</div>
  <div class="lb-host p-paint">${esc(list[0].name)} starts the game.</div>
  <p-sheet class="lb-join" seed="120" lift="3">
    <p-qr code="${code}" module="${QR[code]}"></p-qr>
    <div class="lb-how">Join on your phone</div>
    <div class="lb-url">${esc(hostOf(code))}</div>
    <div class="lb-lbl">Room code</div>
    <p-word class="lb-code" paper="lingon" seed="71" lift="1.7">${roomOf(code)}</p-word>
    <div class="lb-fi">Onko täällä kilttejä lapsia?</div>
  </p-sheet>
  <p-sheet class="lb-note" paper="spruce" tilt="1.4" seed="2203"><p>Answer six questions on your phone to cut out your elf.</p><p>Pirkko-Liisa and Päivi cut out the same elf. 50 points each.</p></p-sheet>
  <p-sheet class="lb-slip" tilt="-1.8" seed="610"><p-stamp tilt="1.4" seed="90">HASH COLLISION</p-stamp></p-sheet>
  <p-chain class="lb-chain" players="${list.map((p) => p.pid).join(' ')}" seed="0" tilt="0.15"></p-chain>
  <div class="lb-rows">${rows.map((r, ri) => `<p-cord loose seed="${6500 + ri * 19}" style="top:${ri * pitch}px">${r.join('')}</p-cord>`).join('')}</div>
</div>`;
}
/* The small slip that lets people join after the game has started: a 203 px code, 7 px a module. */
const lateSlip = () => `<p-sheet class="late-slip" seed="130" lift="2.4"><p-qr code="late" module="7"></p-qr><div class="late-how">Join on your phone</div><div class="late-url">${esc(hostOf('late'))}</div><div class="late-lbl">Room code</div><p-word paper="lingon" seed="72">${roomOf('late')}</p-word></p-sheet>`;
/* Each name tag goes under its own elf, as near as the other names on its twine allow. */
function placeLobby(scene) {
  const chain = scene.querySelector('.lb-chain'), n = chain._n, k = chain.offsetWidth / (Paper.CW * n), x0 = chain.offsetLeft;
  const lo = 110, hi = 1920 - 150, misfits = [];
  const rows = [...scene.querySelectorAll('.lb-rows > p-cord')].map((cord) => ({ cord, tags: [...cord.querySelectorAll(':scope > p-tag')] }));
  const measure = () => rows.forEach((row) => { row.items = row.tags.map((t) => ({ t, w: t.offsetWidth, want: x0 + (Paper.CW / 2 + Number(t.dataset.i) * Paper.CW) * k })); });
  measure();
  // a row that cannot hold its names at 40 px gets smaller letters, down to the 34 px floor
  let shrunk = false;
  for (const row of rows) {
    const need = row.items.reduce((a, it) => a + it.w, 0) + (row.items.length - 1) * 10;
    if (need > hi - lo) { const size = Math.max(34, Math.floor(40 * (hi - lo) / need)); row.cord.style.setProperty('--tv-name-small', size + 'px'); shrunk = true; if (need * size / 40 > hi - lo + 4) misfits.push(`lobby names: a row needs ${Math.round(need * size / 40)} px and has ${hi - lo}`); }
  }
  if (shrunk) measure();
  for (const row of rows) {
    const it = row.items, total = it.reduce((a, b) => a + b.w, 0), gap = Math.max(8, Math.min(30, (hi - lo - total) / Math.max(1, it.length - 1)));
    let x = lo;
    for (const r of it) { r.x = Math.max(x, r.want - r.w / 2); x = r.x + r.w + gap; }
    let edge = hi;
    for (let i = it.length - 1; i >= 0; i--) { const r = it[i]; if (r.x + r.w > edge) r.x = edge - r.w; edge = r.x - gap; }
    for (const r of it) r.t.style.left = `${r.x.toFixed(1)}px`;
  }
  return misfits;
}

/* ---------- phone: the Census guess ---------- */
function phoneCensus(o = {}) {
  const me = Cast.players[(o.me || 3) - 1], mine = Cast.board('after').find((r) => r.p === me), guess = o.guess ?? 11;
  return `<div class="p-scene ph" style="--candle-x:46%;--candle-y:39%" data-guess="${guess}">
  <header class="ph-head">
    <p-hat class="ph-me-hat" player="${me.pid}" tilt="-5" seed="5745"></p-hat>
    <div class="ph-me p-paint" data-fit="16">${esc(me.name)}</div>
    <div class="ph-score p-paint"><b>${dg(mine.total)}</b><small>${mine.rank} of 16</small></div>
    <p-sheet class="ph-mission" role="button" tabindex="0" fold="0.74" tilt="1.6" seed="40">Mission</p-sheet>
  </header>
  <div class="ph-meta p-paint"><span>Question 4 of 5</span><p-timer badge seed="50">18 s</p-timer></div>
  <p-sheet class="ph-question" torn tilt="-0.5" seed="301"><p-stamp tilt="-5.5" seed="88">ANONYMOUS</p-stamp>Have you ever said "it works on my machine"?</p-sheet>
  <div class="ph-mine">
    <p-sheet class="ph-slip" fold="0.5" dull tilt="0.5" seed="60" lift="1.1"><span>Your answer is in.</span><span class="soft">Nobody sees it.</span></p-sheet>
    <p-sheet class="ph-change" role="button" tabindex="0" cut="5" tilt="-1.2" seed="63">Change answer</p-sheet>
  </div>
  <p class="ph-prompt p-paint">How many of the 16 of you said yes?</p>
  <div class="ph-dolls">
    <p-chain count="8" hats="${Math.min(8, guess)}" seed="1" tilt="0.2"></p-chain>
    <p-chain count="8" hats="${Math.max(0, guess - 8)}" seed="41" tilt="-0.2"></p-chain>
  </div>
  <div class="ph-guess">
    <p-sheet class="ph-key" role="button" tabindex="0" cut="8" tilt="1.1" seed="71" lift="1.7" aria-label="One fewer" data-step="-1"><i></i></p-sheet>
    <div class="ph-number"><p-word paper="straw" seed="907">${guess}</p-word></div>
    <div class="ph-of p-paint">of 16</div>
    <p-sheet class="ph-key" role="button" tabindex="0" cut="8" tilt="-0.9" seed="73" lift="1.7" aria-label="One more" data-step="1"><i class="plus"></i></p-sheet>
  </div>
  <p-sheet class="ph-send" role="button" tabindex="0" paper="straw" tilt="-0.4" seed="80" lift="2">Send guess</p-sheet>
</div>`;
}
/* The guess changes: the number is cut again and one hat goes on or comes off. */
function setGuess(scene, n) {
  const old = Number(scene.dataset.guess), next = Math.max(0, Math.min(16, n));
  if (next === old) return Promise.resolve(false);
  scene.dataset.guess = String(next);
  const chains = [...scene.querySelectorAll('.ph-dolls p-chain')];
  chains[0].setAttribute('hats', String(Math.min(8, next)));
  chains[1].setAttribute('hats', String(Math.max(0, next - 8)));
  scene.querySelector('.ph-number p-word').text = next;
  const hat = next > old ? chains[next > 8 ? 1 : 0]._hats[(next - 1) % 8] : null;
  return Parts.painted().then(() => { if (hat) Motion.drop(hat, 0, { steps: 3, height: 5, turn: 9 }); return true; });
}
function wirePhone(scene) {
  for (const b of scene.querySelectorAll('[role="button"]')) {
    b.addEventListener('pointerdown', () => { Motion.press(b); if (b.dataset.step) setGuess(scene, Number(scene.dataset.guess) + Number(b.dataset.step)); });
  }
  // the ten figures are traced from the font while nothing else is going on, so no tap has to wait for one
  const word = scene.querySelector('.ph-number p-word');
  let i = 0;
  const next = () => { if (!word.isConnected || i > 9) return; word.pretrace(String(i++)); setTimeout(next, 30); };
  Parts.painted().then(() => setTimeout(next, 200));
  return [];
}
/* Six taps on the keys and one on the button, 5 steps apart. */
async function taps(scene) {
  const keys = [...scene.querySelectorAll('.ph-key')], minus = keys[0], plus = keys[1];
  for (const key of [plus, plus, plus, minus, minus, plus]) {
    Motion.press(key);
    await setGuess(scene, Number(scene.dataset.guess) + Number(key.dataset.step));
    await Motion.steps(5);
  }
  Motion.press(scene.querySelector('.ph-send'));
  await Motion.steps(6);
  return { taps: 7 };
}

/* ---------- names that are too long for their place get smaller, down to a floor ---------- */
function fitNames(root) {
  const range = document.createRange();
  const wide = (el) => { range.selectNodeContents(el); return range.getBoundingClientRect().width; };
  const read = [...root.querySelectorAll('[data-fit]')].map((el) => ({ el, need: wide(el), have: el.getBoundingClientRect().width, size: parseFloat(getComputedStyle(el).fontSize) }));
  const small = read.filter((r) => r.need > r.have - 1);
  for (const r of small) r.el.style.fontSize = `${Math.max(Number(r.el.dataset.fit), Math.floor(r.size * (r.have - 2) / r.need * 10) / 10)}px`;
  return small.filter((r) => wide(r.el) > r.el.getBoundingClientRect().width + 0.5).map((r) => `"${r.el.textContent}" does not fit at ${r.el.dataset.fit} px`);
}

const BUILD = { scoreboard, answering, lobby, 'phone-census': phoneCensus };
const AFTER = { answering: fitWho, lobby: placeLobby, 'phone-census': wirePhone };
const MOVES = { scoreboard: beat, answering: answersArrive, 'phone-census': taps };

/* When is a scene really on the glass? The pieces are drawn by the graphics process after the script
   is done, so the script's own clock stops too early. A full stop in a corner of the table, added when
   the last piece is cut, is reported by the browser with the time of the frame that first showed it
   (Element Timing, Chrome and Edge). Other browsers give null. */
const glassWaits = new Map();
let glassMarks = 0;
const glassKnown = typeof PerformanceObserver === 'function' && (PerformanceObserver.supportedEntryTypes || []).includes('element');
if (glassKnown) new PerformanceObserver((list) => { for (const e of list.getEntries()) { const f = glassWaits.get(e.identifier); if (f) { glassWaits.delete(e.identifier); f(e.renderTime || e.startTime); } } }).observe({ type: 'element' });
function onGlass(table) {
  if (!glassKnown) return Promise.resolve(null);
  const id = `shown-${++glassMarks}`, el = document.createElement('i');
  el.className = 'p-mark'; el.setAttribute('elementtiming', id); el.textContent = '.';
  table.append(el);
  return Promise.race([new Promise((r) => glassWaits.set(id, r)), new Promise((r) => setTimeout(() => r(null), 2000))]).then((t) => { glassWaits.delete(id); el.remove(); return t; });
}

/* Puts a scene on the table. Resolves when every piece is painted and two frames have gone by.
   o.veil: the scene is cut out of sight, over the bare table, and Motion.scene() then drops it in.
   Out of sight means too faint to show, not hidden: a hidden canvas is not drawn at all, and the
   whole scene would then be drawn for the first time during the first frames of the drop. */
async function show(table, name, o = {}) {
  const t0 = performance.now(), cutBefore = Parts.stats.pieces;
  if (window.Motion) Motion.stopAll();
  for (const old of table.querySelectorAll(':scope > .p-scene')) old.remove();
  const tpl = document.createElement('template');
  tpl.innerHTML = BUILD[name](o).trim();
  const scene = tpl.content.firstElementChild;
  scene.dataset.scene = name;
  if (o.veil) scene.style.opacity = '0.001';
  for (const v of ['--candle-x', '--candle-y']) table.style.setProperty(v, scene.style.getPropertyValue(v));
  table.prepend(scene);
  const misfits = [...fitNames(scene), ...((AFTER[name] && AFTER[name](scene, o)) || [])];
  await Parts.painted();
  const cut = performance.now() - t0, seen = onGlass(table);
  await frame(); await frame();
  const shown = performance.now() - t0, at = await seen;
  return { scene, name, cut, shown, glass: at === null ? null : Math.max(cut, at - t0), pieces: Parts.stats.pieces - cutBefore, misfits };
}
/* A TV table is always 1920 by 1080 of its own pixels, and is scaled to the window. */
function fitStage(table) {
  const fit = () => {
    const s = Math.min(innerWidth / 1920, innerHeight / 1080);
    table.style.transform = Math.abs(s - 1) < 0.002 ? 'none' : `translate(${((innerWidth - 1920 * s) / 2).toFixed(1)}px, ${((innerHeight - 1080 * s) / 2).toFixed(1)}px) scale(${s.toFixed(5)})`;
  };
  fit();
  addEventListener('resize', fit);
}

return { show, fitStage, fitNames, BUILD, MOVES, beat, answersArrive, taps, setGuess, dg, esc };
})();
