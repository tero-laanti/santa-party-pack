// Letters to Santa: everyone finishes the same letter, and the room votes for the
// best ending. It is the pack's final (final: true below), so it plays last and pays
// double, and the frame says so on its title card. The phones use the frame's own
// screens: text to write, choice to vote, and a result. The look is letters.css.
//
// The scenes are paper, built as Santa's Census is (census.js explains how):
// - While the room writes, Santa's half of the letter lies on a birch strip with its
//   end torn off and the screen's stamp on it, and an envelope lands on the table for
//   every letter that comes in.
// - Then the letters are read out one at a time, each a birch sheet torn in half:
//   Santa's start on the left half and the ending on the right half. The corner's
//   himmeli has a unit for every letter.
// - The vote: Santa's half on top, and under it four endings to a screen, each on the
//   other half of a torn sheet, with the birch number the phones show beside it. More
//   than four go on pages that turn while the room votes.
// - The reveal: every ending that got a vote, most votes first, with its writer's tag
//   and the votes stuck on it. The best is cut from straw, and its rosette lands last.
// While the phones answer, everything stays above y 830 (--lt-floor), so it also clears
// the plan's 250 px foot.
'use strict';

// Each letter's opening, and an example ending for the phone's empty answer box.
const LETTERS = [
  ['Dear Santa, all I want for Christmas is…', 'a January with no meetings'],
  ["Dear Santa, I'd like to return last year's present, because…", 'it was the wrong size'],
  ['Dear Santa, the office coffee machine has asked me to tell you…', 'it needs descaling'],
  ['Dear Santa, I was good all year, except for the time I…', "forgot a colleague's birthday"],
  ["Dear Santa, the office needs one thing, and it's…", 'a second fridge'],
];

const LT_PICKS = 3; // openings the room picks from
const LT_PICK_S = 15; // seconds to pick
const ltPx = (v) => `${Math.round(v * 10) / 10}px`;
// A small turn for the sheet of ending k, the same each time that ending is shown.
const ltTilt = (k) => [-0.35, 0.3, -0.2, 0.4, -0.3, 0.22, -0.42, 0.18][k % 8];
const ltVotes = (n) => `${n} ${n === 1 ? 'vote' : 'votes'}`;

// ---------- The scenes ----------

// First the room picks how the letter starts: three openings, numbered as on the phones.
function ltPick(picks, esc) {
  const rows = picks.map(([open], i) => `<div class="lt-row"><p-word class="lt-num" seed="${560 + i + 1}">${i + 1}</p-word><p-sheet class="lt-end" torn="left" tilt="${ltTilt(i + 1)}" seed="${450 + i + 1}"><span class="lt-et">${esc(open)}</span></p-sheet></div>`).join('');
  return `<div class="p-scene lt lt-vote lt-pick" style="--candle-x:26%;--candle-y:40%">
    <p-word class="p-title" seed="41">Letters to Santa</p-word>
    <div class="p-corner"><div class="p-paint">Vote on your phone.</div></div>
    <div class="lt-body">
      <div class="lt-say p-paint">Which letter do we write? Pick how it starts.</div>
      <div class="lt-list">${rows}</div>
    </div>
  </div>`;
}

// While the room writes: Santa's half on its strip with the stamp, what to do, and the
// table under it where the envelopes land (.lt-later, filled by ltMailJobs).
function ltWrite(letter, esc) {
  return `<div class="p-scene lt lt-write" style="--candle-x:24%;--candle-y:36%">
    <p-word class="p-title" seed="41">Letters to Santa</p-word>
    <div class="p-corner"><div class="p-paint">Double points</div></div>
    <div class="lt-body">
      <p-sheet class="lt-strip" torn tilt="-0.3" seed="401"><span class="lt-st">${esc(letter)}</span><p-stamp ink tilt="-5" seed="90">ENDING NOT FOUND</p-stamp></p-sheet>
      <div class="lt-say p-paint">Finish the letter on your phone.</div>
    </div>
    <div class="lt-later"></div>
  </div>`;
}

