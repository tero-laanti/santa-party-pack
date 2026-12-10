// Santa's Census: the round on the TV.
// Everyone confesses with one anonymous tap, then guesses how many said yes.
// Keep the questions harmless: a count of none or all shows everyone's answer.
// The phone's two steps are the view kind 'census' (census-phone.js). The look of
// both is census.css.
//
// ---------- How a round is built in paper. The Census is the pattern. ----------
// A scene is one string of markup whose root is <div class="p-scene ...">. api.show
//   puts it on the table: every piece in it is cut out of sight, then the pieces drop
//   in, in the order of the markup, and the last has landed within 1.6 s. api.show
//   returns the root at once. root.arrived resolves with it when the last piece has
//   landed, or with null if another scene came first.
// The frame: the title in cut letters top left (p-word.p-title), and top right the
//   corner (.p-corner), a himmeli over one painted line. While the phones answer, the
//   bottom 194 px is the foot, with the timer and who is in. Keep the round above
//   y 830 until api.ask has resolved: that also leaves room for a 250 px foot.
// The pieces: a question lies on a torn birch strip, with at most one stamp a screen.
//   Players are tokens or name tags. Points and the one big answer are straw. The head
//   tonttu's line at the end is a spruce note. Words on the table are painted
//   (class p-paint) and words on paper are ink.
// What more than one round needs is in the round kit (paper/round-kit.js, its README
//   section "Round kit"): the rules card, the corner, the timeline, cutting ahead, the
//   ruler and the piles on it. A round calls them by name: Kit.ruler, Kit.pile and so on.
// Pieces that come later in the same scene, such as this reveal, are cut ahead. Once
//   the scene has arrived, Kit.ahead adds them one a frame, out of sight: opacity 0.001,
//   because a piece that is hidden is not cut. At its moment Kit.bring lets each one drop
//   in. So nothing is cut while anything moves.
// The timeline (Kit.beats) plays the sounds at the moments the round has always played
//   them, and the moves and the phones' results with them. A skip clears it.
// Sizes and colours come from paper/tokens.css: --tv-* and --ph-* and the papers, and
//   the kit's --kit-* (round-kit.css). The few that only the census has are the --cn-*
//   tokens at the top of census.css, read here with Paper.num. Every place below is
//   worked out from those.
// The phone (census-phone.js) builds a paper screen for each step from the frame's
//   classes (.ph-meta, .ph-question, keys). The second step takes over the first one's
//   meta row, so its clock runs on.
'use strict';

const CENSUS_QUESTIONS = [
  'Have you ever slept at the office?',
  'Have you already bought more than half of your Christmas presents?',
  "Have you ever laughed along and hoped for the best when you didn't hear what was said?",
  'Have you ever brewed coffee at the office?',
  'Have you ever drunk a Monster Ultra White?', // voice-ok: the owner wants the brand, though Monster is also a mission word (10 Dec)
  'Have you ever done a pull-up on the office pull-up bar?',
  'Have you ever shipped AI-written code to production without reading it?',
  'Have you ever run git blame on bad code and found your own name?',
  'Have you ever bought a domain name for an idea and never used it?',
  'Do you know the office Wi-Fi password by heart?',
  'Have you already eaten Christmas porridge this December?',
];
const CENSUS_COUNT = 5;

// ---------- The scenes ----------

// The rules card (plan 3.2, Kit.rulesCard): three birch tags threaded on one twine, a
// straw numeral beside each and one short sentence on each. The points are straw stickers,
// stuck on the last tag. The one stamp of the screen says the answers are anonymous.
// The points for a guess 0, 1, 2 (and 3) off. A room of 8 or more is harder to count,
// so it pays more, and three off still scores.
const CN_BIG = 8;
const cnPay = (n) => (n >= CN_BIG ? [150, 80, 40, 10] : [100, 50, 20]);
const cnOff = ['Spot on', 'One off', 'Two off', 'Three off'];

