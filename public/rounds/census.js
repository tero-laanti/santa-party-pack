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
// Pieces that come later in the same scene, such as this reveal, are cut ahead. Once
//   the scene has arrived, cnAhead adds them one a frame, out of sight: opacity 0.001,
//   because a piece that is hidden is not cut. At its moment cnBring lets each one drop
//   in. So nothing is cut while anything moves.
// The timeline (cnBeats) plays the sounds at the moments the round has always played
//   them, and the moves and the phones' results with them. A skip clears it.
// Sizes and colours come from paper/tokens.css: --tv-* and --ph-* and the papers. The
//   few that only the census has are the --cn-* tokens at the top of census.css, read
//   here with Paper.num. Every place below is worked out from those.
// The phone (census-phone.js) builds a paper screen for each step from the frame's
//   classes (.ph-meta, .ph-question, keys). The second step takes over the first one's
//   meta row, so its clock runs on.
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
const CENSUS_COUNT = 5;

// ---------- Pieces of the pattern. Other rounds will want them: they belong in public/paper/ ----------

// A timeline: later(ms, fn) runs fn after ms, and flush() drops what hasn't run yet, so a
// reveal the host skips can't play into the next question or cover its view on a phone.
function cnBeats() {
  const timers = new Set();
  return {
    later(ms, fn) {
      const t = setTimeout(() => { timers.delete(t); fn(); }, ms);
      timers.add(t);
    },
    flush() { for (const t of timers) clearTimeout(t); timers.clear(); },
  };
}

// Work done one job a frame once the scene has arrived, such as cutting the pieces of a
// reveal while the room answers. A job that adds a piece pays for its cut in that frame.
// finish() does what is left at once: the reveal has come, and nothing moves yet.
function cnAhead(root, jobs) {
  let i = 0;
  let over = false;
  const soon = (fn) => requestAnimationFrame(() => setTimeout(fn, 0));   // early in a frame, with the most time to spare
  const next = () => {
    if (over || i >= jobs.length || !root.isConnected) return;
    jobs[i++]();
    soon(next);
  };
  Promise.resolve(root.arrived).then((r) => { if (r) soon(next); });
  return {
    finish() {
      while (!over && i < jobs.length && root.isConnected) jobs[i++]();
      over = true;
    },
  };
}

// A piece that was cut out of sight comes in after lead steps: it drops, or moves as
// move says ('drop' or 'stick'), and is seen from its first pose.
function cnBring(el, lead = 0, move = 'drop', o) {
  if (!el || !el.isConnected) return Promise.resolve();
  el.style.opacity = '';
  return move === 'stick' ? Motion.stick(el, lead) : Motion.drop(el, lead, o);
}

// The corner of a round that asks several questions: a himmeli with a unit for each,
// done as far as done, over one painted line.
function cnCorner(units, done, line, esc) {
  return `<div class="p-corner"><p-himmeli units="${units}" done="${done}" seed="1" style="width:${Math.min(460, units * 46)}px"></p-himmeli><div class="p-paint">${esc(line)}</div></div>`;
}

// A short quote in a question, such as "quick question", stays on one line.
function cnKeep(text) {
  return String(text).replace(/"[^"\n]{1,24}"/g, (quote) => quote.replace(/ /g, '\u00a0'));
}

// A question on its strip takes two lines at most. Longer ones are set smaller, down to 40 px.
function cnFitStrip(strip) {
  const text = strip && strip.querySelector('.cn-qt');
  if (!text) return;
  let size = parseFloat(getComputedStyle(strip).fontSize);
  const lines = () => Math.round(text.offsetHeight / (size * 1.2));
  while (lines() > 2 && size > 40) {
    size -= 2;
    strip.style.fontSize = `${size}px`;
  }
}

