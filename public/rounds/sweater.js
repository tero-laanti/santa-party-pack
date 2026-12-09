// Ugly Sweater: everyone knits a sweater on their phone, the next knitter writes
// its slogan, and the room votes for the ugliest.
//
// In paper (plan 5.1). A sweater is cut from its wool, with the ink and the stamps of its
// drawing on it, the stamps as paper cut-outs. PaperDraw (rounds/sweater-phone.js) cuts
// it, here and in the phone's drawing view; <sw-sweater> below is the piece that hangs one
// in a scene.
// - While the room knits, a blank sweater cut from birch is pegged on the washing line for
//   each drawing that comes in. While it writes slogans, a straw slip is pinned on one for
//   each slogan.
// - The catwalk hangs the sweaters on a line across the room, two to a screen with their
//   slogans under them, or four from 13 players on with their slogans beside them. Each
//   comes at the moment it always did.
// - The vote hangs eight to a page, with their numbers and slogans, and the pages turn as
//   they always did. The results list them most votes first, with who knitted each and who
//   wrote its slogan, and the winner gets a rosette.
// The phones use the built-in views: draw (paper, in phone.js), text and choice.
// The look is sweater.css. Every class of its own starts with sw-. The scenes follow the
// Census (census.js has the pattern): one string of markup a scene, the title top left,
// the corner top right, and pieces that come later cut ahead, out of sight.
'use strict';

const BOT_SLOGANS = [
  'Ho ho no', 'Knitted under protest', 'Santa saw your commits', 'All I want is a rollback',
  'Deck the halls with tech debt', 'Made by an elf on a deadline',
];

// PaperDraw is not in index.html yet: the round loads it.
const swReady = typeof PaperDraw !== 'undefined' ? Promise.resolve(true) : new Promise((resolve) => {
  const s = document.createElement('script');
  s.src = 'rounds/sweater-phone.js';
  s.onload = () => resolve(true);
  s.onerror = () => resolve(false);
  document.head.append(s);
});

// The drawings of the round on the table, by the number a sweater's data-i names.
const SW_DRAWINGS = [];
// <sw-sweater data-i seed pegs once> One of this round's sweaters, cut whole by PaperDraw.
// Its width comes from CSS and its height follows. With no data-i it is a blank cut from
// birch, for a sweater that is still a secret: the blanks come in three cuts, so a line of
// them costs three cuts and copies. pegs: it hangs on a washing line by two straw pegs, cut
// with it. once: it is the only one of its size, so the cut is not kept for another.
if (typeof Parts !== 'undefined' && !customElements.get('sw-sweater')) {
  customElements.define('sw-sweater', class extends Parts.Piece {
    build() { this.tiltFrom(1.2); }
    paint() {
      if (typeof PaperDraw === 'undefined') return;
      const i = this.getAttribute('data-i');
      const drawing = i === null ? null : SW_DRAWINGS[Number(i)] || null;
      this.put(PaperDraw.piece(drawing, this._w, { seed: drawing ? this._seed : 7100 + (this._seed % 3), pegs: this.hasAttribute('pegs'), once: this.hasAttribute('once') }));
    }
  });
}

// ---------- Sizes ----------
// A sweater is 930 by 757 units of a drawing: its height follows its width.
const swHigh = (w) => Math.round(w * 757 / 930);
const swTok = (name, or) => Paper.num(name, or);
const swSeed = (i) => 7300 + i;   // the same cut at every size, from the catwalk to the results

