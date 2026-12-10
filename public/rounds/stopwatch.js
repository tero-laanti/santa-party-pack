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
//     burns while its player holds the candle on the phone. Its wick is charred once they
//     let go. Catch the Falling Star has the straw star.
//   The reveal: everyone's time is their token on a paper ruler (Kit.ruler), which counts
//     over the room's times with the +50 in sight. The +50 is a straw band under the
//     ruler, and a token stands inside it only if it earned the +50. Times that lie closer
//     than a token is wide stand in one pile (Kit.pile), three high at most, so no two
//     tokens overlap. A place stands on top of its pile, and a rosette hangs over the
//     winner's. The places are name tags on twine, with a rosette for the winner and
//     painted ranks for second and third. The head tonttu's spruce note says how the
//     room did.
//   No times at all: the head tonttu's one line.
// Catch the Falling Star pays 150, 100 and 50 for the places (ties share) and +50 for
// anyone close, and everything is revealed at once. Hold the Candle is two rounds and up to
// five more the room votes for (STOPWATCH.candle.extra), each
// held, revealed and scored on its own: 75, 50 and 25 for the places and +25 for anyone
// close. While the candle is held nothing shows the time: no clock on the TV or the phones,
// and no ticks.
// While the room answers, the reveal's pieces that don't depend on the times are cut
// out of sight, one a frame (Kit.ahead): the letters of its title, the ruler's strip, the
// target, the rosettes and everyone's token. The reveal is a scene of its own and takes
// them over as they are, the ruler with its new numbers, so only its band, its tags and
// its note are cut when it comes.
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
      "Hold the candle on your phone and let go at exactly 7.00 seconds. There's no clock, so count in your head. Two rounds, and the room can vote for more.",
    ],
    on: true,
    seconds: 30,
    rounds: 2,
    extra: 5, // after the 2nd, the room votes on each one more, up to 5 more
    pay: [75, 50, 25],
    bonus: 25,
    lead: 'Two rounds, each scored on its own. Then the room votes on more.',
    // the rules card: one short sentence a tag, and the screen's one stamp on the first.
    // The points are stuck on the last, so it is the rule they are for.
    rules: ['Hold the candle on your phone.', "There's no clock, so count in your head.", 'Let go at exactly 7.00 seconds.'],
    stamp: 'NTP DOWN',
    stampInk: true,
    points: ['1st +75', '2nd +50', '3rd +25', 'Within 0.5 s +25'],
    title: 'Closest to 7.00 seconds',
    off: (ms) => Math.abs(ms - 7000),
    near: (ms) => Math.abs(ms - 7000) <= 500,
    nearText: 'within half a second',
    fmt: (ms) => `${(ms / 1000).toFixed(2)} s`,
    // a time beyond these ends lies at the end, as on the old timeline
    axis: [4000, 10000],
    mark: 7000,
    // The reveal's ruler counts over the room's times and keeps the band in sight: half
    // seconds while the times lie within 2.5 s of each other, whole seconds beyond that.
    keep: [6500, 7500],
    units: [500, 1000],
    fine: 2500,
    label: (ms, last) => `${ms / 1000}${last ? ' s' : ''}`,
    band: [6500, 7500],
    bandText: '+25 within 0.5 s',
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
    on: false, // off by default since 10 Dec: tick it in the round picker
    seconds: 40,
    rounds: 1,
    pay: [150, 100, 50],
    bonus: 50,
    lead: 'The star falls on your phone.',
    rules: ['Tap the star the moment it appears.', 'Tap too early and that try counts as 999 ms.', 'You get three tries, and the middle one counts.'],
    stamp: 'SLO 300 MS',
    stampInk: true,
    points: ['1st +150', '2nd +100', '3rd +50', 'Under 300 ms +50'],
    title: 'Fastest reactions',
    off: (ms) => ms,
    near: (ms) => ms < 300,
    nearText: 'under 300 ms',
    fmt: (ms) => `${Math.round(ms)} ms`,
    axis: [100, 700],
    mark: 300,
    // fifties while the times lie within 300 ms of each other, hundreds beyond that
    keep: [250, 350],
    units: [50, 100],
    fine: 300,
    label: (ms, last) => `${ms}${last ? ' ms' : ''}`,
    // under 300 ms: the band runs from the ruler's start
    band: [0, 300],
    bandText: '+50 under 300 ms',
    target: '',
    seed: 40,
  },
};