// Tokens piled on a ruler. Each item wants the x of its number, o.x(v). A pile stands as one
// column on its number, its tokens o.pitch apart, or closer, down to o.least, when the room
// over the ruler is short: o.room(v) px from the lowest token to the highest. So a pile keeps
// to its number as long as it can. One that still doesn't fit stands as columns side by side,
// the fuller ones first, and piles that would then touch are pushed apart as little as they
// can be: columns o.w apart, the outermost column centres o.lo and o.hi. Each item gets x,
// row and lift, how far it stands over the lowest row. Returns the piles:
// { v, list, cols, rows, pitch, mid, top }, top being the lift of the highest token.
function cnPile(items, o) {
  const byV = new Map();
  for (const it of items) { if (!byV.has(it.v)) byV.set(it.v, []); byV.get(it.v).push(it); }
  const piles = [...byV.keys()].sort((a, b) => a - b).map((v) => {
    const list = byV.get(v);
    const room = Math.max(0, o.room(v));
    const cols = Math.ceil(list.length / (1 + Math.floor(room / o.least)));
    const rows = Math.ceil(list.length / cols);
    return { v, list, cols, rows, pitch: rows > 1 ? Math.min(o.pitch, room / (rows - 1)) : o.pitch, want: o.x(v) };
  });
  // More columns than the ruler holds (a very big room): they stand closer.
  const room = o.hi - o.lo + o.w;
  const w = Math.min(o.w, room / Math.max(1, piles.reduce((s, p) => s + p.cols, 0)));
  for (const p of piles) p.w = p.cols * w;
  // Runs of piles that touch move together, centred on what they want, inside the ends.
  const leftOf = (c) => Math.max(o.lo - w / 2, Math.min(o.hi + w / 2 - c.w, c.sum / c.w - c.w / 2));
  const runs = [];
  for (const p of piles) {
    runs.push({ piles: [p], w: p.w, sum: p.want * p.w });
    while (runs.length > 1) {
      const a = runs[runs.length - 2];
      const c = runs[runs.length - 1];
      if (leftOf(a) + a.w <= leftOf(c) + 0.5) break;
      runs.splice(-2, 2, { piles: a.piles.concat(c.piles), w: a.w + c.w, sum: a.sum + c.sum });
    }
  }
  for (const run of runs) {
    let x = leftOf(run);
    for (const p of run.piles) {
      const per = Math.floor(p.list.length / p.cols);
      const extra = p.list.length % p.cols;
      let k = 0;
      for (let j = 0; j < p.cols; j++) {
        const high = per + (j < extra ? 1 : 0);
        for (let r = 0; r < high; r++) { const it = p.list[k++]; it.x = x + w * (j + 0.5); it.row = r; it.lift = r * p.pitch; }
      }
      p.top = (p.rows - 1) * p.pitch;
      p.mid = x + p.w / 2;
      x += p.w;
    }
  }
  return piles;
}

// ---------- The scenes ----------

// The rules card (plan 3.2): three birch tags threaded on one twine, a straw numeral beside
// each and one short sentence on each. The points are straw stickers, stuck on the last tag.
// The one stamp of the screen says the answers are anonymous.
function cnRules(count, esc) {
  const nums = [1, 2, 3].map((k) => `<div><p-word paper="straw" seed="${80 + k}">${k}</p-word></div>`).join('');
  return `<div class="p-scene cn cn-rules" style="--candle-x:30%;--candle-y:40%">
    <p-word class="p-title" seed="41">Santa's Census</p-word>
    ${cnCorner(count, 0, `${count} questions`, esc)}
    <div class="cn-lead p-paint">Santa is counting office sins.</div>
    <div class="cn-steps">
      <div class="cn-nums">${nums}</div>
      <div class="cn-col">
        <p-cord dir="column" seed="8100">
          <p-tag class="cn-rule" seed="8201"><span>Answer in secret.</span><p-stamp tilt="-4" seed="88">ANONYMOUS</p-stamp></p-tag>
          <p-tag class="cn-rule" seed="8202"><span>Then guess how many said yes.</span></p-tag>
          <p-tag class="cn-rule" seed="8203"><span>Points for a close guess.</span></p-tag>
        </p-cord>
        <div class="cn-points"><p-sticker seed="8601">Spot on +100</p-sticker><p-sticker seed="8602">One off +50</p-sticker><p-sticker seed="8603">Two off +20</p-sticker></div>
      </div>
    </div>
    <p-shape class="cn-prop" name="tally" size="360"></p-shape>
  </div>`;
}