function cnRules(count, n) {
  return Kit.rulesCard({
    cls: 'cn cn-rules',
    title: "Santa's Census",
    corner: Kit.corner(count, 0, `${count} questions`),
    lead: 'Santa is counting office sins.',
    rules: ['Answer in secret.', 'Then guess how many said yes.', 'Points for a close guess.'],
    stamp: 'ANONYMOUS',
    stampInk: true,
    points: cnPay(n).map((pts, d) => `${cnOff[d]} +${pts}`),
    prop: 'tally',
  });
}

// One question while the phones answer (tv-answering.png): the question on its strip with
// the stamp, what to do, and the room as a bare chain of nameless dolls. The pieces of
// the reveal are cut later, into .cn-later, while the room answers.
function cnAsk(s, esc) {
  const most = Paper.num('--tv-w', 1920) - 2 * Paper.num('--tv-edge-x', 64);
  const doll = Math.min(s.n > 12 ? Paper.num('--tv-elf-small', 108) : Paper.num('--tv-elf', 130), most / Math.max(1, s.n));
  return `<div class="p-scene cn cn-ask" style="--candle-x:22%;--candle-y:44%">
    <p-word class="p-title" seed="41">Santa's Census</p-word>
    ${Kit.corner(s.of, s.i + 1, `Question ${s.i + 1} of ${s.of}`)}
    <div class="cn-body">
      <p-sheet class="cn-q" torn tilt="-0.32" seed="${301 + s.i}"><span class="cn-qt">${esc(Kit.keep(s.q))}</span><p-stamp ink tilt="-5.5" seed="88">ANONYMOUS</p-stamp></p-sheet>
      <div class="cn-say p-paint">Answer on your phone, then guess how many of the ${s.n} of you said yes.</div>
      <p-chain class="cn-chain" count="${Math.max(1, s.n)}" seed="0" tilt="0.25" style="width:${Math.floor(Math.max(1, s.n) * doll)}px"></p-chain>
    </div>
    <div class="cn-later"></div>
  </div>`;
}