const swPx = (v) => `${Math.round(v * 10) / 10}px`;
// The corner, top right: the series the round belongs to. A quick round is one part, so
// it has no himmeli of its own.
// A round of several says which one it is.
const stRound = (M) => (M.at > M.rounds ? `Extra round ${M.at - M.rounds}` : `Round ${M.at} of ${M.rounds}`);
const stCorner = (M) => `<div class="p-corner"><div class="p-paint">${Parts.esc(M.rounds > 1 && M.at ? stRound(M) : M.series)}</div></div>`;
// A time where it lies on the reveal's ruler, kept to the axis's ends as the old timeline
// kept it.
const swVal = (M, ms) => Math.min(M.axis[1], Math.max(M.axis[0], ms));
// The head tonttu's note starts its last sentence, the one about the +50, on a line of its
// own (a \n in d.stats), and keeps what belongs together on one line: a number and its unit,
// "12 of 16", and "half a second, +50 each" with the words before "+50 each", so that is
// never alone on the last line.
const swKeep = (text) => text.replace(/(\d) (s|ms)\b/g, '$1\u00a0$2').replace(/(\d) of (\d)/g, '$1\u00a0of\u00a0$2').replace(/half a second/g, 'half\u00a0a\u00a0second').replace(/, \+(\d+) each/g, ',\u00a0+$1\u00a0each');

// ---------- While the phones answer ----------