// One question while the phones answer (tv-answering.png): the question on its strip with
// the stamp, what to do, and the room as a bare chain of nameless dolls. The pieces of
// the reveal are cut later, into .cn-later, while the room answers.
function cnAsk(s, esc) {
  const most = Paper.num('--tv-w', 1920) - 2 * Paper.num('--tv-edge-x', 64);
  const doll = Math.min(s.n > 12 ? Paper.num('--tv-elf-small', 108) : Paper.num('--tv-elf', 130), most / Math.max(1, s.n));
  return `<div class="p-scene cn cn-ask" style="--candle-x:22%;--candle-y:44%">
    <p-word class="p-title" seed="41">Santa's Census</p-word>
    ${cnCorner(s.of, s.i + 1, `Question ${s.i + 1} of ${s.of}`, esc)}
    <div class="cn-body">
      <p-sheet class="cn-q" torn tilt="-0.32" seed="${301 + s.i}"><span class="cn-qt">${esc(cnKeep(s.q))}</span><p-stamp tilt="-5.5" seed="88">ANONYMOUS</p-stamp></p-sheet>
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
    g.RH = Paper.num('--cn-ruler-h', 56);
    g.pitch = Paper.num('--cn-pitch', 88);
    // the tallest hat of a token rises this far above its face
    g.hatUp = Math.ceil(56 * Paper.num('--cn-hat', 1) - g.T * 0.04);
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
  // The ruler, right of the count: a birch strip with a mark and a number for every count.
  jobs.push(() => {
    const cut = Paper.token('--font-cut');
    const digit = Math.max(...'0123456789'.split('').map((d) => Paper.textWidth(d, g.numSize, cut, 900)));
    const left = g.ex + Math.max(digit * String(s.n).length, g.of.offsetWidth) + 60;
    const pad = Paper.num('--cn-ruler-pad', 40);
    const span = g.right - left;
    g.step = Math.min(Paper.num('--cn-step-max', 150), (span - 2 * pad) / Math.max(1, s.n));
    const w = Math.max(1, s.n) * g.step + 2 * pad;
    g.rl = left + Math.max(0, (span - w) / 2);
    g.rw = w;
    g.x = (v) => g.rl + pad + v * g.step;
    const every = g.step >= 46 ? 1 : g.step >= 23 ? 2 : 5;
    const ticks = Array.from({ length: s.n + 1 }, (_, k) => `<span class="cn-tick" style="left:${px(pad + k * g.step)}">${k % every ? '' : `<span>${k}</span>`}</span>`).join('');
    g.ruler = put(`<p-sheet class="cn-ruler" seed="611" tilt="0.12" lift="1.6" style="opacity:0.001;left:${px(g.rl)};top:${px(g.B - g.RH)};width:${px(w)}">${ticks}</p-sheet>`);
  });
  // The figures the count may need, traced while nothing waits for them.
  for (const d of '0123456789') jobs.push(() => g.num.pretrace(d));
  // A token for everyone who can guess, waiting along the ruler in a row.
  s.crew.forEach((p, i) => jobs.push(() => {
    const lo = g.rl + g.T / 2;
    const hi = g.rl + g.rw - g.T / 2;
    const x = s.crew.length > 1 ? lo + (hi - lo) * i / (s.crew.length - 1) : (lo + hi) / 2;
    g.tokens.set(p.pid, put(`<p-token class="cn-tok" player="${api.esc(p.pid)}" on seed="${9100 + i * 13}" style="opacity:0.001;left:${px(x - g.T / 2)};top:${px(g.row0)}"></p-token>`));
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
  const lay = (over) => cnPile(items, {
    x: g.x, w: g.T + Paper.num('--cn-token-gap', 4), lo: g.rl + g.T / 2, hi: g.rl + g.rw - g.T / 2,
    pitch: g.pitch, least: Paper.num('--cn-pitch-least', 50),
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
    let at = null;
    for (let a = g.rl + g.rw - nw; a >= g.rl - 0.5; a -= 12) {
      const b = a + nw;
      if (over.some((k) => k.a < b + 40 && k.b > a - 40)) continue;   // the bullseye's sticker is there, or too near
      if (columns(lay(over.concat({ a, b, h: nh + 14 }))) > base) continue;
      const tops = items.filter((it) => reach(it.x, a, b)).map((it) => g.row0 - it.lift - g.hatUp - 12);
      const bottom = Math.min(g.B - g.RH - 16, ...tops);
      if (!at || bottom > at.bottom + 0.5) at = { a, bottom };
    }
    if (at) {
      piles = lay(over.concat({ a: at.a, b: at.a + nw, h: nh + 14 }));
      at = { left: at.a, top: at.bottom - nh };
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
    it.el.classList.toggle('cn-off', it.d > 2);   // no points: toned down a little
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
    hat(k) { if (here()) cnBring(g.chain.hat(k), 0, 'drop', { steps: land, height: 5, turn: 9, cue: 'land' }); },
    // The true count, the one big straw thing, and what it counts.
    count() { if (!here()) return; cnBring(g.num, 0); cnBring(g.of, 3); },
    // The ruler, the true count stuck on it, and the guesses, the lowest tokens first.
    // The closest guesses hop, and a bullseye gets its sticker.
    guesses() {
      if (!here()) return;
      cnBring(g.ruler, 0);
      cnBring(g.truth, 3, 'stick');
      const after = 5 + high + land;   // every token has landed
      if (hit) cnBring(g.bull, after, 'stick');
      for (const it of items) {
        // A hop is another move of the same piece: it starts once the token is down.
        cnBring(it.el, 5 + it.row, 'stick').then(() => { if (here() && it.d === d.closest) Motion.hop(it.el, Math.max(0, after + 1 - (5 + it.row + land))); });
      }
    },
    // The head tonttu's line.
    note() { if (here() && d.avg !== null) cnBring(g.note, 0); },
  };
}

// Santa's verdict: the room's worst guess on its strip, with the screen's stamp, and the
// best guessers on straw tags, threaded on one twine that wraps as a big tie needs.
function cnVerdict(o, api) {
  const { esc } = api;
  const size = o.best.length === 1 ? 'large' : o.best.length > 4 ? 'small' : '';
  const tags = o.best.map((p, k) => `<p-tag${size ? ` class="${size}"` : ''} player="${esc(p.pid)}" paper="straw" seed="${8300 + k * 23}"><span class="name" data-fit="34">${esc(p.name)}</span></p-tag>`).join('');
  return `<div class="p-scene cn cn-verdict" style="--candle-x:30%;--candle-y:46%">
    <p-word class="p-title" seed="41">Santa's verdict</p-word>
    ${cnCorner(o.count, o.count, `After ${o.count} questions`, esc)}
    <div class="cn-body">
      <div class="cn-vlabel p-paint">The room's worst guess</div>
      <p-sheet class="cn-q" torn tilt="0.28" seed="331"><span class="cn-qt">${esc(cnKeep(o.worst.q))}</span><p-stamp tilt="-6" seed="89">WAY OFF</p-stamp></p-sheet>
      <div class="cn-vline p-paint">You guessed ${o.worst.avg.toFixed(1)} on average. It was ${o.worst.yes} of ${o.worst.of}.</div>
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
    const { later, flush } = cnBeats();
    api.show(cnRules(CENSUS_COUNT, esc));
    await api.sleep(6000);
    const earned = new Map();
    const gaps = [];
    const questions = api.shuffle(CENSUS_QUESTIONS).slice(0, CENSUS_COUNT);
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      const crew = api.players();
      const n = crew.length;
      const s = { q, i, of: questions.length, n, crew };
      const root = api.show(cnAsk(s, esc), {
        after: (scene) => cnFitStrip(scene.querySelector('.cn-q')),
        skip: (scene) => [scene.querySelector('.cn-later')],
      });
      const ahead = root ? cnAhead(root, cnLaterJobs(root, s, api)) : null;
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
      const shown = cnReveal(root, { yes, pins, closest, avg });
      api.sound('drumroll');
      steps.forEach((s2, k) => later(s2 * 1000, () => { api.sound('pop'); shown.hat(k); }));
      later(total * 1000, () => shown.count());
      later((total + 0.6) * 1000, () => { api.sound(closest === 0 ? 'win' : 'reveal'); shown.guesses(); });
      later((total + 1.2) * 1000, () => shown.note());
      const notes = [];
      for (const g of pins) {
        const pts = [100, 50, 20][g.d] || 0;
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
      after: (scene) => cnFitStrip(scene.querySelector('.cn-q')),
    });
    api.sound('win');
    await api.sleep(8000);
  },
};