// Where the envelopes land: in one row, or two for more than eight, across the table
// between the line under the strip and the floor, each a little turned, the second row
// set off by half a place. They fill in order, row by row, so the places still empty are
// the last ones, as the empty seats at the end of a row.
// Returns a spot { x, y, w, turn } for each of n letters, in the order they fill.
function ltSpots(n, top, bottom) {
  if (n < 1) return [];
  const R = Paper.RNG(4401 + n);
  const ex = Paper.num('--tv-edge-x', 64);
  const room = Paper.num('--tv-w', 1920) - 2 * ex;
  const rows = n > 8 ? 2 : 1;
  const per = Math.ceil(n / rows);
  const most = Paper.num('--lt-envelope', 170);
  const pitch = Math.min(most * 1.8, room / (per + (rows > 1 ? 0.5 : 0)));
  const w = Math.round(Math.min(rows > 1 ? most : most * 1.15, pitch - 34));
  const h = w * 76 / 104;   // the envelope's own shape
  const gap = 30;
  const y0 = top + Math.max(0, (bottom - top - (rows * h + (rows - 1) * gap)) / 2);
  const start = ex + (room - (per + (rows > 1 ? 0.5 : 0)) * pitch) / 2;
  const out = [];
  for (let r = 0; r < rows; r++) {
    const count = r === 0 ? per : n - per;
    for (let i = 0; i < count; i++) {
      const cx = start + r * pitch / 2 + pitch * (i + 0.5 + (per - count) / 2);
      out.push({ x: cx - w / 2 + R.sym(14), y: y0 + r * (h + gap) + R.sym(10), w, turn: Math.round(R.sym(9) * 10) / 10 });
    }
  }
  return out;
}

// The envelopes, cut ahead into the writing scene one a frame (Kit.ahead), each out of
// sight where it will land. An envelope whose letter is already in lands once it is cut.
function ltMailJobs(root, n) {
  const box = root.querySelector('.lt-later');
  const mail = { els: [], want: 0 };
  root.ltMail = mail;
  let spots = [];
  const jobs = [() => {
    const body = root.querySelector('.lt-body');
    const say = root.querySelector('.lt-say');
    spots = ltSpots(n, body.offsetTop + say.offsetTop + say.offsetHeight + 46, Paper.num('--lt-floor', 812));
  }];
  for (let k = 0; k < n; k++) {
    jobs.push(() => {
      const s = spots[k];
      if (!s) return;
      box.insertAdjacentHTML('beforeend', `<p-shape class="lt-env" name="envelope" size="${s.w}" tilt="${s.turn}" seed="${7700 + k * 17}" style="opacity:0.001;left:${ltPx(s.x)};top:${ltPx(s.y)}"></p-shape>`);
      mail.els[k] = box.lastElementChild;
      if (k < mail.want) Kit.bring(mail.els[k], 0);
    });
  }
  return jobs;
}

// An envelope lands for every letter that comes in. api.ask says nothing until all are
// in, but the frame's foot puts each player's hat on their token as their answer arrives,
// so the round watches those tokens. Returns what stops the watching.
function ltWatch(root) {
  const who = document.getElementById('f-who');
  const mail = root.ltMail;
  if (!who || !mail || typeof MutationObserver !== 'function') return () => {};
  const look = () => {
    if (!root.isConnected) return;
    const got = who.querySelectorAll('p-token[on]').length;
    while (mail.want < got) {
      const k = mail.want++;
      if (mail.els[k]) Kit.bring(mail.els[k], 0);
    }
  };
  const watcher = new MutationObserver(look);
  watcher.observe(who, { subtree: true, childList: true, attributes: true, attributeFilter: ['on'] });
  look();
  return () => watcher.disconnect();
}

// One letter read out: a birch sheet torn in half, Santa's start on the left half and
// the ending on the right. Nobody's name is on it yet. A short ending is cut bigger, so it
// fills its half (one without a word too long for a line at that size).
// Under the letter, the letters read so far lie in a row of envelopes, one more each time,
// so the reading builds up as it goes: the newest drops in, the others are already there.
function ltRead(letter, text, i, n, esc) {
  const big = text.length <= 24 && !/\S{13,}/.test(text);
  const W = Math.min(110, Math.floor(1700 / Math.max(1, n)) - 8);
  const read = Array.from({ length: i }, (_, k) => `<p-shape class="lt-done${k === i - 1 ? ' lt-new' : ''}" name="envelope" size="${W}" tilt="${[-3, 2, -1, 3, -2, 1][k % 6]}" seed="${7700 + k * 17}"></p-shape>`).join('');
  return `<div class="p-scene lt lt-read" style="--candle-x:30%;--candle-y:46%">
    <p-word class="p-title" seed="41">Letters to Santa</p-word>
    ${Kit.corner(n, i + 1, `Letter ${i + 1} of ${n}`)}
    <div class="lt-stage"><div class="lt-letter">
      <p-sheet class="lt-half lt-santa" torn tilt="-0.5" seed="${411 + i * 2}"><span>${esc(letter)}</span></p-sheet>
      <p-sheet class="lt-half lt-yours${big ? ' lt-big' : ''}" torn="left" tilt="0.4" seed="${412 + i * 2}"><span>${esc(text)}</span></p-sheet>
    </div></div>
    ${read ? `<div class="lt-read-pile">${read}</div>` : ''}
  </div>`;
}