// ---------- Pieces that come later ----------
// Work done one job a frame once the scene has arrived, and only in a frame where nothing
// on the table moves: the sweaters are cut ahead, and the pages and looks that come later.
// add(job) queues one. finish() does what is left at once.
function swAhead(root) {
  const jobs = [];
  let over = false;
  let going = false;
  let arrived = false;
  const moving = () => typeof document.getAnimations === 'function' && document.getAnimations().some((a) => {
    if (a.playState !== 'running' || !a.effect || !a.effect.getTiming) return false;
    return a.effect.getTiming().iterations !== Infinity;   // the candle's flicker never stops
  });
  const soon = () => { going = true; requestAnimationFrame(() => setTimeout(next, 0)); };
  function next() {
    going = false;
    if (over || !root.isConnected) { over = true; return; }
    if (!jobs.length) return;
    if (!moving()) jobs.shift()();
    soon();
  }
  Promise.resolve(root.arrived).then((r) => { arrived = !!r; if (r && !going) soon(); });
  return {
    add(job) { jobs.push(job); if (arrived && !going && !over) soon(); },
    finish() { while (jobs.length && !over && root.isConnected) jobs.shift()(); },
  };
}
// A group comes in as a scene does: its pieces drop in their order and the painted words
// appear, close enough together that the last has landed within a second and a half.
function swIn(group, lead = 0) {
  if (!group || !group.isConnected) return Promise.resolve();
  group.style.opacity = '';
  const items = Motion.dropList(group);
  const gap = items.length > 1 ? Math.min(2, 12 / (items.length - 1)) : 0;
  return Promise.all(items.map((it, k) => {
    it.el.style.opacity = '';
    const at = lead + Math.round(k * gap);
    return it.kind === 'drop' ? Motion.drop(it.el, at) : Motion.appear(it.el, at);
  }));
}
// A group goes off the table, as a hand sweeps it. keep: it stays in the page, out of
// sight, to come back (a page of the vote comes round again).
function swOut(group, keep = false) {
  if (!group || !group.isConnected) return;
  Motion.sweep(group, { keep });
  if (keep && Motion.still()) group.style.opacity = '0';
}
// How many answers are in, each time the foot's count goes up ("3 of 8 are in."):
// onCount(from, to). Returns what stops it.
function swCount(onCount) {
  const box = document.getElementById('f-count');
  if (!box || typeof MutationObserver === 'undefined') return () => {};
  let seen = 0;
  const look = () => {
    const m = /^(\d+) of /.exec(box.textContent || '');
    const n = m ? Number(m[1]) : 0;
    if (n > seen) { const from = seen; seen = n; onCount(from, n); }
  };
  const mo = new MutationObserver(look);
  mo.observe(box, { childList: true, characterData: true, subtree: true });
  look();
  return () => mo.disconnect();
}
// The piece a slot of the washing line gets for an answer: what is 'sweater' (a blank one,
// with its pegs) or 'slip'. They are cut while the room answers, one a frame (swAhead), out
// of sight. swPut puts it in its slot if it is not there yet, and says whether it just did.
const swPiece = (slot, what) => slot.querySelector(what === 'slip' ? '.sw-slip' : 'sw-sweater');
function swPut(slot, what) {
  if (!slot || swPiece(slot, what)) return false;
  const seed = 7100 + Number(slot.dataset.s || 0) * 7;
  slot.insertAdjacentHTML('beforeend', what === 'slip'
    ? `<p-sheet class="sw-slip" paper="straw" cut="3" seed="${seed + 43}" tilt="${seed % 2 ? 7 : -6}" style="opacity:0.001"></p-sheet>`
    : swHung({ seed, hidden: true }));
  swSize(slot, Number(slot.dataset.w));
  return true;
}
// While the room answers: each slot's piece is cut ahead (on ahead, the scene's swAhead),
// and one comes in for each answer in, once the scene has arrived. Returns what stops it.
function swAsAnswered(root, what, ahead) {
  if (!root) return () => {};
  let stop = () => {};
  let over = false;
  const slots = [...root.querySelectorAll('.sw-slot')];
  for (const slot of slots) ahead.add(() => swPut(slot, what));
  Promise.resolve(root.arrived).then((r) => {
    if (!r || over) return;
    stop = swCount((from, to) => {
      for (let k = from; k < Math.min(to, slots.length); k++) {
        const slot = slots[k];
        const lead = (k - from) * 3;
        const go = () => { const p = swPiece(slot, what); if (p && slot.isConnected) Kit.bring(p, lead, what === 'slip' ? 'stick' : 'drop'); };
        if (swPut(slot, what)) Parts.painted().then(go); else go();
      }
    });
  });
  return () => { over = true; stop(); };
}
// The corner's count: its himmeli done as far as done, and its line.
function swCorner(root, done, line) {
  const h = root && root.querySelector('.p-corner p-himmeli');
  if (h && h.getAttribute('done') !== String(done)) { h.setAttribute('done', String(done)); Parts.request(h); }
  const p = root && root.querySelector('.p-corner > .p-paint');
  if (p) p.textContent = line;
}

