// Santa's Census: the round on the TV.
// Everyone confesses with one anonymous tap, then guesses how many said yes.
// Keep the questions harmless: a count of none or all shows everyone's answer.
// The phone's two questions are the view kind 'census' (census-phone.js).
'use strict';

const CENSUS_QUESTIONS = [
  'Have you ever said "it works on my machine"?',
  'Have you ever pretended to understand a word in a meeting?',
  'Have you ever replied all by accident?',
  'Do you have more than 20 browser tabs open right now?',
  'Have you joined a video call in pyjama bottoms?',
  'Have you ever tested something in production? (Sending a draft to a customer by mistake counts.)',
  'Have you googled something your job title says you should already know?',
  'Have you fixed something by turning it off and on again, and taken the credit?',
  'Have you eaten the last joulutorttu in the office kitchen and said nothing?',
  'Have you ever written "quick question" and then asked a long one?',
  'Have you muted yourself on a call just to sigh?',
  'Have you ever saved a file called final_final_v2?',
  'Have you ever sent a message to the wrong chat?',
  'Have you already bought all your Christmas presents?',
  'Have you ever forgotten your laptop charger at home?',
  "Have you ever laughed at a joke in a meeting that you didn't hear?",
];
const CENSUS_COUNT = 6;

ROUNDS.census = {
  id: 'census',
  name: "Santa's Census",
  blurb: 'Who here has done it? Answer in secret, then guess how many.',
  intro: [
    "It's audit season. Santa has to file the naughty list by Friday, and Legal insists the survey is anonymous.",
    'Answer each question yes or no in secret, then guess how many of you said yes.',
  ],
  mins: 3.5,
  on: true,
  kind: 'round',
  async run(api) {
    const { esc } = api;
    // The reveal's sounds and the phones' results wait for the TV's count-up.
    // Each question clears its timers, so a reveal the host skips can't play
    // into the next question or cover its view on a phone.
    const timers = new Set();
    const later = (ms, fn) => {
      const t = setTimeout(() => { timers.delete(t); fn(); }, ms);
      timers.add(t);
    };
    const flush = () => { for (const t of timers) clearTimeout(t); timers.clear(); };
    api.show(`
      <div class="center-col">
        <div class="card rules llm-rules">
          <div>Santa is counting office sins. Answer in secret, then guess how many said yes.</div>
          <div class="llm-chips"><span class="llm-chip">Spot on <b>+100</b></span><span class="llm-chip">One off <b>+50</b></span><span class="llm-chip">Two off <b>+20</b></span></div>
        </div>
      </div>`);
    await api.sleep(6000);
    const earned = new Map();
    const gaps = [];
    const questions = api.shuffle(CENSUS_QUESTIONS).slice(0, CENSUS_COUNT);
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      const crew = api.players();
      const n = crew.length;
      api.show(`
        <div class="center-col">
          <div class="tv-sub">Question ${i + 1} of ${questions.length}</div>
          <div class="card prompt-card">${esc(q)}</div>
          <div class="tv-sub">Answer, then guess how many of the ${n} of you said yes.</div>
        </div>`);
      const got = await api.ask(crew, () => ({ kind: 'census', prompt: q, n }), { seconds: 25 });
      const said = [...got.values()].filter((a) => a.yes !== null);
      if (!said.length) continue;
      const yes = said.filter((a) => a.yes).length;
      const guesses = [...got].filter(([, a]) => a.guess !== null).map(([pid, a]) => ({ pid, guess: a.guess }));

      // The count goes up one elf at a time, slowing down near the end.
      const steps = [];
      let t = 0.6;
      for (let k = 0; k < yes; k++) {
        t += k >= yes - 3 ? 0.55 + (k - (yes - 3)) * 0.2 : 0.22;
        steps.push(t);
      }
      const total = t + 0.5;
      const step = n ? 1500 / n : 0;
      const stacks = new Map();
      const pins = guesses.map((g) => {
        const k = stacks.get(g.guess) || 0;
        stacks.set(g.guess, k + 1);
        return { ...g, k, d: Math.abs(g.guess - yes) };
      });
      const closest = pins.length ? Math.min(...pins.map((g) => g.d)) : null;
      // A stack of more than 5 of one guess packs closer, with smaller baubles,
      // so the line and the result below it stay on the screen.
      const liftOf = (guess) => Math.min(58, Math.floor(330 / stacks.get(guess)));
      const high = Math.max(58, ...[...stacks.keys()].map((guess) => stacks.get(guess) * liftOf(guess)));
      const avg = guesses.length ? guesses.reduce((s, g) => s + g.guess, 0) / guesses.length : null;
      api.show(`
        <div class="center-col census">
          <div class="tv-sub">${esc(q)}</div>
          <div class="elves">${Array.from({ length: n }, (_, k) => `<span class="cel ${k < yes ? 'on' : ''}" style="--d:${k < yes ? steps[k] : 0}s"></span>`).join('')}</div>
          <div class="count" style="--d:${total}s"><b>${yes}</b> of ${n} said yes</div>
          <div class="ruler" style="--d:${total + 0.6}s;height:${56 + high}px">
            ${Array.from({ length: n + 1 }, (_, k) => `<span class="tick ${k === yes ? 'truth' : ''}" style="left:${k * step}px">${k}</span>`).join('')}
            ${pins.map((g) => `<div class="pin ${g.d === closest ? 'best' : ''}" style="left:${g.guess * step}px;bottom:${46 + g.k * liftOf(g.guess)}px;--pin:${Math.min(50, liftOf(g.guess) - 4)}px">${api.bauble(api.get(g.pid))}</div>`).join('')}
          </div>
          <div class="gap" style="--d:${total + 1.2}s">${avg === null ? ''
            : `${closest === 0 ? 'Bullseye! ' : ''}The room guessed ${avg.toFixed(1)} on average. It was ${yes}.`}</div>
        </div>`);
      api.sound('drumroll');
      steps.forEach((s) => later(s * 1000, () => api.sound('tick')));
      later((total + 0.6) * 1000, () => api.sound(closest === 0 ? 'fanfare' : 'swish'));
      const notes = [];
      for (const g of pins) {
        const pts = [100, 50, 20][g.d] || 0;
        if (pts) {
          api.score(g.pid, pts);
          earned.set(g.pid, (earned.get(g.pid) || 0) + pts);
        }
        notes.push([g.pid, pts ? `+${pts}` : 'No points', `${yes} of ${n} said yes. You guessed ${g.guess}.`]);
      }
      // The phones hear the result as the count lands on the TV, or at once if
      // the host skips ahead, and never after the next question has started.
      let told = false;
      const tell = () => {
        if (told) return;
        told = true;
        for (const [pid, title, text] of notes) {
          const p = api.get(pid);
          if (p) api.view(p, api.wait(title, text));
        }
      };
      later(total * 1000, tell);
      if (avg !== null) gaps.push({ q, yes, of: n, avg });
      await api.sleep(total * 1000 + 5500);
      tell();
      flush();
    }

    // Santa's verdict: the room's biggest misjudgement, and the sharpest eyes.
    if (!gaps.length) return;
    const worst = gaps.reduce((a, g) => (Math.abs(g.avg - g.yes) > Math.abs(a.avg - a.yes) ? g : a));
    const top = Math.max(0, ...earned.values());
    const best = [...earned].filter(([pid, pts]) => pts === top && top > 0 && api.get(pid)).map(([pid]) => api.get(pid));
    for (const p of best) api.award?.('Best guesser', p.pid, `${top} points in the census`);
    api.show(`
      <div class="center-col">
        <div class="tv-title display" style="font-size:96px">Santa's verdict</div>
        <div class="tv-sub">The room's worst guess</div>
        <div class="card prompt-card small">${esc(worst.q)}<br>
          You guessed ${worst.avg.toFixed(1)} on average. It was ${worst.yes} of ${worst.of}.</div>
        ${best.length ? `<div class="tv-sub"><b>${esc(api.andList(best.map((p) => p.name)))}</b> read the room best, with ${top} points.</div>` : ''}
      </div>`);
    api.sound('fanfare');
    await api.sleep(8000);
  },
};
