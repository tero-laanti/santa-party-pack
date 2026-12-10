// Gift Race Condition: the round on the TV.
// Everyone taps once to load the sleigh, with no turns and no talking. Two taps
// too close together are a merge conflict, and the load starts again. Phones
// stamp their taps in TV time (they measure the clock with pings first), so the
// network's delays do not decide who clashed.
// The phone's key is the view kind 'tap' (race-phone.js). The look of both is race.css.
//
// ---------- In paper (plan 5.1) ----------
// The rules card and the race are one scene, so nothing is cut while the race runs.
// While the rules are read, every piece of the race is cut out of sight (Kit.ahead):
// the sleigh, a present for each player with that player's hat on it, the two halves
// each present can tear into, the count, the packing slip and its two stamps, the
// padlock and the head tonttu's note. When the race starts, the rules are swept off the
// table and the race drops in. From then on the scene only changes in place:
//   a commit    the player's present lands on its place on the sleigh, the count goes up,
//               and the packing slip gets a line;
//   a conflict  the present both tapped for tears in two, with a hat on each half, the
//               sleigh rocks and the rest of the load falls off onto the floor under it,
//               the count goes back to 0, and the slip gets the second tap for the same
//               present and a CONFLICT stamp;
//   an attempt  the load and the stamp are cleared, and the corner says which attempt;
//   the mutex   a paper padlock is tied to the sleigh, and the head tonttu's note says why;
//   the end     SHIPPED is stamped on the slip, or the line says how far the load got.
// Then the release notes, a scene of their own. Red is only the CONFLICT stamp: the
// other stamps are printed in ink (<p-stamp ink>). Everything stays above y 830, clear of
// a 250 px foot. The round's own shapes (the long sleigh and the present) are added to the
// shapes in race-phone.js; its own sizes (--gr-) are in race.css.
'use strict';

// ---------- The round's own shapes ----------
// The long sleigh and the present (gr-sleigh, gr-gift) are added to the shapes in
// race-phone.js, which both pages load: <p-shape name="gr-sleigh">. Stamps that are no
// conflict are printed in ink (<p-stamp ink>): red is for the conflict.

// The bed of the sleigh, in its own units: where the presents stand, and the tip of its
// front, where the padlock is tied.
const GR_BED = { x0: 27, x1: 186, y: 40 };
const GR_TIP = { x: 210, y: 18 };
// The padlock's twine is thicker than a tag's, so that the rope reads from the sofa.
const GR_TWINE = 7;
// A row of presents stands this much of a present's width above the row in front of it.
// A present with its hat on is GR_TALL widths tall: the box, and the hat over its lid.
const GR_STEP = 0.66;
const GR_TALL = 0.74 + 0.56;

// ---------- The scenes ----------

// Too few to race: one line, and on to the next round.
function grFew() {
  return `<div class="p-scene gr gr-few" style="--candle-x:30%;--candle-y:40%">
    <p-word class="p-title" seed="41">Gift Race Condition</p-word>
    <div class="gr-few-say p-paint">The sleigh needs at least three elves. Next round.</div>
  </div>`;
}

// The rules card (Kit.rulesCard): three tags on one twine, the screen's stamp on the first
// and what the race pays stuck on the last, and the sleigh on the right. The race is in the
// same scene: its line of news waits out of sight, and its pieces are cut into .gr-later
// while the rules are up (grJobs).
function grScene(target, seconds, crew = []) {
  const card = Kit.rulesCard({
    cls: 'gr gr-race',
    title: 'Gift Race Condition',
    corner: `<div class="p-corner gr-corner"><div class="p-paint">${seconds} seconds</div></div>`,
    lead: `Load ${target} presents onto the sleigh.`,
    rules: ['Tap COMMIT once each.', 'Two taps together tip it over.', 'A full sleigh ships.'],
    stamp: 'NO TALKING',
    points: ['Shipped +200', 'Best try +10 a present'],
    stampInk: true,
    propHtml: `<p-shape class="kit-prop gr-prop" name="gr-sleigh" seed="2402" size="${Paper.num('--gr-rules-prop', 560)}"></p-shape>`,
    // who is in along the bottom, as the frame's own row: a hat goes on as its present is loaded
    more: `<div class="gr-news p-paint" style="opacity:0.001"></div>
    ${Kit.whoRow(crew, { cls: 'gr-who' })}
    <div class="gr-later"></div>`,
  });
  return card;
}