// The rules card is the scene. Hold the Candle sets it higher (stopwatch.css) and stands
// the room's candles under it. Everything stays above the plan's 250 px foot.
function swAsk(M, mode, crew) {
  const html = Kit.rulesCard({
    cls: `sw sw-ask sw-is-${mode}`,
    title: M.name,
    corner: stCorner(M),
    lead: M.lead || '',
    rules: M.rules,
    stamp: M.stamp,
    stampInk: true,
    points: M.points,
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
    return `<p-sheet class="sw-candle" data-pid="${Parts.esc(p.pid)}" paper="birch" cut="3" seed="${5300 + i * 7}" tilt="${R.sym(1.2).toFixed(2)}" style="left:${swPx(x - wax / 2)};height:${Math.round(tall + R.sym(3))}px">`
      + `<i class="sw-wick"></i><span class="sw-flame"><p-shape name="flame" size="${flame}" seed="${5200 + i * 7}"></p-shape></span></p-sheet>`;
  }).join('')}</div>`;
}

// ---------- The reveal ----------

// Where the reveal's ruler counts from and to, and in what units: over the room's times,
// with M.keep in sight, so the band and its edges show. Whole units, four at least, and
// never beyond the axis. With no times, M.keep alone.
function swFit(M, times) {
  const [a0, a1] = M.axis;
  const vals = times.map((ms) => swVal(M, ms));
  const lo = Math.min(M.keep[0], ...vals);
  const hi = Math.max(M.keep[1], ...vals);
  const unit = hi - lo <= M.fine ? M.units[0] : M.units[1];
  let from = Math.max(a0 / unit, Math.floor((lo - unit / 4) / unit));
  let to = Math.min(a1 / unit, Math.ceil((hi + unit / 4) / unit));
  while (to - from < 4) {
    if (from > a0 / unit) from--;
    if (to - from < 4 && to < a1 / unit) to++;
  }
  return { from, to, unit };
}

// Where the reveal's pieces lie: from the bottom up, the +50 band, the ruler on it, and
// the lowest row of tokens standing on the ruler. The ruler takes the whole width, however
// it counts, so the strip cut ahead fits any fit: only its numbers change (ticks).
function swFrame(M, fit) {
  const ex = Paper.num('--tv-edge-x', 64);
  const B = Paper.num('--tv-h', 1080) - Paper.num('--tv-edge-y', 44);
  const T = Paper.num('--tv-token', 66);
  const bandH = Paper.num('--sw-band-h', 46);
  const top = B - bandH - 6 - Paper.num('--kit-ruler-h', 56);
  const { from, to, unit } = fit;
  const r = Kit.ruler({ from, to, left: ex, right: Paper.num('--tv-w', 1920) - ex, top, most: Paper.num('--sw-step', 480), pad: Paper.num('--sw-ruler-pad', 56), seed: 615 + M.seed });
  // The kit prints the ruler's whole numbers, units here: each says its time, and the
  // last one says in what.
  const html = r.html.replace(/<span>(\d+)<\/span>/g, (m, k) => `<span>${M.label(Number(k) * unit, Number(k) === to)}</span>`);
  const x = (ms) => r.x(ms / unit);
  const end = r.left + r.width;
  // The band runs to the ruler's end when its own end lies beyond the ruler's numbers.
  const bandL = M.band[0] < from * unit ? r.left : x(M.band[0]);
  const bandR = M.band[1] > to * unit ? end : x(M.band[1]);
  const label = Paper.num('--tv-label', 34);
  const font = Paper.token('--font-text');
  // "+50 under 300 ms" says "+50" when the band is too short for the rest
  const bandText = Paper.textWidth(M.bandText, label, font, 700) + 24 <= bandR - bandL ? M.bandText : M.bandText.split(' ')[0];
  const wide = M.target ? Paper.textWidth(M.target, Paper.num('--tv-sticker', 40), font, 700) + 2 * Paper.num('--sw-target-pad', 14) : 0;
  return {
    B, T, top, x, left: r.left, width: r.width, bandL, bandR,
    lo: r.left + T / 2, hi: end - T / 2,
    row0: top - 6 - T,
    ruler: html,
    ticks: html.slice(html.indexOf('>') + 1, html.lastIndexOf('</p-sheet>')),
    band: `<p-sheet class="sw-band" paper="straw" seed="${616 + M.seed}" tilt="0" lift="1.4" style="left:${swPx(bandL)};top:${swPx(B - bandH)};width:${swPx(bandR - bandL)}">${Parts.esc(bandText)}</p-sheet>`,
    targetLeft: M.target ? swPx(x(M.mark) - wide / 2) : '',
    target: M.target ? `<p-sticker class="sw-target" seed="${612 + M.seed}" style="opacity:0.001;left:${swPx(x(M.mark) - wide / 2)};top:${swPx(top + 3)}">${Parts.esc(M.target)}</p-sticker>` : '',
  };
}

// The rosettes: the winner's on the places, and the one that hangs over the winner's pile.
const swRosette = (cls, size, seed, style = '') => `<p-shape class="${cls}" name="rosette" size="${size}" seed="${seed}"${style ? ` style="${style}"` : ''}></p-shape>`;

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
  jobs.push(() => { f = swFrame(M, swFit(M, [])); kept.frame = f; });
  // the letters of the reveal's title, traced while nothing waits for them
  if (title && title.pretrace) for (const ch of new Set(M.title.replace(/\s/g, ''))) jobs.push(() => title.pretrace(ch));
  jobs.push(() => { kept.ruler = put(f.ruler); });
  if (M.target) jobs.push(() => { kept.target = put(f.target); });
  jobs.push(() => { kept.rosette = put(swRosette('sw-rosette', Paper.num('--sw-rosette', 76), 7300, 'opacity:0.001')); });
  jobs.push(() => { kept.pin = put(swRosette('sw-pin', Paper.num('--sw-pin', 52), 7350, 'opacity:0.001')); });
  // a token for everyone asked, in a row on the ruler
  crew.forEach((p, i) => jobs.push(() => {
    const x = crew.length > 1 ? f.lo + (f.hi - f.lo) * i / (crew.length - 1) : (f.lo + f.hi) / 2;
    kept.tokens.set(p.pid, put(`<p-token class="kit-piled sw-tok" player="${api.esc(p.pid)}" on seed="${9100 + i * 13}" style="opacity:0.001;left:${swPx(x - f.T / 2)};top:${swPx(f.row0)}"></p-token>`));
  }));
  return jobs;
}

// The places and the piles, worked out before the reveal is cut. The places: up to three
// on large tags, four or five (ties) on ordinary ones. The piles: a time is its player's
// token on the ruler. The ruler has three stretches, short of the band, the band and
// beyond it, and a token stays in its own, so the band and the tokens always agree. In a
// stretch, times that lie closer than a token is wide stand in one pile on their average.
// A pile stands three high at most (two pitches over its lowest token), and as columns
// side by side beyond that. A place stands on top of its pile, the best highest, and the
// winner's pile keeps room over it for the rosette. Its tallest hat stays clear of the
// places.
function swLayout(M, d, f) {
  const T = f.T;
  const pitch = Paper.num('--kit-pitch', 88);
  const large = d.podium.length <= 3;
  const tagH = large ? Paper.num('--tv-tag-large-h', 100) : Paper.num('--tv-tag-h', 86);
  const gap = large ? Paper.num('--sw-places-gap', 20) : Paper.num('--sw-places-gap-many', 10);
  const placesBottom = Paper.num('--sw-places-top', 176) + d.podium.length * (tagH + gap) - gap;
  const w = T + Paper.num('--kit-token-gap', 4);
  const hatUp = Math.ceil(56 * Paper.num('--kit-hat', 1) - T * 0.04);
  const space = f.row0 - hatUp - (placesBottom + 14);
  const pinSize = Paper.num('--sw-pin', 52);
  const stretches = [
    [f.lo, f.bandL - w / 2],
    [Math.max(f.lo, f.bandL + w / 2), Math.min(f.hi, f.bandR - w / 2)],
    [f.bandR + w / 2, f.hi],
  ];
  const all = d.results.map((res) => ({ res, ms: swVal(M, res.ms) }));
  const high = (it) => (it.res.place <= 3 ? 4 - it.res.place : 0);
  const pinned = new Set();
  stretches.forEach(([a, b], k) => {
    const items = all.filter((it) => (M.near(it.res.ms) ? 1 : it.ms < M.mark ? 0 : 2) === k).sort((p, q) => p.ms - q.ms);
    if (!items.length) return;
    const lo = Math.min(a, (a + b) / 2);
    const hi = Math.max(b, (a + b) / 2);
    const groups = [];
    for (const it of items) {
      const last = groups[groups.length - 1];
      if (last && f.x(it.ms) - f.x(last[0].ms) < w) last.push(it);
      else groups.push([it]);
    }
    for (const gr of groups) {
      const v = Math.min(hi, Math.max(lo, f.x(gr.reduce((sum, it) => sum + it.ms, 0) / gr.length)));
      gr.sort((p, q) => high(p) - high(q));
      for (const it of gr) it.v = v;
      if (gr.some((it) => it.res.place === 1)) pinned.add(v);
    }
    // a pile stands its pieces in the order it gets them, the last on top
    Kit.pile(groups.flat(), { x: (v) => v, w, lo, hi, pitch, least: pitch, room: (v) => Math.min(2 * pitch, space - (pinned.has(v) ? pinSize + 6 : 0)) });
  });
  // The rosette hangs over the winner's token, which is on top of its column.
  const pins = all.filter((it) => it.res.place === 1 && !all.some((o) => o !== it && o.x === it.x && o.row > it.row))
    .map((it) => ({ left: swPx(it.x - pinSize / 2), top: swPx(f.row0 - it.lift - hatUp - pinSize + 16) }));
  // the lowest tokens come in first
  return { large, pins, items: all.sort((p, q) => p.row - q.row || p.x - q.x) };
}

// The reveal: the round's verdict as its title, the ruler with everyone's time, the band
// that earned +50, the places and the head tonttu's note, all at once as always. The
// pieces cut ahead are taken over in place of <i data-sw="..."> (swTakeOver).
function swBoard(M, d, api, kept) {
  const { esc } = api;
  const f = swFrame(M, swFit(M, d.results.map((r) => r.ms)));
  const g = swLayout(M, d, f);
  const have = (el) => el && el.isConnected;
  const slot = (name, el, html) => (have(el) ? `<i data-sw="${name}"></i>` : html);
  // The strip cut ahead takes the new numbers, if it lies where this ruler does.
  const was = kept && kept.frame;
  const sameStrip = was && Math.abs(was.left - f.left) < 0.5 && Math.abs(was.width - f.width) < 0.5;
  const show = (html) => html.replace('opacity:0.001;', '');
  const tokens = g.items.map((it) => {
    const pid = it.res.pid;
    it.at = { left: swPx(it.x - f.T / 2), top: swPx(f.row0 - it.lift), z: String(it.row + 1) };
    const off = it.res.pts ? '' : ' kit-off';
    if (kept && have(kept.tokens.get(pid))) return `<i data-sw="tok" data-pid="${esc(pid)}"></i>`;
    const i = Math.max(0, d.crew.findIndex((p) => p.pid === pid));
    return `<p-token class="kit-piled sw-tok${off}" player="${esc(pid)}" on seed="${9100 + i * 13}" style="left:${it.at.left};top:${it.at.top};z-index:${it.at.z}"></p-token>`;
  }).join('');
  const pins = g.pins.map((at, k) => {
    const style = `left:${at.left};top:${at.top}`;
    return k === 0 && kept && have(kept.pin) ? `<i data-sw="pin" data-left="${at.left}" data-top="${at.top}"></i>` : swRosette('sw-pin', Paper.num('--sw-pin', 52), 7350 + k * 11, style);
  }).join('');
  const off = new Set(d.results.filter((r) => !r.pts).map((r) => r.pid));
  // A rosette for a winner, a painted rank for second and third: "=2nd" when two share it.
  let rosettes = 0;
  const mark = (res) => {
    if (res.place !== 1) return `<div class="sw-mark"><span class="sw-rank p-paint">${d.results.filter((o) => o.place === res.place).length > 1 ? '=' : ''}${api.ordinal(res.place)}</span></div>`;
    rosettes++;
    const fresh = swRosette('sw-rosette', Paper.num('--sw-rosette', 76), 7300 + rosettes * 11);
    return `<div class="sw-mark">${rosettes === 1 ? slot('rosette', kept && kept.rosette, fresh) : fresh}</div>`;
  };
  const tag = (res, k) => `<p-tag${g.large ? ' class="large"' : ''} player="${esc(res.pid)}"${res.place === 1 ? ' paper="straw"' : ''} seed="${8300 + k * 23}"><span class="name" data-fit="40">${esc(d.name(res.pid))}</span><b class="total">${esc(M.fmt(res.ms))}</b><p-sticker seed="${8600 + k * 7}">+${res.pts}</p-sticker></p-tag>`;
  const html = `<div class="p-scene sw sw-board sw-is-${d.mode}" style="--candle-x:28%;--candle-y:42%">
    <p-word class="p-title" seed="${43 + M.seed}">${esc(M.title)}</p-word>
    ${stCorner(M)}
    ${sameStrip ? slot('ruler', kept.ruler, show(f.ruler)) : show(f.ruler)}
    ${f.band}
    ${M.target ? slot('target', kept && kept.target, show(f.target)) : ''}
    ${tokens}
    ${pins}
    <div class="sw-places${g.large ? '' : ' sw-many'}">
      <div class="sw-marks">${d.podium.map(mark).join('')}</div>
      <p-cord dir="column" seed="${8150 + M.seed}">${d.podium.map(tag).join('')}</p-cord>
    </div>
    <p-sheet class="sw-note" paper="spruce" tilt="0.5" seed="${2212 + M.seed}">${esc(swKeep(d.stats)).replace(/\n/g, '<br>')}</p-sheet>
  </div>`;
  return { html, items: g.items, off, f };
}

// The pieces cut ahead take their places in the reveal: each is moved into its slot as it
// is, already cut. It leaves the old scene and arrives in the new one in the same task, so
// it keeps its canvases. The ruler's strip takes this ruler's numbers, which are not part
// of its paper.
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
    if (name === 'ruler') {
      for (const tick of el.querySelectorAll(':scope > .kit-tick')) tick.remove();
      el.insertAdjacentHTML('beforeend', board.f.ticks);
    }
    if (name === 'target') el.style.left = board.f.targetLeft;
    if (name === 'pin') { el.style.left = slot.dataset.left; el.style.top = slot.dataset.top; }
    slot.replaceWith(el);
  }
}

// A name too wide for its tag even at 40 px goes on two lines at 34 px, as on the
// scoreboard (Parts.twoLines).
const swTwoLines = (root) => Parts.twoLines(root, 'p-tag > .name[data-fit]');

// Nobody sent a time: the head tonttu's one line, beside the round's own piece.
function swNone(M, mode) {
  const prop = mode === 'candle'
    ? `<p-sheet class="sw-candle sw-none-candle" paper="birch" cut="4" seed="${5390 + M.seed}" tilt="-1.4"><i class="sw-wick"></i></p-sheet>`
    : `<p-shape class="sw-none-star" name="straw-star" size="${Paper.num('--sw-prop', 340)}" seed="${6400 + M.seed}"></p-shape>`;
  return `<div class="p-scene sw sw-none sw-is-${mode}" style="--candle-x:30%;--candle-y:42%">
    <p-word class="p-title" seed="${41 + M.seed}">${Parts.esc(M.name)}</p-word>
    ${stCorner(M)}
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
    mins: M.rounds > 1 ? 2 : 1,
    on: M.on,
    kind: 'quick',
    async run(api) {
      // Everyone's closest time over the rounds, for Hold the Candle's award.
      const closest = new Map();
      const most = M.rounds + (M.extra || 0);
      for (let at = 1; at <= most; at++) {
        const results = await swRound({ ...M, at }, mode, api, at === most);
        if (!results) break;
        for (const r of results) if (!closest.has(r.pid) || r.off < closest.get(r.pid)) closest.set(r.pid, r.off);
        // After the planned rounds, each more one is the room's to ask for.
        if (at >= M.rounds && at < most && !(await api.extra({ title: 'One more candle?', line: `${at} rounds held so far. Up to ${most - at} more.` }))) break;
      }
      if (mode !== 'candle' || !closest.size) return;
      const top = Math.min(...closest.values());
      for (const [pid, off] of closest) if (off === top) api.award?.('Steadiest hand', pid, `Off by ${M.fmt(off)}`);
    },
  };
}

