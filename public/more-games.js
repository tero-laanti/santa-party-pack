// The newer rounds, and the two pieces that frame a pack: the ornament check
// that closes the lobby game, and the debrief of the secret missions.
// games.js puts the rounds in running order; tv.js explains the api.
'use strict';

// ---------- Undercover Tonttu ----------
const MISSION_POINTS = 200;
// The words an agent must get their target to say. Harmless, fine in Finnish or
// English, and not so common at a Christmas party that they come up by themselves.
// Keep them out of the text the rounds show, or reading the TV aloud would do it.
const MISSION_WORDS = [
  'Kubernetes', 'sauna', 'mango', 'Nokia', 'Linux', 'blockchain', 'salmiakki', 'flamingo',
  'Excel', 'Tetris', 'karaoke', 'IKEA', 'Netflix', 'sushi', 'ABBA', 'Titanic', 'Lego', 'Elvis',
  'Star Wars', 'Moomin (or Muumi)', 'Angry Birds', 'Spotify', 'banana', 'dinosaur', 'pineapple',
  'volcano', 'penguin', 'kangaroo', 'Bitcoin', 'Python', 'Jira', 'printer', 'Lapland',
  'moose (or hirvi)', 'Formula 1', 'TikTok', 'lasagne', 'Bluetooth', 'Eurovision', 'Batman',
];