// ---------- The washing line ----------
// A sweater on the line hangs in a stop 8 px high, which the twine runs through: hung by
// its shoulders, with a straw peg on each (cut with the sweater). swSize gives it its size.
// o: { i: its drawing (none for a blank), seed, hidden, once }.
function swHung(o) {
  return `<sw-sweater${o.i === undefined ? '' : ` data-i="${o.i}"`} seed="${o.seed}" pegs${o.once ? ' once' : ''}${o.hidden ? ' style="opacity:0.001"' : ''}></sw-sweater>`;
}
// The sizes and places inside a stop W px wide. Returns the sweater's height.
function swSize(stop, W) {
  const H = swHigh(W);
  const top = Math.round(4 - H * 0.045);   // the shoulders are on the twine
  stop.style.width = `${W}px`;
  stop.dataset.w = String(W);
  const sweater = stop.querySelector('sw-sweater');
  if (sweater) { sweater.style.width = `${W}px`; sweater.style.top = `${top}px`; }
  const slip = stop.querySelector('.sw-slip');
  if (slip) Object.assign(slip.style, { width: `${Math.round(W * 0.3)}px`, height: `${Math.round(W * 0.13)}px`, left: `${Math.round(W * 0.6)}px`, top: `${Math.round(top + H * 0.6)}px` });
  return H;
}
// A twine runs from just before its first stop to just past the middle of its last one,
// so each line has a small stop at each end, and the twine runs on past both end sweaters.
const SW_END = 16;
const swEnd = '<div class="p-stop sw-end"></div>';
// n slots on one line, or on two from six on: the markup, which swLay sizes. o.hung: a blank
// sweater hangs in each from the start; without it the slots are empty, for swPut.
function swLinesHtml(n, o = {}) {
  const lines = n <= 5 ? [n] : [Math.ceil(n / 2), Math.floor(n / 2)];
  let k = 0;
  return lines.map((count, l) => `<p-cord class="sw-line" seed="${7400 + l}">${swEnd}${Array.from({ length: count }, () => {
    const s = k++;
    return `<div class="p-stop sw-slot" data-s="${s}">${o.hung ? swHung({ seed: 7100 + s * 7 }) : ''}</div>`;
  }).join('')}${swEnd}</p-cord>`).join('');
}
// The lines take the room between the words above them and y 830, the top of the foot
// at its full 250 px: the sweaters as big as that room and the width let them be.
function swLay(root) {
  const body = root.querySelector('.sw-body');
  const top = Math.max(swTok('--sw-line-top', 396), body ? body.offsetTop + body.offsetHeight + 46 : 0);
  const bottom = 830;
  const cords = [...root.querySelectorAll('.sw-line')];
  const L = cords.length;
  if (!L) return;
  const per = Math.max(...cords.map((c) => c.querySelectorAll('.sw-slot').length));
  const gap = swTok('--sw-gap', 34);
  // the end stops and the twine past them: 38 px before the first, about 60 past the middle of the last
  const room = swTok('--tv-w', 1920) - 2 * swTok('--tv-edge-x', 64) - 2 * SW_END - 100;
  const peg = 18;
  const between = 30;
  const W = Math.floor(Math.min(swTok('--sw-line-most', 300), (room - (per + 1) * gap) / per, ((bottom - top) - L * peg - (L - 1) * between) / L / (757 / 930)));
  const H = swHigh(W);
  let y = top + Math.round(((bottom - top) - (L * (H + peg) + (L - 1) * between)) / 2) + peg;
  for (const cord of cords) {
    cord.style.top = `${y - 4}px`;
    cord.style.gap = `${gap}px`;
    for (const stop of cord.querySelectorAll('.sw-slot')) swSize(stop, W);
    y += H + peg + between;
  }
}

// ---------- The scenes ----------
const swTitle = '<p-word class="p-title" seed="61">Ugly Sweater</p-word>';

// 1. The room knits (the plan's tv-answering, with a washing line in the middle). The
//    blank sweaters are cut out of sight while the room knits, and one is pegged up on the
//    line for each drawing in.
function swKnitScene(n) {
  return `<div class="p-scene sw sw-knit" style="--candle-x:24%;--candle-y:40%">
    ${swTitle}
    <div class="sw-body">
      <p-sheet class="sw-q" torn tilt="-0.3" seed="7001"><span class="sw-qt">Knit the ugliest Christmas sweater you can.</span><p-stamp tilt="-5" seed="91">DRAFT</p-stamp></p-sheet>
      <div class="sw-say p-paint">Draw on your phone and add stamps. Then someone else writes the slogan.</div>
    </div>
    ${swLinesHtml(Math.max(1, n))}
  </div>`;
}
// Not enough sweaters: the head tonttu's line on a spruce note.
function swNoneScene() {
  return `<div class="p-scene sw sw-none">
    ${swTitle}
    <p-sheet class="sw-note" paper="spruce" tilt="-0.6" seed="7002">Not enough sweaters came in for a contest. Legal is relieved.</p-sheet>
  </div>`;
}
// 2. The slogans. Every sweater that came in hangs on the line, still blank, and a slip
//    is pinned on one for each slogan in.
function swSloganScene(n) {
  return `<div class="p-scene sw sw-slogans" style="--candle-x:24%;--candle-y:40%">
    ${swTitle}
    <div class="sw-body">
      <p-sheet class="sw-q" torn tilt="0.3" seed="7003"><span class="sw-qt">Someone knitted this for you. Give it a slogan.</span><p-stamp tilt="-5" seed="92">MARKETING</p-stamp></p-sheet>
      <div class="sw-say p-paint">The sweater is on your phone.</div>
    </div>
    ${swLinesHtml(n, { hung: true })}
  </div>`;
}

