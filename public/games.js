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

const GAMES = [
  MORE.tonttu,
  MORE.race,
  ROUNDS.sweater,
  ROUNDS.merge,
  ROUNDS.memory,
  ROUNDS.chain,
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