const TONTTU = {
  id: 'tonttu',
  name: 'Undercover Tonttu',
  blurb: 'Everyone gets a secret mission that runs all game.',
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
        <div class="tv-sub">Look at your phone: you have a secret mission</div>
        <div class="card rules">
          <div><b>1.</b> Get your <b>target</b> to say your <b>secret word</b> out loud.</div>
          <div><b>2.</b> Don't say the word yourself. Steer the conversation.</div>
          <div><b>3.</b> When they say it, shout <b>“Tonttu!”</b> and show the host your phone.
            The host gives you <b>${MISSION_POINTS} points</b>.</div>
          <div><b>4.</b> Missions run all game. And someone is after <i>you</i>…</div>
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
  api.show(`
    <div class="center-col">
      <div class="tv-title display" style="font-size:90px">Mission debrief</div>
      <div class="tv-sub">${won} of ${agents.length} secret ${agents.length === 1 ? 'mission' : 'missions'} completed</div>
      <div class="debrief" style="--cols:${agents.length > 8 ? 2 : 1}">
        ${agents.map((p, i) => {
          const t = api.get(p.mission.target);
          return `<div class="card line ${p.mission.done ? 'won' : ''}" style="animation-delay:${i * 0.12}s">
            ${api.bauble(p)}<span class="who">${esc(p.name)}</span><span class="to">→</span>
            ${t ? api.bauble(t) : ''}<span class="who">${esc(t ? t.name : '?')}</span>
            <span class="word">“${esc(p.mission.word)}”</span><span class="mark">${p.mission.done ? '✓' : '✗'}</span>
          </div>`;
        }).join('')}
      </div>
    </div>`);
  for (const p of agents) {
    const t = api.get(p.mission.target);
    api.view(p, api.wait('Mission debrief', p.mission.done
      ? 'You completed your mission.'
      : `Your target was ${t ? t.name : 'someone who left early'}, and the word was "${p.mission.word}".`));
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

  const names = (list) => esc(api.andList(list.map((p) => p.name)));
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
          <p>${consensus.map((b, i) => (b === null ? '<b>merge conflict</b>' : esc(Ornament.CARDS[i].short[b]))).join(' · ')}</p>
        </div>
        <div class="card check" style="animation-delay:3s">
          <h3>${groups.length ? 'Hash collisions' : 'No collisions. Closest pair'}</h3>
          ${pair}
          <p class="plus">+50 each</p>
        </div>
        <div class="card check" style="animation-delay:6s">
          <h3>Snowflake Server</h3>
          ${Ornament.svg(flakes[0].orn, 'big')}
          <p>${names(flakes)}: the rarest answers in the room</p>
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
    api.view(p, api.wait(twin ? (groups.length ? 'Hash collision! +50' : 'Closest pair! +50') : flake ? 'Snowflake Server! +100' : 'Hash collision check', hash));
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
  blurb: 'Load the sleigh together, one tap each. Two at once and it tips over.',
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
        <div class="race-head tv-sub">${attempt ? `Attempt ${attempt} · ` : ''}Load <b>${target}</b> presents · everyone taps once
          ${mutex ? '<span class="badge">🔒 mutex</span>' : ''}</div>
        <div class="race-main">
          <div class="sleigh ${look}">
            <div class="load">${commits.map((c, i) => {
              const p = api.get(c.pid);
              return `<div class="present ${i === commits.length - 1 ? 'new' : ''}" style="--c:${p ? p.color : '#999'}"><span>${esc(p ? api.initial(p.name) : '?')}</span></div>`;
            }).join('')}</div>
            <svg viewBox="0 0 420 150" aria-hidden="true">
              <path d="M30 18H300Q348 18 360 62L370 98H64Q30 98 30 66Z" fill="#d62839" stroke="#8f1622" stroke-width="6"/>
              <path d="M60 40H330" stroke="#f2b632" stroke-width="6"/>
              <path d="M92 98V128M296 98V128" stroke="#c9d1d9" stroke-width="8"/>
              <path d="M18 128H350Q398 128 402 96" stroke="#c9d1d9" stroke-width="9" fill="none" stroke-linecap="round"/>
            </svg>
          </div>
          <div class="race-side">
            <div class="counter"><b>${commits.length}</b> / ${target}</div>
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
      news = `<b>MERGE CONFLICT</b> on present #${n}: ${esc(name(a))} and ${esc(name(b))} committed at once.`;
      log.push('CONFLICT (content): merge conflict in sleigh.json', `$ git reset --hard HEAD~${commits.length}`);
      look = 'tipped';
      draw();
      look = '';
      api.sound('crash');
      for (const q of crew) ch.update(q, { state: 'conflict', note: `${name(a)} and ${name(b)} committed at once.` });
      later(2600, () => {
        // After two conflicts a mutex keeps order: a tap within a second of a
        // commit bounces off instead of clashing, so the release can still ship.
        if (fails === 2) {
          mutex = true;
          news = '🔒 A senior elf added a <b>mutex</b>: after each commit, everyone is locked for one second.';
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
        const line = `Waiting for: ${esc(api.andList(waiting.map((q) => q.name)))}`;
        if (news !== line) { news = line; draw(); }
      }
    }, 1000);

    api.show(`
      <div class="center-col">
        <div class="card rules">
          <div>Load <b>${target} presents</b> onto Santa's sleigh.</div>
          <div>Each of you loads one present with a tap on <b>COMMIT</b>, without talking or taking turns.</div>
          <div>Two taps at once is a <b>merge conflict</b>: the sleigh tips over and you start again.</div>
        </div>
      </div>`);
    await api.sleep(8000);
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
      ? `<b>SHIPPED.</b> Release 24.12 is out. Everyone gets +${pts}${mutex ? '' : ', double for doing it without a mutex'}.`
      : `<b>Partial rollout:</b> ${best} of ${target} presents. Everyone gets +${pts}.`;
    log.push(shipped ? '$ git push origin release-24.12   # shipped' : '$ git push --force   # partial rollout');
    draw();
    api.sound(shipped ? 'fanfare' : 'sad');
    for (const q of crew) {
      api.view(q, api.wait(shipped ? 'Shipped!' : 'Partial rollout', `Everyone gets +${pts}.`));
    }
    await api.sleep(4000);
    api.show(`
      <div class="center-col">
        <div class="card notes">
          <h3>Release notes · v24.12</h3>
          <div>${shipped ? `Shipped in ${attempt} ${attempt === 1 ? 'attempt' : 'attempts'}` : `Partial rollout: ${best} of ${target} presents`}</div>
          <div>${fails} merge ${fails === 1 ? 'conflict' : 'conflicts'}${culprits.length ? ` · git blame: ${esc(culprits.join(', '))}` : ''}</div>
          <div>Mutex: ${mutex ? 'added by a senior elf' : 'none needed'}</div>
          <div class="plus">+${pts} for everyone</div>
        </div>
      </div>`);
    await api.sleep(6000);
  },
};