// The reveal, cut ahead into the question's own scene: the hats of the chain, the ruler,
// the true count and what it counts, a token for everyone who can guess, the stickers and
// the note. Each piece waits out of sight where it will land, or near it.
function cnLaterJobs(root, s, api) {
  const box = root.querySelector('.cn-later');
  const chain = root.querySelector('.cn-chain');
  const say = root.querySelector('.cn-say');
  const body = root.querySelector('.cn-body');
  const g = { n: s.n, chain, say, tokens: new Map() };
  root.cnReveal = g;
  const put = (html) => { box.insertAdjacentHTML('beforeend', html); return box.lastElementChild; };
  const px = (v) => `${Math.round(v * 10) / 10}px`;
  const jobs = [];
  // Where everything goes, from the scene as it was laid out, and the hats out of sight.
  jobs.push(() => {
    const H = Paper.num('--tv-h', 1080);
    g.ex = Paper.num('--tv-edge-x', 64);
    g.right = Paper.num('--tv-w', 1920) - g.ex;
    g.B = H - Paper.num('--tv-edge-y', 44);
    g.T = Paper.num('--tv-token', 66);
    g.RH = Paper.num('--kit-ruler-h', 56);
    g.pitch = Paper.num('--kit-pitch', 88);
    // the tallest hat of a token rises this far above its face
    g.hatUp = Math.ceil(56 * Paper.num('--kit-hat', 1) - g.T * 0.04);
    g.chainBottom = body.offsetTop + chain.offsetTop + chain.offsetHeight;
    g.sayMid = body.offsetTop + say.offsetTop + say.offsetHeight / 2;
    const strip = root.querySelector('.cn-q');
    g.stripBottom = body.offsetTop + strip.offsetTop + strip.offsetHeight;
    // The hats of the chain rise above it: the top of the highest, where the chain's cut put them.
    const tops = [];
    for (let k = 0; k < s.n; k++) { const h = chain.hat(k); if (h) { h.style.opacity = '0.001'; if (h.style.top) tops.push(parseFloat(h.style.top)); } }
    g.hatTop = body.offsetTop + chain.offsetTop + (tops.length ? Math.min(...tops) : -0.45 * chain.offsetWidth / Math.max(1, s.n));
    g.chainTop = body.offsetTop + chain.offsetTop;
    g.chainLeft = body.offsetLeft + chain.offsetLeft;
    g.dollW = chain.offsetWidth / Math.max(1, s.n);
    g.row0 = g.B - g.RH - 6 - g.T;
  });
  // two hats of the chain a frame
  for (let k = 2; k < s.n + 2; k += 2) jobs.push(() => chain.setAttribute('hats', String(Math.min(s.n, k))));
  // "of 16 said yes" in cut birch letters, low on the left, and over it the true count,
  // as big as the room under the chain lets it be. The count is cut as one figure for now,
  // the cheapest cut that gives it its letters to trace: the reveal sets the real one.
  jobs.push(() => {
    g.ofTop = g.B - Paper.num('--cn-of', 56) * 1.15;
    g.of = put(`<p-word class="cn-of" seed="79" style="opacity:0.001;left:${px(g.ex)};top:${px(g.ofTop)}">of ${s.n} said yes</p-word>`);
  });
  jobs.push(() => {
    g.numSize = Math.floor(Math.min(Paper.num('--tv-numeral', 372), (g.ofTop - 6 - (g.chainBottom + 30)) / 0.8));
    g.num = put(`<p-word class="cn-num" paper="straw" seed="78" style="opacity:0.001;font-size:${g.numSize}px;left:${px(g.ex)};top:${px(g.ofTop - 6 - g.numSize * 0.8)}">0</p-word>`);
  });
  // The ruler (Kit.ruler), right of the count: a mark and a number for every count.
  jobs.push(() => {
    const cut = Paper.token('--font-cut');
    const digit = Math.max(...'0123456789'.split('').map((d) => Paper.textWidth(d, g.numSize, cut, 900)));
    const left = g.ex + Math.max(digit * String(s.n).length, g.of.offsetWidth) + 60;
    const r = Kit.ruler({ to: Math.max(1, s.n), left, right: g.right, top: g.B - g.RH });
    g.rl = r.left;
    g.rw = r.width;
    g.x = r.x;
    g.ruler = put(r.html);
  });
  // The figures the count may need, traced while nothing waits for them.
  for (const d of '0123456789') jobs.push(() => g.num.pretrace(d));
  // A token for everyone who can guess, waiting along the ruler in a row.
  s.crew.forEach((p, i) => jobs.push(() => {
    const lo = g.rl + g.T / 2;
    const hi = g.rl + g.rw - g.T / 2;
    const x = s.crew.length > 1 ? lo + (hi - lo) * i / (s.crew.length - 1) : (lo + hi) / 2;
    g.tokens.set(p.pid, put(`<p-token class="cn-tok kit-piled" player="${api.esc(p.pid)}" on seed="${9100 + i * 13}" style="opacity:0.001;left:${px(x - g.T / 2)};top:${px(g.row0)}"></p-token>`));
  }));
  // the true count on the ruler, the sticker for a bullseye, and the head tonttu's note
  jobs.push(() => { g.truth = put(`<p-sticker class="cn-truth" seed="612" style="opacity:0.001;left:${px(g.x(0))};top:${px(g.B - g.RH + 3)}">${s.n}</p-sticker>`); });
  jobs.push(() => { g.bull = put(`<p-sticker class="cn-bull" seed="613" style="opacity:0.001;left:${px(g.x(s.n / 2))};top:${px(g.row0 - g.pitch)}">Bullseye!</p-sticker>`); });
  jobs.push(() => {
    g.note = put(`<p-sheet class="cn-note" paper="spruce" tilt="0.5" seed="2210" style="opacity:0.001;left:${px(g.ex)};top:${px(g.sayMid - 42)}"><span class="cn-nt">The room guessed</span> <span class="cn-nt">${(s.n / 2).toFixed(1)} on average.</span></p-sheet>`);
  });
  return jobs;
}

