// Fetch Request: a fetch race.
// The first elf to bring the item to the table by the TV lights a light. The
// host judges on their phone. The items come one at a time, in a random order.
// Change them here (up to ten, one light each): what, an optional note, an icon.
'use strict';

const FETCH_ITEMS = [
  { what: 'a sock', icon: '🧦' },
  { what: 'a laptop', note: 'NOT the game laptop!', icon: '💻' },
  { what: 'an empty Vichy can', icon: '🥫' },
  { what: 'a spoon', icon: '🥄' },
  { what: 'a Christmas ornament of any kind', icon: '🎄' },
];
const FETCH_POINTS = 100;
const FETCH_SECONDS = 75; // the judge's time for each item; they tap "Nobody brought it" if it is not coming
const BULBS = [[200, 118], [160, 186], [244, 204], [128, 276], [212, 288], [286, 270], [104, 372], [186, 382], [268, 386], [324, 360]];

ROUNDS.fetch = {
  id: 'fetch',
  name: 'Fetch Request',
  blurb: 'Be first to bring each item to the table by the TV.',
  intro: [
    "The office tree has lost its lights, and Facilities have closed their tickets until January, so it's up to you.",
    'When an item appears on the TV, go and fetch one. The first elf to put it on the table by the TV lights one more light on the tree.',
  ],
  mins: 3,
  on: true,
  kind: 'round',
  async run(api) {
    const { esc } = api;
    // The host judges. If the host's phone changes hands mid-round, so does the judging.
    const judgeNow = () => api.host() || api.players().find((p) => p.bot) || null;
    let judge = judgeNow();
    if (!judge) return;
    const items = api.shuffle(FETCH_ITEMS);
    const lights = []; // the winner of each item, or null
    const tree = (star) => `
      <svg class="tree" viewBox="0 0 400 480" aria-hidden="true">
        <path d="M200 30L330 210H280L370 330H300L390 440H10L100 330H30L120 210H70Z" fill="#17573f" stroke="#0f3d2e" stroke-width="8" stroke-linejoin="round"/>
        <rect x="175" y="440" width="50" height="34" fill="#7b4a22"/>
        <path d="M200 6L208 26L230 26L212 39L219 60L200 47L181 60L188 39L170 26L192 26Z" fill="${star ? '#f2b632' : '#45506a'}" class="${star ? 'glow' : ''}"/>
        ${items.map((_, i) => {
          const [cx, cy] = BULBS[i % BULBS.length];
          const p = lights[i] ? api.get(lights[i]) : null;
          return `<circle cx="${cx}" cy="${cy}" r="${p ? 21 : 15}" fill="${p ? p.color : '#2c3a55'}" stroke="${p ? '#f6f1e7' : '#45506a'}" stroke-width="4" class="${p ? 'glow' : ''}"/>`;
        }).join('')}
      </svg>`;

    api.show(`
      <div class="center-col">
        <div class="card rules llm-rules">
          <div>Bring each item to <b>the table by the TV</b>. Whoever's first lights a bulb.</div>
          <div>Walk fast. Don't spill the glögi.</div>
          <div class="llm-chips"><span class="llm-chip">First to the table <b>+${FETCH_POINTS}</b></span></div>
        </div>
      </div>`);
    await api.sleep(8000);

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      judge = judgeNow();
      if (!judge) break;
      api.show(`
        <div class="fetch">
          ${tree(false)}
          <div class="card wanted">
            <div class="icon">${item.icon}</div>
            <div class="what">Bring ${esc(item.what)}!</div>
            ${item.note ? `<div class="note">${esc(item.note)}</div>` : ''}
            <div class="small">Item ${i + 1} of ${items.length}, judged by ${esc(judge.name)}</div>
          </div>
        </div>`);
      api.sound('go');
      // In name order, so the judge finds the winner quickly.
      const crew = [...api.players()].sort((a, b) => a.name.localeCompare(b.name, 'fi'));
      for (const p of crew) {
        if (p !== judge) api.view(p, api.wait(`Bring ${item.what}!`, `${item.note ? `${item.note} ` : ''}First to the table by the TV wins.`));
      }
      const got = await api.ask([judge], () => ({
        kind: 'choice',
        prompt: `Who brought ${item.what} to the table first?`,
        // Not just "Nobody", which could also be someone's name.
        options: [...crew.map((p) => p.name), 'Nobody brought it'],
      }), { seconds: FETCH_SECONDS });
      const choice = got.get(judge.pid);
      const winner = choice !== undefined && choice < crew.length ? crew[choice] : null;
      lights[i] = winner ? winner.pid : null;
      if (winner) {
        api.score(winner.pid, FETCH_POINTS);
        api.sound('bell');
      } else api.sound('sad');
      api.show(`
        <div class="fetch">
          ${tree(false)}
          <div class="card wanted">
            <div class="icon">${item.icon}</div>
            <div class="what">${winner ? `${api.bauble(winner)} ${esc(winner.name)} brought ${esc(item.what)}!` : `Nobody brought ${esc(item.what)}.`}</div>
            ${winner ? `<div class="plus">+${FETCH_POINTS}</div>` : ''}
          </div>
        </div>`);
      for (const p of crew) {
        api.view(p, api.wait(winner === p ? `+${FETCH_POINTS}` : winner ? `${winner.name} was first` : 'Nobody brought it', winner === p ? 'You lit a bulb on the tree!' : 'Look at the TV.', winner === p ? 'win' : winner ? 'loss' : 'plain'));
      }
      await api.sleep(3500);
    }

    // The whole tree, and who lit the most. The star shines only on a tree with every light lit.
    const lit = lights.filter(Boolean).length;
    const full = lit === items.length;
    const counts = new Map();
    for (const pid of lights) if (pid) counts.set(pid, (counts.get(pid) || 0) + 1);
    const most = Math.max(0, ...counts.values());
    const stars = [...counts].filter(([, n]) => n === most && most > 0).map(([pid]) => api.get(pid).name);
    api.show(`
      <div class="fetch">
        ${tree(full)}
        <div class="card wanted">
          <div class="what">${full ? 'The tree is lit!' : lit ? `${lit} of ${items.length} bulbs ${lit === 1 ? 'is' : 'are'} lit.` : 'The tree stays dark.'}</div>
          ${stars.length ? `<div class="small"><b>${esc(api.andList(stars))}</b> ${most === 1 ? (stars.length > 1 ? 'lit one each' : 'lit it') : `lit the most, ${stars.length > 1 ? `${most} each` : `${most} of ${items.length}`}`}.</div>` : ''}
        </div>
      </div>`);
    api.sound('fanfare');
    await api.sleep(6000);
  },
};
