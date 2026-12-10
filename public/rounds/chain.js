// Chimney Whispers: broken telephone with drawings. One elf writes a line, the
// next draws it, the next describes the drawing, and so on down the chimney.
// Then each chain replays on the TV, and the room votes for the funniest one.
// The phones use the frame's own screens: text, draw and choice. The look is chain.css.
//
// The scenes are paper, built as Santa's Census is (census.js explains how):
// - While the phones write or draw, the step's job lies on a torn birch strip with the
//   screen's stamp, and a blank sheet is pegged on the twine under it for every answer
//   that comes in: a square for a drawing, a slip for words.
// - The replay hangs one chain at a time on a length of twine across the room: each link
//   a birch sheet held by two wooden pegs, a drawing as ink and cut-outs on its sheet
//   (PaperDraw.easel, paper/draw.js), words in ink, and under each the tag of the elf who
//   made it. The links come one by one, at the moments they always did.
// - The vote: the question on its strip, and four chains to a screen, each a torn sheet
//   with how it started (small) over how it ended, with the number the phones show. More
//   turn in pages while the room votes, as in Letters to Santa.
// - The reveal: the chains that got a vote, most votes first, each with the tag of the
//   elf who started it and its votes stuck beside the tag. The best is straw, and its
//   rosette lands last.
// While the phones answer, everything stays above y 812 (--ch-floor), so it also clears
// the plan's 250 px foot. Every name at the top level starts with ch (CH_ for lists).
'use strict';

// Starting lines for Chimney whispers: shown as a suggestion, and used by test players.
const CH_SCENES = [
  'Santa stuck in the office lift', 'A reindeer fixing the coffee machine', 'An elf deploying on Christmas Eve',
  'A snowman in a stand-up meeting', 'The Grinch stealing the coffee machine', 'Rudolph reviewing a pull request',
  'A gingerbread man on call', 'Santa reading the error logs',
];

// ---------- Small helpers ----------
const chTok = (name, or) => Paper.num(name, or);
const chPx = (v) => `${Math.round(v * 10) / 10}px`;
const chVotes = (n) => `${n} ${n === 1 ? 'vote' : 'votes'}`;
// A small turn for the sheet of chain k, the same each time that chain is shown.
const chTilt = (k) => [-0.35, 0.3, -0.2, 0.4, -0.3, 0.22, -0.42, 0.18][k % 8];
const chTitle = '<p-word class="p-title" seed="49">Chimney Whispers</p-word>';
// The two wooden pegs that hold a sheet on the twine, in the twine's own colour.
const chPegs = (seed) => {
  const wood = Paper.token('--twine') || 'birch';
  return `<p-sheet class="ch-peg ch-peg-l" paper="${wood}" cut="3" tilt="-3" seed="${seed}"></p-sheet><p-sheet class="ch-peg ch-peg-r" paper="${wood}" cut="3" tilt="4" seed="${seed + 1}"></p-sheet>`;
};