// ---------- Santa's Stopwatch: a quick timing challenge between rounds ----------
// The phone times everything itself, so the network makes no difference.
const STOPWATCH = {
  candle: {
    name: "Santa's Stopwatch: Hold the candle",
    blurb: 'Let go at exactly 7.00 seconds.',
    on: true,
    seconds: 30,
    rules: 'Press and hold the candle on your phone. Let go at exactly <b>7.00 seconds</b>. There is no clock: count in your head.',
    title: 'Closest to 7.00 seconds',
    off: (ms) => Math.abs(ms - 7000),
    near: (ms) => Math.abs(ms - 7000) <= 500,
    nearText: 'within half a second',
    fmt: (ms) => `${(ms / 1000).toFixed(2)} s`,
    axis: [4000, 10000],
    mark: 7000,
  },
  star: {
    name: "Santa's Stopwatch: Catch the falling star",
    blurb: 'Tap the moment the star appears.',
    on: true,
    seconds: 40,
    rules: 'When the star appears on your phone, tap it. You get three tries, and your middle time counts. Tap too early and that try counts as 999 ms.',
    title: 'Fastest reactions',
    off: (ms) => ms,
    near: (ms) => ms < 300,
    nearText: 'met the 300 ms SLO',
    fmt: (ms) => `${Math.round(ms)} ms`,
    axis: [100, 700],
    mark: 300,
  },
  clock: {
    name: "Santa's Stopwatch: 24.12",
    blurb: 'Stop the clock at exactly 24.12 seconds.',
    on: false,
    seconds: 50,
    rules: 'Tap to start the stopwatch on your phone. It disappears after 5 seconds. Tap again at exactly <b>24.12</b>.',
    title: 'Closest to 24.12',
    off: (ms) => Math.abs(ms - 24120),
    near: (ms) => Math.abs(ms - 24120) <= 1000,
    nearText: 'within a second',
    fmt: (ms) => `${(ms / 1000).toFixed(2)} s`,
    axis: [19000, 29000],
    mark: 24120,
  },
};