// The pieces of the rules card go into one box of their own, so they can be swept off the
// table together when the race starts. It is done before anything is cut.
function grWrapRules(root) {
  const parts = root.querySelectorAll(':scope > .kit-lead, :scope > .kit-steps, :scope > .gr-prop');
  if (!parts.length) return;
  const wrap = document.createElement('div');
  wrap.className = 'gr-rules';
  root.insertBefore(wrap, parts[0]);
  wrap.append(...parts);
}

// Where the race goes, from the tokens of race.css: the sleigh on the left, standing high
// enough over the floor for a fallen load to lie under its runners, its bed, and how the
// room's presents stand on it.
function grLayout(g) {
  g.ex = Paper.num('--tv-edge-x', 64);
  g.right = Paper.num('--gr-right', 1110);
  g.sw = Paper.num('--gr-sleigh-w', 920);
  g.k = g.sw / Shapes.get('gr-sleigh').w;
  g.sh = Shapes.get('gr-sleigh').h * g.k;
  g.ground = Paper.num('--gr-ground', 746);
  g.floor = Paper.num('--gr-floor', 826);
  g.sx = g.ex;
  g.sy = g.ground - g.sh;
  const bx0 = g.sx + GR_BED.x0 * g.k;
  const bx1 = g.sx + GR_BED.x1 * g.k;
  g.bedY = g.sy + GR_BED.y * g.k;
  const pile = grPile(g.n, bx1 - bx0, g.bedY - Paper.num('--gr-roof', 280));
  g.P = pile.P;
  g.Ph = g.P * Shapes.get('gr-gift').h / Shapes.get('gr-gift').w;
  g.slots = [];
  const mid = (bx0 + bx1) / 2;
  // put down by hand: each present a few px off the grid, the front row still on the bed
  const R = Paper.RNG(2420 + g.n);
  pile.rows.forEach((c, r) => {
    for (let i = 0; i < c; i++) g.slots.push({ x: mid + (i - (c - 1) / 2) * (g.P + pile.gap) + R.sym(pile.gap * 0.7), bottom: g.bedY - r * GR_STEP * g.P + (r ? R.sym(2) : 0), row: r });
  });
}
// How big the presents can be, and how they stand: rows from the front, one fewer in each
// row further back, so a row stands over the gaps of the one in front. The biggest present
// whose pile fits under the room above the bed.
function grPile(n, bed, room) {
  const gap = 6;
  let pile = null;
  for (let P = 124; P >= 40; P -= 2) {
    const per = Math.max(1, Math.floor((bed + gap) / (P + gap)));
    const rows = [];
    for (let left = n, m = per; left > 0; m = Math.max(1, m - 1)) {
      rows.push(Math.min(left, m));
      left -= rows[rows.length - 1];
    }
    pile = { P, gap, rows };
    if ((rows.length - 1) * GR_STEP * P + GR_TALL * P <= room) break;
  }
  return pile;
}

