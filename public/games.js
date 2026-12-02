// The rounds of the pack. Each one is { id, name, blurb, run(api) }; tv.js
// explains the api. Add a round by adding an entry to GAMES.
'use strict';

const LETTERS = [
  'Dear Santa, all I want for Christmas is…',
  'Dear Santa, I can explain what happened to production. It started when…',
  'Dear Santa, please bring my team lead…',
  'Dear Santa, I was good all year, except for the time I…',
  'Dear Santa, the office needs one thing, and it is…',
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

// Hands each player `each` wishes to twist, never their own, spread as evenly as it goes.
function dealWishes(players, wishes, each, shuffle) {
  const load = new Map(wishes.map((w) => [w, 0]));
  const hands = new Map();
  for (const p of shuffle(players)) {
    const hand = [];
    for (let n = 0; n < each; n++) {
      const open = shuffle(wishes.filter((w) => w.pid !== p.pid && !hand.includes(w)))
        .sort((a, b) => load.get(a) - load.get(b));
      if (!open.length) break;
      hand.push(open[0]);
      load.set(open[0], load.get(open[0]) + 1);
    }
    hands.set(p.pid, hand);
  }
  return hands;
}

const BOT_SLOGANS = [
  'Ho ho no', 'Knitted under protest', 'Santa saw your commits', 'All I want is a rollback',
  'Deck the halls with tech debt', 'Made by an elf on a deadline',
];

// Starting lines for Chimney whispers: shown as a suggestion, and used by test players.
const SCENES = [
  'Santa stuck in the office lift', 'A reindeer fixing the printer', 'An elf deploying on Christmas Eve',
  'A snowman in a stand-up meeting', 'The Grinch stealing the coffee machine', 'Rudolph reviewing a pull request',
  'A gingerbread man on call', 'Santa reading the error logs',
];

const GAMES = [
  {
    id: 'sweater',
    name: 'Ugly sweater',
    blurb: 'Knit a sweater. Someone else gives it a slogan.',
    async run(api) {
      const { esc } = api;
      const center = (html) => api.show(`<div class="center-col">${html}</div>`);

      // 1. Everyone knits a sweater.
      center(`<div class="tv-sub">On your phone</div>
        <div class="card prompt-card">Knit the ugliest Christmas sweater you can.</div>
        <div class="tv-sub">Draw on it and stamp it. Someone else writes the slogan.</div>`);
      const drawn = await api.ask(api.players(),
        () => ({ kind: 'draw', prompt: 'Knit the ugliest Christmas sweater you can.' }),
        { seconds: 90 });
      const items = api.shuffle([...drawn].map(([pid, drawing]) => ({ pid, drawing, slogan: '', by: null, votes: 0 })));
      if (items.length < 2) {
        center('<div class="tv-sub">The contest needs at least two sweaters. Next round.</div>');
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
          ? { kind: 'text', prompt: 'Write the slogan for this sweater.', drawing: item.drawing, placeholder: 'Ho ho no', max: 50 }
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
        await api.sleep(4500);
      }

      // 4. All of them on the rack, and the vote.
      const cols = items.length <= 4 ? items.length : items.length <= 8 ? 4 : Math.ceil(items.length / 2);
      const size = cols <= 4 ? 300 : cols <= 6 ? 240 : 190;
      const rack = (reveal) => `
        <div class="center-col">
          <div class="tv-sub">${reveal ? 'The ugliest sweater of the year' : 'Which sweater wins the ugly contest?'}</div>
          <div class="rack" style="--cols:${cols};--s:${size}px">
            ${items.map((item, i) => `
              <div class="item ${reveal && item.win ? 'win' : ''}" style="animation-delay:${i * 0.06}s">
                <canvas data-i="${i}"></canvas>
                <div class="num">${i + 1}</div>
                ${reveal ? `<div class="votes">${item.votes}</div>` : ''}
                <div class="card slogan">${esc(item.slogan || '…')}</div>
                ${reveal ? `<div class="by">Knitted by ${esc(api.get(item.pid).name)}${item.by ? `, slogan by ${esc(api.get(item.by).name)}` : ''}</div>` : ''}
              </div>`).join('')}
          </div>
        </div>`;
      api.show(rack(false));
      api.paint(items);

      // Nobody votes for a sweater they knitted or captioned.
      const ballots = new Map();
      const votes = await api.ask(api.players(), (p) => {
        const open = items.filter((item) => item.pid !== p.pid && item.by !== p.pid);
        if (!open.length) return null;
        ballots.set(p.pid, open);
        return {
          kind: 'choice',
          prompt: 'Which sweater wins the ugly contest?',
          options: open.map((item) => `Sweater ${items.indexOf(item) + 1}${item.slogan ? `: ${item.slogan}` : ''}`),
        };
      }, { seconds: 40 });
      for (const [pid, index] of votes) ballots.get(pid)[index].votes++;
      const best = Math.max(...items.map((item) => item.votes));
      for (const item of items) {
        item.win = best > 0 && item.votes === best;
        api.score(item.pid, item.votes * 100);
        if (item.by) api.score(item.by, item.votes * 100);
      }
      api.show(rack(true));
      api.paint(items);
      await api.sleep(10000);
    },
  },
  {
    id: 'chain',
    name: 'Chimney whispers',
    blurb: 'Write it, draw it, guess it, pass it on.',
    async run(api) {
      const { esc } = api;
      const center = (html) => api.show(`<div class="center-col">${html}</div>`);
      const pick = (list) => list[Math.floor(Math.random() * list.length)];
      const nameOf = (pid) => (api.get(pid) ? api.get(pid).name : 'Santa');

      const order = api.shuffle(api.players());
      const n = order.length;
      if (n < 3) {
        center('<div class="tv-sub">Chimney whispers needs at least three players. Next round.</div>');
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
          if (job.kind === 'start') return { kind: 'text', prompt: 'Write something for the next elf to draw.', placeholder: pick(SCENES), max: 60 };
          if (job.kind === 'draw') return { kind: 'draw', template: 'blank', prompt: `Draw this: ${job.last.text}` };
          return { kind: 'text', prompt: 'What is this? Describe it for the next elf.', drawing: job.last.drawing, placeholder: 'It looks like…', max: 60 };
        }, { seconds: drawing ? 75 : 45, botLines: SCENES });
        for (const [pid, value] of got) {
          const job = jobs.get(pid);
          job.chain.entries.push(job.kind === 'draw' ? { pid, drawing: value } : { pid, text: value });
        }
        // A chain nobody started gets a line from Santa.
        if (step === 0) for (const chain of chains) if (!chain.entries.length) chain.entries.push({ pid: null, text: pick(SCENES) });
      }

      // Replay: one chain at a time, one link at a time.
      for (let c = 0; c < chains.length; c++) {
        const entries = chains[c].entries;
        for (let shown = 1; shown <= entries.length; shown++) {
          center(`<div class="tv-sub">Chain ${c + 1} of ${chains.length}</div>
            <div class="strip">
              ${entries.slice(0, shown).map((e, i) => `
                <div class="link ${i === shown - 1 ? 'new' : ''}">
                  ${e.drawing ? `<canvas data-i="${i}"></canvas>` : `<div class="card say">${esc(e.text)}</div>`}
                  <div class="credit">${esc(nameOf(e.pid))} ${e.drawing ? 'drew' : 'wrote'}</div>
                </div>`).join('<div class="arrow">→</div>')}
            </div>`);
          api.paint(entries);
          await api.sleep(entries[shown - 1].drawing ? 4000 : 3000);
        }
        await api.sleep(2500);
      }

      // Vote for the funniest chain. Whoever started it scores most, the other elves on it half.
      const label = (chain) => {
        const first = chain.entries[0];
        const last = chain.entries[chain.entries.length - 1];
        return `${first.text} → ${last.text || 'a drawing'}`;
      };
      const cols = chains.length > 8 ? 2 : 1;
      const list = (reveal) => `
        <div class="center-col">
          <div class="tv-sub">${reveal ? 'The best whispers' : 'Which chain was the funniest?'}</div>
          <div class="chains" style="--cols:${cols}">
            ${chains.map((chain, i) => `
              <div class="card ${reveal && chain.win ? 'win' : ''}" style="animation-delay:${i * 0.05}s">
                <span class="n">${i + 1}</span><span>${esc(label(chain))}</span>
                ${reveal ? `<span class="v">${chain.votes}</span>` : ''}
              </div>`).join('')}
          </div>
        </div>`;
      api.show(list(false));
      const ballots = new Map();
      const votes = await api.ask(api.players(), (p) => {
        const open = chains.filter((chain) => chain.entries[0].pid !== p.pid);
        if (!open.length) return null;
        ballots.set(p.pid, open);
        return { kind: 'choice', prompt: 'Which chain was the funniest?', options: open.map((chain) => `Chain ${chains.indexOf(chain) + 1}: ${chain.entries[0].text}`) };
      }, { seconds: 40 });
      for (const [pid, index] of votes) ballots.get(pid)[index].votes++;
      const best = Math.max(...chains.map((chain) => chain.votes));
      for (const chain of chains) {
        chain.win = best > 0 && chain.votes === best;
        const starter = chain.entries[0].pid;
        for (const pid of new Set(chain.entries.map((e) => e.pid))) {
          if (pid) api.score(pid, chain.votes * (pid === starter ? 100 : 50));
        }
      }
      api.show(list(true));
      await api.sleep(9000);
    },
  },
  {
    id: 'wishes',
    name: 'Secret Santa from hell',
    blurb: 'Make a wish. The others grant it, with a catch.',
    async run(api) {
      const { esc } = api;
      const center = (html) => api.show(`<div class="center-col">${html}</div>`);

      // 1. Everyone makes a wish.
      center(`<div class="tv-sub">On your phone</div>
        <div class="card prompt-card">Dear Santa, I wish…</div>
        <div class="tv-sub">Keep it short. The others get to grant it.</div>`);
      const wished = await api.ask(api.players(),
        () => ({ kind: 'text', prompt: 'Make a wish. Start with "I wish…"', placeholder: 'I wish I was taller', max: 60 }),
        { seconds: 50, botLines: BOT_WISHES });
      let wishes = api.shuffle([...wished].map(([pid, text]) => ({ pid, text, catches: [] })));
      if (wishes.length < 2) {
        center('<div class="tv-sub">Santa needs at least two wishes. Next round.</div>');
        await api.sleep(3500);
        return;
      }
      // A big room would take too long, so at most eight wishes get granted.
      wishes = wishes.slice(0, 8);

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
          return { kind: 'text', prompt: `${api.get(wish.pid).name}: "${wish.text}". Grant it, with a catch.`, placeholder: 'You do, but…', max: 90 };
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
                  ${esc(c.text)}
                  ${reveal ? `<div class="by">${api.bauble(api.get(c.pid))}${esc(api.get(c.pid).name)}${c.pick ? ` · ${esc(wisher.name)}'s pick` : ''}</div>
                              <div class="votes">${c.votes}</div>` : ''}
                </div>`).join('')}
            </div>
          </div>`;
        api.show(scene(false));
        await api.sleep(1500 + list.length * 1200);

        if (list.length > 1) {
          // The writers of these catches sit out. The wisher's vote counts double.
          const writers = new Set(list.map((c) => c.pid));
          const votes = await api.ask(api.players(), (p) => (writers.has(p.pid)
            ? null
            : { kind: 'choice', prompt: `"${wish.text}" Which catch is the best?`, options: list.map((c) => c.text) }),
          { seconds: 30 });
          for (const [pid, index] of votes) {
            list[index].votes += pid === wish.pid ? 2 : 1;
            if (pid === wish.pid) list[index].pick = true;
          }
        } else {
          list[0].votes = 1;
        }
        const best = Math.max(...list.map((c) => c.votes));
        for (const c of list) {
          c.win = best > 0 && c.votes === best;
          api.score(c.pid, c.votes * 100);
        }
        api.show(scene(true));
        await api.sleep(6000);
      }
    },
  },
  {
    id: 'letters',
    name: 'Letters to Santa',
    blurb: 'Finish the letter. Vote for the best ending.',
    async run(api) {
      const { esc } = api;
      const letter = LETTERS[Math.floor(Math.random() * LETTERS.length)];
      api.show(`
        <div class="center-col">
          <div class="tv-sub">Finish the letter on your phone</div>
          <div class="card prompt-card">${esc(letter)}</div>
        </div>`);
      const written = await api.ask(api.players(),
        () => ({ kind: 'text', prompt: letter, placeholder: 'Your ending', max: 70 }),
        { seconds: 60 });

      const entries = api.shuffle([...written].map(([pid, text]) => ({ pid, text, votes: 0 })));
      if (entries.length < 2) {
        api.show('<div class="center-col"><div class="tv-sub">Santa needs at least two letters. Next round.</div></div>');
        await api.sleep(3500);
        return;
      }

      const size = entries.length > 9 ? 26 : 34;
      const cards = (reveal) => `
        <div class="center-col">
          <div class="card prompt-card small">${esc(letter)}</div>
          <div class="answers">
            ${entries.map((e, i) => `
              <div class="card answer ${reveal && e.win ? 'win' : ''}" style="font-size:${size}px;animation-delay:${i * 0.08}s">
                ${esc(e.text)}
                ${reveal ? `<div class="by">${api.bauble(api.get(e.pid))}${esc(api.get(e.pid).name)}</div>
                            <div class="votes">${e.votes}</div>` : ''}
              </div>`).join('')}
          </div>
        </div>`;
      api.show(cards(false));

      // Nobody votes for their own letter.
      const ballots = new Map();
      const votes = await api.ask(api.players(), (p) => {
        const mine = entries.filter((e) => e.pid !== p.pid);
        if (!mine.length) return null;
        ballots.set(p.pid, mine);
        return { kind: 'choice', prompt: 'Which ending is the best?', options: mine.map((e) => e.text) };
      }, { seconds: 40 });

      for (const [pid, index] of votes) ballots.get(pid)[index].votes++;
      const best = Math.max(...entries.map((e) => e.votes));
      for (const e of entries) {
        e.win = best > 0 && e.votes === best;
        api.score(e.pid, e.votes * 100);
      }
      api.show(cards(true));
      await api.sleep(8000);
    },
  },
];