// The reveal of one question, laid on its own scene: the line about what to do goes, and
// everything is put where it will land. Returns the beats: hat(k) as each yes is counted,
// count() for the true count, guesses() for the ruler and the tokens, note() at the end.
function cnReveal(root, d) {
  const none = { hat() {}, count() {}, guesses() {}, note() {} };
  const g = root && root.isConnected && root.cnReveal;
  if (!g || !g.note) return none;
  const here = () => root.isConnected;
  const px = (v) => `${Math.round(v * 10) / 10}px`;
  Motion.vanish(g.say);
  g.num.text = String(d.yes);
  // the true count on its own number of the ruler
  if (g.truth.textContent !== String(d.yes)) { g.truth.textContent = String(d.yes); Parts.request(g.truth); }
  g.truth.style.left = px(g.x(d.yes) - g.truth.offsetWidth / 2);
  // The room's guesses pile up on their numbers, as high as the room under the chain allows.
  // Whatever else stands over the ruler takes its share of that room from the piles under
  // it: the straw sticker of a bullseye, over the pile that hit, and the head tonttu's note.
  const items = d.pins.map((pin) => ({ v: pin.guess, d: pin.d, el: g.tokens.get(pin.pid) })).filter((it) => it.el);
  const space = g.row0 - g.hatUp - (g.chainBottom + 14);
  const reach = (x, a, b) => x + g.T / 2 > a && x - g.T / 2 < b;   // a token at x reaches into a..b
  const lay = (over) => Kit.pile(items, {
    x: g.x, w: g.T + Paper.num('--kit-token-gap', 4), lo: g.rl + g.T / 2, hi: g.rl + g.rw - g.T / 2,
    pitch: g.pitch,
    room: (v) => space - over.reduce((sum, k) => sum + (reach(g.x(v), k.a, k.b) ? k.h : 0), 0),
  });
  const columns = (list) => list.reduce((sum, p) => sum + p.cols, 0);
  const bull = d.closest === 0;
  const over = [];
  if (bull) {
    const sw = g.bull.offsetWidth;
    const cx = Math.max(g.rl + sw / 2, Math.min(g.rl + g.rw - sw / 2, g.x(d.yes)));
    over.push({ a: cx - sw / 2, b: cx + sw / 2, h: g.bull.offsetHeight + 8 });
  }
  let piles = lay(over);
  // The head tonttu's note, the room's average, comes last, low over the ruler as on the
  // sketch. It rests just over the tokens under it, so it goes where it can lie lowest, and
  // of those places the one furthest right, as long as no pile under it has to stand as two
  // columns to make room. Failing that, it takes the line that said what to do, on the
  // right, where the chain's hats come last.
  if (d.avg !== null) {
    const [, avg] = g.note.querySelectorAll('.cn-nt');
    avg.textContent = `${d.avg.toFixed(1)} on average.`;
    g.note.classList.remove('cn-flat');
    const nw = g.note.offsetWidth;
    const nh = g.note.offsetHeight;
    const base = columns(piles);
    // What the note takes from the room of the piles under it: itself, and air above and under
    // it, so it lies at least 30 px under the dolls' feet. A pile less than 20 px beside it
    // counts as under it, so no pile stands close enough to touch it.
    const take = nh + 28;
    const span = (a) => ({ a: a - 20, b: a + nw + 20, h: take });
    let at = Kit.spot(nw, {
      lo: g.rl,
      hi: g.rl + g.rw,
      floor: (a, b) => {
        if (over.some((k) => k.a < b + 40 && k.b > a - 40)) return null;   // the bullseye's sticker is there, or too near
        const o = span(a);
        if (columns(lay(over.concat(o))) > base) return null;   // a pile under it would stand as more columns
        // just over the tokens under it, as the piles stand with the note there
        const tops = items.filter((it) => reach(it.x, o.a, o.b)).map((it) => g.row0 - it.lift - g.hatUp - 12);
        return Math.min(g.B - g.RH - 16, ...tops);
      },
    });
    if (at) {
      piles = lay(over.concat(span(at.left)));
      at = { left: at.left, top: at.bottom - nh };
    }
    if (!at) {
      piles = lay(over);
      g.note.classList.add('cn-flat');
      const fw = g.note.offsetWidth;
      const fh = g.note.offsetHeight;
      const a = g.right - fw;
      const first = Math.max(0, Math.floor((a - g.chainLeft) / g.dollW));   // the first doll under it
      const limit = first < d.yes ? g.hatTop : g.chainTop;
      at = { left: a, top: Math.max(g.stripBottom + 8, Math.min(g.sayMid - fh / 2, limit - 14 - fh)) };
    }
    Parts.request(g.note);
    g.note.style.left = px(at.left);
    g.note.style.top = px(at.top);
  }
  for (const it of items) {
    it.el.style.left = px(it.x - g.T / 2);
    it.el.style.top = px(g.row0 - it.lift);
    it.el.style.zIndex = String(it.row + 1);   // a token lies over the hat of the one under it
    it.el.classList.toggle('kit-off', it.d >= (d.pay || 3));   // no points: toned down, its letters still clear
  }
  const high = Math.max(0, ...piles.map((p) => p.rows));
  const hit = bull ? piles.find((p) => p.v === d.yes) : null;
  if (hit) {
    const sw = g.bull.offsetWidth;
    const at = Math.max(g.rl + sw / 2, Math.min(g.rl + g.rw - sw / 2, hit.mid));
    const top = Math.max(0, ...items.filter((it) => reach(it.x, at - sw / 2, at + sw / 2)).map((it) => it.lift));
    g.bull.style.left = px(at - sw / 2);
    g.bull.style.top = px(g.row0 - top - g.hatUp - 6 - g.bull.offsetHeight);
  }
  const land = Motion.STEPS.land;
  return {
    // One hat for each yes lands on the chain, left to right.
    hat(k) { if (here()) Kit.bring(g.chain.hat(k), 0, 'drop', { steps: land, height: 5, turn: 9, cue: 'land' }); },
    // The true count, the one big straw thing, and what it counts.
    count() { if (!here()) return; Kit.bring(g.num, 0); Kit.bring(g.of, 3); },
    // The ruler, the true count stuck on it, and the guesses, the lowest tokens first.
    // The closest guesses hop, and a bullseye gets its sticker.
    guesses() {
      if (!here()) return;
      Kit.bring(g.ruler, 0);
      Kit.bring(g.truth, 3, 'stick');
      const after = 5 + high + land;   // every token has landed
      if (hit) Kit.bring(g.bull, after, 'stick');
      for (const it of items) {
        // A hop is another move of the same piece: it starts once the token is down.
        Kit.bring(it.el, 5 + it.row, 'stick').then(() => { if (here() && it.d === d.closest) Motion.hop(it.el, Math.max(0, after + 1 - (5 + it.row + land))); });
      }
    },
    // The head tonttu's line.
    note() { if (here() && d.avg !== null) Kit.bring(g.note, 0); },
  };
}