// 3. The catwalk, as the reveal grammar has it (plan 3.4): two to a screen, or four from 13
//    players on. A washing line runs across the room. Two: both hang on one line, each
//    slogan on a sheet under its sweater. Four: two lines with two each, each slogan on a
//    sheet beside its sweater. Each sweater comes at the moment it always did, and a new
//    screen begins with the next pair or four.
function swWalkPlan(n) {
  const ex = swTok('--tv-edge-x', 64);
  const tvW = swTok('--tv-w', 1920);
  if (n < 13) {
    const W = swTok('--sw-walk', 560);
    const H = swHigh(W);
    const between = 140;
    const under = 50;   // how far the slogan's sheet may reach past its sweater on each side
    const y = 206;
    const x0 = Math.round((tvW - (2 * W + between)) / 2);
    const xs = [x0, x0 + W + between];
    return { per: 2, W, H, ys: [y], xs, spots: xs.map((x) => ({ x, y, ux: x - under, uy: y - Math.round(H * 0.045) + H + 30, uw: W + 2 * under })) };
  }
  const W = swTok('--sw-walk-four', 400);
  const H = swHigh(W);
  const inset = 40;   // from the edge to the first sweater
  const side = 30;    // from a sweater to its slogan
  const between = 60;   // from a slogan to the next sweater
  const T = Math.floor((tvW - 2 * ex - 2 * inset - between) / 2 - W - side);
  const ys = [214, 214 + H + 72];
  const xs = [ex + inset, ex + inset + W + side + T + between];
  return { per: 4, W, H, ys, xs, spots: ys.flatMap((y) => xs.map((x) => ({ x, y, sx: x + W + side, sw: T }))) };
}
function swLook(item, i, p, o) {
  const at = p.spots[i % p.per];
  const top = at.y - Math.round(p.H * 0.045);   // where the sweater's own box starts
  const slogan = o.esc(item.slogan || 'No slogan. It speaks for itself.');
  const words = p.per === 4
    ? `<div class="sw-side" style="left:${at.sx}px;top:${top}px;width:${at.sw}px;height:${p.H}px"><p-sheet class="sw-tag4" seed="${7500 + i}" tilt="${i % 2 ? 0.8 : -0.7}"><span class="sw-tt">${slogan}</span></p-sheet></div>`
    : `<div class="sw-under" style="left:${at.ux}px;top:${at.uy}px;width:${at.uw}px"><p-sheet class="sw-tag2" seed="${7500 + i}" tilt="${i % 2 ? 0.6 : -0.6}"><span class="sw-tt">${slogan}</span></p-sheet></div>`;
  return `<div class="sw-look" data-n="${i}"${o.hidden ? ' style="opacity:0.001"' : ''}>
    <div class="sw-at" style="left:${at.x}px;top:${at.y - 4}px">${swHung({ i, seed: swSeed(i), once: true })}</div>
    ${words}
  </div>`;
}
// The lines run from edge to edge: a small stop at each end, and one where each sweater hangs.
function swWalkScene(items, p, esc) {
  const n = items.length;
  const ex = swTok('--tv-edge-x', 64);
  const tvW = swTok('--tv-w', 1920);
  const stop = (x, w) => `<div class="p-stop sw-stop" style="left:${x}px;width:${w}px"></div>`;
  const lines = p.ys.map((y, l) => `<p-cord class="sw-wline" seed="${7450 + l}" style="top:${y - 4}px">${stop(ex + 52, 8)}${p.xs.map((x) => stop(x, p.W)).join('')}${stop(tvW - ex - 80, 8)}</p-cord>`).join('');
  return `<div class="p-scene sw sw-walk" style="--candle-x:50%;--candle-y:40%">
    ${swTitle}
    ${Kit.corner(n, 1, `Sweater 1 of ${n}`)}
    ${lines}
    ${swLook(items[0], 0, p, { esc })}
  </div>`;
}
// Sizes the sweater of each look in root that has not been sized yet. A slogan under its
// sweater takes two lines at most, and one beside it four: a longer one is set smaller,
// down to 50 px under a sweater and 34 px beside one.
function swSizeLooks(root, p) {
  for (const at of root.querySelectorAll('.sw-look .sw-at')) {
    if (at.style.width) continue;
    swSize(at, p.W);
    const under = at.parentElement.querySelector('.sw-tag2');
    const side = at.parentElement.querySelector('.sw-tag4');
    if (under) Kit.fitStrip(under, '.sw-tt', { lines: 2, least: swTok('--tv-name', 50), leading: 1.2 });
    if (side) Kit.fitStrip(side, '.sw-tt', { lines: 4, least: swTok('--tv-label', 34), leading: 1.2 });
  }
}

