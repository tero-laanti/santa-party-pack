// The rounds of the pack, in running order. Each one is
//   { id, name, blurb, mins, on, kind, run(api) }
// mins: about how long it takes; on: picked by default; kind: 'round' (the
// scores come after it), 'quick' (no scores after it) or 'missions'. tv.js
// explains the api. more-games.js and the files in rounds/ hold the newer rounds.
// Add a round by adding an entry to GAMES.
'use strict';

// Each letter's opening, and an example ending for the phone's empty answer box.
const LETTERS = [
  ['Dear Santa, all I want for Christmas is…', 'a January with no meetings'],
  ["Dear Santa, I'd like to return last year's present, because…", 'it was the wrong size'],
  ['Dear Santa, the office coffee machine has asked me to tell you…', 'it needs descaling'],
  ['Dear Santa, I was good all year, except for the time I…', "forgot a colleague's birthday"],
  ["Dear Santa, the office needs one thing, and it's…", 'a second fridge'],
];

const BOT_WISHES = [
  'I wish I was taller', 'I wish for a quiet open office', 'I wish my tests were green',
  'I wish I could fly', 'I wish for unlimited coffee', 'I wish every meeting was an email',
];
const BOT_CATCHES = [
  'You do, but only on Mondays.', 'Granted, but it is now legally a reindeer.',
  'Done. It lasts eleven seconds.', 'You get it, and so does everyone you dislike.',
  'Granted, but it smells of gingerbread forever.', 'It works, but only while you sing.',
];