// Page k of the vote: Santa's half on top, and up to four endings under it, each on the
// other half of a torn sheet with the number the phones show. Pages are runs of the
// numbers, so the corner can say which, and its himmeli has a unit for every page.
function ltVote(letter, page, k, entries, pages, esc) {
  const first = entries.indexOf(page[0]) + 1;
  const corner = pages > 1
    ? Kit.corner(pages, k + 1, `Letters ${first} to ${first + page.length - 1} of ${entries.length}`)
    : '<div class="p-corner"><div class="p-paint">Vote on your phone.</div></div>';
  const rows = page.map((e) => {
    const n = entries.indexOf(e) + 1;
    return `<div class="lt-row"><p-word class="lt-num" seed="${560 + n}">${n}</p-word><p-sheet class="lt-end" torn="left" tilt="${ltTilt(n)}" seed="${450 + n}"><span class="lt-et">${esc(e.text)}</span></p-sheet></div>`;
  }).join('');
  // more than four to a page: two columns, down then across, in the order of the numbers
  const two = entries.length > 4;
  return `<div class="p-scene lt lt-vote${two ? ' lt-two' : ''}" style="--candle-x:26%;--candle-y:40%;--lt-rows:${Math.ceil(page.length / 2)}">
    <p-word class="p-title" seed="41">Letters to Santa</p-word>
    ${corner}
    <div class="lt-body">
      <p-sheet class="lt-strip" torn tilt="-0.25" seed="402"><span class="lt-st">${esc(letter)}</span></p-sheet>
      <div class="lt-list">${rows}</div>
    </div>
  </div>`;
}

// A page of the reveal: the endings that got votes, most first, each with its writer's
// tag and the votes stuck on the tag. The best is straw, and its rosette waits out of
// sight until the rest has landed (see ltShowReveal). Two columns read down, then across,
// as the scoreboard does.
function ltReveal(page, k, pages, entries, api) {
  const { esc } = api;
  const two = entries.length > 4;
  const cards = page.map((e) => {
    const i = entries.indexOf(e);
    const p = api.get(e.pid);
    const straw = e.win ? ' paper="straw"' : '';
    return `<div class="lt-card${e.win ? ' lt-win' : ''}">
      <p-sheet class="lt-end" torn="left"${straw} tilt="${ltTilt(i + 1)}" seed="${470 + i}"><span class="lt-et">${esc(e.text)}</span></p-sheet>
      <p-tag${two ? ' class="small"' : ''} player="${esc(e.pid)}"${straw} seed="${8300 + i * 23}"><span class="name" data-fit="40">${esc(p ? p.name : '')}</span><p-sticker seed="${8601 + i}">${ltVotes(e.votes)}</p-sticker></p-tag>
      ${e.win ? `<p-shape class="lt-rosette" name="rosette" size="${two ? 88 : 104}" seed="${7300 + i * 11}" style="opacity:0.001"></p-shape>` : ''}
    </div>`;
  }).join('');
  return `<div class="p-scene lt lt-reveal${two ? ' lt-two' : ''}" style="--candle-x:28%;--candle-y:40%">
    <p-word class="p-title" seed="43">The room's votes</p-word>
    ${pages > 1 ? Kit.corner(pages, k + 1, `Page ${k + 1} of ${pages}`) : '<div class="p-corner"><div class="p-paint">Double points</div></div>'}
    <div class="lt-cards"${two ? ` style="--lt-rows:${Math.ceil(page.length / 2)}"` : ''}>${cards}</div>
  </div>`;
}

// No letters, one letter, or no votes: the head tonttu's note says so where the letter
// lay. When one letter came, its envelope lies beside the note.
function ltNone(title, line, esc, envelope = false) {
  return `<div class="p-scene lt lt-none" style="--candle-x:30%;--candle-y:44%">
    <p-word class="p-title" seed="${title === 'Letters to Santa' ? 41 : 43}">${esc(title)}</p-word>
    <div class="lt-nothing">
      <p-sheet class="lt-note" paper="spruce" tilt="0.6" seed="2206">${esc(line)}</p-sheet>
      ${envelope ? '<p-shape class="lt-prop" name="envelope" size="300" tilt="-4" seed="7790"></p-shape>' : ''}
    </div>
  </div>`;
}

