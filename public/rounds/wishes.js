// Secret Santa from Hell: up to eight players make a wish, the others grant each
// wish with a catch, and the room votes for the best catch of each wish. The
// phones use the built-in views: text and choice. The look of the answer cards
// is in theme.css (.answers and .answer), which Letters to Santa uses too.
'use strict';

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

ROUNDS.wishes = {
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
};