// The pieces of the race, cut out of sight into .gr-later one a frame while the rules are
// read (Kit.ahead). Each waits where it will land: a player's present and its two halves
// wait on the player's own place in the pile, and move to the place they get when they land.
function grJobs(g, api) {
  const box = g.root.querySelector('.gr-later');
  const put = (html) => { box.insertAdjacentHTML('beforeend', html); return box.lastElementChild; };
  const px = (v) => `${Math.round(v * 10) / 10}px`;
  const hide = 'opacity:0.001;';
  const jobs = [];
  jobs.push(() => grLayout(g));
  jobs.push(() => { g.sleigh = put(`<p-shape class="gr-sleigh" name="gr-sleigh" seed="2403" tilt="0" style="${hide}left:${px(g.sx)};top:${px(g.sy)};width:${px(g.sw)}"></p-shape>`); });
  // the count, the one big straw thing, and what it counts
  jobs.push(() => {
    g.count = put(`<div class="gr-count"><p-word class="gr-num" paper="straw" seed="2410" style="${hide}">0</p-word><p-word class="gr-of" seed="2411" style="${hide}">of ${g.n}</p-word></div>`);
    [g.num, g.of] = g.count.querySelectorAll('p-word');
  });
  for (const d of '0123456789') jobs.push(() => g.num.pretrace(d));
  // the packing slip, with the two stamps it can get
  jobs.push(() => {
    g.slip = put(`<p-sheet class="gr-slip" seed="2412" tilt="0.4" style="${hide}">
      <div class="gr-head">v24.12 packing slip</div><div class="gr-lines"></div>
      <p-stamp class="gr-stamp gr-conflict" seed="2413" tilt="-7" style="${hide}">CONFLICT</p-stamp>
      <p-stamp ink class="gr-stamp gr-shipped" seed="2414" tilt="-5" style="${hide}">SHIPPED</p-stamp>
    </p-sheet>`);
    g.lines = g.slip.querySelector('.gr-lines');
    g.conflictStamp = g.slip.querySelector('.gr-conflict');
    g.shippedStamp = g.slip.querySelector('.gr-shipped');
  });
  // the head tonttu's note when the mutex comes, where the news is
  jobs.push(() => { g.note = put(`<p-sheet class="gr-note" paper="spruce" seed="2415" tilt="-0.3" style="${hide}">A senior elf has added a mutex. After each present, everyone waits a second.</p-sheet>`); });
  // the padlock, tied to the tip of the sleigh's front with twine
  jobs.push(() => {
    const x = g.sx + GR_TIP.x * g.k;
    const y = g.sy + GR_TIP.y * g.k;
    g.tie = put(`<p-cord class="gr-tie" dir="column" w="${GR_TWINE}" seed="2416" style="${hide}left:${px(x - 6)};top:${px(y - 6)}"><i class="p-stop gr-knot"></i><p-shape class="gr-lock" name="padlock" seed="2417" size="${Paper.num('--gr-lock', 84)}"></p-shape></p-cord>`);
    g.lock = g.tie.querySelector('.gr-lock');
  });
  // a present for everyone, with their hat on it, and the two halves it tears into
  // (the sizes are known once the first job has laid the pile out)
  const at = (i) => {
    const s = g.slots[i];
    return `left:${px(s.x - g.P / 2)};top:${px(s.bottom - g.Ph)};z-index:${20 - s.row};--hat:${(g.P / 92).toFixed(3)}`;
  };
  g.crew.forEach((p, i) => jobs.push(() => {
    const el = put(`<p-shape class="gr-gift" name="gr-gift" seed="${2500 + i * 17}" size="${g.P}" style="${hide}${at(i)}"><p-hat player="${api.esc(p.pid)}" seed="${2505 + i * 17}"></p-hat></p-shape>`);
    g.presents.set(p.pid, el);
    g.hats.set(p.pid, el.querySelector(':scope > p-hat'));
  }));
  g.crew.forEach((p, i) => jobs.push(() => {
    g.halves.set(p.pid, ['left', 'right'].map((side) => put(`<p-shape class="gr-half" name="gr-gift" half="${side}" seed="${2500 + i * 17}" size="${g.P}" style="${hide}${at(i)}"></p-shape>`)));
  }));
  return jobs;
}