// ---------- Fitting the words ----------

// All the sheets get 2 px smaller together, down to --lt-end-least, until fits() says yes.
function ltShrink(sheets, fits) {
  const least = Paper.num('--lt-end-least', 40);
  for (let guard = 0; guard < 20 && !fits(); guard++) {
    let smaller = false;
    for (const s of sheets) {
      const size = parseFloat(getComputedStyle(s).fontSize);
      if (size - 2 >= least) { s.style.fontSize = `${size - 2}px`; smaller = true; }
    }
    if (!smaller) return;
  }
}
// The endings of a vote page take two lines each at most, and the list ends above the floor.
function ltFitVote(scene) {
  const least = Paper.num('--lt-end-least', 40);
  Kit.fitStrip(scene.querySelector('.lt-strip'), '.lt-st', { lines: 1, least });
  const body = scene.querySelector('.lt-body');
  const list = scene.querySelector('.lt-list');
  const sheets = [...list.querySelectorAll('.lt-end')];
  for (const s of sheets) Kit.fitStrip(s, '.lt-et', { lines: 2, least, leading: 1.15 });
  ltShrink(sheets, () => body.offsetTop + list.offsetTop + list.offsetHeight <= Paper.num('--lt-floor', 812));
}
// The endings of a reveal take two lines each at most, and every card fits on the table.
function ltFitReveal(scene) {
  const least = Paper.num('--lt-end-least', 40);
  const cards = scene.querySelector('.lt-cards');
  const sheets = [...cards.querySelectorAll('.lt-end')];
  for (const s of sheets) Kit.fitStrip(s, '.lt-et', { lines: 2, least, leading: 1.15 });
  ltShrink(sheets, () => cards.scrollHeight <= cards.clientHeight + 1);
}

// A reveal page goes on the table, and once it has landed the rosettes of the best land on it.
// again: a later page, whose title is already there.
function ltShowReveal(api, html, again) {
  const root = api.show(html, {
    after: ltFitReveal,
    skip: (scene) => [...scene.querySelectorAll('.lt-rosette'), ...(again ? [scene.querySelector('.p-title')] : [])],
  });
  if (!root) return;
  Promise.resolve(root.arrived).then((r) => {
    if (r) for (const rosette of r.querySelectorAll('.lt-rosette')) Kit.bring(rosette, 2);
  });
}