// One round: the room holds or taps, then the reveal. Returns everyone's time, or false
// when there was nobody, or no times at all.
async function swRound(M, mode, api, last) {
  const crew = api.players();
  if (!crew.length) return false;
  // The candle burns on the TV while you hold it: just for show, it scores nothing.
  const lit = new Set();
  const root = api.show(swAsk(M, mode, crew));
  const candles = new Map();
  if (root) for (const c of root.querySelectorAll('.sw-candle[data-pid]')) candles.set(c.dataset.pid, c);
  const ahead = root ? Kit.ahead(root, swAheadJobs(root, M, crew, api)) : null;
  const got = await api.ask(crew, () => ({ kind: 'pad', mode, prompt: M.rounds > 1 ? `${stRound(M)}: ${M.blurb.toLowerCase()}` : M.blurb }), { // voice-ok: the round, then what to do
    seconds: M.seconds,
    // No clock while the candle is held: it would count the seconds for you.
    clockless: mode === 'candle',
    onLive: mode === 'candle' ? (p, v) => {
      if (v.down) lit.add(p.pid);
      else lit.delete(p.pid);
      // lit while held, and its wick charred once let go
      const c = candles.get(p.pid);
      if (c && c.isConnected) { c.classList.toggle('sw-lit', lit.has(p.pid)); c.classList.toggle('sw-out', !lit.has(p.pid)); }
    } : null,
  });
  const results = [...got].map(([pid, a]) => ({ pid, ms: a.ms, off: M.off(a.ms) })).sort((a, b) => a.off - b.off);
  if (!results.length) {
    api.show(swNone(M, mode));
    await api.sleep(3000);
    return false;
  }
  // M.pay for the places on the podium (ties share), M.bonus for anyone close.
  for (const r of results) {
    r.place = 1 + results.filter((o) => o.off < r.off).length;
    r.pts = ([0, ...M.pay][r.place] || 0) + (M.near(r.ms) ? M.bonus : 0);
    api.score(r.pid, r.pts);
    if (mode === 'star' && r.place === 1) api.award?.('Fastest star catch', r.pid, M.fmt(r.ms));
  }

  const byMs = [...results].sort((a, b) => a.ms - b.ms);
  const near = results.filter((r) => M.near(r.ms)).length;
  const name = (pid) => { const p = api.get(pid); return p ? p.name : ''; };
  const close = near ? `${near} of ${results.length} got ${M.nearText}, +${M.bonus}${near > 1 ? ' each' : ''}.` : `Nobody got ${M.nearText}.`;
  const stats = mode === 'star'
    ? `${results.length > 2 ? `Half of you caught it within ${M.fmt(byMs[Math.floor((byMs.length - 1) / 2)].ms)}, and the slowest took ${M.fmt(byMs[byMs.length - 1].ms)}.\n` : ''}${close}`
    : `${results.length > 2 ? `${name(byMs[0].pid)} let go first and ${name(byMs[byMs.length - 1].pid)} held on longest.\n` : ''}${close}`;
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
  await api.sleep(last ? 9000 : 7000);
  return results;
}

ROUNDS.candle = stopwatch('candle');
ROUNDS.star = stopwatch('star');
