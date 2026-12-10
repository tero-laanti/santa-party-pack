// Undercover Tonttu: everyone gets a target and a secret word, and the missions
// run all game. This file has the words, the round that deals the missions and
// shows the rules, and the debrief that tv.js runs at the end of the pack.
// tv.js keeps the missions themselves: it gives a late joiner one (lateMission)
// and pays a mission the host confirms (completeMission), with a slip at the top
// of the TV. The phone's mission card is the view kind 'mission' (tonttu-phone.js).
//
// The scenes are paper, built as Santa's Census is (census.js explains how):
// - The deal is the rules card (Kit.rulesCard), with the mission itself lying on the
//   right as a folded note: "Get ____ to say ____", stamped CLASSIFIED. It stays up
//   while the phones read their missions, so it keeps above y 830 and clears the foot,
//   the plan's 250 px one too.
// - Then the missions are live: the same note, and how to see yours again.
// - The debrief at the end: who was after whom and with which word, a row for each
//   mission. Each row is the agent's tag and the target's tag on one twine, and the
//   word on a folded note. A mission that was done gets a straw sticker with its
//   points, and the others get nothing. The rows follow the circle the missions were
//   dealt in, so each target is the agent of the row under it. Eight rows share a
//   screen: more go on a second page, in the same time the debrief always took.
// The look is tonttu.css. Every class of its own starts with tt-.
'use strict';

const MISSION_POINTS = 150;
// The words an agent must get their target to say. Harmless, concrete, fine in
// Finnish or English, and not so common at a software company's Christmas party
// that they come up by themselves: no tools, no tech, no office, no Christmas.
// Keep them out of the text the rounds show, or reading the TV aloud would do it.
const MISSION_WORDS = [
  'mango', 'salmiakki', 'flamingo', 'Tetris', 'karaoke', 'IKEA', 'sushi', 'ABBA', 'Titanic',
  'Lego', 'Elvis', 'Star Wars', 'Moomin (or Muumi)', 'Angry Birds', 'banana', 'dinosaur',
  'pineapple', 'volcano', 'penguin', 'kangaroo', 'moose (or hirvi)', 'Formula 1', 'lasagne',
  'Eurovision', 'Batman', 'koala', 'giraffe (or kirahvi)', 'crocodile (or krokotiili)',
  'croissant', 'Sahara', 'Niagara', 'Stonehenge', 'Hollywood', 'James Bond',
  'Harry Potter', 'Mona Lisa', 'Godzilla', 'Tarzan', 'origami', 'sudoku', 'ukulele',
  'Jere Ketonen', 'Monster', 'Solita', // the owner's own, 10 Dec
];

// ---------- The scenes ----------

// The mission as it lies on the table: a folded birch note with the blanks still empty,
// and the screen's stamp on it.
function ttNote(seed) {
  return `<p-sheet class="tt-note" fold="0.5" tilt="2.4" seed="${seed}">
    <span class="tt-line">Get <i class="tt-blank"></i></span>
    <span class="tt-line">to say <i class="tt-blank"></i></span>
    <p-stamp ink tilt="-7" seed="${seed + 1}">CLASSIFIED</p-stamp>
  </p-sheet>`;
}

// The deal (plan 3.2, Kit.rulesCard): three birch tags on one twine with a straw numeral
// beside each, the points on a straw sticker, and the mission note on the right in place of
// a prop. The card's one stamp is the note's.
function ttRules() {
  const card = Kit.rulesCard({
    cls: 'tt tt-rules',
    title: 'Undercover Tonttu',
    lead: "There's a secret mission on your phone. It runs all game.",
    rules: [
      'Get your target to say your secret word.',
      'When they say it, shout "Tonttu!" and show the host.',
      'Never say your own word. Someone is after you too.',
    ],
    points: [`Mission done +${MISSION_POINTS}`],
    seed: 300,
  });
  return card.replace(/<\/div>\s*$/, `<div class="tt-prop">${ttNote(2301)}</div></div>`);
}