// 4. The vote: eight to a page, in two rows, or up to four in one row of bigger ones. Each
//    has its number on a birch sticker and its slogan on a tag under it.
function swVoteSize(n) { return n <= 4 ? swTok('--sw-vote-one', 300) : swTok('--sw-vote', 200); }
function swVoteCell(item, items, W, esc) {
  const i = items.indexOf(item);
  return `<div class="sw-cell"><div class="sw-pic" style="width:${W}px;height:${swHigh(W)}px"><sw-sweater data-i="${i}" seed="${swSeed(i)}" style="width:${W}px"></sw-sweater><p-sticker class="sw-num" paper="birch" seed="${7800 + i}">${i + 1}</p-sticker></div><p-sheet class="sw-tag" seed="${7900 + i}" tilt="${i % 2 ? 0.6 : -0.6}">${esc(item.slogan || 'No slogan')}</p-sheet></div>`;
}
function swVotePage(list, k, o) {
  const cols = list.length <= 4 ? list.length : Math.ceil(list.length / 2);
  const cells = o.cells === false ? '' : list.map((item) => swVoteCell(item, o.items, o.W, o.esc)).join('');
  return `<div class="sw-page${list.length <= 4 ? ' sw-one' : ''}" data-k="${k}" data-w="${o.W}" style="grid-template-columns:repeat(${cols}, minmax(0, 1fr))${o.hidden ? ';opacity:0.001' : ''}">${cells}</div>`;
}
// A page of the vote stays above y 822, clear of the foot at its full 250 px: when its slogans
// take three lines, its sweaters are cut smaller. swAddCells adds cells at the size the page
// has now, and then fits it.
function swFitVote(page) {
  if (!page) return;
  const over = page.offsetTop + page.offsetHeight - 822;
  const pic = page.querySelector('.sw-pic');
  if (over <= 0 || !pic) return;
  const w = Math.max(120, Math.floor(pic.offsetWidth - (over / (page.classList.contains('sw-one') ? 1 : 2)) * 930 / 757) - 2);
  page.querySelectorAll('.sw-pic').forEach((one) => {
    one.style.width = `${w}px`;
    one.style.height = `${swHigh(w)}px`;
    const sw = one.querySelector('sw-sweater');
    if (sw) { sw.style.width = `${w}px`; if (sw._built) Parts.request(sw); }
  });
}
function swAddCells(page, list, items, esc) {
  if (!page || !list.length) return;
  const pic = page.querySelector('.sw-pic');
  const w = pic ? pic.offsetWidth : Number(page.dataset.w);
  page.insertAdjacentHTML('beforeend', list.map((item) => swVoteCell(item, items, w, esc)).join(''));
  swFitVote(page);
}
const swRange = (page, items) => {
  const first = items.indexOf(page[0]) + 1;
  return `Sweaters ${first} to ${first + page.length - 1} of ${items.length}`;
};
function swVoteScene(pages, items, esc) {
  const W = swVoteSize(items.length);
  return `<div class="p-scene sw sw-vote" style="--candle-x:50%;--candle-y:42%">
    ${swTitle}
    ${pages.length > 1 ? Kit.corner(pages.length, 1, swRange(pages[0], items)) : ''}
    <div class="sw-head p-paint">Which sweater wins the ugly contest?</div>
    ${swVotePage(pages[0], 0, { items, W, esc })}
  </div>`;
}