function stopwatch(mode) {
  const M = STOPWATCH[mode];
  return {
    id: mode,
    name: M.name,
    blurb: M.blurb,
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
          <div class="card rules"><div>${M.rules}</div></div>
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
        api.show('<div class="center-col"><div class="tv-sub">Nobody made it. Santa is disappointed.</div></div>');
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
      const rows = [];
      const dots = [...results].sort((a, b) => a.ms - b.ms).map((r) => {
        const px = x(r.ms);
        let row = rows.findIndex((last) => px - last >= 62);
        if (row === -1) { row = Math.min(rows.length, 4); rows[row] = px; } else rows[row] = px;
        return { ...r, px, row };
      });
      const byMs = [...results].sort((a, b) => a.ms - b.ms);
      const near = results.filter((r) => M.near(r.ms)).length;
      const nameOf = (r) => esc(api.get(r.pid).name);
      const avg = results.reduce((s, r) => s + r.ms, 0) / results.length;
      const stats = mode === 'star'
        ? `p50 ${M.fmt(byMs[Math.floor((byMs.length - 1) / 2)].ms)} · p99 ${M.fmt(byMs[byMs.length - 1].ms)} · ${near} of ${results.length} ${M.nearText} (+50)`
        : `Average ${M.fmt(avg)}${results.length > 2 ? ` · Most impatient: ${nameOf(byMs[0])} · Most patient: ${nameOf(byMs[byMs.length - 1])}` : ''} · ${near} of ${results.length} ${M.nearText} (+50)`;
      const medals = ['🥇', '🥈', '🥉'];
      api.show(`
        <div class="center-col">
          <div class="tv-sub">${esc(M.title)}</div>
          <div class="timeline" style="--rows:${rows.length}">
            <div class="mark" style="left:${x(M.mark)}px"><span>${M.fmt(M.mark)}</span></div>
            ${dots.map((d) => `<div class="dot" style="left:${d.px}px;bottom:${50 + d.row * 62}px">${api.bauble(api.get(d.pid))}</div>`).join('')}
            <div class="axis"><span style="left:0">${M.fmt(lo)}</span><span style="left:${W}px">${M.fmt(hi)}</span></div>
          </div>
          <div class="podium">${results.filter((r) => r.place <= 3).slice(0, 5).map((r) => `
            <div class="card step">${medals[r.place - 1]} ${api.bauble(api.get(r.pid))}<span>${nameOf(r)}</span><b>${M.fmt(r.ms)}</b><i>+${r.pts}</i></div>`).join('')}
          </div>
          <div class="stats">${stats}</div>
        </div>`);
      api.sound('fanfare');
      for (const r of results) {
        api.view(api.get(r.pid), api.wait(r.pts ? `+${r.pts}` : M.fmt(r.ms),
          `You got ${M.fmt(r.ms)}: ${api.ordinal(r.place)} of ${results.length}.`));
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
  'Check now: do you have more than 20 browser tabs open?',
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
  'Have you ever laughed at a joke in a meeting that you did not hear?',
];
const CENSUS_COUNT = 6;

const CENSUS = {
  id: 'census',
  name: "Santa's Census",
  blurb: 'Confess anonymously. Guess how many said yes.',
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
        <div class="card rules">
          <div>Santa is counting office sins. Answer <b>YES</b> or <b>NO</b>: nobody sees your answer, only the count.</div>
          <div>Then guess how many of you said yes.</div>
          <div>Exact: <b>+100</b> · One off: <b>+50</b> · Two off: <b>+20</b></div>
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
          <div class="tv-sub">Now guess how many of the ${n} of you said yes.</div>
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
      const tallest = Math.max(1, ...stacks.values());
      const avg = guesses.length ? guesses.reduce((s, g) => s + g.guess, 0) / guesses.length : null;
      api.show(`
        <div class="center-col census">
          <div class="tv-sub">${esc(q)}</div>
          <div class="elves">${Array.from({ length: n }, (_, k) => `<span class="cel ${k < yes ? 'on' : ''}" style="--d:${k < yes ? steps[k] : 0}s"></span>`).join('')}</div>
          <div class="count" style="--d:${total}s"><b>${yes}</b> of ${n} said yes</div>
          <div class="ruler" style="--d:${total + 0.6}s;height:${56 + tallest * 58}px">
            ${Array.from({ length: n + 1 }, (_, k) => `<span class="tick ${k === yes ? 'truth' : ''}" style="left:${k * step}px">${k}</span>`).join('')}
            ${pins.map((g) => `<div class="pin ${g.d === closest ? 'best' : ''}" style="left:${g.guess * step}px;bottom:${46 + g.k * 58}px">${api.bauble(api.get(g.pid))}</div>`).join('')}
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
        <div class="card prompt-card small">“${esc(worst.q)}”<br>
          You guessed ${worst.avg.toFixed(1)} on average. It was ${worst.yes} of ${worst.of}.</div>
        ${best.length ? `<div class="tv-sub"><b>${esc(api.andList(best.map((p) => p.name)))}</b> read the room best, with ${top} points.</div>` : ''}
      </div>`);
    api.sound('fanfare');
    await api.sleep(8000);
  },
};

// ---------- Light Up the Tree: a fetch race ----------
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
  name: 'Light Up the Tree',
  blurb: 'Be the first to bring the item to the table by the TV.',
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
        <div class="card rules">
          <div>An item appears on the TV. The first elf to bring it to <b>the table by the TV</b> lights a light on the tree: <b>+${FETCH_POINTS}</b>.</div>
          <div><b>${esc(judge.name)}</b> is the judge and picks the winner on their phone.</div>
          <div>Walk fast. Don't spill the glögi.</div>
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
            <div class="small">Item ${i + 1} of ${items.length} · ${esc(judge.name)} judges</div>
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
        api.view(p, api.wait(winner === p ? `+${FETCH_POINTS}` : winner ? `${winner.name} was first` : 'Nobody was first', winner === p ? 'You lit a light on the tree!' : 'Look at the TV.'));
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
          <div class="what">${full ? 'The tree is lit!' : lit ? `${lit} of ${items.length} lights are lit.` : 'The tree stays dark.'}</div>
          ${stars.length ? `<div class="small">Most lights: <b>${esc(api.andList(stars))}</b> (${most})</div>` : ''}
        </div>
      </div>`);
    api.sound('fanfare');
    await api.sleep(6000);
  },
};

// ---------- Large Elf Model ----------
// The room is a language model. Every phone sends the next word, the TV shows
// the candidates as token probabilities and samples one, and the temperature
// rises word by word. At the end the TV reads the text aloud.
const ELF_OPENINGS = [
  'Commit message, Christmas Eve, 23:59: Fix',
  'Incident report: At 18:00 the sleigh',
  'Dear customer, due to Christmas, our support team',
  'Release notes, Santa 2.0: Rudolph now',
  'Stand-up, 23 December: Yesterday I',
  'Out of office: I am currently',
  "Santa's performance review: This year Santa",
  'Breaking news from the North Pole: The elves',
];
// No secret-mission words here: they turn up as quick picks on the phones.
const ELF_DECK = [
  'reindeer', 'production', 'mistletoe', 'rollback', 'kinkku', 'tinsel', 'YAML', 'accidentally',
  'deleted', 'forever', 'firewall', 'intern', 'chimney', 'again', 'blame', 'cookies', 'Teams', 'on-call',
  'Rudolph', 'elves', 'deployed', 'crashed', 'gingerbread', 'pipeline', 'coffee', 'meeting', 'legacy',
  'merged', 'Friday', 'sleigh', 'panic', 'snow', 'tonttu', 'PowerPoint', 'quietly', 'exploded', 'refactored',
];
const ELF_GLUE = ['the', 'and', 'a', 'with', 'to', 'of', 'in', 'my', 'is', 'was', 'not', 'all'];
const ELF_WORDS = 8; // words the room writes per response
// Words the model will not say. ROT13, so the source does not read like a swear list.
const rot13 = (s) => s.replace(/[a-z]/g, (c) => String.fromCharCode(((c.charCodeAt(0) - 84) % 26) + 97));
const BLOCK_START = 'shpx fuvg phag avtt snttbg ergneq juber fyhg ovgpu chffl cravf intvan encr anmv uvgyre cbea jnax gjng nffubyr onfgneq ivggh fnngnan cnfxn xlec uhben zhyxxh cvyyh ehaxx arrxre uvaggv elff'.split(' ').map(rot13);
const BLOCK_EXACT = 'snt qvpx pbpx ubzb nany'.split(' ').map(rot13);
function blocked(word) {
  const w = word.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
  return BLOCK_EXACT.includes(w) || BLOCK_START.some((b) => w.startsWith(b));
}
// One word from what a phone sent: the first word, without the punctuation
// around it. A full stop, ! or ? on its own counts as a word.
function elfToken(raw) {
  const first = String(raw).trim().split(/\s+/)[0] || '';
  if (/^[.!?]+$/.test(first)) return first[0];
  const word = first.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '').slice(0, 16);
  return word && !blocked(word) ? word : '';
}
const glued = (w) => /^[.!?,]$/.test(w);

const ELF = {
  id: 'elf',
  name: 'Large Elf Model',
  blurb: 'The room is the AI. Write it one word at a time.',
  mins: 5,
  on: true,
  kind: 'round',
  async run(api) {
    const { esc } = api;
    api.show(`
      <div class="center-col">
        <div class="card rules">
          <div>You are the <b>Large Elf Model</b>. Each turn, everyone sends the <b>next word</b>.</div>
          <div>Popular words are more likely to be picked, but anything can happen.</div>
          <div>Your word is picked: <b>+50</b>. Only you sent it and it still won: <b>HALLUCINATION, +100</b>.</div>
        </div>
      </div>`);
    await api.sleep(7000);

    for (const opening of api.shuffle(ELF_OPENINGS).slice(0, 2)) {
      const text = opening.split(' ').map((w) => ({ w, pid: null }));
      const contributors = new Set();
      const chat = (temp, extra = '') => `
        <div class="llm-head"><span class="logo">🎄</span> Large Elf Model <span class="ver">v24.12</span>
          <span class="temp">temperature <b>${temp.toFixed(2)}</b></span></div>
        <div class="card llm-chat">${text.map((t, i) => {
          const p = t.pid && api.get(t.pid);
          return `${i && !glued(t.w) ? ' ' : ''}<span class="tok ${p ? 'by' : ''}" data-i="${i}" ${p ? `style="--c:${p.color}"` : ''}>${esc(t.w)}</span>`;
        }).join('')}<span class="cursor">▌</span></div>${extra}`;

      for (let k = 0; k < ELF_WORDS; k++) {
        const temp = 0.7 + (1.1 * k) / (ELF_WORDS - 1);
        const crew = api.players();
        api.show(`<div class="llm">${chat(temp, '<div class="thinking">Thinking<span>.</span><span>.</span><span>.</span></div>')}</div>`);
        const tail = text.slice(-12).map((t, i) => (i && !glued(t.w) ? ' ' : '') + t.w).join('');
        const got = await api.ask(crew, () => ({
          kind: 'text', word: true, max: 16, placeholder: 'next word',
          prompt: `${tail} ▌`,
          chips: [...api.shuffle(ELF_DECK).slice(0, 2), k >= ELF_WORDS - 2 ? '.' : api.pick(ELF_GLUE)],
        }), { seconds: 12, botLines: ELF_DECK });

        // Same word, same candidate, whatever the capitals.
        const cands = new Map();
        for (const [pid, raw] of got) {
          const w = elfToken(raw);
          if (!w) continue;
          const key = w.toLowerCase();
          if (!cands.has(key)) cands.set(key, { w, pids: [] });
          cands.get(key).pids.push(pid);
        }
        // A quiet room gets a few pretrained words, so there is always a choice.
        for (const w of api.shuffle(ELF_DECK)) {
          if (cands.size >= 3) break;
          if (!cands.has(w.toLowerCase())) cands.set(w.toLowerCase(), { w, pids: [], pretrained: true });
        }
        const list = [...cands.values()];
        const weight = (c) => Math.pow(c.pids.length || 0.5, 1 / temp);
        const sum = list.reduce((s, c) => s + weight(c), 0);
        for (const c of list) c.p = weight(c) / sum;
        list.sort((a, b) => b.p - a.p);
        let roll = Math.random();
        const chosen = list.find((c) => (roll -= c.p) <= 0) || list[list.length - 1];
        const shown = list.slice(0, 7);
        if (!shown.includes(chosen)) shown[6] = chosen;
        const rest = 1 - shown.reduce((s, c) => s + c.p, 0);
        const lone = chosen.pids.length === 1;
        api.show(`<div class="llm">${chat(temp, `
          <div class="bars">
            ${shown.map((c, i) => `<div class="bar ${c === chosen ? 'chosen' : ''}" style="--w:${Math.max(2, Math.round(c.p * 100))}%;--i:${i}">
              <span class="word">${esc(c.w)}${c.pretrained ? ' <i>(pretrained)</i>' : ''}</span><span class="pct">${Math.round(c.p * 100)}%</span></div>`).join('')}
            ${rest > 0.005 ? `<div class="bar other" style="--w:${Math.round(rest * 100)}%;--i:${shown.length}"><span class="word">other</span><span class="pct">${Math.round(rest * 100)}%</span></div>` : ''}
            ${lone ? '<div class="stamp">HALLUCINATION</div>' : ''}
          </div>`)}</div>`);
        api.sound('drumroll');
        setTimeout(() => api.sound(lone ? 'crash' : 'pop'), 1900);
        await api.sleep(3200);
        text.push({ w: chosen.w, pid: chosen.pids.length ? chosen.pids[0] : null });
        for (const pid of chosen.pids) {
          api.score(pid, lone ? 100 : 50);
          contributors.add(pid);
        }
      }

      // The model reads its answer aloud, lighting each word in its author's colour.
      const temp = 1.8;
      const names = [...contributors].map((pid) => api.get(pid).name);
      api.show(`<div class="llm reading">${chat(temp, names.length ? `<div class="credits">Training data: ${esc(api.andList(names))}</div>` : '')}</div>`);
      const spans = [...document.querySelectorAll('#scene .tok')];
      await api.speak(text.map((t) => t.w), (i) => { if (spans[i]) spans[i].classList.add('said'); });

      // Feedback trains the model: a thumbs up from most is +50 for every author.
      const crew = api.players();
      const rating = await api.ask(crew, () => ({ kind: 'choice', prompt: 'Rate this response', options: ['👍 Good response', '👎 Bad response'] }), { seconds: 12 });
      const ups = [...rating.values()].filter((v) => v === 0).length;
      const good = ups > rating.size / 2;
      if (good) for (const pid of contributors) api.score(pid, 50);
      api.show(`<div class="llm">${chat(temp, `<div class="feedback">${ups} 👍 · ${rating.size - ups} 👎 · ${good
        ? `Thank you! Your feedback trains the model. Every author gets +50.`
        : 'Thank you! The model will try to do better.'}</div>`)}</div>`);
      api.sound(good ? 'fanfare' : 'sad');
      await api.sleep(4000);
    }
  },
};

const MORE = {
  tonttu: TONTTU,
  race: RACE,
  candle: stopwatch('candle'),
  star: stopwatch('star'),
  clock: stopwatch('clock'),
  census: CENSUS,
  fetch: FETCH,
  elf: ELF,
};