// Santa's verdict: the room's worst guess on its strip, with the screen's stamp, the room as
// a chain of dolls with a hat on each who said yes, and the best guessers on straw tags,
// threaded on one twine that wraps as a big tie needs.
function cnVerdict(o, api) {
  const { esc } = api;
  const size = o.best.length === 1 ? 'large' : o.best.length > 4 ? 'small' : '';
  const tags = o.best.map((p, k) => `<p-tag${size ? ` class="${size}"` : ''} player="${esc(p.pid)}" paper="straw" seed="${8300 + k * 23}"><span class="name" data-fit="34">${esc(p.name)}</span></p-tag>`).join('');
  return `<div class="p-scene cn cn-verdict" style="--candle-x:30%;--candle-y:46%">
    <p-word class="p-title" seed="41">Santa's verdict</p-word>
    ${Kit.corner(o.count, o.count, `After ${o.count} questions`)}
    <div class="cn-body">
      <div class="cn-vlabel p-paint">The room's worst guess</div>
      <p-sheet class="cn-q" torn tilt="0.28" seed="331"><span class="cn-qt">${esc(Kit.keep(o.worst.q))}</span><p-stamp tilt="-6" seed="89">WAY OFF</p-stamp></p-sheet>
      <div class="cn-vline p-paint">The room guessed ${o.worst.avg.toFixed(1)} on average. It was ${o.worst.yes} of ${o.worst.of}.</div>
      <p-chain class="cn-vchain" count="${Math.max(1, o.worst.of)}" hats="${Math.max(0, Math.min(o.worst.of, o.worst.yes))}" seed="7" tilt="-0.2" style="width:${Math.floor(Math.max(1, o.worst.of) * Math.min(84, 1600 / Math.max(1, o.worst.of)))}px"></p-chain>
      ${o.best.length ? `<div class="cn-best">
        <div class="cn-vlabel p-paint">Best guesser${o.best.length > 1 ? 's' : ''}, with ${o.top} points</div>
        <p-cord seed="8150">${tags}</p-cord>
      </div>` : ''}
    </div>
  </div>`;
}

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
    // The reveal's sounds and moves and the phones' results wait for the count on the
    // TV. Each question clears its timers, so a reveal the host skips can't play into
    // the next question or cover its view on a phone.
    const { later, flush } = Kit.beats();
    api.show(cnRules(CENSUS_COUNT, api.players().length));
    await api.hold(6000);
    const earned = new Map();
    const gaps = [];
    const questions = api.shuffle(CENSUS_QUESTIONS).slice(0, CENSUS_COUNT);
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      const crew = api.players();
      const n = crew.length;
      const s = { q, i, of: questions.length, n, crew };
      const root = api.show(cnAsk(s, esc), {
        after: (scene) => Kit.fitStrip(scene.querySelector('.cn-q'), '.cn-qt'),
        skip: (scene) => [scene.querySelector('.cn-later')],
      });
      const ahead = root ? Kit.ahead(root, cnLaterJobs(root, s, api)) : null;
      const got = await api.ask(crew, () => ({ kind: 'census', prompt: q, n, at: i + 1, of: questions.length }), { seconds: 25 });
      const said = [...got.values()].filter((a) => a.yes !== null);
      if (!said.length) continue;
      const yes = said.filter((a) => a.yes).length;
      const guesses = [...got].filter(([, a]) => a.guess !== null).map(([pid, a]) => ({ pid, guess: a.guess }));

      // The count goes up one hat at a time, slowing down near the end.
      const steps = [];
      let t = 0.6;
      for (let k = 0; k < yes; k++) {
        t += k >= yes - 3 ? 0.55 + (k - (yes - 3)) * 0.2 : 0.22;
        steps.push(t);
      }
      const total = t + 0.5;
      const pins = guesses.map((g) => ({ ...g, d: Math.abs(g.guess - yes) }));
      const closest = pins.length ? Math.min(...pins.map((g) => g.d)) : null;
      const avg = guesses.length ? guesses.reduce((s2, g) => s2 + g.guess, 0) / guesses.length : null;
      // Anything not cut yet is cut now, while nothing moves, and the reveal is laid out.
      if (ahead) ahead.finish();
      const pay = cnPay(n);
      const shown = cnReveal(root, { yes, pins, closest, avg, pay: pay.length });
      api.sound('drumroll');
      steps.forEach((s2, k) => later(s2 * 1000, () => { api.sound('pop'); shown.hat(k); }));
      later(total * 1000, () => shown.count());
      later((total + 0.6) * 1000, () => { api.sound(closest === 0 ? 'win' : 'reveal'); shown.guesses(); });
      later((total + 1.2) * 1000, () => shown.note());
      const notes = [];
      for (const g of pins) {
        const pts = pay[g.d] || 0;
        if (pts) earned.set(g.pid, (earned.get(g.pid) || 0) + pts);
        notes.push([g.pid, pts, pts ? `+${pts}` : 'No points', `${yes} of ${n} said yes. You guessed ${g.guess}.`]);
      }
      // The points and the phones' results arrive as the count lands on the TV, so a
      // phone's score can't tell the count first. At once if the host skips ahead, and
      // never after the next question has started. Every score is in before the first
      // phone hears, so each header's rank counts the whole room.
      let told = false;
      const tell = () => {
        if (told) return;
        told = true;
        for (const [pid, pts] of notes) if (pts) api.score(pid, pts);
        for (const [pid, , title, text] of notes) {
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
    api.show(cnVerdict({ worst, best, top, count: questions.length }, api), {
      after: (scene) => Kit.fitStrip(scene.querySelector('.cn-q'), '.cn-qt'),
    });
    api.sound('win');
    await api.sleep(8000);
  },
};