// The race on the TV: the scene of the rules, the pieces cut into it, and every change the
// race makes to it. Each call does nothing once the scene has left the table.
function grStage(root, crew, api) {
  const g = { root, crew, n: crew.length, presents: new Map(), halves: new Map(), hats: new Map(), on: [], noted: false };
  const ahead = Kit.ahead(root, grJobs(g, api));
  const here = () => root.isConnected && !!g.slip;
  const px = (v) => `${Math.round(v * 10) / 10}px`;
  const hidden = (el) => { if (el) el.style.opacity = '0.001'; };
  const news = root.querySelector('.gr-news');
  const corner = root.querySelector('.gr-corner .p-paint');
  // what the line says when there is no news
  const idle = `Load ${g.n} presents, one tap each.`;
  // A present lies back on its own place, out of sight, with its hat on, ready to land again.
  // (A tear lends the hats of the two who tapped to the two halves.)
  const home = (pid) => {
    const el = g.presents.get(pid);
    for (const half of g.halves.get(pid) || []) {
      Motion.stopAll(half);
      hidden(half);
      half.at();
    }
    if (!el) return;
    Motion.stopAll(el);
    hidden(el);
    const hat = g.hats.get(pid);
    if (hat && hat.parentElement !== el) el.append(hat);
    el.style.transform = el.rest() === 'none' ? '' : el.rest();
  };
  // The sleigh rocks forward on its front runner as the load goes: the sleigh tips.
  const rock = () => {
    const el = g.sleigh;
    if (!el || Motion.still()) return;
    const base = el.rest() === 'none' ? '' : `${el.rest()} `;
    const lean = (p) => Paper.num('--gr-rock', 4) * Math.sin(Math.PI * Math.min(1, p * 1.25)) * (1 - 0.35 * p);
    el.style.transformOrigin = `${(196 / Shapes.get('gr-sleigh').w * 100).toFixed(1)}% 95%`;
    Motion.play(el, Motion.frames(5, (p) => ({ transform: `${base}rotate(${lean(p).toFixed(2)}deg)`, opacity: 1 }), 0, false));
  };
  // A line on the packing slip: present k, and who loaded it. The slip keeps the last few.
  const line = (k, who) => {
    const row = document.createElement('div');
    row.append(Object.assign(document.createElement('b'), { textContent: `#${k}` }), Object.assign(document.createElement('span'), { textContent: who }));
    g.lines.append(row);
    while (g.lines.children.length > Paper.num('--gr-slip-lines', 4)) g.lines.firstElementChild.remove();
  };
  // The line of news. The head tonttu's note lies in its place until there is news again.
  const say = (text) => {
    if (!root.isConnected || !news) return;
    if (g.noted && text) { Motion.vanish(g.note); g.noted = false; }
    const line = text || (g.noted ? '' : idle);
    if (news.textContent !== line) news.textContent = line;
  };
  // The rules are swept off and the race drops in the frame after the one the race starts
  // in, which also cuts the timer, a strip of 90 pieces. Whatever the race does next makes
  // sure this has happened first.
  let begun = false;
  const begin = () => {
    if (begun || !here()) return;
    begun = true;
    const rules = root.querySelector('.gr-rules');
    if (rules) Motion.sweep(rules);
    news.style.opacity = '';
    Motion.appear(news, 3);
    Kit.bring(g.sleigh, 3);
    Kit.bring(g.num, 5);
    Kit.bring(g.of, 6);
    Kit.bring(g.slip, 7);
  };
  return {
    // The race starts: the corner and the line say so at once, and the pieces move a frame later.
    start(attempt) {
      ahead.finish();
      if (!here()) return;
      corner.textContent = `Attempt ${attempt}`;
      say('');
      requestAnimationFrame(() => requestAnimationFrame(begin));
    },
    // A new attempt: the load and the stamp are cleared off the sleigh and the slip, and the
    // hats off the row of who is in.
    attempt(n, line) {
      if (!here()) return;
      begin();
      for (const pid of g.presents.keys()) home(pid);
      for (const t of root.querySelectorAll('.gr-who > p-token[on]')) t.removeAttribute('on');
      g.on = [];
      hidden(g.conflictStamp);
      g.lines.replaceChildren();
      if (g.num.text !== '0') g.num.text = '0';
      corner.textContent = `Attempt ${n}`;
      say(line);
    },
    // The mutex: a paper padlock is tied to the sleigh, and the head tonttu says why.
    lock() {
      if (!here()) return;
      begin();
      g.noted = true;
      say('');
      Kit.bring(g.note, 0);
      g.tie.style.opacity = '';
      Motion.appear(g.tie.querySelector(':scope > .p-twine'), 1);
      Motion.drop(g.lock, 2, { height: 16 });
    },
    // Present k (from 1) lands on its place, and the slip and the count say so.
    commit(pid, k, who, news) {
      if (!here()) return;
      begin();
      const el = g.presents.get(pid);
      const s = g.slots[k - 1];
      if (el && s) {
        Motion.stopAll(el);
        el.style.left = px(s.x - g.P / 2);
        el.style.top = px(s.bottom - g.Ph);
        el.style.zIndex = String(20 - s.row);
        Kit.bring(el, 0, 'drop', { height: 18 });
        g.on.push({ pid, s });
      }
      g.num.text = String(k);
      line(k, who);
      say(news);
      const tok = root.querySelector(`.gr-who > p-token[player="${CSS.escape(pid)}"]`);
      if (tok && !tok.hasAttribute('on')) { tok.setAttribute('on', ''); Parts.painted().then(() => { if (tok.isConnected && tok._hat) Motion.land(tok._hat); }); }
    },
    // Two taps together: present k, loaded by pid and tapped for again by who (whose pid is
    // also), tears in two with a hat on each half, the sleigh rocks and the rest of the load
    // falls off. The slip gets the second tap for present k, and is stamped CONFLICT.
    conflict(pid, also, k, who, news, attempt) {
      if (!here()) return;
      begin();
      say(news);
      const torn = g.on.find((o) => o.pid === pid);
      const el = g.presents.get(pid);
      const halves = g.halves.get(pid);
      if (torn && el && halves) {
        const [a, b] = halves;
        Motion.stopAll(el);
        // the load in front of it falls off, so a torn present further back drops onto the bed
        for (const half of halves) {
          half.style.left = el.style.left;
          half.style.top = px(g.bedY - g.Ph);
          half.style.zIndex = '20';
          half.style.opacity = '';
        }
        const mine = g.hats.get(pid);
        const theirs = g.hats.get(also);
        if (mine) a.append(mine);
        if (theirs && theirs !== mine) b.append(theirs);
        hidden(el);
        Motion.tear(a, b, { apart: g.P * 0.8, turn: 14 });
      }
      rock();
      line(k, who);
      // The rest falls off and lies on its side on the floor under the runners, spread from
      // the back of the sleigh to past its front, in the order they stood. Each lies with its
      // lowest corner on the floor (above y 830, clear of a 250 px foot).
      const R = Paper.RNG(Paper.hash(`spill|${attempt}`));
      const fell = g.on.filter((o) => o.pid !== pid && g.presents.get(o.pid)).sort((x, y) => x.s.x - y.s.x);
      const x0 = g.ex + g.P * 0.75;
      const each = (g.right - 40 - g.P * 0.75 - x0) / Math.max(1, fell.length);
      fell.forEach((o, i) => {
        const pe = g.presents.get(o.pid);
        Motion.stopAll(pe);
        // most fall the other way from the one before, so the hats don't all point one way
        const turn = (i % 2 ? 1 : -1) * (R() < 0.8 ? 1 : -1) * R.range(84, 96);
        const t = turn * Math.PI / 180;
        const tall = g.P * Math.abs(Math.sin(t)) + g.Ph * Math.abs(Math.cos(t));
        const dx = x0 + each * (i + 0.5) + R.sym(each * 0.3) - o.s.x;
        const dy = g.floor - tall / 2 - R.range(0, 5) - (o.s.bottom - g.Ph / 2);
        pe.style.zIndex = String(30 + (i % 3));
        Motion.fall(pe, `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) rotate(${turn.toFixed(1)}deg)`);
      });
      // nothing is left on the sleigh once the load has fallen
      Motion.steps(Motion.STEPS.fall).then(() => { if (here() && g.num.text !== '0') g.num.text = '0'; });
      hidden(g.shippedStamp);
      g.conflictStamp.style.opacity = '';
      Motion.stamp(g.conflictStamp, 2);
    },
    // A line of news: who the room is waiting for, or the CI bot at work.
    say,
    // The end: SHIPPED on the slip, or only the line, when the load didn't get there.
    end(shipped, line) {
      if (!here()) return;
      begin();
      say(line);
      if (!shipped) return;
      hidden(g.conflictStamp);
      g.shippedStamp.style.opacity = '';
      Motion.stamp(g.shippedStamp, 1);
    },
  };
}