// 5. The results, most votes first: each sweater with its votes on a straw sticker, its
//    slogan, and who knitted it and who wrote the slogan. The winners' slogans are straw,
//    and their rosettes come last.
function swResultSize(n) { return n <= 4 ? swTok('--sw-result-one', 230) : swTok('--sw-result', 170); }
function swResultCell(item, o) {
  const i = o.items.indexOf(item);
  const W = o.W;
  const v = item.votes;
  const by = (label, pid) => `<div class="sw-credit p-paint"><span class="sw-by">${label}</span><span class="sw-name" data-fit="40">${o.who(pid)}</span></div>`;
  return `<div class="sw-result${item.win ? ' sw-win' : ''}">
    <div class="sw-pic" style="width:${W}px;height:${swHigh(W)}px"><sw-sweater data-i="${i}" seed="${swSeed(i)}" style="width:${W}px"></sw-sweater>${v ? `<p-sticker class="sw-votes" seed="${8000 + i}">${v} ${v === 1 ? 'vote' : 'votes'}</p-sticker>` : ''}${item.win ? `<p-shape class="sw-rosette" name="rosette" seed="${8100 + i}" style="opacity:0.001"></p-shape>` : ''}</div>
    <div class="sw-text"><p-sheet class="sw-slogan"${item.win ? ' paper="straw"' : ''} seed="${8200 + i}" tilt="${i % 2 ? 0.5 : -0.5}"><span class="sw-st">${o.esc(item.slogan || 'No slogan')}</span></p-sheet>${by('Knitted by', item.pid)}${item.by ? by('Slogan by', item.by) : ''}</div>
  </div>`;
}
function swResultPage(list, k, o) {
  const one = o.items.length <= 4;
  const rows = one ? list.length : Math.ceil(list.length / 2);
  const cells = o.cells === false ? '' : list.map((item) => swResultCell(item, o)).join('');
  return `<div class="sw-results${one ? ' sw-one' : ''}" data-k="${k}" style="grid-template-rows:repeat(${rows}, var(--sw-row, 222px))${o.hidden ? ';opacity:0.001' : ''}">${cells}</div>`;
}
function swResultScene(pages, o) {
  return `<div class="p-scene sw sw-reveal" style="--candle-x:30%;--candle-y:46%">
    <p-word class="p-title" seed="62">The ugliest sweater</p-word>
    ${pages.length > 1 ? Kit.corner(pages.length, 1, `Page 1 of ${pages.length}`) : ''}
    ${swResultPage(pages[0], 0, o)}
  </div>`;
}
// A slogan that does not fit on one line is set smaller, down to 34 px, so that a result
// with two lines of slogan and two credits still fits its row.
function swFitSlogans(root) {
  for (const sheet of root.querySelectorAll('.sw-slogan')) Kit.fitStrip(sheet, '.sw-st', { lines: 1, least: swTok('--tv-label', 34), leading: 1.15 });
}

