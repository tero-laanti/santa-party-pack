// Ugly Sweater: everyone knits a sweater on their phone, the next knitter writes
// its slogan, and the room votes for the ugliest. The phones use the built-in
// views: draw, text and choice.
'use strict';

const BOT_SLOGANS = [
  'Ho ho no', 'Knitted under protest', 'Santa saw your commits', 'All I want is a rollback',
  'Deck the halls with tech debt', 'Made by an elf on a deadline',
];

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
};
