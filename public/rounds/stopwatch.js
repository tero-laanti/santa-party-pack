// Santa's Stopwatch: a quick timing challenge between rounds. This file is two
// rounds: Hold the Candle (id 'candle') and Catch the Falling Star (id 'star').
// The phone times everything itself, so the network makes no difference.
// The phone's pad is the view kind 'pad' (stopwatch-phone.js). The look of both is
// stopwatch.css. Santa's Census (census.js) is the pattern for a round in paper.
//
// The scenes:
//   While the phones answer: the rules card of the round kit (Kit.rulesCard), the points
//     on straw stickers. In Hold the Candle the room's paper candles stand in a row over
//     the foot, each one over its player's token there, and a candle's tissue flame
//     burns while its player holds the candle on the phone. Catch the Falling Star has
//     the straw star.
//   The reveal: everyone's time is their token on a paper ruler (Kit.ruler). Times that
//     lie closer than a token is wide stand in one pile (Kit.pile), three high at most,
//     so no two tokens overlap. The +50 is a straw band under the ruler. The places are
//     name tags on twine, with a rosette for the winner and painted ranks for second and
//     third. The head tonttu's spruce note says how the room did.
//   No times at all: the head tonttu's one line.
// Gameplay, timing and points are as they have always been: 150, 100 and 50 for the
// places (ties share), +50 for anyone close, and everything is revealed at once.
// While the room answers, the reveal's pieces that don't depend on the times are cut
// out of sight, one a frame (Kit.ahead): the letters of its title, the ruler, the band,
// the rosette and everyone's token. The reveal is a scene of its own and takes them
// over as they are, so only its tags and its note are cut when it comes.
// The few sizes that only this round has are the --sw- tokens at the top of
// stopwatch.css, read here with Paper.num.
'use strict';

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
    // the rules card: one short sentence a tag, and the screen's one stamp on the first
    rules: ['Hold the candle on your phone.', 'Let go at exactly 7.00 seconds.', "There's no clock, so count in your head."],
    stamp: 'NTP DOWN',
    title: 'Closest to 7.00 seconds',
    off: (ms) => Math.abs(ms - 7000),
    near: (ms) => Math.abs(ms - 7000) <= 500,
    nearText: 'within half a second',
    fmt: (ms) => `${(ms / 1000).toFixed(2)} s`,
    axis: [4000, 10000],
    mark: 7000,
    // the reveal's ruler counts whole seconds; the +50 band and the target lie on it
    unit: 1000,
    label: (k, last) => (last ? `${k} s` : String(k)),
    band: [6500, 7500],
    bandText: '+50',
    target: '7.00 s',
    seed: 20,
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
    lead: 'The star falls on your phone.',
    rules: ['Tap the star the moment it appears.', 'You get three tries, and the middle one counts.', 'Tap too early and that try counts as 999 ms.'],
    stamp: 'SLO 300 MS',
    title: 'Fastest reactions',
    off: (ms) => ms,
    near: (ms) => ms < 300,
    nearText: 'under 300 ms',
    fmt: (ms) => `${Math.round(ms)} ms`,
    axis: [100, 700],
    mark: 300,
    // the ruler counts hundreds of milliseconds, and prints them whole
    unit: 100,
    label: (k, last) => (last ? `${k * 100} ms` : String(k * 100)),
    band: [100, 300],
    bandText: '+50 under 300 ms',
    target: '',
    seed: 40,
  },
};

const swPx = (v) => `${Math.round(v * 10) / 10}px`;
// The corner, top right: the series the round belongs to. A quick round is one part, so
// it has no himmeli of its own.
const swCorner = (M) => `<div class="p-corner"><div class="p-paint">${Parts.esc(M.series)}</div></div>`;
// A time where it lies on the reveal's ruler, kept to the ruler's ends as the old
// timeline kept it to its axis.
const swVal = (M, ms) => Math.min(M.axis[1], Math.max(M.axis[0], ms)) / M.unit;

// ---------- While the phones answer ----------

