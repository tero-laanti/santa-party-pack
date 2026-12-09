// Chimney Whispers: broken telephone with drawings. One elf writes a line, the
// next draws it, the next describes the drawing, and so on down the chimney.
// Then each chain replays on the TV, and the room votes for the funniest one.
// The phones use the built-in views: text, draw and choice.
'use strict';

// Starting lines for Chimney whispers: shown as a suggestion, and used by test players.
const SCENES = [
  'Santa stuck in the office lift', 'A reindeer fixing the coffee machine', 'An elf deploying on Christmas Eve',
  'A snowman in a stand-up meeting', 'The Grinch stealing the coffee machine', 'Rudolph reviewing a pull request',
  'A gingerbread man on call', 'Santa reading the error logs',
];

ROUNDS.chain = {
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
};
