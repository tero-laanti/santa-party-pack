// Undercover Tonttu: everyone gets a target and a secret word, and the missions
// run all game. This file has the words, the round that deals the missions and
// shows the rules, and the debrief that tv.js runs at the end of the pack.
// tv.js keeps the missions themselves: it gives a late joiner one (lateMission)
// and pays a mission the host confirms (completeMission). The phone's mission
// card is the view kind 'mission' (tonttu-phone.js).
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
  'croissant', 'tiramisu', 'Sahara', 'Niagara', 'Stonehenge', 'Hollywood', 'James Bond',
  'Harry Potter', 'Mona Lisa', 'Godzilla', 'Tarzan', 'origami', 'sudoku', 'ukulele',
];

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
      api.show('<div class="center-col"><div class="tv-sub">Secret missions need at least three elves. Next round.</div></div>');
      await api.sleep(3500);
      return;
    }
    // One circle: everyone hunts the next elf round it, and is hunted by the one before.
    const words = api.shuffle(MISSION_WORDS);
    api.deal(new Map(crew.map((p, i) => [p.pid, { target: crew[(i + 1) % crew.length].pid, word: words[i % words.length] }])));
    api.show(`
      <div class="center-col">
        <div class="tv-sub">There's a secret mission on your phone.</div>
        <div class="card rules">
          <div>Get your target to say your secret word out loud. Steer the conversation, but never say it yourself.</div>
          <div>When they say it, shout <b>"Tonttu!"</b>, then hold <b>🕵 Mission</b> and show the host for ${MISSION_POINTS} points.</div>
          <div>Missions run all game. And someone is after <i>you</i>…</div>
        </div>
      </div>`);
    await api.ask(crew, (p) => {
      const m = api.get(p.pid).mission;
      if (!m) return null;
      const target = api.get(m.target);
      return { kind: 'mission', target: target ? target.name : 'your target', word: m.word, points: MISSION_POINTS };
    }, { seconds: 45 });
    api.show(`<div class="center-col"><div class="tv-title display">The missions are live</div>
      <div class="tv-sub">To check yours, hold 🕵 Mission at the top of your phone.</div></div>`);
    await api.sleep(3500);
  },
};

// At the end of the pack: who was after whom, and which missions came off.
async function missionDebrief(api) {
  const { esc } = api;
  const agents = api.all().filter((p) => p.mission);
  if (!agents.length) return;
  const won = agents.filter((p) => p.mission.done).length;
  // A row shows a name whole when it has room. In a full row the long names
  // give way, so the word is never cut.
  const who = (name) => `<span class="who ${name.length > 10 ? 'long' : ''}">${esc(name)}</span>`;
  api.show(`
    <div class="center-col">
      <div class="tv-title display" style="font-size:90px">Mission debrief</div>
      <div class="tv-sub">${won} of ${agents.length} secret ${agents.length === 1 ? 'mission' : 'missions'} completed</div>
      <div class="debrief" style="--cols:${agents.length > 8 ? 2 : 1}">
        ${agents.map((p, i) => {
          const t = api.get(p.mission.target);
          return `<div class="card line ${p.mission.done ? 'won' : ''}" style="animation-delay:${i * 0.12}s">
            ${api.bauble(p)}${who(p.name)}<span class="to">→</span>
            ${t ? api.bauble(t) : ''}${who(t ? t.name : '?')}
            <span class="word">"${esc(p.mission.word)}"</span><span class="mark">${p.mission.done ? '✓' : '✗'}</span>
          </div>`;
        }).join('')}
      </div>
    </div>`);
  for (const p of agents) {
    const t = api.get(p.mission.target);
    api.view(p, api.wait('Mission debrief', p.mission.done
      ? `You got ${t ? t.name : 'your target'} to say it. Not bad.`
      : `Your target was ${t ? t.name : 'someone who left early'}, and the word was "${p.mission.word}".`, p.mission.done ? 'win' : 'loss'));
  }
  api.sound('drumroll');
  await api.sleep(Math.min(16000, 7000 + agents.length * 500));
}