// ---------- Sheets that are pegged as answers come in ----------
// How many answers are in, each time the foot's count goes up ("3 of 8 are in."):
// onCount(from, to). Returns what stops it.
function chCount(onCount) {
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
// The blank sheets of root were cut with the scene, out of sight. Once it has arrived,
// one is pegged on for each answer in. Returns what stops the watching.
function chPegAsAnswered(root) {
  if (!root) return () => {};
  const sheets = [...root.querySelectorAll('.ch-blank')];
  let stop = () => {};
  let over = false;
  Promise.resolve(root.arrived).then((r) => {
    if (!r || over) return;
    stop = chCount((from, to) => {
      for (let k = from; k < Math.min(to, sheets.length); k++) Kit.bring(sheets[k], (k - from) * 2);
    });
  });
  return () => { over = true; stop(); };
}

// ---------- The scenes ----------

// 1. A step: what to do on the strip with the stamp, and under it the chimney with one or two
//    lengths of twine coming out of it, where a blank sheet is pegged for each answer in. The
//    sheets are as big as the room under the strip allows, and the whole lies in its middle.
function chStepScene(step, steps, drawing, count) {
  const lines = count > 8 ? [Math.ceil(count / 2), Math.floor(count / 2)] : [count];
  const per = Math.max(1, lines[0]);
  const ex = chTok('--tv-edge-x', 64);
  // under the strip: one line of words on the first step, two on the others
  const room = { top: step ? 360 : 292, bottom: chTok('--ch-floor', 812) };
  const chim = chTok('--ch-chimney', 200);
  const chimH = Math.round((chim * 104) / 80);
  const from = ex + Math.round(chim * 0.74);         // the twine comes out of the chimney's side
  const width = chTok('--tv-w', 1920) - ex - 60 - from;   // the twine runs on 60 px past its last sheet
  const gap = 30;
  const w = Math.round(Math.max(110, Math.min(chTok('--ch-spot-most', 230), (width - 32 - (per + 1) * gap) / per)));
  const h = drawing ? w : Math.round(w * 0.64);
  const apart = 44;                                  // between the sheets of one length and the pegs of the next
  const block = lines.length * (h + 6) + (lines.length - 1) * apart;
  const top = Math.round((room.top + room.bottom - block) / 2 + 22);
  const twines = lines.map((_, l) => top + l * (h + 6 + apart));
  // the chimney stands across the twines, so each comes out from behind it
  const chimTop = Math.max(room.top, Math.round((twines[0] + twines[twines.length - 1]) / 2 - chimH / 2));
  let k = 0;
  const cords = lines.map((n, l) => `<p-cord class="ch-hang" seed="${5100 + l}" style="top:${twines[l] - 4}px;gap:${gap}px"><div class="p-stop ch-end"></div>${Array.from({ length: n }, () => {
    const i = k++;
    const ink = drawing ? '' : '<i class="ch-ink"></i><i class="ch-ink ch-short"></i>';
    return `<div class="p-stop ch-spot"><p-sheet class="ch-blank${drawing ? ' ch-square' : ''}" tilt="${chTilt(i + step)}" seed="${5200 + i * 7 + step}" style="opacity:0.001">${chPegs(5300 + i * 7)}${ink}</p-sheet></div>`;
  }).join('')}<div class="p-stop ch-end"></div></p-cord>`).join('');
  return `<div class="p-scene ch ch-step" style="--candle-x:24%;--candle-y:38%">
    ${chTitle}
    ${Kit.corner(steps, step + 1, `Step ${step + 1} of ${steps}`)}
    <div class="ch-body">
      <p-sheet class="ch-strip" torn tilt="${step % 2 ? 0.3 : -0.3}" seed="${5001 + step}"><span class="ch-st">${step === 0
        ? 'Write something for the next elf to draw.'
        : 'Look at your phone. Draw what you read, or describe what you see.'}</span><p-stamp ink tilt="-5" seed="97">PACKET LOSS</p-stamp></p-sheet>
    </div>
    <div class="ch-lines${drawing ? ' ch-drawing' : ''}" style="left:${from}px;--ch-spot-w:${w}px;--ch-spot-h:${h}px">${cords}</div>
    <p-shape class="ch-chimney" name="chimney" seed="${5090 + step}" tilt="0" style="left:${ex}px;top:${chimTop}px;width:${chim}px"></p-shape>
  </div>`;
}

// 2. The replay of one chain: its links on a length of twine across the room, each a
//    square birch sheet held by two pegs, with a drawing or words on it, and the tag of
//    the elf who made it under it. Only the first is seen at first; the others wait out
//    of sight, and chShowLink brings each in its turn. size: the most links a chain has
//    this round, so every chain's sheets are the same size.
function chSheetSize(size) { return size <= 3 ? chTok('--ch-sheet', 480) : size === 4 ? chTok('--ch-sheet-four', 400) : chTok('--ch-sheet-five', 335); }
function chReplayScene(entries, c, of, size, api) {
  const { esc } = api;
  const W = chSheetSize(size);
  const links = entries.map((e, i) => {
    const hide = i ? ' style="opacity:0.001"' : '';
    const face = e.drawing
      ? `<canvas class="ch-pic" data-i="${i}"></canvas>`
      : `<span class="ch-say">${esc(e.text)}</span>`;
    // the first sheet wears the chain's number, the number the vote calls it by
    const num = i ? '' : `<p-sticker class="ch-no" paper="birch" seed="${5800 + c}">${c + 1}</p-sticker>`;
    return `<div class="p-stop ch-link" data-i="${i}"><p-sheet class="ch-sheet${e.drawing ? ' ch-drawn' : ''}" tilt="${chTilt(c + i)}" seed="${5400 + i * 11 + c}"${hide}>${chPegs(5500 + i * 7)}${num}${face}</p-sheet></div>`;
  }).join('');
  const tags = entries.map((e, i) => {
    const p = e.pid ? api.get(e.pid) : null;
    return `<p-tag class="small ch-credit" data-i="${i}"${p ? ` player="${esc(e.pid)}"` : ''} seed="${9600 + i * 13 + c}"${i ? ' style="opacity:0.001"' : ''}><span class="name" data-fit="34">${esc(p ? p.name : e.pid ? 'Someone who left' : 'Santa')}</span></p-tag>`;
  }).join('');
  return `<div class="p-scene ch ch-replay${size > 3 ? ' ch-five' : ''}" style="--candle-x:50%;--candle-y:44%;--ch-w:${W}px">
    ${chTitle}
    ${Kit.corner(of, c + 1, `Chain ${c + 1} of ${of}`)}
    <p-cord class="ch-run" seed="${5050 + c}"><div class="p-stop ch-end"></div>${links}<div class="p-stop ch-end"></div></p-cord>
    <div class="ch-tags">${tags}</div>
  </div>`;
}
// Lays a replay out: the twine across the middle of the room, the words on each sheet as
// big as fit, every drawing painted on its sheet, and each tag under its sheet. With four
// links or more the tags take turns on two rows, so a long name has the room of two links.
function chLayReplay(scene, entries, size) {
  const W = chSheetSize(size);
  const ex = chTok('--tv-edge-x', 64);
  const tvW = chTok('--tv-w', 1920);
  const top = 168;
  // above the foot, where the room's row of tokens stays under the replay
  const bottom = chTok('--ch-floor', 812);
  const two = size >= 4;
  const tagH = chTok('--tv-tag-small-h', 66);
  // from the tops of the pegs, 22 px over a sheet, to the lower edge of the last row of tags
  const block = 22 + W - 14 + tagH + (two ? tagH + 10 : 0);
  const y = Math.round(top + Math.max(0, (bottom - top - block) / 2) + 22 + 16);
  const run = scene.querySelector('.ch-run');
  const gap = Math.max(24, Math.min(160, (tvW - 2 * ex - size * W) / Math.max(1, size - 1)));
  run.style.top = chPx(y);
  run.style.gap = chPx(gap);
  // the words: as big as fit on the sheet
  const least = chTok('--ch-least', 40);
  for (const sheet of scene.querySelectorAll('.ch-sheet:not(.ch-drawn)')) {
    const say = sheet.querySelector('.ch-say');
    const room = W - 2 * chTok('--ch-pad', 34);
    let px = parseFloat(getComputedStyle(sheet).fontSize);
    while ((say.offsetHeight > room || say.scrollWidth > room + 1) && px > least) { px -= 2; sheet.style.fontSize = chPx(px); }
    while ((say.offsetHeight > room || say.scrollWidth > room + 1) && px > chTok('--tv-label', 34)) { px -= 2; sheet.style.fontSize = chPx(px); }
  }
  // the drawings
  if (typeof PaperDraw !== 'undefined') {
    for (const canvas of scene.querySelectorAll('canvas.ch-pic')) {
      const e = entries[Number(canvas.dataset.i)];
      if (e && e.drawing) PaperDraw.easel(canvas, e.drawing);
    }
  }
  // the tags, each under the middle of its sheet (and under its lower edge, when words too
  // long for a square made it longer), inside the edges, and clear of the tag before it
  const low = (i) => { const s = scene.querySelector(`.ch-link[data-i="${i}"] > .ch-sheet`); return Math.max(W, s ? s.offsetHeight : W); };
  const tags = [...scene.querySelectorAll('.ch-credit')];
  const lastRight = [-Infinity, -Infinity];
  tags.forEach((tag, i) => {
    const link = scene.querySelector(`.ch-link[data-i="${i}"]`);
    if (!link) return;
    const mid = run.offsetLeft + link.offsetLeft + link.offsetWidth / 2;
    const w = tag.offsetWidth;
    const row = two ? i % 2 : 0;
    let left = Math.max(ex, Math.min(tvW - ex - w, mid - w / 2));
    left = Math.max(left, lastRight[row] + 18);
    lastRight[row] = left + w;
    tag.style.left = chPx(left);
    tag.style.top = chPx(y - 16 + low(i) - 14 + row * (tagH + 10));
  });
}
// Link i of a replay comes in: its sheet, then its tag.
function chShowLink(root, i) {
  if (!root || !root.isConnected) return;
  const sheet = root.querySelector(`.ch-link[data-i="${i}"] > .ch-sheet`);
  const tag = root.querySelector(`.ch-credit[data-i="${i}"]`);
  Kit.bring(sheet, 0);
  Kit.bring(tag, 3);
}

// How a chain started, and how it ended.
function chEnds(chain) {
  const first = chain.entries[0];
  const last = chain.entries[chain.entries.length - 1];
  if (chain.entries.length === 1) return [first.text, '(nobody picked it up)'];
  return [first.text, last.text || '(nobody described the last drawing)'];
}

// 3. The vote, page k: the question on its strip, and up to four chains under it, each a
//    torn sheet with its start over its end, and its number beside it as the phones show.
function chVoteScene(page, k, chains, pages, esc) {
  const first = chains.indexOf(page[0]) + 1;
  const corner = pages > 1
    ? Kit.corner(pages, k + 1, `Chains ${first} to ${first + page.length - 1} of ${chains.length}`)
    : '<div class="p-corner"><div class="p-paint">Vote on your phone.</div></div>';
  const rows = page.map((chain) => {
    const n = chains.indexOf(chain) + 1;
    const [from, to] = chEnds(chain);
    return `<div class="ch-row"><p-word class="ch-num" seed="${5600 + n}">${n}</p-word><p-sheet class="ch-chain" torn="left" tilt="${chTilt(n)}" seed="${5700 + n}"><span class="ch-from">${esc(from)}</span><span class="ch-to">${esc(to)}</span></p-sheet></div>`;
  }).join('');
  return `<div class="p-scene ch ch-vote" style="--candle-x:26%;--candle-y:40%">
    ${chTitle}
    ${corner}
    <div class="ch-body">
      <p-sheet class="ch-strip ch-ask" torn tilt="-0.25" seed="5009"><span class="ch-st">Which chain was the funniest?</span></p-sheet>
      <div class="ch-list">${rows}</div>
    </div>
  </div>`;
}

// 4. The reveal: the top three chains in full, one row each, most votes first: the place
//    and the votes on the left with the tag of the elf who started it, then every link of
//    the chain pegged on its own twine, words and drawings as in the replay. Chains tied
//    with the third come too, three rows to a page, and the pages turn. The best is straw,
//    and its rosette waits out of sight until the rest has landed.
// The chains that make the top three, ties and all, most votes first, each with its place.
function chBest(chains) {
  const voted = chains.filter((c) => c.votes > 0).sort((a, b) => b.votes - a.votes || chains.indexOf(a) - chains.indexOf(b));
  const cut = voted.length > 3 ? voted[2].votes : 0;
  const top = voted.filter((c) => c.votes >= cut);
  return top.map((chain) => {
    const above = top.filter((c) => c.votes > chain.votes).length;
    const tied = top.filter((c) => c.votes === chain.votes).length > 1;
    return { chain, place: `${tied ? '=' : ''}${ordinal(above + 1)}` };
  });
}
function chBestSize(page) {
  const most = Math.max(1, ...page.map((r) => r.chain.entries.length));
  const room = chTok('--tv-w', 1920) - chTok('--tv-edge-x', 64) - chTok('--ch-best-run-x', 400) - 32;
  return Math.max(150, Math.min(chTok('--ch-best-sheet', 250), Math.floor((room - (most - 1) * 26) / most)));
}
function chRevealScene(page, k, pages, chains, api) {
  const { esc } = api;
  const S = chBestSize(page);
  const rows = page.map(({ chain, place }, r) => {
    const c = chains.indexOf(chain);
    const starter = chain.entries[0].pid;
    const p = starter ? api.get(starter) : null;
    const straw = chain.win ? ' paper="straw"' : '';
    const links = chain.entries.map((e, i) => {
      const face = e.drawing ? `<canvas class="ch-pic" data-c="${c}" data-i="${i}"></canvas>` : `<span class="ch-say">${esc(e.text)}</span>`;
      return `<div class="p-stop ch-link"><p-sheet class="ch-sheet ch-best-sheet${e.drawing ? ' ch-drawn' : ''}" tilt="${chTilt(c + i)}" seed="${5900 + c * 7 + i}">${chPegs(5950 + i * 7 + c)}${face}</p-sheet></div>`;
    }).join('');
    return `<div class="ch-best-row" style="top:${chTok('--ch-best-top', 196) + r * chTok('--ch-best-pitch', 284)}px">
      <div class="ch-best-side">
        <p-word class="ch-place"${straw} seed="${5860 + c}">${esc(place)}</p-word>
        <p-sticker seed="${8660 + c}">${chVotes(chain.votes)}</p-sticker>
        <p-tag class="small"${p ? ` player="${esc(starter)}"` : ''} seed="${9700 + c * 13}"><span class="name" data-fit="34">${esc(p ? p.name : starter ? 'Someone who left' : 'Santa')}</span></p-tag>
        ${chain.win ? `<p-shape class="ch-rosette" name="rosette" size="92" seed="${7400 + c * 11}" style="opacity:0.001"></p-shape>` : ''}
      </div>
      <p-cord class="ch-best-run" seed="${5070 + c}"><div class="p-stop ch-end"></div>${links}<div class="p-stop ch-end"></div></p-cord>
    </div>`;
  }).join('');
  const corner = pages > 1 ? Kit.corner(pages, k + 1, 'Tied for the top three') : '';
  return `<div class="p-scene ch ch-best" style="--candle-x:22%;--candle-y:40%;--ch-w:${S}px">
    <p-word class="p-title" seed="53">The best whispers</p-word>
    ${corner}
    ${rows}
  </div>`;
}
// Lays the reveal out: every word as big as fits on its sheet, and the drawings painted.
function chLayBest(scene, chains) {
  const S = parseFloat(scene.style.getPropertyValue('--ch-w')) || 250;
  const room = S - 2 * chTok('--ch-best-pad', 18);
  for (const sheet of scene.querySelectorAll('.ch-best-sheet:not(.ch-drawn)')) {
    const say = sheet.querySelector('.ch-say');
    let px = parseFloat(getComputedStyle(sheet).fontSize);
    while ((say.offsetHeight > room || say.scrollWidth > room + 1) && px > chTok('--ch-best-least', 24)) { px -= 2; sheet.style.fontSize = chPx(px); }
  }
  if (typeof PaperDraw !== 'undefined') {
    for (const canvas of scene.querySelectorAll('canvas.ch-pic')) {
      const e = chains[Number(canvas.dataset.c)].entries[Number(canvas.dataset.i)];
      if (e && e.drawing) PaperDraw.easel(canvas, e.drawing);
    }
  }
}

// Too few elves, or no votes: the head tonttu's line on a spruce note.
function chNoneScene(title, line, esc) {
  return `<div class="p-scene ch ch-none" style="--candle-x:30%;--candle-y:44%">
    <p-word class="p-title" seed="${title === 'Chimney Whispers' ? 49 : 53}">${esc(title)}</p-word>
    <p-sheet class="ch-tonttu" paper="spruce" tilt="0.6" seed="2208">${esc(line)}</p-sheet>
  </div>`;
}

// ---------- Fitting the words ----------
// All the sheets get 2 px smaller together, down to least, until fits() says yes.
function chShrink(sheets, fits, least) {
  for (let guard = 0; guard < 24 && !fits(); guard++) {
    let smaller = false;
    for (const s of sheets) {
      const size = parseFloat(getComputedStyle(s).fontSize);
      if (size - 2 >= least) { s.style.fontSize = `${size - 2}px`; smaller = true; }
    }
    if (!smaller) return;
  }
}
// The vote: the list ends above the floor.
function chFitVote(scene) {
  const body = scene.querySelector('.ch-body');
  const list = scene.querySelector('.ch-list');
  const sheets = [...list.querySelectorAll('.ch-chain')];
  const fits = () => body.offsetTop + list.offsetTop + list.offsetHeight <= chTok('--ch-floor', 812);
  chShrink(sheets, fits, chTok('--ch-least', 40));
  chShrink(sheets, fits, chTok('--tv-label', 34));
}
// The reveal: every card fits on the table, over the line at the end. When even the
// smallest words don't fit, the cards keep only how each chain ended.

ROUNDS.chain = {
  id: 'chain',
  name: 'Chimney Whispers',
  blurb: 'Broken telephone with drawings, then a replay of where it went wrong.',
  intro: [
    'Wishes travel to Korvatunturi through the chimneys, and every chimney garbles them a little. Nobody has found the bug yet.',
    'Write a line for the next elf to draw. The elf after that describes the drawing, and so on down the chimney. Then the room votes for the funniest chain.',
  ],
  mins: 6,
  on: false, // off by default since 10 Dec: tick it in the round picker
  kind: 'round',
  async run(api) {
    const { esc } = api;
    const pick = (list) => list[Math.floor(Math.random() * list.length)];
    // The title stays where it lay when the next scene has the same one.
    const still = (scene) => [scene.querySelector('.p-title')];

    const order = api.shuffle(api.players());
    const n = order.length;
    if (n < 3) {
      api.show(chNoneScene('Chimney Whispers', 'Chimney Whispers needs at least three elves to get anything wrong.', esc), { skip: still });
      await api.sleep(3500);
      return;
    }
    // Short chains in a big room, so that the replay does not drag.
    const steps = n <= 4 || n > 10 ? 3 : 5;
    // A chain for everyone in a room of 8 or less. In a bigger room, a chain for every
    // two elves, so the replay and the vote don't drag either.
    const m = n > 8 ? Math.ceil(n / 2) : n;
    const chains = Array.from({ length: m }, () => ({ entries: [], votes: 0 }));

    // Each step, chain c is with the player c + step places along the circle (2c + step
    // when there's a chain for every two): nobody has two jobs in a step, nobody meets
    // the same chain twice, and with a chain for every two, about half the room works
    // each step while the rest look at the TV.
    // What the job is depends on the chain's last entry: text gets drawn, a drawing gets described.
    const worker = (c, step) => order[((m === n ? c : 2 * c) + step) % n];
    for (let step = 0; step < steps; step++) {
      const jobs = new Map();
      chains.forEach((chain, c) => {
        const last = chain.entries[chain.entries.length - 1];
        jobs.set(worker(c, step).pid, { chain, last, kind: !last ? 'start' : last.drawing ? 'describe' : 'draw' });
      });
      const drawing = [...jobs.values()].some((job) => job.kind === 'draw');
      const table = api.show(chStepScene(step, steps, drawing, jobs.size), {
        after: (scene) => Kit.fitStrip(scene.querySelector('.ch-strip'), '.ch-st'),
        skip: (scene) => [...(step ? still(scene) : []), ...scene.querySelectorAll('.ch-blank')],
      });
      const pegging = chPegAsAnswered(table);
      let got;
      try {
        got = await api.ask(order, (p) => {
          const job = jobs.get(p.pid);
          if (!job) return null; // no chain for this elf this step: they watch the TV
          if (job.kind === 'start') {
            const scene = pick(CH_SCENES);
            return { kind: 'text', prompt: 'Write something for the next elf to draw.', placeholder: scene, idea: scene, max: 60 };
          }
          // No stamps here: a reindeer stamp for "Rudolph…" would give the game away.
          if (job.kind === 'draw') return { kind: 'draw', template: 'blank', stamps: false, prompt: `Draw this: ${job.last.text}` }; // voice-ok: the colon introduces the line to draw
          return { kind: 'text', prompt: "What's this? Describe it for the next elf.", drawing: job.last.drawing, placeholder: 'It looks like…', max: 60 };
        }, { seconds: drawing ? 75 : 45, botLines: CH_SCENES });
      } finally {
        pegging();
      }
      for (const [pid, value] of got) {
        const job = jobs.get(pid);
        job.chain.entries.push(job.kind === 'draw' ? { pid, drawing: value } : { pid, text: value });
      }
      // A drawing nobody made becomes Santa's scribble, so the chain keeps its
      // rhythm and the next step is not another long drawing step.
      for (const [pid, job] of jobs) {
        if (job.kind === 'draw' && !got.has(pid)) job.chain.entries.push({ pid: null, drawing: Draw.doodle('blank') });
      }
      // A chain nobody started gets a line from Santa.
      if (step === 0) for (const chain of chains) if (!chain.entries.length) chain.entries.push({ pid: null, text: pick(CH_SCENES) });
    }

    // Replay: one chain at a time, one link at a time.
    const size = Math.max(...chains.map((chain) => chain.entries.length));
    for (let c = 0; c < chains.length; c++) {
      const entries = chains[c].entries;
      const root = api.show(chReplayScene(entries, c, chains.length, size, api), {
        after: (scene) => chLayReplay(scene, entries, size),
        skip: (scene) => [...still(scene), ...[...scene.querySelectorAll('.ch-sheet, .ch-credit')].filter((el) => el.style.opacity)],
      });
      for (let shown = 1; shown <= entries.length; shown++) {
        if (shown > 1) chShowLink(root, shown - 1);
        api.sound('slide');
        await api.sleep(entries[shown - 1].drawing ? 4000 : 3000);
      }
      await api.sleep(2500);
    }

    // Vote for the funniest chain. Whoever started it scores most, the other elves on it half.
    // Four chains to a screen, each in full and numbered as on the phones. More than
    // four go on pages that turn while the room votes.
    const votePages = inPages(chains, 4);
    let turns = 0;
    const stopPages = turnPages(votePages.length, (k) => {
      const again = turns++ > 0; // the question is already on the table too
      api.show(chVoteScene(votePages[k], k, chains, votePages.length, esc), {
        after: chFitVote,
        skip: (scene) => (again ? [scene.querySelector('.p-title'), scene.querySelector('.ch-strip')] : still(scene)),
      });
    });
    // Nobody votes for a chain they worked on (which would pay them too). In a
    // small room that can leave nothing, so then only the chain you started is out.
    const ballots = new Map();
    let votes;
    try {
      votes = await api.ask(api.players(), (p) => {
        let open = chains.filter((chain) => !chain.entries.some((e) => e.pid === p.pid));
        if (open.length < 2) open = chains.filter((chain) => chain.entries[0].pid !== p.pid);
        if (!open.length) return null;
        ballots.set(p.pid, open);
        return vote('Which chain was the funniest?', open, chains, (chain) => chain.entries[0].text);
      }, { seconds: 40 });
    } finally {
      stopPages();
    }
    for (const [pid, index] of votes) ballots.get(pid)[index].votes++;
    const best = Math.max(...chains.map((chain) => chain.votes));
    const lead = api.votePay(100, ballots.size);
    const rest = api.votePay(50, ballots.size);
    for (const chain of chains) {
      chain.win = best > 0 && chain.votes === best;
      const starter = chain.entries[0].pid;
      for (const pid of new Set(chain.entries.map((e) => e.pid))) {
        if (pid) api.score(pid, chain.votes * (pid === starter ? lead : rest));
        // Every elf on the funniest chain shares its award.
        if (pid && chain.win) api.award?.('Funniest chain', pid, chVotes(chain.votes));
      }
    }
    api.sound('win');
    if (best > 0) {
      // The top three in full, and the chains tied with the third: three to a page, one page after another.
      const pages = inPages(chBest(chains), 3);
      for (let k = 0; k < pages.length; k++) {
        const root = api.show(chRevealScene(pages[k], k, pages.length, chains, api), {
          after: (scene) => chLayBest(scene, chains),
          skip: (scene) => [...(k ? [scene.querySelector('.p-title')] : []), ...scene.querySelectorAll('.ch-rosette')],
        });
        if (root) {
          Promise.resolve(root.arrived).then((r) => {
            if (r) r.querySelectorAll('.ch-rosette').forEach((rosette, j) => Kit.bring(rosette, 2 + j * 2).then(() => { if (rosette.isConnected) Motion.hop(rosette); }));
          });
        }
        await api.sleep(pages.length > 1 ? 9000 : 12000);
      }
    } else {
      api.show(chNoneScene('The best whispers', 'No chain got a vote. The chimney takes the blame.', esc));
      await api.sleep(9000);
    }
  },
};