// The missions are live: the note again, and how to see yours.
function ttLive() {
  return `<div class="p-scene tt tt-live" style="--candle-x:34%;--candle-y:44%">
    <p-word class="p-title" seed="341">Undercover Tonttu</p-word>
    <div class="tt-live-body">
      <p-word class="tt-big" seed="342">The missions</p-word>
      <p-word class="tt-big" seed="343">are live</p-word>
      <div class="tt-say p-paint">To check yours, hold Mission at the top of your phone.</div>
    </div>
    <div class="tt-prop">${ttNote(2311)}</div>
  </div>`;
}

// Too few to deal: the head tonttu's note says so.
function ttFew() {
  return `<div class="p-scene tt tt-few" style="--candle-x:34%;--candle-y:44%">
    <p-word class="p-title" seed="341">Undercover Tonttu</p-word>
    <p-sheet class="tt-few-note" paper="spruce" tilt="-0.6" seed="2321">Secret missions need at least three elves. Next round.</p-sheet>
  </div>`;
}

// The missions in the order of the circle they were dealt in: each target is the agent of
// the next row. A late joiner's mission, which has a target of its own, starts a new run.
function ttCircle(agents) {
  const byPid = new Map(agents.map((p) => [p.pid, p]));
  const left = new Set(agents.map((p) => p.pid));
  // A run starts at an agent nobody hunts, if there is one: there the chain has a start.
  const hunted = new Set(agents.map((p) => p.mission.target));
  const out = [];
  const take = (p) => { while (p && left.has(p.pid)) { left.delete(p.pid); out.push(p); p = byPid.get(p.mission.target); } };
  for (const p of agents) if (!hunted.has(p.pid)) take(p);
  for (const p of agents) take(p);
  return out;
}

// One page of the debrief: the heads of the three columns, then a row for each mission.
// The stickers of the missions that were done are cut with the page, and brought in after it.
// The tags are as wide as the longest name of the debrief needs (o.all: every row of every
// page, so the columns stay put from page to page), from --tt-tag-least to
// --tt-tag-most, and the word gets the rest. A name longer than that is set smaller (data-fit).
function ttDebrief(rows, o, api) {
  const { esc } = api;
  const font = Paper.token('--font-text');
  const size = Paper.num('--tt-name', 48);
  const names = (o.all || rows).flatMap((p) => { const t = api.get(p.mission.target); return [p.name, t ? t.name : 'Someone who left']; });
  const need = Math.max(...names.map((n) => Paper.textWidth(n, size, font, 700))) + Paper.num('--tt-tag-pad', 134);
  const tagW = Math.round(Math.min(Paper.num('--tt-tag-most', 590), Math.max(Paper.num('--tt-tag-least', 420), need)));
  const tag = (p, k) => (p
    ? `<p-tag class="tt-tag" player="${esc(p.pid)}" seed="${9301 + k}"><span class="name" data-fit="34">${esc(p.name)}</span></p-tag>`
    : `<p-tag class="tt-tag" seed="${9301 + k}"><span class="name tt-gone" data-fit="34">Someone who left</span></p-tag>`);
  const lines = rows.map((p, i) => {
    const k = o.first + i;
    const t = api.get(p.mission.target);
    return `<div class="tt-row">
      <p-cord class="tt-pair" seed="${9100 + k * 7}">${tag(p, k * 2)}${tag(t, k * 2 + 1)}</p-cord>
      <p-sheet class="tt-word"${p.mission.done ? '' : ' dull'} fold="0.5" tilt="${[-0.6, 0.5, -0.3, 0.7][k % 4]}" seed="${2400 + k}"><span class="tt-wt" data-fit="34">${esc(p.mission.word)}</span>${p.mission.done
        ? `<p-sticker class="tt-done" seed="${8700 + k}" style="opacity:0.001">${Parts.signed(MISSION_POINTS)}</p-sticker>` : ''}</p-sheet>
    </div>`;
  }).join('');
  return `<div class="p-scene tt tt-debrief" style="--candle-x:30%;--candle-y:40%;--tt-tag-w:${tagW}px">
    <p-word class="p-title" seed="351">Mission debrief</p-word>
    ${Kit.corner(o.of, o.won, `${o.won} of ${o.of} ${o.of === 1 ? 'mission' : 'missions'} done`)}
    <div class="tt-heads p-paint"><span>Agent</span><span>Target</span><span>Secret word</span></div>
    <div class="tt-rows">${lines}</div>
  </div>`;
}

