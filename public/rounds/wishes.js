// Secret Santa: up to eight players make a wish, the others grant each
// wish with a catch, and the room votes for the best catch of each wish. The
// phones use the frame's own screens: text to write and choice to vote. The look is
// wishes.css.
//
// The scenes are paper, built as Santa's Census is (census.js explains how):
// - While the wishes are written, the opening of the wish lies on a torn birch strip
//   with the screen's stamp, and a folded birch slip lands on the table for every wish
//   that comes in. In a big room the elves Santa picked hang on twine by their tags.
// - While the catches are written, the strip says what to do, an example lies under it
//   (a wish slip with its catch pinned on), and a torn note lands for every catch in.
// - Then one wish at a time: the wish on a birch slip with its wisher's tag, and its
//   catches on torn birch notes pinned to the slip's edge, each pin carrying the number
//   the phones show. More than five turn in pages while the room reads and votes.
// - The reveal: the same slip, and the catches again, most votes first, each with its
//   writer's tag and the votes stuck beside it. The best is straw, and its rosette lands
//   last. A catch nobody voted for lies dull.
// While the phones answer, everything stays above y 812 (--ws-floor), so it also clears
// the plan's 250 px foot. Every name at the top level starts with ws (WS_ for lists).
'use strict';

const WS_BOT_WISHES = [
  'I wish I was taller', 'I wish for a quiet open office', 'I wish my tests were green',
  'I wish I could fly', 'I wish for unlimited coffee', 'I wish every meeting was an email',
];
const WS_BOT_CATCHES = [
  'You do, but only on Mondays.', 'Granted, but it is now legally a reindeer.',
  'Done. It lasts eleven seconds.', 'You get it, and so does everyone you dislike.',
  'Granted, but it smells of gingerbread forever.', 'It works, but only while you sing.',
];

// Hands each player `each` wishes to twist, never their own. The players walk
// round the circle of wishes from evenly spaced starting points, so every wish
// gets about the same number of catches.
function wsDeal(players, wishes, each, shuffle) {
  const hands = new Map();
  const k = wishes.length;
  shuffle(players).forEach((p, j, all) => {
    const start = Math.floor((j * k) / all.length);
    const hand = [];
    for (let step = 0; step < k && hand.length < each; step++) {
      const wish = wishes[(start + step) % k];
      if (wish.pid !== p.pid) hand.push(wish);
    }
    hands.set(p.pid, hand);
  });
  return hands;
}

// ---------- Small helpers ----------
const wsTok = (name, or) => Paper.num(name, or);
// A wish ends its own sentence.
const wsSaid = (text) => (/[.!?…]$/.test(text) ? text : `${text}.`);
const wsVotes = (n) => `${n} ${n === 1 ? 'vote' : 'votes'}`;
// A small turn for note k, the same each time that note is shown.
const wsTilt = (k) => [-0.5, 0.35, -0.25, 0.45, -0.4, 0.3, -0.2, 0.5][k % 8];
const wsTitle = '<p-word class="p-title" seed="47">Secret Santa</p-word>';
// The corner's diamonds, smaller from eight on, so they keep clear of the long title.
function wsCorner(units, done, line) {
  const html = Kit.corner(units, done, line);
  return units < 8 ? html : html.replace(/style="width:\d+px"/, `style="width:${units * 34}px"`);
}
// Up to five catches share a screen while the room reads them and votes, and the reveal
// shows five. A long catch takes the room of two or three: a page holds about ten lines
// of words (a line being some 44 letters), so it ends above the foot at a size the sofa reads.
const WS_PAGE = 5;
const WS_PAGE_LINES = 10;
const wsLines = (c) => Math.max(1, Math.ceil(String(c.text).length / 44));
function wsPages(list) {
  const pages = [];
  let page = [];
  let lines = 0;
  for (const c of list) {
    if (page.length && (page.length >= WS_PAGE || lines + wsLines(c) > WS_PAGE_LINES)) { pages.push(page); page = []; lines = 0; }
    page.push(c);
    lines += wsLines(c);
  }
  if (page.length) pages.push(page);
  return pages;
}