// The rules card is the scene. Hold the Candle sets it higher (stopwatch.css) and stands
// the room's candles under it. Everything stays above the plan's 250 px foot.
function swAsk(M, mode, crew) {
  const html = Kit.rulesCard({
    cls: `sw sw-ask sw-is-${mode}`,
    title: M.name,
    corner: swCorner(M),
    lead: M.lead || '',
    rules: M.rules,
    stamp: M.stamp,
    points: ['1st +150', '2nd +100', '3rd +50', `${M.nearText[0].toUpperCase()}${M.nearText.slice(1)} +50`],
    prop: mode === 'star' ? 'straw-star' : '',
    propSize: Paper.num('--sw-prop', 340),
    seed: M.seed,
  });
  // the pieces the reveal takes over are cut in .sw-later, out of sight
  const more = `${mode === 'candle' ? swCandles(crew) : ''}<div class="sw-later"></div>`;
  return html.replace(/<\/div>\s*$/, `${more}\n  </div>`);
}

// The room's candles: a birch candle for each player, standing over that player's token
// in the foot, which spaces its tokens so (tv.js, renderWho): 66 px tokens, 46 px apart,
// closer when the row would be wider than the table. The wick and the flame are glued to
// the candle and come in with it. The flame lies out of sight until its player holds
// the candle on the phone.
function swCandles(crew) {
  const n = crew.length;
  const W = Paper.num('--tv-w', 1920);
  const T = Paper.num('--tv-token', 66);
  const gap = Math.max(6, Math.min(46, (W - 2 * Paper.num('--tv-edge-x', 64) - n * T) / Math.max(1, n - 1)));
  const wax = Paper.num('--sw-wax-w', 46);
  const tall = Paper.num('--sw-wax-h', 92);
  const flame = Paper.num('--sw-flame-w', 46);
  return `<div class="sw-candles">${crew.map((p, i) => {
    const R = Paper.RNG(5101 + i * 7);
    const x = W / 2 + (i - (n - 1) / 2) * (T + gap);
    return `<p-sheet class="sw-candle" data-pid="${Parts.esc(p.pid)}" paper="birch" cut="3" seed="${5300 + i * 7}" tilt="${R.sym(1.2).toFixed(2)}" style="left:${swPx(x - wax / 2)};height:${Math.round(tall + R.sym(12))}px">`
      + `<i class="sw-wick"></i><span class="sw-flame"><p-shape name="flame" size="${flame}" seed="${5200 + i * 7}"></p-shape></span></p-sheet>`;
  }).join('')}</div>`;
}

// ---------- The reveal ----------

// Where the reveal's fixed pieces lie: from the bottom up, the +50 band, the ruler on it,
// and the lowest row of tokens standing on the ruler.
function swFrame(M) {
  const ex = Paper.num('--tv-edge-x', 64);
  const B = Paper.num('--tv-h', 1080) - Paper.num('--tv-edge-y', 44);
  const T = Paper.num('--tv-token', 66);
  const bandH = Paper.num('--sw-band-h', 46);
  const top = B - bandH - 6 - Paper.num('--kit-ruler-h', 56);
  const from = M.axis[0] / M.unit;
  const to = M.axis[1] / M.unit;
  const r = Kit.ruler({ from, to, left: ex, right: Paper.num('--tv-w', 1920) - ex, top, most: Paper.num('--sw-step', 300), pad: Paper.num('--sw-ruler-pad', 56), seed: 615 + M.seed });
  // The kit prints the ruler's whole numbers: here they are seconds or hundreds of ms,
  // and the last one says which.
  const html = r.html.replace(/<span>(\d+)<\/span>/g, (m, k) => `<span>${M.label(Number(k), Number(k) === to)}</span>`);
  const bandL = r.x(swVal(M, M.band[0]));
  const bandR = r.x(swVal(M, M.band[1]));
  return {
    B, T, top, x: r.x, lo: r.left + T / 2, hi: r.left + r.width - T / 2,
    row0: top - 6 - T,
    ruler: html,
    band: `<p-sheet class="sw-band" paper="straw" seed="${616 + M.seed}" tilt="0" lift="1.4" style="opacity:0.001;left:${swPx(bandL)};top:${swPx(B - bandH)};width:${swPx(bandR - bandL)}">${Parts.esc(M.bandText)}</p-sheet>`,
    target: M.target ? (() => {
      const wide = Paper.textWidth(M.target, Paper.num('--tv-sticker', 40), Paper.token('--font-text'), 700) + 2 * Paper.num('--sw-target-pad', 14);
      return `<p-sticker class="sw-target" seed="${612 + M.seed}" style="opacity:0.001;left:${swPx(r.x(swVal(M, M.mark)) - wide / 2)};top:${swPx(top + 3)}">${Parts.esc(M.target)}</p-sticker>`;
    })() : '',
  };
}

