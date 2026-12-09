// Gift Race Condition: the round on the TV.
// Everyone taps once to load the sleigh, with no turns and no talking. Two taps
// too close together are a merge conflict, and the load starts again. Phones
// stamp their taps in TV time (they measure the clock with pings first), so the
// network's delays do not decide who clashed.
// The phone's button is the view kind 'tap' (race-phone.js).
'use strict';

ROUNDS.race = {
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