ROUNDS.letters = {
  id: 'letters',
  name: 'Letters to Santa',
  blurb: 'How does your letter end?',
  intro: [
    "The mailroom is behind, and half of this year's letters arrived torn in two. Santa still wants to read every one on Christmas Eve.",
    'Finish the letter on your phone. The room votes for the best ending.',
  ],
  mins: 3,
  on: false, // off by default since 10 Dec: tick it in the round picker
  kind: 'round',
  final: true, // the pack's final: it plays last and pays double (see tv.js)
  async run(api) {
    const { esc } = api;
    // The title stays where it lay when the next scene has the same one.
    const still = (scene) => [scene.querySelector('.p-title')];
    // The room picks the letter: three openings, 15 seconds. The most votes wins, and a
    // tie is settled at random. Alone with nobody to vote, the first of the three it is.
    const picks = api.shuffle(LETTERS.slice()).slice(0, LT_PICKS);
    let chosen = picks[0];
    if (api.players().length > 1) {
      api.show(ltPick(picks, esc), { after: ltFitVote, skip: still });
      const got = await api.ask(api.players(), () => ({ kind: 'choice', prompt: 'How does the letter start?', options: picks.map(([open]) => open), nums: picks.map((_, i) => i + 1) }), { seconds: LT_PICK_S });
      const count = picks.map(() => 0);
      for (const [, i] of got) if (Number.isInteger(i) && i >= 0 && i < count.length) count[i]++;
      const most = Math.max(...count);
      chosen = api.pick(picks.filter((_, i) => count[i] === most));
      api.sound('slide');
    }
    const [letter, example] = chosen;
    const desk = api.show(ltWrite(letter, esc), {
      after: (scene) => Kit.fitStrip(scene.querySelector('.lt-strip'), '.lt-st'),
      skip: (scene) => [scene.querySelector('.lt-later')],
    });
    if (desk) Kit.ahead(desk, ltMailJobs(desk, api.players().length));
    const asked = api.ask(api.players(),
      () => ({ kind: 'text', prompt: letter, placeholder: example, max: 70 }),
      { seconds: 60 });
    const stopMail = desk ? ltWatch(desk) : () => {};
    let written;
    try {
      written = await asked;
    } finally {
      stopMail();
    }

    const entries = api.shuffle([...written].map(([pid, text]) => ({ pid, text, votes: 0 })));
    if (entries.length < 2) {
      api.show(ltNone('Letters to Santa', `${entries.length ? 'Only one letter' : 'No letters'} arrived, and the mailroom takes the night off.`, esc, entries.length === 1), { skip: still });
      await api.sleep(3500);
      return;
    }

    // Read out one letter at a time, big, so the room laughs together.
    for (let i = 0; i < entries.length; i++) {
      // the envelopes of the letters read before lie still: only the newest drops in
      api.show(ltRead(letter, entries[i].text, i, entries.length, esc), { skip: (scene) => [...(still(scene) || []), ...scene.querySelectorAll('.lt-done:not(.lt-new)')] });
      api.sound('slide');
      await api.sleep(Math.min(6000, 2500 + entries[i].text.length * 40));
    }

    // Then the vote, each ending in full and numbered as on the phones: four to a screen in
    // one column, or up to eight in two. More go on pages that turn while the room votes. The reveal
    // is one screen when eight or fewer wrote, and in pages of four when more did:
    // the letters that got a vote, most votes first, each with its writer and its votes.
    const many = entries.length > 8;
    const votePages = inPages(entries, entries.length > 4 ? 8 : 4);
    let turns = 0;
    const stopPages = turnPages(votePages.length, (k) => {
      const again = turns++ > 0; // Santa's half is already on the table too
      api.show(ltVote(letter, votePages[k], k, entries, votePages.length, esc), {
        after: ltFitVote,
        skip: (scene) => (again ? [scene.querySelector('.p-title'), scene.querySelector('.lt-strip')] : still(scene)),
      });
    });

    // Nobody votes for their own letter. The ballots come first, so the
    // phones can hear what a vote pays: double, since this is the final.
    const ballots = new Map();
    for (const p of api.players()) {
      const mine = entries.filter((e) => e.pid !== p.pid);
      if (mine.length) ballots.set(p.pid, mine);
    }
    const per = 2 * api.votePay(100, ballots.size);
    let votes;
    try {
      votes = await api.ask(api.players(), (p) => (ballots.has(p.pid)
        ? { ...vote('Which ending is the best?', ballots.get(p.pid), entries, (e) => e.text),
          note: `The last round pays double, so each vote is worth ${per} points.` }
        : null), { seconds: 40 });
    } finally {
      stopPages();
    }

    for (const [pid, index] of votes) ballots.get(pid)[index].votes++;
    const best = Math.max(...entries.map((e) => e.votes));
    for (const e of entries) {
      e.win = best > 0 && e.votes === best;
      api.score(e.pid, e.votes * per);
      if (e.win) api.award?.('Best letter', e.pid, `${e.votes} ${e.votes === 1 ? 'vote' : 'votes'}`);
    }
    api.sound('win');
    const voted = entries.filter((e) => e.votes > 0).sort((a, b) => b.votes - a.votes || entries.indexOf(a) - entries.indexOf(b));
    const reveal = voted.length ? (many ? inPages(voted, 4) : [voted]) : [];
    if (reveal.length) ltShowReveal(api, ltReveal(reveal[0], 0, reveal.length, entries, api), false);
    else api.show(ltNone("The room's votes", 'No letter got a vote.', esc));
    // Each writer hears how their letter did, since a big room's TV only lists the ones with votes.
    for (const e of entries) {
      const p = api.get(e.pid);
      if (!p) continue;
      const text = !e.votes ? 'Nobody voted for your letter.'
        : `Your letter got ${e.votes} ${e.votes === 1 ? 'vote' : 'votes'}.${e.win ? ' No letter got more.' : ''}`;
      api.view(p, api.wait(e.votes ? `+${e.votes * per}` : 'No votes', text));
    }
    await api.sleep(8000);
    for (let k = 1; k < reveal.length; k++) {
      ltShowReveal(api, ltReveal(reveal[k], k, reveal.length, entries, api), true);
      await api.sleep(PAGE_MS);
    }
  },
};