// A name in running text, on the TV or a phone, kept on one line: its spaces don't break,
// and nor does a line after its hyphen (U+2060, the word joiner, is not seen).
const grKeep = (name) => String(name).replace(/ /g, '\u00a0').replace(/-/g, '-\u2060');

// Still waiting for these people, as one line that fits in two lines of the news. A long
// list becomes how many it is. The names don't break, so a line can end short by a name.
function grWaiting(names, api) {
  const line = `Still waiting for ${api.andList(names.map(grKeep))}.`;
  const room = 1.7 * (Paper.num('--tv-w', 1920) - 2 * Paper.num('--tv-edge-x', 64));
  const wide = Paper.textWidth(line, Paper.num('--tv-seconds', 48), Paper.token('--font-text'), 700);
  return wide <= room ? line : `Still waiting for ${names.length} of you.`;
}

// The release notes: an in-world document, so its labels stay ("git blame:"). The stamp
// says it shipped, and the points are a straw sticker stuck on it. Beside it stands the
// sleigh, with the padlock still tied to its front when a mutex was added.
function grNotes(o, api) {
  const shown = o.culprits.slice(0, 4);
  const more = o.culprits.length - shown.length;
  const blame = more > 0 ? `${shown.map(grKeep).join(', ')} and ${more} more` : api.andList(shown.map(grKeep));
  const lines = [
    o.shipped ? `Shipped in ${o.attempt} ${o.attempt === 1 ? 'attempt' : 'attempts'}` : `Rolled out ${o.best} of ${o.target} presents`,
    `${o.fails} merge ${o.fails === 1 ? 'conflict' : 'conflicts'}`,
    ...(shown.length ? [`git blame: ${blame}`] : []),
    ...(o.mutex ? ['Mutex added by a senior elf'] : []),
  ];
  // the sleigh, and the padlock hanging off its front (its knot, the gap under it, the lock)
  const W = Paper.num('--gr-prop', 520);
  const k = W / Shapes.get('gr-sleigh').w;
  const lock = Paper.num('--gr-notes-lock', 140);
  const tie = o.mutex
    ? `<p-cord class="gr-tie" dir="column" w="${GR_TWINE}" seed="2431" style="left:${(GR_TIP.x * k - 6).toFixed(1)}px;top:${(GR_TIP.y * k - 6).toFixed(1)}px"><i class="p-stop gr-knot"></i><p-shape class="gr-lock" name="padlock" seed="2435" size="${lock}"></p-shape></p-cord>`
    : '';
  const wide = o.mutex ? Math.max(W, GR_TIP.x * k - 6 + 24 + lock) : W;
  const prop = `<div class="gr-notes-prop" style="width:${wide.toFixed(0)}px"><p-shape name="gr-sleigh" seed="2432" tilt="0" size="${W}"></p-shape>${tie}</div>`;
  return `<div class="p-scene gr gr-notes" style="--candle-x:30%;--candle-y:42%">
    <p-word class="p-title" seed="41">Gift Race Condition</p-word>
    <div class="gr-notes-row">
      <p-sheet class="gr-doc" seed="2430" tilt="-0.4">
        <div class="gr-doc-head">v24.12 release notes</div>
        ${lines.map((t) => `<div>${api.esc(t)}</div>`).join('')}
        ${o.shipped ? '<p-stamp ink class="gr-stamp" seed="2433" tilt="-6">SHIPPED</p-stamp>' : ''}
        ${o.pts ? `<p-sticker class="gr-plus" seed="2434">+${o.pts} for everyone</p-sticker>` : ''}
      </p-sheet>
      ${prop}
    </div>
  </div>`;
}