// <ws-pin> The pin that holds a catch to its wish: a round head of snow paper, cut in
// a few facets as scissors cut a circle, with the catch's number printed on it in ink.
// It is only a trim, so it may be snow. Its size comes from CSS.
if (typeof Parts !== 'undefined' && !customElements.get('ws-pin')) {
  customElements.define('ws-pin', class extends Parts.Piece {
    build() { this.tiltFrom(0); }
    paint() {
      const w = this._w;
      const h = this._h;
      const R = Paper.RNG(this._seed + 4900);
      const r = Math.min(w, h) / 2;
      const facets = 12;
      const ring = [];
      for (let i = 0; i < facets; i++) {
        const a = (i + R.sym(0.18)) / facets * Math.PI * 2;
        const at = r * (0.97 + R.sym(0.03));
        ring.push([w / 2 + Math.cos(a) * at, h / 2 + Math.sin(a) * at]);
      }
      this.put(Paper.paintPiece([{ polys: [ring], paper: 'snow', lift: 1.9, ao: 0.14, aoBlur: 4, seed: this._seed + 1, grainRot: 0, wave: 0.04 }], this.light()));
    }
  });
}

// ---------- Pieces that land as answers come in ----------
// How many answers are in, each time the foot's count goes up ("3 of 8 are in."):
// onCount(from, to). Returns what stops it.
function wsCount(onCount) {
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
// The pieces of root's .ws-pile were cut with the scene, out of sight. Once it has
// arrived, one lands for each answer in. Returns what stops the watching.
function wsLandAsAnswered(root) {
  if (!root) return () => {};
  const pieces = [...root.querySelectorAll('.ws-pile > .p-piece')];
  let stop = () => {};
  let over = false;
  Promise.resolve(root.arrived).then((r) => {
    if (!r || over) return;
    stop = wsCount((from, to) => {
      for (let k = from; k < Math.min(to, pieces.length); k++) Kit.bring(pieces[k], (k - from) * 2);
    });
  });
  return () => { over = true; stop(); };
}
// n pieces for the pile, out of sight: folded wish slips, or torn catch notes. A few
// short ink lines on each say there is writing on it.
function wsPile(n, kind) {
  const R = Paper.RNG(4750 + n + (kind === 'note' ? 100 : 0));
  return Array.from({ length: n }, (_, k) => {
    const lines = [0.82, 0.64, 0.74].slice(0, kind === 'note' ? 2 : 3).map((w) => `<i class="ws-ink" style="width:${Math.round((w + R.sym(0.12)) * 100)}%"></i>`).join('');
    const turn = (R.sym(7)).toFixed(1);
    return kind === 'note'
      ? `<p-sheet class="ws-scrap" torn tilt="${turn}" seed="${4600 + k * 7}" style="opacity:0.001">${lines}</p-sheet>`
      : `<p-sheet class="ws-fold" fold="0.52" tilt="${turn}" seed="${4500 + k * 7}" style="opacity:0.001">${lines}</p-sheet>`;
  }).join('');
}

// ---------- The scenes ----------

// 1. The wishes are written. The opening on its strip with the stamp, what to do, in a big
//    room the elves Santa picked, and the pile where a folded slip lands for each wish in.
function wsWishScene(o, esc) {
  const tags = o.picked.map((p, k) => `<p-tag class="small" player="${esc(p.pid)}" seed="${9400 + k * 13}"><span class="name" data-fit="34">${esc(p.name)}</span></p-tag>`).join('');
  return `<div class="p-scene ws ws-write" style="--candle-x:24%;--candle-y:36%">
    ${wsTitle}
    <div class="ws-body">
      <p-sheet class="ws-strip" torn tilt="-0.3" seed="4701"><span class="ws-st">Dear Santa, I wish…</span><p-stamp ink tilt="-5" seed="95">TERMS APPLY</p-stamp></p-sheet>
      <div class="ws-say p-paint">${o.everyone ? 'Make a wish on your phone, and keep it short.' : 'Keep it short.'} A few of the others will grant it.</div>
      ${o.everyone ? '' : `<div class="ws-label p-paint">Santa picked these elves to make a wish</div><p-cord class="ws-picked" seed="9390">${tags}</p-cord>`}
      <div class="ws-pile" style="--ws-cols:${o.n <= 5 ? o.n : Math.ceil(o.n / 2)}">${wsPile(o.n, 'fold')}</div>
    </div>
  </div>`;
}

// A wish on its slip with its catches pinned to the slip's right edge: the read, the vote
// and the reveal all lay it out so. o.wish: the wish's words. o.who: the wisher's tag, or ''.
// o.rows: the markup of each catch's row. o.tail: what goes under the catches.
function wsBoard(o) {
  return `<div class="ws-board${o.cls ? ` ${o.cls}` : ''}">
      <p-sheet class="ws-wish" tilt="-0.4" seed="${o.seed}"><span class="ws-wt">${o.wish}</span></p-sheet>
      ${o.who || ''}
      <div class="ws-notes">${o.rows}</div>
      ${o.tail || ''}
    </div>`;
}
// One catch: its torn note, and the pin through its left end with the number the phones
// show (no number when it is the only one). o.under: what hangs under the note.
function wsRow(text, num, k, o = {}) {
  const paper = o.win ? ' paper="straw"' : '';
  return `<div class="ws-row${o.win ? ' ws-win' : ''}"${o.votes !== undefined ? ` data-votes="${o.votes}"` : ''}>
        <p-sheet class="ws-note" torn${paper}${o.dull ? ' dull' : ''} tilt="${wsTilt(k)}" seed="${4800 + k * 3}"><ws-pin seed="${4850 + k}"${num ? '' : ' class="ws-plain"'}>${num ? `<span>${num}</span>` : ''}</ws-pin><span class="ws-nt">${text}</span></p-sheet>
        ${o.under || ''}
        ${o.win ? `<p-shape class="ws-rosette" name="rosette" size="96" seed="${7350 + k * 11}" style="opacity:0.001"></p-shape>` : ''}
      </div>`;
}

// The catches written in the steps before this one: a stack of torn notes for each step,
// pinned together, beside the example. The first step has none, the next one stack more.
function wsStacks(done) {
  return done.map((count, m) => {
    const R = Paper.RNG(4950 + m * 17);
    const notes = Array.from({ length: Math.min(count, 6) }, (_, k) => `<p-sheet class="ws-scrap" torn tilt="${R.sym(9).toFixed(1)}" seed="${4960 + m * 31 + k * 5}" style="left:${Math.round(R.sym(10))}px;top:${k * 7}px"><i class="ws-ink" style="width:${Math.round(70 + R.sym(12))}%"></i><i class="ws-ink" style="width:${Math.round(55 + R.sym(12))}%"></i></p-sheet>`).join('');
    return count ? `<div class="ws-stack">${notes}<ws-pin class="ws-plain" seed="${4990 + m}"></ws-pin></div>` : '';
  }).join('');
}

// 2. The catches are written, one wish each at a time. The strip says what to do, with the
//    screen's stamp. Under it lies an example, as the wishes will be shown: a wish slip
//    with its catch pinned on, and beside it a stack of the catches of each step before.
//    Then the pile where a torn note lands for each catch in. done: how many came in each
//    step before.
function wsGrantScene(n, each, count, done = []) {
  return `<div class="p-scene ws ws-grant" style="--candle-x:24%;--candle-y:36%">
    ${wsTitle}
    ${Kit.corner(each, n + 1, `Wish ${n + 1} of ${each}`)}
    <div class="ws-body">
      <p-sheet class="ws-strip" torn tilt="0.3" seed="${4702 + n}"><span class="ws-st">Grant the wish on your phone, but ruin it.</span><p-stamp ink tilt="-5" seed="96">FINE PRINT</p-stamp></p-sheet>
      <div class="ws-eg">
        <div class="ws-label p-paint">For example</div>
        <div class="ws-egrow">
          ${wsBoard({ cls: 'ws-small', seed: 4790, wish: 'I wish I was taller.', rows: wsRow('You are. You\'re now 2.8 metres tall.', 0, 5) })}
          <div class="ws-done">${wsStacks(done)}</div>
        </div>
      </div>
      <div class="ws-pile ws-scraps${count > 8 ? ' ws-many' : ''}" style="--ws-cols:${count <= 8 ? count : Math.ceil(count / 2)}">${wsPile(count, 'note')}</div>
    </div>
  </div>`;
}

// The wisher's tag under the wish slip.
function wsWho(wish, api) {
  const p = api.get(wish.pid);
  return `<p-tag class="ws-who small"${p ? ` player="${api.esc(wish.pid)}"` : ''} seed="${9450 + (wish.n || 0)}"><span class="name" data-fit="34">${api.esc(p ? p.name : 'Someone who left')}</span></p-tag>`;
}

// 3. One wish is read out, and then voted on: its slip, its wisher, and up to five of its
//    catches. More turn in pages, and the line under them says which.
function wsReadScene(o, api) {
  const { esc } = api;
  const first = o.list.indexOf(o.page[0]) + 1;
  const many = o.list.length > 1;
  const rows = o.page.map((c) => wsRow(esc(c.text), many ? o.list.indexOf(c) + 1 : 0, o.list.indexOf(c))).join('');
  const tail = o.pages > 1 ? `<div class="ws-pager p-paint">Catches ${first} to ${first + o.page.length - 1} of ${o.list.length}</div>` : '';
  return `<div class="p-scene ws ws-read" style="--candle-x:22%;--candle-y:42%">
    ${wsTitle}
    ${wsCorner(o.of, o.i + 1, `Wish ${o.i + 1} of ${o.of}`)}
    ${wsBoard({ cls: o.pages > 1 ? 'ws-paged' : '', seed: 4760 + o.i, wish: esc(wsSaid(o.wish.text)), who: wsWho(o.wish, api), rows, tail })}
  </div>`;
}

// 4. The reveal of one wish: the catches again, most votes first, each with its writer's
//    tag under it and the votes stuck beside the tag, and the wisher's own pick marked.
//    The best is straw, and its rosette waits out of sight until the rest has landed.
//    The first page's worth of them, most votes first (see wsPages), and a line for the rest.
function wsRevealScene(o, api) {
  const { esc } = api;
  const ranked = [...o.list].sort((a, b) => b.votes - a.votes || o.list.indexOf(a) - o.list.indexOf(b));
  const shown = wsPages(ranked)[0];
  const rest = ranked.slice(shown.length);
  const got = rest.filter((c) => c.votes > 0).length;
  const none = rest.length - got;
  const many = o.list.length > 1;
  const wisher = api.get(o.wish.pid);
  const rows = shown.map((c) => {
    const k = o.list.indexOf(c);
    const p = api.get(c.pid);
    const stickers = `${c.votes ? `<p-sticker seed="${8620 + k}">${wsVotes(c.votes)}</p-sticker>` : ''}${c.pick && wisher ? `<p-sticker class="ws-pick" paper="birch" seed="${8640 + k}"><span data-fit="34">${esc(wisher.name)}'s pick</span></p-sticker>` : ''}`;
    const under = `<div class="ws-by"><p-tag class="small"${p ? ` player="${esc(c.pid)}"` : ''}${c.win ? ' paper="straw"' : ''} seed="${9500 + k * 13}"><span class="name" data-fit="34">${esc(p ? p.name : 'Someone who left')}</span></p-tag>${stickers}</div>`;
    return wsRow(esc(c.text), many ? k + 1 : 0, k, { win: c.win, dull: !c.votes, under, votes: c.votes });
  }).join('');
  const line = wsMore(got, none);
  const tail = `<div class="ws-pager p-paint" data-got="${got}" data-none="${none}">${line}</div>`;
  return `<div class="p-scene ws ws-reveal" style="--candle-x:22%;--candle-y:42%">
    ${wsTitle}
    ${wsCorner(o.of, o.i + 1, `Wish ${o.i + 1} of ${o.of}`)}
    ${wsBoard({ cls: 'ws-shown', seed: 4760 + o.i, wish: esc(wsSaid(o.wish.text)), who: wsWho(o.wish, api), rows, tail })}
  </div>`;
}

// The line under a reveal for the catches it has no room for.
function wsMore(got, none) {
  const more = (n) => `${n} more ${n === 1 ? 'catch' : 'catches'}`;
  return got && none ? `${more(got)} got votes too, and ${none} got none.` : got ? `${more(got)} got votes too.` : none ? `${more(none)} got no votes.` : '';
}

// Too few wishes: the head tonttu's line on a spruce note, where the strip lay.
function wsNoneScene(line, esc) {
  return `<div class="p-scene ws ws-none" style="--candle-x:30%;--candle-y:44%">
    ${wsTitle}
    <p-sheet class="ws-tonttu" paper="spruce" tilt="0.6" seed="2207">${esc(line)}</p-sheet>
  </div>`;
}

// ---------- Fitting the words ----------
// All the sheets get 2 px smaller together, down to least, until fits() says yes.
function wsShrink(sheets, fits, least) {
  for (let guard = 0; guard < 24 && !fits(); guard++) {
    let smaller = false;
    for (const s of sheets) {
      const size = parseFloat(getComputedStyle(s).fontSize);
      if (size - 2 >= least) { s.style.fontSize = `${size - 2}px`; smaller = true; }
    }
    if (!smaller) return;
  }
}
// A board: the wish takes four lines at most, a catch two, and the whole board ends above floor.
// A board of four catches or fewer starts bigger (ws-roomy), and a board that ends well above
// the floor lies in the middle of the room under the title.
function wsFitBoard(scene, floor, centre = false) {
  const board = scene.querySelector('.ws-board');
  if (!board) return;
  // pages that turn keep the wish where it lies: they stay at the top, at the usual size
  if (board.classList.contains('ws-paged')) centre = false;
  const wish = board.querySelector('.ws-wish');
  const notes = [...board.querySelectorAll('.ws-note')];
  const bottom = () => board.offsetTop + board.offsetHeight;
  const fit = () => {
    Kit.fitStrip(wish, '.ws-wt', { lines: 4, least: wsTok('--ws-least', 40) });
    for (const s of notes) Kit.fitStrip(s, '.ws-nt', { lines: 2, least: wsTok('--ws-least', 40), leading: 1.15 });
  };
  const shown = board.classList.contains('ws-shown');
  if (centre && notes.length <= 4) board.classList.add('ws-roomy');
  fit();
  if (shown) wsSide(board);
  // bigger only where it fits as it is: otherwise the usual size, fitted again
  if (board.classList.contains('ws-roomy') && bottom() > floor) {
    board.classList.remove('ws-roomy');
    for (const s of [wish, ...notes]) s.style.fontSize = '';
    fit();
    if (shown) wsSide(board);
  }
  wsShrink(notes, () => bottom() <= floor, wsTok('--ws-least', 40));
  // a reveal keeps its catches at 40 px: the last ones go to the line under them instead
  if (shown) wsDrop(board, () => bottom() <= floor);
  else wsShrink(notes, () => bottom() <= floor, wsTok('--tv-label', 34));
  if (centre && bottom() < floor) board.style.top = `${Math.round(board.offsetTop + (floor - bottom()) / 2)}px`;
}
// On a reveal a catch that fits on one line beside its writer's tag and stickers has them
// at the right end of its own note, so it takes one line of the board, not two.
function wsSide(board) {
  for (const row of board.querySelectorAll('.ws-row')) {
    const note = row.querySelector('.ws-note');
    const by = row.querySelector('.ws-by');
    const words = note && note.querySelector('.ws-nt');
    if (!by || !words) continue;
    row.classList.remove('ws-side');
    note.style.paddingRight = '';
    const size = parseFloat(getComputedStyle(note).fontSize);
    row.classList.add('ws-side');
    note.style.paddingRight = `${Math.ceil(by.offsetWidth) + (row.classList.contains('ws-win') ? 130 : 34) + 28}px`;
    if (Math.round(words.offsetHeight / (size * 1.15)) > 1) {
      row.classList.remove('ws-side');
      note.style.paddingRight = '';
    }
  }
}
// The lowest catches of a reveal go, one at a time, until the board fits, and the line
// under it counts them in. The best ones are first, so one of them always stays.
function wsDrop(board, fits) {
  const pager = board.querySelector('.ws-pager');
  let got = Number(pager?.dataset.got || 0);
  let none = Number(pager?.dataset.none || 0);
  // a winner's row (ws-win, with its rosette) always stays, even in a tie of many
  for (let rows = [...board.querySelectorAll('.ws-row:not(.ws-win)')]; !fits() && rows.length && board.querySelectorAll('.ws-row').length > 1;) {
    const row = rows.pop();
    if (Number(row.dataset.votes || 0) > 0) got++; else none++;
    row.remove();
    if (pager) pager.textContent = wsMore(got, none);
  }
}
const wsFitRead = (scene) => wsFitBoard(scene, wsTok('--ws-floor', 812), true);
const wsFitReveal = (scene) => wsFitBoard(scene, wsTok('--tv-h', 1080) - wsTok('--tv-edge-y', 44), true);

// A reveal goes on the table, laid out again with room for the writers' tags, and once it
// has landed the rosettes of the best land on it.
function wsShowReveal(api, html) {
  const root = api.show(html, {
    after: wsFitReveal,
    skip: (scene) => [scene.querySelector('.p-title'), ...scene.querySelectorAll('.ws-rosette')],
  });
  if (!root) return;
  Promise.resolve(root.arrived).then((r) => {
    if (r) r.querySelectorAll('.ws-rosette').forEach((rosette, j) => Kit.bring(rosette, 2 + j * 2).then(() => { if (rosette.isConnected) Motion.hop(rosette); }));
  });
}

ROUNDS.wishes = {
  id: 'wishes',
  name: 'Secret Santa',
  blurb: 'Your wish comes true, but someone else writes the catch.',
  intro: [
    'The Secret Santa budget was cut to zero, so this year Santa grants wishes instead. HR wrote the fine print.',
    'Up to 8 of you make a wish on your phone. The others grant them with a catch, and the room picks the best catch for each wish.',
  ],
  mins: 6,
  on: true,
  kind: 'round',
  async run(api) {
    const { esc } = api;
    // The title stays where it lay when the next scene has the same one.
    const still = (scene) => [scene.querySelector('.p-title')];

    // 1. Up to eight people make a wish; a bigger room would take too long.
    // They are picked before anyone writes, so no wish is thrown away.
    const wishers = new Set(api.shuffle(api.players()).slice(0, 8).map((p) => p.pid));
    const everyone = api.players().length <= 8;
    const picked = [...wishers].map((pid) => api.get(pid)).filter(Boolean);
    const desk = api.show(wsWishScene({ everyone, picked, n: picked.length }, esc), {
      after: (scene) => Kit.fitStrip(scene.querySelector('.ws-strip'), '.ws-st'),
      skip: (scene) => [...scene.querySelectorAll('.ws-pile > .p-piece')],
    });
    const landing = wsLandAsAnswered(desk);
    let wished;
    try {
      wished = await api.ask(api.players(),
        (p) => (wishers.has(p.pid)
          ? { kind: 'text', prompt: 'Make a wish. Start with "I wish…"', placeholder: 'I wish I was taller', idea: WS_BOT_WISHES[Math.floor(Math.random() * WS_BOT_WISHES.length)], max: 60 }
          : null),
        { seconds: 50, botLines: WS_BOT_WISHES });
    } finally {
      landing();
    }
    const wishes = api.shuffle([...wished].map(([pid, text]) => ({ pid, text, catches: [] })));
    if (wishes.length < 2) {
      api.show(wsNoneScene('Santa needs at least two wishes. Next round.', esc), { skip: still });
      await api.sleep(3500);
      return;
    }

    // 2. Everyone grants a few of the others' wishes, each with a catch.
    const players = api.players();
    const each = players.length <= 3 ? Math.min(2, wishes.length - 1) : players.length <= 8 ? 3 : 2;
    const hands = wsDeal(players, wishes, each, api.shuffle);
    const done = [];
    for (let n = 0; n < each; n++) {
      const count = players.filter((p) => (hands.get(p.pid) || [])[n]).length;
      const table = api.show(wsGrantScene(n, each, count, done), {
        after: (scene) => { Kit.fitStrip(scene.querySelector('.ws-strip'), '.ws-st', { lines: 1, least: 50 }); wsFitBoard(scene, wsTok('--ws-floor', 812)); },
        skip: (scene) => [...still(scene), ...scene.querySelectorAll('.ws-pile > .p-piece')],
      });
      const pinning = wsLandAsAnswered(table);
      const dealt = new Map();
      let got;
      try {
        got = await api.ask(players, (p) => {
          const wish = (hands.get(p.pid) || [])[n];
          if (!wish) return null;
          dealt.set(p.pid, wish);
          const wisher = api.get(wish.pid);
          return { kind: 'text', prompt: `${wisher ? wisher.name : 'Someone'}: "${wsSaid(wish.text)}" Grant it, with a catch.`, placeholder: 'You do, but…', max: 90 };
        }, { seconds: 50, botLines: WS_BOT_CATCHES });
      } finally {
        pinning();
      }
      for (const [pid, text] of got) dealt.get(pid).catches.push({ pid, text, votes: 0, pick: false });
      done.push(got.size);
    }

    // 3. One wish at a time: read the catches, vote, see who wrote what.
    const of = wishes.filter((w) => w.catches.length).length;
    // Each writer's votes over all the wishes, for the award at the end. A catch that
    // was alone on its wish got its vote for free, so it doesn't count here.
    const tally = new Map();
    let i = -1;
    for (const wish of wishes) {
      const list = api.shuffle(wish.catches);
      if (!list.length) continue;
      i++;
      wish.n = i;
      // Up to five catches share a screen; more go on pages that turn while the room
      // reads and votes. The wish stays where it lies when a page turns.
      const pages = wsPages(list);
      let turns = 0;
      const stopPages = turnPages(pages.length, (k) => {
        const again = turns++ > 0;
        api.show(wsReadScene({ wish, list, page: pages[k], pages: pages.length, i, of }, api), {
          after: wsFitRead,
          skip: (scene) => (again ? [...still(scene), scene.querySelector('.ws-wish'), scene.querySelector('.ws-who')] : still(scene)),
        });
      });

      let voters = 0;
      try {
        await api.sleep(1500 + list.length * 1200);
        if (list.length > 1) {
          // The writers of these catches sit out. The wisher's vote counts double.
          const writers = new Set(list.map((c) => c.pid));
          const votes = await api.ask(api.players(), (p) => {
            if (writers.has(p.pid)) return null;
            voters++;
            return vote(`"${wsSaid(wish.text)}" Which catch is the best?`, list, list, (c) => c.text);
          }, { seconds: 30 });
          for (const [pid, index] of votes) {
            list[index].votes += pid === wish.pid ? 2 : 1;
            if (pid === wish.pid) list[index].pick = true;
          }
        } else {
          list[0].votes = 1;
        }
      } finally {
        stopPages();
      }
      // This round has many more votes than the others, so each is worth less,
      // or it alone would decide who wins the pack.
      const per = api.votePay(30, voters);
      const best = Math.max(...list.map((c) => c.votes));
      for (const c of list) {
        c.win = best > 0 && c.votes === best;
        api.score(c.pid, c.votes * per);
        if (list.length > 1) tally.set(c.pid, (tally.get(c.pid) || 0) + c.votes);
      }
      api.sound('win');
      wsShowReveal(api, wsRevealScene({ wish, list, i, of }, api));
      await api.sleep(6000);
    }
    const top = Math.max(0, ...tally.values());
    for (const [pid, n] of tally) if (top > 0 && n === top) api.award?.('Best catch writer', pid, wsVotes(n));
  },
};

// ---------- Satan, now and then ----------
// Wherever the round's name is on the TV, its Santa turns into Satan for a moment now
// and then: the n hops over the t and the a, stays a second, and hops back. The first
// time is a few seconds into the round's first screen (its title card or its story),
// then about every 15 seconds while the name is up. Nothing says so.
const WS_SATAN = { first: 3500, every: 15000, move: 500, stay: 1200, gone: 5000 };
function wsSatanWord() {
  for (const w of document.querySelectorAll('#scene p-word')) {
    // The title card cuts the name in lines, each a word of its own.
    const box = w.parentElement && w.parentElement.classList.contains('tc-name') ? w.parentElement : null;
    const name = box ? [...box.querySelectorAll('p-word')].map((x) => x.text || '').join(' ') : w.text || '';
    if (/Secret Santa/.test(name) && String(w.text || '').includes('Santa') && w.querySelector('.p-letter canvas')) return w;
  }
  return null;
}
function wsSatan(w) {
  const at = String(w.text).replace(/ /g, '').indexOf('Santa');
  const L = [...w.querySelectorAll('.p-letter')];
  const [n, t, a] = [L[at + 2], L[at + 3], L[at + 4]];
  if (!n || !t || !a) return;
  const gap = a.offsetLeft - (t.offsetLeft + t.offsetWidth);
  const tTo = n.offsetLeft; // the t lands where the n was
  const aTo = tTo + t.offsetWidth + gap;
  const nTo = aTo + a.offsetWidth + gap;
  const total = 2 * WS_SATAN.move + WS_SATAN.stay;
  const m = WS_SATAN.move / total;
  // Smooth, as the rest of the paper moves: the n lifted over the others, each way.
  const hop = (dx, dy) => [
    { offset: 0, transform: 'none', easing: 'ease-out' },
    { offset: m / 2, transform: `translate(${dx / 2}px, ${dy}px)`, easing: 'ease-in' },
    { offset: m, transform: `translate(${dx}px, 0)` },
    { offset: 1 - m, transform: `translate(${dx}px, 0)`, easing: 'ease-out' },
    { offset: 1 - m / 2, transform: `translate(${dx / 2}px, ${dy}px)`, easing: 'ease-in' },
    { offset: 1, transform: 'none' },
  ];
  n.animate(hop(nTo - n.offsetLeft, -0.35 * n.offsetHeight), { duration: total });
  t.animate(hop(tTo - t.offsetLeft, 0), { duration: total });
  a.animate(hop(aTo - a.offsetLeft, 0), { duration: total });
}
const wsSatanClock = { since: 0, seen: 0, last: 0 };
if (typeof document !== 'undefined' && document.querySelector('#scene')) {
  setInterval(() => {
    const w = wsSatanWord();
    const now = Date.now();
    const c = wsSatanClock;
    if (!w) return;
    if (now - c.seen > WS_SATAN.gone) c.since = now; // the name is back after a while away: a new start
    c.seen = now;
    const due = c.last > c.since ? c.last + WS_SATAN.every : c.since + WS_SATAN.first;
    if (now < due) return;
    c.last = now;
    wsSatan(w);
  }, 250);
}