ROUNDS.sweater = {
  id: 'sweater',
  name: 'Ugly Sweater',
  blurb: 'Knit an ugly sweater and let someone else write its slogan.',
  intro: [
    'Marketing wants a new company Christmas sweater and has asked the staff to design it. Legal has asked for something tasteful.',
    'Knit the ugliest sweater you can on your phone. Someone else writes its slogan, and the room votes for the best one.',
  ],
  mins: 4,
  on: true,
  kind: 'round',
  async run(api) {
    const { esc } = api;
    await swReady;
    SW_DRAWINGS.length = 0;

    // 1. Everyone knits a sweater, and a blank one is pegged on the line for each that comes in.
    const crew = api.players();
    const knit = api.show(swKnitScene(crew.length), {
      after: (scene) => { Kit.fitStrip(scene.querySelector('.sw-q'), '.sw-qt'); swLay(scene); },
    });
    const pegging = swAsAnswered(knit, 'sweater', knit && swAhead(knit));
    let drawn;
    try {
      drawn = await api.ask(crew,
        () => ({ kind: 'draw', prompt: 'Knit the ugliest Christmas sweater you can.' }),
        { seconds: 90 });
    } finally {
      pegging();
    }
    const items = api.shuffle([...drawn].map(([pid, drawing]) => ({ pid, drawing, slogan: '', by: null, votes: 0 })));
    items.forEach((item, i) => { SW_DRAWINGS[i] = item.drawing; });
    if (items.length < 2) {
      api.show(swNoneScene());
      await api.sleep(3500);
      return;
    }
    const n = items.length;
    const pages = inPages(items, 8);
    const walk = swWalkPlan(n);
    const voteW = swVoteSize(n);
    const resultW = swResultSize(n);

    // 2. Each sweater goes to the next knitter, who sees it and writes its slogan. Meanwhile
    //    the sweaters are cut ahead at the sizes the catwalk, the vote and the results hang them.
    const slog = api.show(swSloganScene(n), {
      after: (scene) => { Kit.fitStrip(scene.querySelector('.sw-q'), '.sw-qt'); swLay(scene); },
    });
    const ahead = slog && swAhead(slog);
    const pinning = swAsAnswered(slog, 'slip', ahead);
    if (slog) {
      ahead.add(() => PaperDraw.warm());
      items.slice(0, walk.per).forEach((item, i) => ahead.add(() => PaperDraw.prepare(item.drawing, walk.W, { seed: swSeed(i), pegs: true })));
      items.forEach((item, i) => ahead.add(() => PaperDraw.prepare(item.drawing, voteW, { seed: swSeed(i) })));
      items.forEach((item, i) => ahead.add(() => PaperDraw.prepare(item.drawing, resultW, { seed: swSeed(i) })));
    }
    const passed = new Map(items.map((item, i) => [items[(i + 1) % items.length].pid, item]));
    let slogans;
    try {
      slogans = await api.ask(api.players(), (p) => {
        const item = passed.get(p.pid);
        return item
          ? { kind: 'text', prompt: 'Write the slogan for this sweater.', drawing: item.drawing, placeholder: 'Ho ho no', idea: BOT_SLOGANS[Math.floor(Math.random() * BOT_SLOGANS.length)], max: 50 }
          : null;
      }, { seconds: 50, botLines: BOT_SLOGANS });
    } finally {
      pinning();
    }
    for (const [pid, text] of slogans) {
      passed.get(pid).slogan = text;
      passed.get(pid).by = pid;
    }

    // 3. The catwalk: two to a screen, or four from 13 on, one more every 4.5 s. The next
    //    look is cut while this one hangs, out of sight.
    const root = api.show(swWalkScene(items, walk, esc), { after: (scene) => swSizeLooks(scene, walk) });
    const walkAhead = root ? swAhead(root) : null;
    const lookOf = (i) => root && root.querySelector(`.sw-look[data-n="${i}"]`);
    const cutLook = (i) => {
      if (!walkAhead || i >= n) return;
      if (i >= walk.per) walkAhead.add(() => PaperDraw.prepare(items[i].drawing, walk.W, { seed: swSeed(i), pegs: true }));
      walkAhead.add(() => {
        if (!root.isConnected || lookOf(i)) return;
        root.insertAdjacentHTML('beforeend', swLook(items[i], i, walk, { esc, hidden: true }));
        swSizeLooks(root, walk);
      });
    };
    cutLook(1);
    api.sound('slide');
    await api.sleep(4500);
    for (let i = 1; i < n; i++) {
      if (root && root.isConnected) {
        if (walkAhead) walkAhead.finish();
        const fresh = i % walk.per === 0;
        if (fresh) for (const old of root.querySelectorAll('.sw-look')) if (Number(old.dataset.n) < i) swOut(old);
        let look = lookOf(i);
        if (!look) {   // not cut yet: it is cut now, and comes in once it is
          root.insertAdjacentHTML('beforeend', swLook(items[i], i, walk, { esc, hidden: true }));
          swSizeLooks(root, walk);
          look = lookOf(i);
          Parts.painted().then(() => swIn(look, fresh ? 3 : 0));
        } else swIn(look, fresh ? 3 : 0);
        swCorner(root, i + 1, `Sweater ${i + 1} of ${n}`);
        cutLook(i + 1);
      }
      api.sound('slide');
      await api.sleep(4500);
    }

    // 4. All of them on the rack, and the vote. Up to four hang in one row and up to eight
    // in two. More than eight go on pages of up to eight, which turn while the room votes,
    // so every slogan stays large enough to read. A sweater keeps its number on every page.
    let rack = null;
    let showing = 0;
    const pageOf = (k) => rack && rack.querySelector(`.sw-page[data-k="${k}"]`);
    const stopPages = turnPages(pages.length, (k) => {
      if (k === 0 && !rack) {
        rack = api.show(swVoteScene(pages, items, esc), { after: (scene) => swFitVote(scene.querySelector('.sw-page')) });
        if (rack && pages.length > 1) {
          const ahead = swAhead(rack);
          for (let p = 1; p < pages.length; p++) {
            ahead.add(() => rack.insertAdjacentHTML('beforeend', swVotePage(pages[p], p, { items, W: voteW, esc, hidden: true, cells: false })));
            for (const item of pages[p]) ahead.add(() => swAddCells(pageOf(p), [item], items, esc));
          }
        }
        return;
      }
      if (!rack || !rack.isConnected) return;
      let next = pageOf(k);
      if (!next) {
        rack.insertAdjacentHTML('beforeend', swVotePage(pages[k], k, { items, W: voteW, esc, hidden: true }));
        next = pageOf(k);
        swFitVote(next);
      } else if (next.children.length < pages[k].length) swAddCells(next, pages[k].slice(next.children.length), items, esc);   // only partly cut: the rest now
      swOut(pageOf(showing), true);
      Parts.painted().then(() => swIn(next, 3));
      swCorner(rack, k + 1, swRange(pages[k], items));
      showing = k;
    });

    // Nobody votes for a sweater they knitted or captioned. In a tiny room
    // that leaves a single choice, so there only your own knitting is out.
    const ballots = new Map();
    let votes;
    try {
      votes = await api.ask(api.players(), (p) => {
        let open = items.filter((item) => item.pid !== p.pid && item.by !== p.pid);
        if (open.length < 2) open = items.filter((item) => item.pid !== p.pid);
        if (!open.length) return null;
        ballots.set(p.pid, open);
        return vote('Which sweater wins the ugly contest?', open, items, (item) => item.slogan || 'No slogan');
      }, { seconds: 40 });
    } finally {
      stopPages();
    }
    for (const [pid, index] of votes) ballots.get(pid)[index].votes++;
    // A vote pays the knitter and the slogan writer the same.
    const per = api.votePay(100, ballots.size);
    const best = Math.max(...items.map((item) => item.votes));
    for (const item of items) {
      item.win = best > 0 && item.votes === best;
      api.score(item.pid, item.votes * per);
      if (item.by) api.score(item.by, item.votes * per);
      if (item.win) api.award?.('Ugliest sweater', item.pid, `${item.votes} ${item.votes === 1 ? 'vote' : 'votes'}`);
    }
    api.sound('win');
    // The results, most votes first, so the winners open; a big room gets its pages again.
    const ranked = inPages([...items].sort((a, b) => b.votes - a.votes || items.indexOf(a) - items.indexOf(b)), 8);
    const who = (pid) => { const p = api.get(pid); return esc(p ? p.name : 'Someone who left'); };
    const ro = { items, W: resultW, esc, who };
    const res = api.show(swResultScene(ranked, ro), { after: swFitSlogans });
    const resPage = (k) => res && res.querySelector(`.sw-results[data-k="${k}"]`);
    // The rosettes land last, once the page is down.
    const rosettes = (page, lead) => page.querySelectorAll('.sw-rosette').forEach((r, j) => Kit.bring(r, lead + j * 2).then(() => { if (r.isConnected) Motion.hop(r); }));
    if (res) {
      res.arrived.then((r) => { if (r) rosettes(resPage(0), 0); });
      const ahead = swAhead(res);
      for (let k = 1; k < ranked.length; k++) {
        ahead.add(() => res.insertAdjacentHTML('beforeend', swResultPage(ranked[k], k, { ...ro, hidden: true, cells: false })));
        for (const item of ranked[k]) {
          ahead.add(() => {
            const page = resPage(k);
            if (!page) return;
            page.insertAdjacentHTML('beforeend', swResultCell(item, ro));
            Parts.fitNames(page.lastElementChild);
            swFitSlogans(page.lastElementChild);
          });
        }
      }
    }
    const reveal = (k) => {
      if (!res || !res.isConnected) return;
      let page = resPage(k);
      if (!page || page.children.length < ranked[k].length) {
        if (page) page.remove();
        res.insertAdjacentHTML('beforeend', swResultPage(ranked[k], k, { ...ro, hidden: true }));
        page = resPage(k);
        Parts.fitNames(page);
        swFitSlogans(page);
      }
      swOut(resPage(k - 1));
      Parts.painted().then(() => swIn(page, 3).then(() => rosettes(page, 0)));
      swCorner(res, k + 1, `Page ${k + 1} of ${ranked.length}`);
    };
    // Each knitter hears how their own sweater did, and the one they wrote the
    // slogan for: the votes and the points of each.
    const got = (count) => `${count} ${count === 1 ? 'vote' : 'votes'}, for ${count * per} points`;
    for (const mine of items) {
      const p = api.get(mine.pid);
      if (!p) continue;
      const theirs = items.find((item) => item.by === mine.pid);
      const total = mine.votes + (theirs ? theirs.votes : 0);
      let text;
      if (!total) text = `Nobody voted for your sweater${theirs ? ' or your slogan' : ''}. Legal calls that tasteful.`;
      else if (!theirs) text = `Your sweater got ${got(mine.votes)}.`;
      else if (!mine.votes) text = `The sweater with your slogan got ${got(theirs.votes)}. Your own got none.`;
      else text = `Your sweater got ${got(mine.votes)}. The one with your slogan got ${theirs.votes ? got(theirs.votes) : 'none'}.`;
      api.view(p, api.wait(total ? `+${total * per}` : 'No votes', text));
    }
    await api.sleep(10000);
    for (let k = 1; k < ranked.length; k++) {
      reveal(k);
      await api.sleep(8000);
    }
    PaperDraw.clear();
  },
};