// The jobs that cut the reveal's fixed pieces in the scene while the room answers, one a
// frame. Each lands in root.swKept, where the reveal finds it.
function swAheadJobs(root, M, crew, api) {
  const box = root.querySelector('.sw-later');
  const title = root.querySelector('.p-title');
  if (!box) return [];
  const kept = { tokens: new Map() };
  root.swKept = kept;
  const put = (html) => { box.insertAdjacentHTML('beforeend', html); return box.lastElementChild; };
  const jobs = [];
  let f = null;
  jobs.push(() => { f = swFrame(M); kept.frame = f; });
  // the letters of the reveal's title, traced while nothing waits for them
  if (title && title.pretrace) for (const ch of new Set(M.title.replace(/\s/g, ''))) jobs.push(() => title.pretrace(ch));
  jobs.push(() => { kept.ruler = put(f.ruler); });
  jobs.push(() => { kept.band = put(f.band); });
  if (M.target) jobs.push(() => { kept.target = put(f.target); });
  jobs.push(() => { kept.rosette = put(`<p-shape class="sw-rosette" name="rosette" size="${Paper.num('--sw-rosette', 76)}" seed="7300" style="opacity:0.001"></p-shape>`); });
  // a token for everyone asked, in a row on the ruler
  crew.forEach((p, i) => jobs.push(() => {
    const x = crew.length > 1 ? f.lo + (f.hi - f.lo) * i / (crew.length - 1) : (f.lo + f.hi) / 2;
    kept.tokens.set(p.pid, put(`<p-token class="kit-piled sw-tok" player="${api.esc(p.pid)}" on seed="${9100 + i * 13}" style="opacity:0.001;left:${swPx(x - f.T / 2)};top:${swPx(f.row0)}"></p-token>`));
  }));
  return jobs;
}

// The places and the piles, worked out before the reveal is cut. The places: up to three
// on large tags, four or five (ties) on ordinary ones. The piles: a time is its player's
// token on the ruler. Times that lie closer than a token is wide stand in one pile on
// their average. A pile stands three high at most (two pitches over its lowest token), and
// as columns side by side beyond that, and its tallest hat stays clear of the places.
function swLayout(M, d, f) {
  const T = f.T;
  const pitch = Paper.num('--kit-pitch', 88);
  const large = d.podium.length <= 3;
  const tagH = large ? Paper.num('--tv-tag-large-h', 100) : Paper.num('--tv-tag-h', 86);
  const gap = large ? Paper.num('--sw-places-gap', 20) : Paper.num('--sw-places-gap-many', 10);
  const placesBottom = Paper.num('--sw-places-top', 176) + d.podium.length * (tagH + gap) - gap;
  const w = T + Paper.num('--kit-token-gap', 4);
  const items = d.results.map((res) => ({ res, val: swVal(M, res.ms) })).sort((a, b) => a.val - b.val || a.res.ms - b.res.ms);
  const groups = [];
  for (const it of items) {
    const last = groups[groups.length - 1];
    if (last && f.x(it.val) - f.x(last[0].val) < w) last.push(it);
    else groups.push([it]);
  }
  for (const gr of groups) {
    const v = gr.reduce((sum, it) => sum + it.val, 0) / gr.length;
    for (const it of gr) it.v = v;
  }
  const hatUp = Math.ceil(56 * Paper.num('--kit-hat', 1) - T * 0.04);
  const space = f.row0 - hatUp - (placesBottom + 14);
  Kit.pile(items, { x: f.x, w, lo: f.lo, hi: f.hi, pitch, least: pitch, room: () => Math.min(2 * pitch, space) });
  // the lowest tokens come in first
  return { large, items: items.sort((a, b) => a.row - b.row || a.x - b.x) };
}