ROUNDS.tonttu = {
  id: 'tonttu',
  name: 'Undercover Tonttu',
  blurb: 'Everyone gets a secret mission that runs all game.',
  intro: [
    "Security thinks there are undercover elves on the staff. They're right, and it's all of you.",
    'Each of you has a target and a secret word. Get your target to say the word out loud without saying it yourself. Somebody here has the same plan for you.',
  ],
  mins: 1,
  on: true,
  kind: 'missions',
  async run(api) {
    const crew = api.shuffle(api.players());
    if (crew.length < 3) {
      api.show(ttFew());
      await api.sleep(3500);
      return;
    }
    // One circle: everyone hunts the next elf round it, and is hunted by the one before.
    const words = api.shuffle(MISSION_WORDS);
    api.deal(new Map(crew.map((p, i) => [p.pid, { target: crew[(i + 1) % crew.length].pid, word: words[i % words.length] }])));
    api.show(ttRules());
    await api.ask(crew, (p) => {
      const m = api.get(p.pid).mission;
      if (!m) return null;
      const target = api.get(m.target);
      return { kind: 'mission', target: target ? target.name : 'your target', word: m.word, points: MISSION_POINTS };
    }, { seconds: 45, paced: true });
    api.show(ttLive());
    await api.sleep(3500);
  },
};

// At the end of the pack: who was after whom, and which missions came off.
async function missionDebrief(api) {
  const agents = api.all().filter((p) => p.mission);
  if (!agents.length) return;
  const won = agents.filter((p) => p.mission.done).length;
  // Everyone whose mission came off shares the award.
  for (const p of agents) if (p.mission.done) api.award?.('Master spy', p.pid, `${MISSION_POINTS} points for a mission`);
  const order = ttCircle(agents);
  // Eight rows to a screen. More share two pages, the first one the fuller.
  const pages = order.length > 8 ? 2 : 1;
  const per = Math.ceil(order.length / pages);
  const total = Math.min(16000, 7000 + agents.length * 500);
  for (const p of agents) {
    const t = api.get(p.mission.target);
    api.view(p, api.wait('Mission debrief', p.mission.done
      ? `You got ${t ? t.name : 'your target'} to say it. Not bad.`
      : `Your target was ${t ? t.name : 'someone who left early'}, and the word was "${p.mission.word}".`, p.mission.done ? 'win' : 'loss'));
  }
  const { later, flush } = Kit.beats();
  for (let page = 0; page < pages; page++) {
    const rows = order.slice(page * per, (page + 1) * per);
    const root = api.show(ttDebrief(rows, { first: page * per, of: agents.length, won, all: order }, api), {
      skip: (scene) => [...scene.querySelectorAll('.tt-done')],
    });
    if (page === 0) api.sound('drumroll');
    // Once the rows are down, a sticker lands on each mission that was done, from the top.
    if (root) {
      root.arrived.then((r) => {
        if (!r) return;
        [...r.querySelectorAll('.tt-done')].forEach((s, k) => later(k * 330, () => {
          if (!r.isConnected) return;
          api.sound('pop');
          Kit.bring(s, 0, 'stick');
        }));
      });
    }
    await api.sleep(total / pages);
    flush();
  }
}