ROUNDS.race = {
  id: 'race',
  name: 'Gift Race Condition',
  series: 'Warm-up', // the owner's call, 10 Dec: it opens the night to get the room going
  blurb: 'Load the sleigh one tap each, and never two at once.',
  intro: [
    'IT moved the sleigh loading system to microservices over the weekend. Nobody added a lock.',
    'Load the presents together, one tap each, without talking. If two elves tap at the same moment, the sleigh tips over and you start again.',
  ],
  mins: 1,
  on: true,
  kind: 'quick',
  async run(api) {
    const crew = api.players().filter((p) => p.online);
    if (crew.length < 3) {
      api.show(grFew());
      await api.sleep(3500);
      return;
    }
    const WINDOW = 450; // taps closer together than this clash
    const LOCK = 1000; // with the mutex, everyone waits this long after each commit
    // Conflicts before the mutex (the padlock) comes. 0: it never comes, the owner's
    // call on 10 Dec. The padlock's code stays, to turn it back on.
    const MUTEX_AFTER = 0;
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
    let news = ''; // the line of news on the TV
    let waiting = false; // the news is the list of who hasn't loaded yet
    const blame = new Map();
    const timers = new Set();
    const later = (ms, fn) => {
      const t = setTimeout(() => { timers.delete(t); if (!over) fn(); }, ms);
      timers.add(t);
    };
    const name = (pid) => (api.get(pid) ? api.get(pid).name : 'someone');
    const kept = (pid) => grKeep(name(pid)); // a name in a sentence
    const committed = (pid) => commits.some((c) => c.pid === pid);
    const stillWaiting = () => grWaiting(crew.filter((q) => !committed(q.pid)).map((q) => q.name), api);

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
        api.sound('knock');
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
      // The list of who the room is waiting for loses whoever just loaded.
      if (waiting) {
        news = commits.length < target ? stillWaiting() : '';
        waiting = !!news;
      }
      if (stage) stage.commit(p.pid, commits.length, name(p.pid), news);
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
      news = `${kept(a)} and ${kept(b)} tapped together, and present ${n} tore.${commits.length > 1 ? ' The load fell off.' : ''}`;
      waiting = false;
      if (stage) stage.conflict(b, a, n, name(a), news, attempt);
      api.sound('spill');
      // Each phone shows and says what happened to its own present (display only): the two who
      // tapped see it torn, those who had loaded see it fallen off, and the rest still hold theirs.
      for (const q of crew) {
        const how = q.pid === a || q.pid === b ? 'torn' : committed(q.pid) ? 'fell' : '';
        const note = how === 'torn' ? `You and ${kept(q.pid === a ? b : a)} tapped together.`
          : how === 'fell' ? 'Two elves tapped together, and your present fell off.'
            : 'Two elves tapped together. You still have yours to load.';
        ch.update(q, { state: 'conflict', note, how });
      }
      later(2600, () => {
        // With MUTEX_AFTER, after that many conflicts a mutex keeps order: a tap within
        // a second of a commit bounces off instead of clashing.
        const locking = MUTEX_AFTER > 0 && fails === MUTEX_AFTER;
        if (locking) mutex = true;
        news = '';
        next(locking);
      });
    }

    function next(locking = false) {
      attempt++;
      commits = [];
      frozen = false;
      lastTap = api.now();
      if (stage) {
        if (attempt === 1) stage.start(attempt);
        else stage.attempt(attempt, news);
        if (locking) stage.lock();
      }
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
      const left = crew.filter((q) => !committed(q.pid));
      if (!left.length || commits.length >= target) return;
      if (quiet > 12000) {
        const lazy = left.find((q) => !q.online) || api.pick(left);
        news = `CI bot auto-committed for ${grKeep(lazy.name)}. They went to get glögi.`;
        waiting = false;
        tap(lazy, api.now(), attempt);
      } else if (quiet > 5000) {
        const line = stillWaiting();
        if (news !== line) {
          news = line;
          waiting = true;
          if (stage) stage.say(news);
        }
      }
    }, 1000);

    // The rules, with the race cut out of sight behind them.
    const root = api.show(grScene(target, CAP / 1000, crew), {
      after: grWrapRules,
      skip: (scene) => [scene.querySelector('.gr-news'), scene.querySelector('.gr-later')],
    });
    const stage = root ? grStage(root, crew, api) : null;
    await api.hold(8000);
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
    // The one team stat with names on it: who was in the most conflicts.
    const worst = Math.max(0, ...blame.values());
    for (const [pid, n] of blame) if (n === worst) api.award?.('Most merge conflicts', pid, `${n} ${n === 1 ? 'conflict' : 'conflicts'}`);
    news = shipped
      ? `Release 24.12 is out${mutex ? ' with a mutex' : ''}, so it's +${pts} each.`
      : `Partial rollout. The best try got ${best} of ${target} presents on the sleigh${pts ? `, so it's +${pts} each` : ''}.`;
    if (stage) stage.end(shipped, news);
    api.sound(shipped ? 'win' : 'fail');
    for (const q of crew) {
      api.view(q, api.wait(shipped ? 'Shipped!' : 'Partial rollout', pts ? `Everyone gets ${pts} points.` : 'No points this time.', shipped ? 'win' : pts ? 'plain' : 'loss'));
    }
    await api.sleep(4000);
    api.show(grNotes({ shipped, attempt, best, target, fails, culprits, mutex, pts }, api));
    await api.sleep(6000);
  },
};