// The reveal: the round's verdict as its title, the ruler with everyone's time, the band
// that earned +50, the places and the head tonttu's note, all at once as always. The
// pieces cut ahead are taken over in place of <i data-sw="..."> (swTakeOver).
function swBoard(M, d, api, kept) {
  const { esc } = api;
  const f = (kept && kept.frame) || swFrame(M);
  const g = swLayout(M, d, f);
  const have = (el) => el && el.isConnected;
  const slot = (name, el, html) => (have(el) ? `<i data-sw="${name}"></i>` : html);
  const tokens = g.items.map((it) => {
    const pid = it.res.pid;
    it.at = { left: swPx(it.x - f.T / 2), top: swPx(f.row0 - it.lift), z: String(it.row + 1) };
    const off = it.res.pts ? '' : ' kit-off';
    if (kept && have(kept.tokens.get(pid))) return `<i data-sw="tok" data-pid="${esc(pid)}"></i>`;
    const i = Math.max(0, d.crew.findIndex((p) => p.pid === pid));
    return `<p-token class="kit-piled sw-tok${off}" player="${esc(pid)}" on seed="${9100 + i * 13}" style="left:${it.at.left};top:${it.at.top};z-index:${it.at.z}"></p-token>`;
  }).join('');
  const off = new Set(d.results.filter((r) => !r.pts).map((r) => r.pid));
  // A rosette for a winner, a painted rank for second and third: "=2nd" when two share it.
  let rosettes = 0;
  const mark = (res) => {
    if (res.place !== 1) return `<div class="sw-mark"><span class="sw-rank p-paint">${d.results.filter((o) => o.place === res.place).length > 1 ? '=' : ''}${api.ordinal(res.place)}</span></div>`;
    rosettes++;
    const fresh = `<p-shape class="sw-rosette" name="rosette" size="${Paper.num('--sw-rosette', 76)}" seed="${7300 + rosettes * 11}"></p-shape>`;
    return `<div class="sw-mark">${rosettes === 1 ? slot('rosette', kept && kept.rosette, fresh) : fresh}</div>`;
  };
  const tag = (res, k) => `<p-tag${g.large ? ' class="large"' : ''} player="${esc(res.pid)}"${res.place === 1 ? ' paper="straw"' : ''} seed="${8300 + k * 23}"><span class="name" data-fit="40">${esc(d.name(res.pid))}</span><b class="total">${esc(M.fmt(res.ms))}</b><p-sticker seed="${8600 + k * 7}">+${res.pts}</p-sticker></p-tag>`;
  const show = (html) => html.replace('opacity:0.001;', '');
  const html = `<div class="p-scene sw sw-board sw-is-${d.mode}" style="--candle-x:28%;--candle-y:42%">
    <p-word class="p-title" seed="${43 + M.seed}">${esc(M.title)}</p-word>
    ${swCorner(M)}
    ${slot('ruler', kept && kept.ruler, show(f.ruler))}
    ${slot('band', kept && kept.band, show(f.band))}
    ${M.target ? slot('target', kept && kept.target, show(f.target)) : ''}
    ${tokens}
    <div class="sw-places${g.large ? '' : ' sw-many'}">
      <div class="sw-marks">${d.podium.map(mark).join('')}</div>
      <p-cord dir="column" seed="${8150 + M.seed}">${d.podium.map(tag).join('')}</p-cord>
    </div>
    <p-sheet class="sw-note" paper="spruce" tilt="0.5" seed="${2212 + M.seed}">${esc(d.stats)}</p-sheet>
  </div>`;
  return { html, items: g.items, off };
}

// The pieces cut ahead take their places in the reveal: each is moved into its slot as it
// is, already cut. It leaves the old scene and arrives in the new one in the same task, so
// it keeps its canvases.
function swTakeOver(root, kept, board) {
  if (!kept) return;
  const at = new Map(board.items.map((it) => [it.res.pid, it.at]));
  for (const slot of root.querySelectorAll('i[data-sw]')) {
    const name = slot.dataset.sw;
    const el = name === 'tok' ? kept.tokens.get(slot.dataset.pid) : kept[name];
    if (!el) { slot.remove(); continue; }
    el.style.opacity = '';
    const to = name === 'tok' && at.get(slot.dataset.pid);
    if (to) {
      el.style.left = to.left;
      el.style.top = to.top;
      el.style.zIndex = to.z;
      el.classList.toggle('kit-off', board.off.has(slot.dataset.pid));
    }
    slot.replaceWith(el);
  }
}

