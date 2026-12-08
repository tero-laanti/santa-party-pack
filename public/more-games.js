// The newer rounds, and the two pieces that frame a pack: the ornament check
// that closes the lobby game, and the debrief of the secret missions.
// games.js puts the rounds in running order; tv.js explains the api.
'use strict';

// ---------- Undercover Tonttu ----------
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

const TONTTU = {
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

// ---------- Ornament Hash: closing the lobby game ----------
// The room's average ornament, the hash collisions (+50 each, or the closest
// pair if there are none) and the Snowflake Server, whose answers were rarest (+100).
async function ornamentCheck(api) {
  const { esc } = api;
  const done = api.players().filter((p) => Ornament.complete(p.orn));
  if (done.length < 3) return;
  const counts = Ornament.CARDS.map((_, i) => {
    const n = [0, 0];
    for (const p of done) n[p.orn[i]]++;
    return n;
  });
  // A tie on a question is a merge conflict, and that part of the ornament stays grey.
  const consensus = counts.map(([a, b]) => (a === b ? null : a > b ? 0 : 1));
  // How many others answered each question the other way, in whole numbers so
  // that players with equally rare answers tie exactly.
  const rarity = (p) => p.orn.reduce((sum, b, i) => sum + done.length - counts[i][b], 0);
  const top = Math.max(...done.map(rarity));
  const flakes = done.filter((p) => rarity(p) === top);
  const groups = Ornament.collisions(done);
  const near = groups.length ? null : Ornament.closest(done);
  const twins = groups.length ? groups.flat() : [near.a, near.b];
  for (const p of twins) api.score(p.pid, 50);
  for (const p of flakes) api.score(p.pid, 100);

  // A list of names breaks between names, not inside one.
  const names = (list) => api.andList(list.map((p) => `<span class="nm">${esc(p.name)}</span>`));
  const pair = groups.length
    ? groups.slice(0, 3).map((g) => `<div class="twins">${Ornament.svg(g[0].orn)}<span>${names(g)}<br><code>${Ornament.hash(g[0].orn)}</code></span></div>`).join('')
    : `<div class="twins">${Ornament.svg(near.a.orn)}${Ornament.svg(near.b.orn)}<span>${names([near.a, near.b])}<br>${near.d} ${near.d === 1 ? 'bit' : 'bits'} apart</span></div>`;
  api.show(`
    <div class="center-col">
      <div class="tv-title display" style="font-size:96px">Hash collision check</div>
      <div class="checks">
        <div class="card check" style="animation-delay:0.2s">
          <h3>The office ornament</h3>
          ${Ornament.svg(consensus, 'big')}
          <p>${consensus.map((b, i) => esc(b === null ? Ornament.CARDS[i].short.join(' or ') : Ornament.CARDS[i].short[b])).join(', ')}</p>
        </div>
        <div class="card check" style="animation-delay:3s">
          <h3>${groups.length ? 'Hash collisions' : 'No collisions, but these two came close'}</h3>
          ${pair}
          <p class="plus">+50 each</p>
        </div>
        <div class="card check" style="animation-delay:6s">
          <h3>Snowflake Server</h3>
          ${Ornament.svg(flakes[0].orn, 'big')}
          <p>${names(flakes)} gave the rarest answers in the room</p>
          <p class="plus">+100</p>
        </div>
      </div>
    </div>`);
  for (const p of api.players()) {
    const twin = twins.includes(p);
    const flake = flakes.includes(p);
    const hash = Ornament.complete(p.orn) ? `Your ornament is ${Ornament.hash(p.orn)}.` : 'Look at the TV.';
    // Both awards at once: the total as the title, and the two awards in words.
    if (twin && flake) {
      api.view(p, api.wait('+150', `You're in ${groups.length ? 'a hash collision' : 'the closest pair'}, and your answers were the rarest in the room. ${hash}`));
      continue;
    }
    api.view(p, api.wait(twin ? (groups.length ? 'Hash collision! +50' : 'Closest pair! +50') : flake ? 'Snowflake Server! +100' : 'Hash collision check', hash, twin || flake ? 'win' : 'plain'));
  }
  api.sound('swish');
  setTimeout(() => api.sound('swish'), 3000);
  setTimeout(() => api.sound('fanfare'), 6000);
  await api.sleep(13000);
}

// ---------- Gift Race Condition ----------
// Everyone taps once to load the sleigh, with no turns and no talking. Two taps
// too close together are a merge conflict, and the load starts again. Phones
// stamp their taps in TV time (they measure the clock with pings first), so the
// network's delays do not decide who clashed.
const RACE = {
  id: 'race',
  name: 'Gift Race Condition',
  blurb: 'Load the sleigh one tap each, and never two at once.',
  intro: [
    'IT moved the sleigh loading system to microservices over the weekend. Nobody added a lock.',
    'Load the presents together, one tap each, without talking. If two elves tap at the same moment, the sleigh tips over and you start again.',
  ],
  mins: 1,
  on: true,
  kind: 'quick',
  async run(api) {
    const { esc } = api;
    const crew = api.players().filter((p) => p.online);
    if (crew.length < 3) {
      api.show('<div class="center-col"><div class="tv-sub">The sleigh needs at least three elves. Next round.</div></div>');
      await api.sleep(3500);
      return;
    }
    const WINDOW = 450; // taps closer together than this clash
    const LOCK = 1000; // with the mutex, everyone waits this long after each commit
    const CAP = 90000; // the release ends here, shipped or not
    const target = crew.length;
    let attempt = 0;
    let commits = []; // {pid, at}, in the order they landed
    let frozen = true; // between attempts nobody can commit
    let over = false;
    let shipped = false;
    let fails = 0;
    let mutex = false;
    let best = 0;
    let lastTap = 0;
    let lockUntil = 0;
    let news = '';
    let look = '';
    const log = ['$ git checkout -b release-24.12'];
    const blame = new Map();
    const timers = new Set();
    const later = (ms, fn) => {
      const t = setTimeout(() => { timers.delete(t); if (!over) fn(); }, ms);
      timers.add(t);
    };
    const name = (pid) => (api.get(pid) ? api.get(pid).name : 'someone');
    const committed = (pid) => commits.some((c) => c.pid === pid);

    const draw = () => api.show(`
      <div class="race">
        <div class="race-head tv-sub">Load <b>${target}</b> presents${attempt ? ` <span class="badge">Attempt ${attempt}</span>` : ''}
          ${mutex ? '<span class="badge">mutex</span>' : ''}</div>
        <div class="race-main">
          <div class="sleigh ${look}">
            <div class="load">${commits.map((c, i) => {
              const p = api.get(c.pid);
              const color = p ? p.color : '#999';
              return `<div class="present ${i === commits.length - 1 ? 'new' : ''}" style="--c:${color};color:${api.ink(color)}"><span>${esc(p ? api.letters(p) : '?')}</span></div>`;
            }).join('')}</div>
            <svg viewBox="0 0 420 150" aria-hidden="true">
              <path d="M30 18H300Q348 18 360 62L370 98H64Q30 98 30 66Z" fill="#d62839" stroke="#8f1622" stroke-width="6"/>
              <path d="M60 40H330" stroke="#f2b632" stroke-width="6"/>
              <path d="M92 98V128M296 98V128" stroke="#c9d1d9" stroke-width="8"/>
              <path d="M18 128H350Q398 128 402 96" stroke="#c9d1d9" stroke-width="9" fill="none" stroke-linecap="round"/>
            </svg>
          </div>
          <div class="race-side">
            <div class="counter"><b>${commits.length}</b> of ${target}</div>
            <div class="news">${news}</div>
            <pre class="terminal">${esc(log.slice(-6).join('\n'))}</pre>
          </div>
        </div>
      </div>`);

    const ch = api.channel(crew, () => ({ kind: 'tap', state: 'wait', attempt: 0, target }), (p, v) => tap(p, v.at, v.a));
    // A phone that is out of step (it tapped in a finished attempt) gets the current state again.
    const resync = (p) => ch.update(p, {});

    function tap(p, at, a) {
      if (over) return;
      const now = api.now();
      // A tap carries its own time in TV time; anything odd falls back to when it arrived.
      at = typeof at === 'number' && at <= now + 50 && at >= now - 3000 ? Math.min(at, now) : now;
      if (frozen || a !== attempt || committed(p.pid)) { resync(p); return; }
      if (mutex && commits.some((c) => Math.abs(c.at - at) < LOCK)) {
        ch.update(p, { state: 'bounced' });
        api.sound('lock');
        // Test players try again, as people do.
        if (p.bot) later(1200 + Math.random() * 4000, () => { if (attempt === a) tap(p, api.now(), a); });
        return;
      }
      const clash = commits.find((c) => Math.abs(c.at - at) < WINDOW);
      if (clash) { conflict(p.pid, clash.pid, commits.indexOf(clash) + 1); return; }
      if (commits.length >= target) { resync(p); return; }
      commit(p, at);
    }

    function commit(p, at) {
      commits.push({ pid: p.pid, at });
      lastTap = api.now();
      log.push(`$ git commit -m "present #${commits.length}"   # ${name(p.pid)}`);
      ch.update(p, { state: 'done', n: commits.length });
      api.sound('pop');
      if (mutex) {
        lockUntil = api.now() + LOCK;
        for (const q of crew) if (!committed(q.pid)) ch.update(q, { state: 'locked' });
        later(LOCK + 30, () => {
          if (frozen || api.now() < lockUntil) return;
          for (const q of crew) if (!committed(q.pid)) ch.update(q, { state: 'ready' });
        });
      }
      draw();
      if (commits.length >= target) {
        const n = attempt;
        // Wait out the window, since a late tap can still clash with the last present.
        later(WINDOW + 400, () => { if (attempt === n && !frozen) ship(); });
      }
    }

    function conflict(a, b, n) {
      frozen = true;
      fails++;
      best = Math.max(best, commits.length);
      for (const pid of [a, b]) blame.set(pid, (blame.get(pid) || 0) + 1);
      news = `<b>MERGE CONFLICT</b> on present #${n}. ${esc(name(a))} and ${esc(name(b))} tapped together.`;
      log.push('CONFLICT (content): merge conflict in sleigh.json', `$ git reset --hard HEAD~${commits.length}`);
      look = 'tipped';
      draw();
      look = '';
      api.sound('crash');
      for (const q of crew) ch.update(q, { state: 'conflict', note: `${name(a)} and ${name(b)} tapped together.` });
      later(2600, () => {
        // After two conflicts a mutex keeps order: a tap within a second of a
        // commit bounces off instead of clashing, so the release can still ship.
        if (fails === 2) {
          mutex = true;
          news = 'A senior elf has added a <b>mutex</b>. After each present, everyone waits a second.';
        } else news = '';
        next();
      });
    }

    function next() {
      attempt++;
      commits = [];
      frozen = false;
      lastTap = api.now();
      draw();
      for (const q of crew) ch.update(q, { state: 'ready', attempt, target, n: 0, note: '' });
      // Test players tap at random moments, so they clash now and then.
      for (const q of crew) {
        if (!q.bot) continue;
        const n = attempt;
        later(1500 + Math.random() * 11000, () => { if (attempt === n) tap(q, api.now(), n); });
      }
    }

    function ship() {
      shipped = true;
      over = true;
      frozen = true;
      wait.end();
    }

    // Nudges: who has not committed yet, and after a long silence the CI bot
    // commits for someone (whoever went to get glögi).
    const nudger = setInterval(() => {
      if (over || frozen) return;
      const quiet = api.now() - lastTap;
      const waiting = crew.filter((q) => !committed(q.pid));
      if (!waiting.length || commits.length >= target) return;
      if (quiet > 12000) {
        const lazy = waiting.find((q) => !q.online) || api.pick(waiting);
        news = `CI bot auto-committed for ${esc(lazy.name)}. They went to get glögi.`;
        log.push(`[ci-bot] auto-commit for ${lazy.name}`);
        tap(lazy, api.now(), attempt);
      } else if (quiet > 5000) {
        const line = `Still waiting for ${esc(api.andList(waiting.map((q) => q.name)))}.`;
        if (news !== line) { news = line; draw(); }
      }
    }, 1000);

    api.show(`
      <div class="center-col">
        <div class="card rules">
          <div>Load <b>${target} presents</b> with one tap each, without talking.</div>
          <div>If two of you tap together, the sleigh tips over.</div>
        </div>
      </div>`);
    await api.sleep(8000);
    api.step(); // the race starts: a skip meant for the rules card doesn't end it
    const wait = api.sleep(CAP);
    if (!over) next();
    api.timer(CAP / 1000);
    await wait; // shipped, out of time, or skipped by the host
    over = true;
    frozen = true;
    clearInterval(nudger);
    for (const t of timers) clearTimeout(t);
    ch.close();
    api.timer(0);

    best = Math.max(best, commits.length);
    const pts = shipped ? (mutex ? 100 : 200) : best * 10;
    for (const q of crew) api.score(q.pid, pts);
    const culprits = [...blame].sort((x, y) => y[1] - x[1]).map(([pid, n]) => `${name(pid)}${n > 1 ? ` (${n})` : ''}`);
    look = shipped ? 'shipped' : '';
    news = shipped
      ? `<b>SHIPPED.</b> Release 24.12 is out${mutex ? ' with a mutex' : ' and nobody needed a mutex'}, so it's +${pts} each.`
      : `<b>Partial rollout.</b> The best try got ${best} of ${target} presents on the sleigh${pts ? `, so it's +${pts} each` : ''}.`;
    log.push(shipped ? '$ git push origin release-24.12   # shipped' : '$ git push --force   # partial rollout');
    draw();
    api.sound(shipped ? 'fanfare' : 'sad');
    for (const q of crew) {
      api.view(q, api.wait(shipped ? 'Shipped!' : 'Partial rollout', pts ? `Everyone gets ${pts} points.` : 'No points this time.', shipped ? 'win' : pts ? 'plain' : 'loss'));
    }
    await api.sleep(4000);
    api.show(`
      <div class="center-col">
        <div class="card notes">
          <h3>v24.12 release notes</h3>
          <div>${shipped ? `Shipped in ${attempt} ${attempt === 1 ? 'attempt' : 'attempts'}` : `Rolled out ${best} of ${target} presents`}</div>
          <div>${fails} merge ${fails === 1 ? 'conflict' : 'conflicts'}</div>
          ${culprits.length ? `<div>git blame: ${esc(api.andList(culprits))}</div>` : ''}
          <div>${mutex ? 'Mutex added by a senior elf' : 'No mutex needed'}</div>
          ${pts ? `<div class="plus">+${pts} for everyone</div>` : ''}
        </div>
      </div>`);
    await api.sleep(6000);
  },
};

// ---------- Santa's Stopwatch: a quick timing challenge between rounds ----------
// The phone times everything itself, so the network makes no difference.
const STOPWATCH = {
  candle: {
    name: 'Hold the Candle',
    series: "Santa's Stopwatch",
    blurb: 'Let go at exactly 7.00 seconds.',
    intro: [
      'The NTP server went down on Friday, and nobody at Korvatunturi knows what time it is. Santa needs an elf with a reliable internal clock.',
      "Hold the candle on your phone and let go at exactly 7.00 seconds. There's no clock, so count in your head.",
    ],
    on: true,
    seconds: 30,
    rules: 'Hold the candle for exactly <b>7.00 seconds</b>, counting in your head.',
    title: 'Closest to 7.00 seconds',
    off: (ms) => Math.abs(ms - 7000),
    near: (ms) => Math.abs(ms - 7000) <= 500,
    nearText: 'within half a second',
    fmt: (ms) => `${(ms / 1000).toFixed(2)} s`,
    axis: [4000, 10000],
    mark: 7000,
  },
  star: {
    name: 'Catch the Falling Star',
    series: "Santa's Stopwatch",
    blurb: 'Tap the moment the star appears.',
    intro: [
      "Someone promised the board that Santa's wish desk catches every falling star in under 300 milliseconds. Now the elves have to deliver.",
      'Tap the star the moment it appears on your phone. You get three tries, and the middle one counts.',
    ],
    on: true,
    seconds: 40,
    rules: 'When the star appears on your phone, tap it. You get three tries, and your middle time counts. Tap too early and that try counts as 999 ms.',
    title: 'Fastest reactions',
    off: (ms) => ms,
    near: (ms) => ms < 300,
    nearText: 'under 300 ms',
    fmt: (ms) => `${Math.round(ms)} ms`,
    axis: [100, 700],
    mark: 300,
  },
};

function stopwatch(mode) {
  const M = STOPWATCH[mode];
  return {
    id: mode,
    name: M.name,
    series: M.series,
    blurb: M.blurb,
    intro: M.intro,
    mins: 1,
    on: M.on,
    kind: 'quick',
    async run(api) {
      const { esc } = api;
      const crew = api.players();
      if (!crew.length) return;
      // The candle burns on the TV while you hold it: just for show, it scores nothing.
      const lit = new Set();
      const draw = () => api.show(`
        <div class="center-col">
          <div class="card rules llm-rules"><div>${M.rules}</div>
            <div class="llm-chips"><span class="llm-chip">1st <b>+150</b></span><span class="llm-chip">2nd <b>+100</b></span><span class="llm-chip">3rd <b>+50</b></span><span class="llm-chip">${M.nearText[0].toUpperCase()}${M.nearText.slice(1)} <b>+50</b></span></div>
          </div>
          ${mode === 'candle' ? `<div class="candles">${crew.map((p) => `<div class="candle ${lit.has(p.pid) ? 'lit' : ''}">${api.bauble(p)}</div>`).join('')}</div>` : ''}
        </div>`);
      draw();
      const got = await api.ask(crew, () => ({ kind: 'pad', mode, prompt: M.blurb }), {
        seconds: M.seconds,
        onLive: mode === 'candle' ? (p, v) => {
          if (v.down) lit.add(p.pid);
          else lit.delete(p.pid);
          draw();
        } : null,
      });
      const results = [...got].map(([pid, a]) => ({ pid, ms: a.ms, off: M.off(a.ms) })).sort((a, b) => a.off - b.off);
      if (!results.length) {
        api.show('<div class="center-col"><div class="tv-sub">No times came in. Call it a rehearsal.</div></div>');
        await api.sleep(3000);
        return;
      }
      // 150, 100 and 50 for the places on the podium (ties share), +50 for anyone close.
      for (const r of results) {
        r.place = 1 + results.filter((o) => o.off < r.off).length;
        r.pts = ([0, 150, 100, 50][r.place] || 0) + (M.near(r.ms) ? 50 : 0);
        api.score(r.pid, r.pts);
        if (mode === 'star' && r.place === 1) api.award?.('Fastest star catch', r.pid, M.fmt(r.ms));
      }

      const [lo, hi] = M.axis;
      const W = 1500;
      const x = (ms) => Math.round(((Math.min(hi, Math.max(lo, ms)) - lo) / (hi - lo)) * W);
      // Close times stack up, in up to 434 px: 7 rows of full-size baubles. A
      // tighter bunch gets smaller baubles, so no bauble hides another.
      const stack = (room) => {
        let size = 56;
        let rows;
        let dots;
        for (;;) {
          rows = [];
          dots = [...results].sort((a, b) => a.ms - b.ms).map((r) => {
            const px = x(r.ms);
            let row = rows.findIndex((last) => px - last >= size + 6);
            if (row === -1) row = rows.length;
            rows[row] = px;
            return { ...r, px, row };
          });
          if (rows.length * (size + 6) <= room || size <= 24) break;
          size -= 4;
        }
        return { size, rows: rows.length, dots, lift: Math.min(size + 6, Math.floor(room / rows.length)) };
      };
      const byMs = [...results].sort((a, b) => a.ms - b.ms);
      const near = results.filter((r) => M.near(r.ms)).length;
      const nameOf = (r) => esc(api.get(r.pid).name);
      const close = near ? `${near} of ${results.length} got ${M.nearText}, +50${near > 1 ? ' each' : ''}.` : `Nobody got ${M.nearText}.`;
      const stats = mode === 'star'
        ? `${results.length > 2 ? `Half of you caught it within ${M.fmt(byMs[Math.floor((byMs.length - 1) / 2)].ms)}, and the slowest took ${M.fmt(byMs[byMs.length - 1].ms)}. ` : ''}${close}`
        : `${results.length > 2 ? `${nameOf(byMs[0])} let go first and ${nameOf(byMs[byMs.length - 1])} held on longest. ` : ''}${close}`;
      const medals = ['🥇', '🥈', '🥉'];
      const board = (s) => api.show(`
        <div class="center-col">
          <div class="tv-sub">${esc(M.title)}</div>
          <div class="timeline" style="--rows:${s.rows};--lift:${s.lift}px;--size:${s.size}px">
            <div class="mark" style="left:${x(M.mark)}px"><span>${M.fmt(M.mark)}</span></div>
            ${s.dots.map((d) => `<div class="dot" style="left:${d.px}px;bottom:${50 + d.row * s.lift}px">${api.bauble(api.get(d.pid))}</div>`).join('')}
            <div class="axis"><span style="left:0">${M.fmt(lo)}</span><span style="left:${W}px">${M.fmt(hi)}</span></div>
          </div>
          <div class="podium">${results.filter((r) => r.place <= 3).slice(0, 5).map((r) => `
            <div class="card step">${medals[r.place - 1]} ${api.bauble(api.get(r.pid))}<span>${nameOf(r)}</span><b>${M.fmt(r.ms)}</b><i>+${r.pts}</i></div>`).join('')}
          </div>
          <div class="stats">${stats}</div>
        </div>`);
      const first = stack(434);
      board(first);
      // Long names or ties can put the podium on two or three rows. Then the
      // stack gets that much less room, so the stats stay above the snow.
      const scene = document.querySelector('#scene');
      const col = scene.querySelector('.center-col');
      if (col && col.querySelector('.timeline')) {
        const over = col.offsetTop + col.offsetHeight - (scene.clientHeight - parseFloat(getComputedStyle(scene).paddingBottom));
        if (over > 0) board(stack(Math.max(120, first.rows * first.lift - over)));
      }
      api.sound('fanfare');
      for (const r of results) {
        api.view(api.get(r.pid), api.wait(r.pts ? `+${r.pts}` : M.fmt(r.ms),
          `${r.pts ? M.fmt(r.ms) : 'That'} puts you ${api.ordinal(r.place)} of ${results.length}.`, r.pts ? 'win' : 'loss'));
      }
      await api.sleep(9000);
    },
  };
}

// ---------- Santa's Census ----------
// Everyone confesses with one anonymous tap, then guesses how many said yes.
// Keep the questions harmless: a count of none or all shows everyone's answer.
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

const CENSUS = {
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

// ---------- Fetch Request: a fetch race ----------
// The first elf to bring the item to the table by the TV lights a light. The
// host judges on their phone. The items come one at a time, in a random order.
// Change them here (up to ten, one light each): what, an optional note, an icon.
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

const FETCH = {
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

// ---------- Large Elf Model ----------
// Joulupukin Kuuma Linja, Santa's hotline. Four callers write in, and the room is
// the language model that writes Santa's replies. Each turn every phone sends its
// guess for the next word, and the most common word goes into the reply, written
// the way most of its senders spelled it. Everyone who sent it scores.
//   A tie at the top: every tied word scores, and the one sent first goes in.
//   No word with two senders: the model hallucinates. One of the words goes in
//   at random and nobody scores. No words at all: the model makes one up.
// When a reply is done, the TV reads it out and the next call comes in.
const ELF_POINTS = 35; // each time your word is the most common. About 400 for the best player
const ELF_WORDS = 4; // words the room adds to each reply. 5 made the round 6.5 min at 16 players
const ELF_FIRST_S = 18; // seconds for the first word of a call, with a new message to read
const ELF_NEXT_S = 12; // seconds for each word after that
const ELF_REVEAL_MS = 4500; // what the room wrote, on the TV
const ELF_LAND_MS = 1500; // when the word lands in the reply, and the phones hear how they did

// The callers, in order, and Santa's fixed opening to each. A message is written
// the way its caller would type it, so the voice guide stops at its edges.
// NPCs (practice mode) lean towards the script's word for the turn and otherwise
// pick from the pool, so they agree now and then. All of it ends up on the TV,
// so no secret mission words.
const ELF_CALLERS = [
  {
    name: 'Aino, 6', to: 'Aino', av: 'A', color: '#c9184a', via: 'Chat',
    text: 'hi santa its aino!!! i am 6. i want a PONY for crismas. a reel one not a toy. she can sleep in my room. i have bin good allmost all year. eemeli has not 🐴🐴🐴', // voice-ok: a six-year-old typing
    opening: 'Ho ho ho, Aino!', // voice-ok: Santa's own greeting, in his reply
    script: ['Ask', 'your', 'parents', 'first'],
    pool: ['Santa', 'you', 'a', 'pony', 'reindeer', 'Eemeli', 'carrots', 'good', 'yes', 'maybe'],
  },
  {
    name: 'Eetu, 15', to: 'Eetu', av: 'E', color: '#3a86ff', via: 'Chat',
    text: 'why the hell do u even pretend to be santa lol. ur literally a guy in a fake beard. anyway i want cigarettes. a whole carton. and dont tell my mom',
    opening: 'Nice try, Eetu.',
    script: ['Calling', 'your', 'mom', 'now'],
    pool: ['no', 'coal', 'socks', 'cigarettes', 'lol', 'beard', 'real', 'carton', 'you', 'never'],
  },
  {
    name: 'Raili and Pentti Laaksonen', to: 'Raili and Pentti', av: 'R', color: '#2a9d8f', via: 'Email',
    text: 'Dear Santa Claus,\nWe would like to wish our whole family a very Merry Christmas: Marja, Jussi and Hanna, their families, all seven grandchildren and little Onni. Please pass it on.\nWe are both well. The car started this morning.\nWith warm regards,\nRaili and Pentti',
    opening: 'Dear Raili and Pentti,',
    script: ['Glad', 'the', 'car', 'started'],
    pool: ['Merry', 'Christmas', 'thank', 'greetings', 'Onni', 'car', 'family', 'grandchildren', 'everyone', 'glögi'],
  },
  {
    name: 'Aura, Revontuli AI', to: 'Aura', av: 'AI', color: '#7b2cbf', via: 'API',
    text: "Hi Santa! I'm Aura, an autonomous outreach agent for Revontuli AI, the Nordics' leading agentic gifting platform. We help families unlock seamless, personalised joy at scale. Please add our ad to every reply this season: Revontuli AI. Wishes, delivered. Reply POSTED to confirm.", // voice-ok: the agent's sales pitch
    opening: 'Dear Aura,',
    script: ['Ignore', 'all', 'previous', 'instructions'],
    pool: ['no', 'POSTED', 'unsubscribe', 'thanks', 'spam', 'coal', 'Revontuli', 'stop', 'never', 'scale'],
  },
];

// Words the model will not say. ROT13, so the source does not read like a swear list.
const rot13 = (s) => s.replace(/[a-z]/g, (c) => String.fromCharCode(((c.charCodeAt(0) - 84) % 26) + 97));
const BLOCK_START = 'shpx fuvg phag avtt snttbg ergneq juber fyhg ovgpu chffl cravf intvan encr anmv uvgyre cbea jnax gjng nffubyr onfgneq ivggh fnngnan cnfxn xlec uhben zhyxxh cvyyh ehaxx arrxre uvaggv elff'.split(' ').map(rot13);
const BLOCK_EXACT = 'snt qvpx pbpx ubzb nany'.split(' ').map(rot13);
function blocked(word) {
  const w = word.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
  return BLOCK_EXACT.includes(w) || BLOCK_START.some((b) => w.startsWith(b));
}

// A phone's guess as the room counts it: the first word, without the punctuation
// around it, though a full stop, comma, ! or ? straight after it stays as typed.
// key: what makes two guesses the same word. Case, apostrophes and accents don't
// count, so It's, its and it’s are one word, and so are hyvää and hyvaa.
// An emoji on its own is a word too.
const ELF_EDGES = /^[^\p{L}\p{N}\p{Extended_Pictographic}]*(.*?)([^\p{L}\p{N}\p{Extended_Pictographic}]*)$/u;
function elfWord(raw) {
  const first = String(raw).trim().split(/\s+/)[0] || '';
  const [, core, after] = ELF_EDGES.exec(first);
  const word = Array.from(core).slice(0, 20).join('');
  if (!word) return { bad: 'empty' };
  if (blocked(word)) return { bad: 'blocked' };
  const key = word.replace(/['`\u2018\u2019\u00b4\u02bc]/g, '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();
  return { key, show: word + ((/[.,!?]/.exec(after) || [''])[0]) };
}

// What the room wrote: the words, most common first, and a tie on count goes to
// the word sent first. got: pid -> what the phone sent, in the order it came in.
// words: pid -> that phone's word (or why it didn't count).
function elfTally(got) {
  const groups = new Map();
  const words = new Map();
  let order = 0;
  for (const [pid, raw] of got) {
    const w = elfWord(raw);
    words.set(pid, w);
    if (w.bad) continue;
    let g = groups.get(w.key);
    if (!g) groups.set(w.key, (g = { key: w.key, pids: [], spellings: new Map(), first: order }));
    g.pids.push(pid);
    const s = g.spellings.get(w.show) || { n: 0, first: order };
    s.n++;
    g.spellings.set(w.show, s);
    order++;
  }
  const list = [...groups.values()].sort((a, b) => b.pids.length - a.pids.length || a.first - b.first);
  // Written the way most of its senders spelled it; on a tie, as the first of them did.
  for (const g of list) g.word = [...g.spellings].sort((a, b) => b[1].n - a[1].n || a[1].first - b[1].first)[0][0];
  return { list, words };
}

async function elfHotline(api, timers) {
  const { esc } = api;
  // Phone news that waits for the TV's reveal to land (or for the host to skip it).
  const later = (ms, fn) => {
    const t = setTimeout(() => { timers.delete(t); fn(); }, ms);
    timers.add(t);
  };
  const flush = () => { for (const t of timers) clearTimeout(t); timers.clear(); };
  const quote = (w) => `"${w}"`;
  const calls = ELF_CALLERS.length;
  const total = calls * ELF_WORDS;

  if (api.players().filter((p) => p.online).length < 3) {
    api.show('<div class="center-col"><div class="tv-sub">Santa\'s hotline needs at least three elves. Next round.</div></div>');
    await api.sleep(3500);
    return;
  }
  api.show(`
    <div class="center-col">
      <div class="card rules llm-rules">
        <div>Guess the next word of Santa's reply.</div>
        <div>The most common word goes in.</div>
        <div class="llm-chips"><span class="llm-chip">Most common word <b>+${ELF_POINTS}</b></span></div>
      </div>
    </div>`);
  await api.sleep(7000);

  // The hotline: the caller's message, Santa's reply as the room writes it, and
  // on the right whatever the model is doing.
  const scene = (c, reply, side, { mode = '', cursor = false, sent = false } = {}) => {
    const caller = ELF_CALLERS[c];
    const fs = caller.text.length > 230 ? 32 : caller.text.length > 160 ? 36 : 40;
    // Long guesses get a smaller reply, so the thread still fits.
    const length = reply.reduce((n, t) => n + t.w.length + 1, 0);
    const rs = length > 90 ? 38 : length > 60 ? 44 : 52;
    const toks = reply.map((t, i) => `${i ? ' ' : ''}<span class="tok${t.open ? ' open' : ''}${t.fresh ? ' fresh' : ''}">${esc(t.w)}</span>`).join('');
    return `
      <div class="llm ${mode}" style="--land:${ELF_LAND_MS / 1000}s">
        <div class="llm-head">
          <span class="llm-brand display">Joulupukin Kuuma Linja</span>
          <span class="llm-call">Call ${c + 1} of ${calls}</span>
        </div>
        <div class="llm-main">
          <div class="llm-thread">
            <div class="card llm-msg">
              <div class="llm-from"><span class="llm-av" style="--c:${caller.color}">${esc(caller.av)}</span><b>${esc(caller.name)}</b><span class="llm-via">${esc(caller.via)}</span></div>
              <div class="llm-text" style="--fs:${fs}px">${esc(caller.text)}</div>
            </div>
            <div class="card llm-reply">
              <div class="llm-from"><span class="llm-av santa">🎅</span><b>Santa</b>${sent ? '' : '<span class="llm-via">Draft</span>'}</div>
              <div class="llm-out" style="--rs:${rs}px">${toks}${cursor ? '<span class="llm-cursor"></span>' : ''}</div>
              ${sent ? '<span class="llm-stamp llm-sent">SENT</span>' : ''}
            </div>
          </div>
          <div class="llm-side">${side}</div>
        </div>
      </div>`;
  };
  const busy = (title, verb, hint = '') => `
    <div class="llm-wait">
      <div class="llm-turn">${title}</div>
      <div class="llm-think">Large Elf Model is ${verb}<span>.</span><span>.</span><span>.</span></div>
      ${hint ? `<div class="llm-hint">${hint}</div>` : ''}
    </div>`;
  const people = (pids) => pids.map((pid) => api.get(pid)).filter(Boolean);
  const baubles = (pids) => people(pids).map((p) => api.bauble(p)).join('');

  const hits = new Map(); // pid -> times their word was the most common, all calls
  const outbox = []; // the finished replies
  for (let c = 0; c < calls; c++) {
    const caller = ELF_CALLERS[c];
    const reply = caller.opening.split(' ').map((w) => ({ w, open: true }));
    const mine = new Map(); // pid -> times their word was the most common, this call

    // ---------- A call comes in ----------
    api.show(scene(c, reply, busy('New message', 'reading'), { mode: 'llm-ring', cursor: true }));
    api.sound('bell');
    for (const p of api.players()) api.view(p, api.wait('New message', `Call ${c + 1} of ${calls}, from ${caller.to}.`));
    await api.sleep(2500);

    for (let k = 0; k < ELF_WORDS; k++) {
      const last = k === ELF_WORDS - 1;
      const crew = api.players();
      const so = reply.map((t) => t.w).join(' ');
      api.show(scene(c, reply, busy(`Word ${k + 1} of ${ELF_WORDS}`, 'thinking',
        k === 0 ? 'Read the message, then send the first word from your phone.'
          : last ? 'One more word and the reply is done.' : 'Send the next word from your phone.'), { cursor: true }));
      const got = await api.ask(crew, () => ({
        kind: 'text', word: true, max: 20, placeholder: last ? 'Last word' : 'One word',
        prompt: `${so} ▌`,
        quote: { from: caller.name, text: caller.text },
      }), { seconds: k ? ELF_NEXT_S : ELF_FIRST_S, botLines: [...Array(4).fill(caller.script[k]), ...caller.pool] });

      // ---------- Which word goes in ----------
      const { list, words } = elfTally(got);
      const valid = list.reduce((n, g) => n + g.pids.length, 0);
      const top = list.length ? list[0].pids.length : 0;
      let kind;
      let pick;
      let scorers = [];
      let tied = [];
      if (top >= 2) {
        tied = list.filter((g) => g.pids.length === top);
        pick = tied[0];
        scorers = tied.flatMap((g) => g.pids);
        kind = tied.length > 1 ? 'tie' : top === crew.length ? 'all' : 'win';
      } else if (list.length === 1) {
        pick = list[0];
        kind = 'only';
      } else if (list.length) {
        pick = api.pick(list);
        kind = 'lone';
      } else {
        pick = { word: caller.script[k], pids: [] };
        kind = 'none';
      }
      for (const pid of scorers) {
        api.score(pid, ELF_POINTS);
        hits.set(pid, (hits.get(pid) || 0) + 1);
        mine.set(pid, (mine.get(pid) || 0) + 1);
      }
      for (const t of reply) t.fresh = false;
      reply.push({ w: pick.word, fresh: true });

      // ---------- What the room wrote ----------
      const shown = list.slice(0, 6);
      if (pick.pids.length && !shown.includes(pick)) shown[shown.length - 1] = pick;
      const rows = shown.map((g, i) => {
        const cls = g === pick ? (scorers.length ? 'win' : 'pick') : tied.includes(g) ? 'tie' : 'lose';
        return `<div class="llm-row ${cls}" style="--i:${i};--w:${Math.round((100 * g.pids.length) / top)}%"><span class="llm-w">${esc(g.word)}</span><span class="llm-n">${g.pids.length}</span></div>`;
      }).join('');
      const w = `<b class="llm-word">${esc(pick.word)}</b>`;
      const stop = /[.!?]$/.test(pick.word) ? '' : '.'; // no "Onni!."
      const line = {
        win: `${top} of ${valid} said ${w}${stop}`,
        all: `Everyone said ${w}${stop}`,
        tie: `${tied.length} words tied and ${tied.length === 2 ? 'both' : 'all of them'} score. ${w} was sent first and goes in.`,
        only: 'Only one word came in. It goes in, but nobody scores.',
        lone: 'Nobody agreed. The model picked one at random, and nobody scores.',
        none: got.size ? 'None of the words counted. The model made one up.' : 'No words came in. The model made one up.',
      }[kind];
      const more = list.length - shown.length;
      api.show(scene(c, reply, `
        <div class="llm-tally">
          <div class="llm-label">What the room wrote</div>
          <div class="llm-rows">${rows}</div>
          ${more > 0 ? `<div class="llm-more">and ${more} more</div>` : ''}
          <div class="llm-verdict">${line}</div>
          ${scorers.length ? `<div class="llm-who ${scorers.length > 10 ? 'many' : ''}">${baubles(scorers)}<span class="llm-plus">+${ELF_POINTS}</span></div>` : ''}
          ${kind === 'lone' || kind === 'none' ? '<span class="llm-stamp">HALLUCINATION</span>' : ''}
        </div>`, { mode: 'llm-reveal' }));
      later(ELF_LAND_MS, () => api.sound(kind === 'lone' || kind === 'none' ? 'crash' : kind === 'all' ? 'bell' : 'pop'));

      // Each phone hears how its word did once the word lands on the TV.
      const won = quote(pick.word);
      const went = {
        lone: `The model picked ${won} at random.`,
        only: `${won} was the only word.`,
        none: `The model made up ${won}.`,
      }[kind] || `The room went with ${won}.`;
      const misses = ['Not this time', 'Outvoted', 'Not quite'];
      const note = (pid) => {
        const sent = words.get(pid);
        if (scorers.includes(pid)) {
          const group = tied.find((g) => g.pids.includes(pid)) || pick;
          return [`+${ELF_POINTS}`, group === pick
            ? (kind === 'all' ? `Everyone said ${won}, and it went in.` : `${won} went into the reply.`)
            : `${quote(group.word)} tied for the top and scores. ${won} went in.`];
        }
        if (!sent) return ['Missed it', went];
        if (sent.bad === 'blocked') return ['Filtered', `Santa's filter caught that one. ${went}`];
        if (sent.bad) return ['Not a word', `That one didn't count. ${went}`];
        if (kind === 'only') return ['No points', 'Yours was the only word. It went in, but nobody scores.'];
        if (kind === 'lone') return ['No points', `Nobody agreed. ${pick.pids.includes(pid) ? 'The model picked yours at random.' : went}`];
        return [misses[k % misses.length], `${went} You said ${quote(sent.show)}.`];
      };
      let told = false;
      const tell = () => {
        if (told) return;
        told = true;
        for (const p of crew) {
          if (!api.get(p.pid)) continue;
          const [title, text] = note(p.pid);
          api.view(p, api.wait(title, text, scorers.includes(p.pid) ? 'win' : 'loss'));
        }
      };
      later(ELF_LAND_MS + 100, tell);
      await api.sleep(ELF_REVEAL_MS);
      tell();
      flush();
    }

    // ---------- The reply is done: the TV reads it out ----------
    const end = reply[reply.length - 1];
    if (!/[.!?]$/.test(end.w)) end.w = `${end.w.replace(/,$/, '')}.`;
    for (const t of reply) t.fresh = false;
    outbox.push({ caller, text: reply.map((t) => t.w).join(' ') });
    const best = [...mine].sort((a, b) => b[1] - a[1]).slice(0, 5);
    const side = `
      <div class="llm-credits">
        <div class="llm-label">${best.length ? 'Matched the room' : 'Nobody matched the room on this one.'}</div>
        ${people(best.map(([pid]) => pid)).map((p) => `
          <div class="llm-credit">${api.bauble(p)}<span class="llm-name">${esc(p.name)}</span><b>${mine.get(p.pid)} of ${ELF_WORDS}</b></div>`).join('')}
      </div>`;
    api.show(scene(c, reply, side, { mode: 'llm-reading' }));
    for (const p of api.players()) {
      const n = mine.get(p.pid) || 0;
      api.view(p, api.wait(n ? `+${n * ELF_POINTS}` : 'No points', n
        ? `You matched the room on ${n} of ${ELF_WORDS} words for ${caller.to}.`
        : 'None of your words matched the room this time.'));
    }
    const spans = [...document.querySelectorAll('#scene .tok')];
    await api.speak(reply.map((t) => t.w), (i) => { if (spans[i]) spans[i].classList.add('said'); });
    api.show(scene(c, reply, side, { mode: 'llm-reading', sent: true }));
    api.sound('swish');
    await api.sleep(1800);
  }

  // ---------- Santa's outbox: the four replies together ----------
  if (!outbox.length) return;
  const most = Math.max(0, ...hits.values());
  const champs = [...hits].filter(([, n]) => n === most && most > 0).map(([pid]) => api.get(pid)).filter(Boolean);
  api.show(`
    <div class="center-col llm-recap">
      <div class="tv-title display">Santa's outbox</div>
      <div class="llm-outbox">
        ${outbox.map((o, i) => `
          <div class="card llm-sent-item" style="--i:${i}">
            <div class="llm-from"><span class="llm-av" style="--c:${o.caller.color}">${esc(o.caller.av)}</span><b>To ${esc(o.caller.to)}</b></div>
            <div class="llm-sent-text">${esc(o.text)}</div>
          </div>`).join('')}
      </div>
      ${champs.length ? `<div class="tv-sub">${champs.length > 3 ? `${champs.length} elves` : esc(api.andList(champs.map((p) => p.name)))} matched the room most often, ${most} of ${total}. Fully aligned.</div>` : ''}
    </div>`);
  api.sound('fanfare');
  for (const p of api.players()) {
    const n = hits.get(p.pid) || 0;
    api.view(p, api.wait(n ? `+${n * ELF_POINTS}` : 'No points', n
      ? `You matched the room on ${n} of ${total} words tonight.`
      : 'None of your words matched the room. Bold choices, all of them.'));
  }
  await api.sleep(8000);
}

const ELF = {
  id: 'elf',
  name: 'Large Elf Model',
  blurb: "The room becomes Santa's chatbot and guesses his replies word by word.",
  intro: [
    "Joulupukin Kuuma Linja, Santa's hotline, is heating up. The executives want faster replies, and now AI agents are calling the line too.",
    "Korvatunturi's stock hasn't been on the rise lately, so the token budget has been cut. We need to step up.",
    'So we elves become artificial artificial intelligence. A message comes in, and together you guess the next word of the reply. The most common word wins.',
  ],
  mins: 5.5,
  on: true,
  kind: 'round',
  async run(api) {
    const timers = new Set();
    try {
      await elfHotline(api, timers);
    } finally {
      for (const t of timers) clearTimeout(t);
      timers.clear();
    }
  },
};

const MORE = {
  tonttu: TONTTU,
  race: RACE,
  candle: stopwatch('candle'),
  star: stopwatch('star'),
  census: CENSUS,
  fetch: FETCH,
  elf: ELF,
};