// Hands each player `each` wishes to twist, never their own. The players walk
// round the circle of wishes from evenly spaced starting points, so every wish
// gets about the same number of catches.
function dealWishes(players, wishes, each, shuffle) {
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

// A vote on the phone: big numbered buttons that match the numbered cards on the TV.
const vote = (prompt, items, all, text) => ({
  kind: 'choice', prompt,
  options: items.map(text),
  nums: items.map((item) => all.indexOf(item) + 1),
});

// A long list in a big room goes on pages, so its text stays large enough to
// read: as few pages as hold it at `per` a page, filled evenly (9 at 4 a page
// is 3, 3 and 3).
function inPages(list, per) {
  const n = Math.ceil(list.length / per);
  const out = [];
  for (let k = 0, at = 0; k < n; k++) {
    const size = Math.floor(list.length / n) + (k < list.length % n ? 1 : 0);
    out.push(list.slice(at, at + size));
    at += size;
  }
  return out;
}
// A dot for each page, with page k lit. One page needs none.
const pageDots = (k, n) => (n > 1 ? `<span class="pager">${Array.from({ length: n }, (_, i) => `<i class="${i === k ? 'on' : ''}"></i>`).join('')}</span>` : '');
// Shows page 0, then the next one every PAGE_MS, round and round, while the
// phones vote. Returns what stops it.
const PAGE_MS = 6000;
function turnPages(n, show) {
  let at = 0;
  show(0);
  const timer = n > 1 ? setInterval(() => { at = (at + 1) % n; show(at); }, PAGE_MS) : null;
  return () => clearInterval(timer);
}

const BOT_SLOGANS = [
  'Ho ho no', 'Knitted under protest', 'Santa saw your commits', 'All I want is a rollback',
  'Deck the halls with tech debt', 'Made by an elf on a deadline',
];

// Starting lines for Chimney whispers: shown as a suggestion, and used by test players.
const SCENES = [
  'Santa stuck in the office lift', 'A reindeer fixing the coffee machine', 'An elf deploying on Christmas Eve',
  'A snowman in a stand-up meeting', 'The Grinch stealing the coffee machine', 'Rudolph reviewing a pull request',
  'A gingerbread man on call', 'Santa reading the error logs',
];

const GAMES = [
  MORE.tonttu,
  MORE.race,
  {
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
      const center = (html) => api.show(`<div class="center-col">${html}</div>`);

      // 1. Everyone knits a sweater.
      center(`<div class="tv-sub">On your phone</div>
        <div class="card prompt-card">Knit the ugliest Christmas sweater you can.</div>
        <div class="tv-sub">Draw on it and add stamps, then someone else writes the slogan.</div>`);
      const drawn = await api.ask(api.players(),
        () => ({ kind: 'draw', prompt: 'Knit the ugliest Christmas sweater you can.' }),
        { seconds: 90 });
      const items = api.shuffle([...drawn].map(([pid, drawing]) => ({ pid, drawing, slogan: '', by: null, votes: 0 })));
      if (items.length < 2) {
        center('<div class="tv-sub">Not enough sweaters came in for a contest. Legal is relieved.</div>');
        await api.sleep(3500);
        return;
      }

      // 2. Each sweater goes to the next knitter, who sees it and writes its slogan.
      center(`<div class="tv-sub">On your phone</div>
        <div class="card prompt-card">Someone knitted this for you. Give it a slogan.</div>`);
      const passed = new Map(items.map((item, i) => [items[(i + 1) % items.length].pid, item]));
      const slogans = await api.ask(api.players(), (p) => {
        const item = passed.get(p.pid);
        return item
          ? { kind: 'text', prompt: 'Write the slogan for this sweater.', drawing: item.drawing, placeholder: 'Ho ho no', idea: BOT_SLOGANS[Math.floor(Math.random() * BOT_SLOGANS.length)], max: 50 }
          : null;
      }, { seconds: 50, botLines: BOT_SLOGANS });
      for (const [pid, text] of slogans) {
        passed.get(pid).slogan = text;
        passed.get(pid).by = pid;
      }

      // 3. The catwalk: one sweater at a time.
      for (let i = 0; i < items.length; i++) {
        center(`<div class="tv-sub">Sweater ${i + 1} of ${items.length}</div>
          <canvas class="sweater-big" data-i="${i}"></canvas>
          <div class="card tag">${esc(items[i].slogan || 'No slogan. It speaks for itself.')}</div>`);
        api.paint(items);
        api.sound('swish');
        await api.sleep(4500);
      }

      // 4. All of them on the rack, and the vote. Up to four sweaters hang in
      // one row and up to eight in two. More than eight go on pages of up to
      // eight, which turn while the room votes, so every slogan and credit
      // stays large enough to read. A sweater keeps its number on every page.
      // Two rows with credits are tall, so there the pictures are smaller and
      // the page starts from the top: a long one runs down past the scene, never
      // up under the lights.
      // A credit breaks between its parts, not inside a name.
      const part = (html) => `<span class="nm">${html}</span>`;
      const who = (pid) => esc(api.get(pid).name);
      const credit = (item) => {
        const knit = (html) => part(`Knitted by ${part(html)}`);
        return item.by ? `${knit(`${who(item.pid)},`)} ${part(`slogan by ${part(who(item.by))}`)}` : knit(who(item.pid));
      };
      const rack = (list, head, reveal) => {
        const rows = list.length <= 4 ? 1 : 2;
        const cols = Math.ceil(list.length / rows);
        api.show(`
        <div class="center-col ${reveal && rows === 2 ? 'from-top' : ''}">
          <div class="tv-sub paged">${head}</div>
          <div class="rack" style="--cols:${cols};--s:${rows === 1 ? 300 : reveal ? 190 : 220}px;--card:${cols <= 3 ? 520 : 410}px">
            ${list.map((item, i) => `
              <div class="item ${reveal && item.win ? 'win' : ''}" style="animation-delay:${i * 0.06}s">
                <div class="pic">
                  <canvas data-i="${items.indexOf(item)}"></canvas>
                  <div class="num">${items.indexOf(item) + 1}</div>
                  ${reveal ? `<div class="votes">${item.votes}</div>` : ''}
                </div>
                <div class="card slogan">${esc(item.slogan || '…')}</div>
                ${reveal ? `<div class="by">${credit(item)}</div>` : ''}
              </div>`).join('')}
          </div>
        </div>`);
        api.paint(items);
      };
      const pages = inPages(items, 8);
      const stopPages = turnPages(pages.length, (k) => {
        const first = items.indexOf(pages[k][0]) + 1;
        rack(pages[k], `<span>Which sweater wins the ugly contest?</span>${pages.length > 1
          ? `<span class="page-of">Sweaters ${first} to ${first + pages[k].length - 1} of ${items.length}</span>${pageDots(k, pages.length)}` : ''}`, false);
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
      api.sound('fanfare');
      // The reveal. A big room gets its pages again, most votes first, so the
      // winners open and every sweater still shows who made it.
      const ranked = pages.length > 1
        ? inPages([...items].sort((a, b) => b.votes - a.votes || items.indexOf(a) - items.indexOf(b)), 8) : pages;
      const reveal = (k) => rack(ranked[k], `<span>The ugliest sweater of the year</span>${pageDots(k, ranked.length)}`, true);
      reveal(0);
      // Each knitter hears how their own sweater did, and the one they wrote the
      // slogan for: the votes and the points of each.
      const got = (n) => `${n} ${n === 1 ? 'vote' : 'votes'}, for ${n * per} points`;
      for (const mine of items) {
        const p = api.get(mine.pid);
        if (!p) continue;
        const theirs = items.find((item) => item.by === mine.pid);
        const votes = mine.votes + (theirs ? theirs.votes : 0);
        let text;
        if (!votes) text = `Nobody voted for your sweater${theirs ? ' or your slogan' : ''}. Legal calls that tasteful.`;
        else if (!theirs) text = `Your sweater got ${got(mine.votes)}.`;
        else if (!mine.votes) text = `The sweater with your slogan got ${got(theirs.votes)}. Your own got none.`;
        else text = `Your sweater got ${got(mine.votes)}. The one with your slogan got ${theirs.votes ? got(theirs.votes) : 'none'}.`;
        api.view(p, api.wait(votes ? `+${votes * per}` : 'No votes', text));
      }
      await api.sleep(10000);
      for (let k = 1; k < ranked.length; k++) {
        reveal(k);
        await api.sleep(8000);
      }
    },
  },
  ROUNDS.merge,
  ROUNDS.memory,
  {
    id: 'chain',
    name: 'Chimney Whispers',
    blurb: 'Broken telephone with drawings, then a replay of where it went wrong.',
    intro: [
      'Wishes travel to Korvatunturi through the chimneys, and every chimney garbles them a little. Nobody has found the bug yet.',
      'Write a line for the next elf to draw. The elf after that describes the drawing, and so on down the chimney. Then the room votes for the funniest chain.',
    ],
    mins: 6,
    on: true,
    kind: 'round',
    async run(api) {
      const { esc } = api;
      const center = (html) => api.show(`<div class="center-col">${html}</div>`);
      const pick = (list) => list[Math.floor(Math.random() * list.length)];
      const nameOf = (pid) => (api.get(pid) ? api.get(pid).name : 'Santa');

      const order = api.shuffle(api.players());
      const n = order.length;
      if (n < 3) {
        center('<div class="tv-sub">Chimney Whispers needs at least three elves to get anything wrong.</div>');
        await api.sleep(3500);
        return;
      }
      // Short chains in a big room, so that the replay does not drag.
      const steps = n <= 4 || n > 10 ? 3 : 5;
      const chains = order.map(() => ({ entries: [], votes: 0 }));

      // Each step, chain i is with the player i + step places along the circle:
      // everyone has one job per step and nobody meets the same chain twice.
      // What the job is depends on the chain's last entry: text gets drawn, a drawing gets described.
      for (let step = 0; step < steps; step++) {
        const jobs = new Map();
        order.forEach((p, k) => {
          const chain = chains[((k - step) % n + n) % n];
          const last = chain.entries[chain.entries.length - 1];
          jobs.set(p.pid, { chain, last, kind: !last ? 'start' : last.drawing ? 'describe' : 'draw' });
        });
        const drawing = [...jobs.values()].some((job) => job.kind === 'draw');
        center(`<div class="tv-sub">Step ${step + 1} of ${steps}</div>
          <div class="card prompt-card">${step === 0
            ? 'Write something for the next elf to draw.'
            : 'Look at your phone. Draw what you read, or describe what you see.'}</div>`);
        const got = await api.ask(order, (p) => {
          const job = jobs.get(p.pid);
          if (job.kind === 'start') {
            const scene = pick(SCENES);
            return { kind: 'text', prompt: 'Write something for the next elf to draw.', placeholder: scene, idea: scene, max: 60 };
          }
          // No stamps here: a reindeer stamp for "Rudolph…" would give the game away.
          if (job.kind === 'draw') return { kind: 'draw', template: 'blank', stamps: false, prompt: `Draw this: ${job.last.text}` }; // voice-ok: the colon introduces the line to draw
          return { kind: 'text', prompt: "What's this? Describe it for the next elf.", drawing: job.last.drawing, placeholder: 'It looks like…', max: 60 };
        }, { seconds: drawing ? 75 : 45, botLines: SCENES });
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
        if (step === 0) for (const chain of chains) if (!chain.entries.length) chain.entries.push({ pid: null, text: pick(SCENES) });
      }

      // Replay: one chain at a time, one link at a time.
      for (let c = 0; c < chains.length; c++) {
        const entries = chains[c].entries;
        for (let shown = 1; shown <= entries.length; shown++) {
          center(`<div class="tv-sub">Chain ${c + 1} of ${chains.length}</div>
            <div class="strip" style="--w:${entries.length <= 3 ? 440 : entries.length <= 4 ? 360 : 290}px">
              ${entries.slice(0, shown).map((e, i) => `
                <div class="link ${i === shown - 1 ? 'new' : ''}">
                  ${e.drawing ? `<canvas data-i="${i}"></canvas>` : `<div class="card say">${esc(e.text)}</div>`}
                  <div class="credit">${esc(nameOf(e.pid))} ${e.drawing ? 'drew' : 'wrote'}</div>
                </div>`).join('<div class="arrow">→</div>')}
            </div>`);
          api.paint(entries);
          api.sound('swish');
          await api.sleep(entries[shown - 1].drawing ? 4000 : 3000);
        }
        await api.sleep(2500);
      }

      // Vote for the funniest chain. Whoever started it scores most, the other elves on it half.
      const ends = (chain) => {
        const first = chain.entries[0];
        const last = chain.entries[chain.entries.length - 1];
        if (chain.entries.length === 1) return [first.text, '(nobody picked it up)'];
        return [first.text, last.text || '(nobody described the last drawing)'];
      };
      // One column up to six chains, then two. A chain's start and end get a
      // line each, the start small above the end, so a long start can't push
      // its end off the card.
      const cols = chains.length > 6 ? 2 : 1;
      const label = (chain) => `<span class="ends">${ends(chain).map((text) => `<span>${esc(text)}</span>`).join('')}</span>`;
      const list = (reveal) => `
        <div class="center-col">
          <div class="tv-sub">${reveal ? 'The best whispers' : 'Which chain was the funniest?'}</div>
          <div class="chains ${chains.length > 12 ? 'many' : ''}" style="--cols:${cols}">
            ${chains.map((chain, i) => `
              <div class="card ${reveal && chain.win ? 'win' : ''}" style="animation-delay:${i * 0.05}s">
                <span class="n">${i + 1}</span>${label(chain)}
                ${reveal ? `<span class="v">${chain.votes}</span>` : ''}
              </div>`).join('')}
          </div>
        </div>`;
      api.show(list(false));
      // Nobody votes for a chain they worked on (which would pay them too). In a
      // small room that can leave nothing, so then only the chain you started is out.
      const ballots = new Map();
      const votes = await api.ask(api.players(), (p) => {
        let open = chains.filter((chain) => !chain.entries.some((e) => e.pid === p.pid));
        if (open.length < 2) open = chains.filter((chain) => chain.entries[0].pid !== p.pid);
        if (!open.length) return null;
        ballots.set(p.pid, open);
        return vote('Which chain was the funniest?', open, chains, (chain) => chain.entries[0].text);
      }, { seconds: 40 });
      for (const [pid, index] of votes) ballots.get(pid)[index].votes++;
      const best = Math.max(...chains.map((chain) => chain.votes));
      const lead = api.votePay(100, ballots.size);
      const rest = api.votePay(50, ballots.size);
      for (const chain of chains) {
        chain.win = best > 0 && chain.votes === best;
        const starter = chain.entries[0].pid;
        for (const pid of new Set(chain.entries.map((e) => e.pid))) {
          if (pid) api.score(pid, chain.votes * (pid === starter ? lead : rest));
        }
      }
      api.sound('fanfare');
      api.show(list(true));
      await api.sleep(9000);
    },
  },
  MORE.candle,
  ROUNDS.rooftop,
  MORE.elf,
  MORE.fetch,
  ROUNDS.casino,
  {
    id: 'wishes',
    name: 'Secret Santa from Hell',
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
      const center = (html) => api.show(`<div class="center-col">${html}</div>`);
      // A wish ends its own sentence, inside the quotes.
      const said = (text) => (/[.!?…]$/.test(text) ? text : `${text}.`);

      // 1. Up to eight people make a wish; a bigger room would take too long.
      // They are picked before anyone writes, so no wish is thrown away.
      const wishers = new Set(api.shuffle(api.players()).slice(0, 8).map((p) => p.pid));
      const everyone = api.players().length <= 8;
      center(`<div class="tv-sub">${everyone ? 'On your phone' : 'Santa picked these elves to make a wish'}</div>
        ${everyone ? '' : `<div class="tv-sub">${esc(api.andList([...wishers].map((pid) => api.get(pid).name)))}</div>`}
        <div class="card prompt-card">Dear Santa, I wish…</div>
        <div class="tv-sub">Keep it short. A few of the others will grant it.</div>`);
      const wished = await api.ask(api.players(),
        (p) => (wishers.has(p.pid)
          ? { kind: 'text', prompt: 'Make a wish. Start with "I wish…"', placeholder: 'I wish I was taller', idea: BOT_WISHES[Math.floor(Math.random() * BOT_WISHES.length)], max: 60 }
          : null),
        { seconds: 50, botLines: BOT_WISHES });
      const wishes = api.shuffle([...wished].map(([pid, text]) => ({ pid, text, catches: [] })));
      if (wishes.length < 2) {
        center('<div class="tv-sub">Santa needs at least two wishes. Next round.</div>');
        await api.sleep(3500);
        return;
      }

      // 2. Everyone grants a few of the others' wishes, each with a catch.
      const players = api.players();
      const each = players.length <= 3 ? Math.min(2, wishes.length - 1) : players.length <= 8 ? 3 : 2;
      const hands = dealWishes(players, wishes, each, api.shuffle);
      for (let n = 0; n < each; n++) {
        center(`<div class="tv-sub">Wish ${n + 1} of ${each}</div>
          <div class="card prompt-card">Grant the wish on your phone, but ruin it.</div>
          <div class="tv-sub">"I wish I was taller." "You are. You're now 2.8 metres tall."</div>`);
        const dealt = new Map();
        const got = await api.ask(players, (p) => {
          const wish = (hands.get(p.pid) || [])[n];
          if (!wish) return null;
          dealt.set(p.pid, wish);
          return { kind: 'text', prompt: `${api.get(wish.pid).name}: "${said(wish.text)}" Grant it, with a catch.`, placeholder: 'You do, but…', max: 90 };
        }, { seconds: 50, botLines: BOT_CATCHES });
        for (const [pid, text] of got) dealt.get(pid).catches.push({ pid, text, votes: 0, pick: false });
      }

      // 3. One wish at a time: read the catches, vote, see who wrote what.
      for (const wish of wishes) {
        const wisher = api.get(wish.pid);
        const list = api.shuffle(wish.catches);
        if (!list.length) continue;
        const scene = (reveal) => `
          <div class="center-col">
            <div class="card prompt-card small">${api.bauble(wisher)} ${esc(wisher.name)}: "${esc(wish.text)}"</div>
            <div class="answers">
              ${list.map((c, i) => `
                <div class="card answer ${reveal && c.win ? 'win' : ''}" style="animation-delay:${i * 0.5}s">
                  ${list.length > 1 ? `<span class="num">${i + 1}</span>` : ''}${esc(c.text)}
                  ${reveal ? `<div class="by">${api.bauble(api.get(c.pid))}${esc(api.get(c.pid).name)}${c.pick ? ` (${esc(wisher.name)}'s pick)` : ''}</div>
                              <div class="votes">${c.votes}</div>` : ''}
                </div>`).join('')}
            </div>
          </div>`;
        api.show(scene(false));
        await api.sleep(1500 + list.length * 1200);

        let voters = 0;
        if (list.length > 1) {
          // The writers of these catches sit out. The wisher's vote counts double.
          const writers = new Set(list.map((c) => c.pid));
          const votes = await api.ask(api.players(), (p) => {
            if (writers.has(p.pid)) return null;
            voters++;
            return vote(`"${said(wish.text)}" Which catch is the best?`, list, list, (c) => c.text);
          }, { seconds: 30 });
          for (const [pid, index] of votes) {
            list[index].votes += pid === wish.pid ? 2 : 1;
            if (pid === wish.pid) list[index].pick = true;
          }
        } else {
          list[0].votes = 1;
        }
        // This round has many more votes than the others, so each is worth less,
        // or it alone would decide who wins the pack.
        const per = api.votePay(30, voters);
        const best = Math.max(...list.map((c) => c.votes));
        for (const c of list) {
          c.win = best > 0 && c.votes === best;
          api.score(c.pid, c.votes * per);
        }
        api.sound('fanfare');
        api.show(scene(true));
        await api.sleep(6000);
      }
    },
  },
  MORE.star,
  MORE.census,
  ROUNDS.derby,
  {
    id: 'letters',
    name: 'Letters to Santa',
    blurb: 'How does your letter end?',
    intro: [
      "The mailroom is behind, and half of this year's letters arrived torn in two. Santa still wants to read every one on Christmas Eve.",
      'Finish the letter on your phone. The room votes for the best ending.',
    ],
    mins: 3,
    on: true,
    kind: 'round',
    final: true, // the pack's final: it plays last and pays double (see tv.js)
    async run(api) {
      const { esc } = api;
      const [letter, example] = LETTERS[Math.floor(Math.random() * LETTERS.length)];
      api.show(`
        <div class="center-col">
          <div class="tv-sub">Finish the letter on your phone</div>
          <div class="card prompt-card">${esc(letter)}</div>
          <div class="tv-tag">Double points</div>
        </div>`);
      const written = await api.ask(api.players(),
        () => ({ kind: 'text', prompt: letter, placeholder: example, max: 70 }),
        { seconds: 60 });

      const entries = api.shuffle([...written].map(([pid, text]) => ({ pid, text, votes: 0 })));
      if (entries.length < 2) {
        api.show(`<div class="center-col"><div class="tv-sub">${entries.length ? 'Only one letter' : 'No letters'} arrived, and the mailroom takes the night off.</div></div>`);
        await api.sleep(3500);
        return;
      }

      // Read out one letter at a time, big, so the room laughs together.
      for (let i = 0; i < entries.length; i++) {
        api.show(`
          <div class="center-col">
            <div class="tv-sub">Letter ${i + 1} of ${entries.length}</div>
            <div class="card prompt-card letter"><span class="opening">${esc(letter)}</span> ${esc(entries[i].text)}</div>
          </div>`);
        api.sound('swish');
        await api.sleep(Math.min(6000, 2500 + entries[i].text.length * 40));
      }

      // Then all of them at once, numbered, for the vote. Up to eight fit on the TV.
      const many = entries.length > 8;
      const cards = (reveal) => `
        <div class="center-col">
          <div class="card prompt-card small">${esc(letter)}</div>
          <div class="answers">
            ${entries.map((e, i) => `
              <div class="card answer ${reveal && e.win ? 'win' : ''}" style="animation-delay:${i * 0.05}s">
                <span class="num">${i + 1}</span>${esc(e.text)}
                ${reveal ? `<div class="by">${api.bauble(api.get(e.pid))}${esc(api.get(e.pid).name)}</div>
                            <div class="votes">${e.votes}</div>` : ''}
              </div>`).join('')}
          </div>
        </div>`;
      // Nine or more go on pages of up to four, so every ending is there in full
      // at a size the room can read, with its number as on the phones. The pages
      // turn while the room votes. The reveal is paged the same way: the letters
      // that got a vote, most votes first, each with its writer and its votes.
      const page = (list, head, reveal) => `
        <div class="center-col letters-page">
          <div class="card prompt-card small">${esc(letter)}</div>
          ${head ? `<div class="tv-sub paged">${head}</div>` : ''}
          <div class="answers full">
            ${list.map((e, i) => `
              <div class="card answer ${reveal && e.win ? 'win' : ''}" style="animation-delay:${i * 0.05}s">
                <span class="num">${entries.indexOf(e) + 1}</span>
                <span class="txt">${esc(e.text)}</span>
                ${reveal ? `<span class="by">${api.bauble(api.get(e.pid))}<span class="nm">${esc(api.get(e.pid).name)}</span></span>
                            <span class="votes">${e.votes}</span>` : ''}
              </div>`).join('')}
          </div>
        </div>`;
      const votePages = many ? inPages(entries, 4) : [];
      const votePage = (k) => {
        const first = entries.indexOf(votePages[k][0]) + 1;
        return page(votePages[k], `<span>Letters ${first} to ${first + votePages[k].length - 1} of ${entries.length}</span>${pageDots(k, votePages.length)}`, false);
      };
      const stopPages = many ? turnPages(votePages.length, (k) => api.show(votePage(k))) : () => {};
      if (!many) api.show(cards(false));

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
      api.sound('fanfare');
      const voted = entries.filter((e) => e.votes > 0).sort((a, b) => b.votes - a.votes || entries.indexOf(a) - entries.indexOf(b));
      const reveal = many ? inPages(voted, 4) : [];
      if (!many) api.show(cards(true));
      else if (reveal.length) api.show(page(reveal[0], pageDots(0, reveal.length), true));
      else api.show(`<div class="center-col"><div class="card prompt-card small">${esc(letter)}</div><div class="tv-sub">No letter got a vote.</div></div>`);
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
        api.show(page(reveal[k], pageDots(k, reveal.length), true));
        await api.sleep(PAGE_MS);
      }
    },
  },
];
