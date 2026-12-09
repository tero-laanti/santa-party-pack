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
  ROUNDS.wishes,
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