// A name too wide for its tag even at 40 px goes on two lines at 34 px, as on the
// scoreboard (tv.js, twoLines: copied here, since a round can't call it).
function swTwoLines(root) {
  const range = document.createRange();
  for (const el of root.querySelectorAll('p-tag > .name[data-fit]')) {
    range.selectNodeContents(el);
    if (range.getBoundingClientRect().width <= el.getBoundingClientRect().width + 0.5) continue;
    el.classList.add('two');
    const chars = [...el.textContent.trim()];
    if (chars.length > 1 && !chars.some((ch) => /\s/.test(ch))) {
      const cut = Math.ceil(chars.length / 2);
      el.innerHTML = `<span class="half">${Parts.esc(chars.slice(0, cut).join(''))}</span><span class="half">${Parts.esc(chars.slice(cut).join(''))}</span>`;
    }
  }
}

// Nobody sent a time: the head tonttu's one line, beside the round's own piece.
function swNone(M, mode) {
  const prop = mode === 'candle'
    ? `<p-sheet class="sw-candle sw-none-candle" paper="birch" cut="4" seed="${5390 + M.seed}" tilt="-1.4"><i class="sw-wick"></i></p-sheet>`
    : `<p-shape class="sw-none-star" name="straw-star" size="${Paper.num('--sw-prop', 340)}" seed="${6400 + M.seed}"></p-shape>`;
  return `<div class="p-scene sw sw-none sw-is-${mode}" style="--candle-x:30%;--candle-y:42%">
    <p-word class="p-title" seed="${41 + M.seed}">${Parts.esc(M.name)}</p-word>
    ${swCorner(M)}
    <p-sheet class="sw-none-note" paper="spruce" tilt="0.7" seed="${2214 + M.seed}">No times came in. Call it a rehearsal.</p-sheet>
    ${prop}
  </div>`;
}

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
      const crew = api.players();
      if (!crew.length) return;
      // The candle burns on the TV while you hold it: just for show, it scores nothing.
      const lit = new Set();
      const root = api.show(swAsk(M, mode, crew));
      const candles = new Map();
      if (root) for (const c of root.querySelectorAll('.sw-candle[data-pid]')) candles.set(c.dataset.pid, c);
      const ahead = root ? Kit.ahead(root, swAheadJobs(root, M, crew, api)) : null;
      const got = await api.ask(crew, () => ({ kind: 'pad', mode, prompt: M.blurb }), {
        seconds: M.seconds,
        onLive: mode === 'candle' ? (p, v) => {
          if (v.down) lit.add(p.pid);
          else lit.delete(p.pid);
          const c = candles.get(p.pid);
          if (c && c.isConnected) c.classList.toggle('sw-lit', lit.has(p.pid));
        } : null,
      });
      const results = [...got].map(([pid, a]) => ({ pid, ms: a.ms, off: M.off(a.ms) })).sort((a, b) => a.off - b.off);
      if (!results.length) {
        api.show(swNone(M, mode));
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

      const byMs = [...results].sort((a, b) => a.ms - b.ms);
      const near = results.filter((r) => M.near(r.ms)).length;
      const name = (pid) => { const p = api.get(pid); return p ? p.name : ''; };
      const close = near ? `${near} of ${results.length} got ${M.nearText}, +50${near > 1 ? ' each' : ''}.` : `Nobody got ${M.nearText}.`;
      const stats = mode === 'star'
        ? `${results.length > 2 ? `Half of you caught it within ${M.fmt(byMs[Math.floor((byMs.length - 1) / 2)].ms)}, and the slowest took ${M.fmt(byMs[byMs.length - 1].ms)}. ` : ''}${close}`
        : `${results.length > 2 ? `${name(byMs[0].pid)} let go first and ${name(byMs[byMs.length - 1].pid)} held on longest. ` : ''}${close}`;
      const podium = results.filter((r) => r.place <= 3).slice(0, 5);
      // What was not cut ahead yet is cut now, in the scene that is still up.
      if (ahead) ahead.finish();
      const kept = root && root.isConnected ? root.swKept : null;
      const board = swBoard(M, { mode, results, podium, stats, crew, name }, api, kept);
      api.show(board.html, { after: (r) => { swTakeOver(r, kept, board); swTwoLines(r); } });
      api.sound('win');
      for (const r of results) {
        const p = api.get(r.pid);
        if (p) api.view(p, api.wait(r.pts ? `+${r.pts}` : M.fmt(r.ms), `${r.pts ? M.fmt(r.ms) : 'That'} puts you ${api.ordinal(r.place)} of ${results.length}.`, r.pts ? 'win' : 'loss'));
      }
      await api.sleep(9000);
    },
  };
}

ROUNDS.candle = stopwatch('candle');
ROUNDS.star = stopwatch('star');
