// Santa's Stopwatch: a quick timing challenge between rounds. This file is two
// rounds: Hold the Candle (id 'candle') and Catch the Falling Star (id 'star').
// The phone times everything itself, so the network makes no difference.
// The phone's pad is the view kind 'pad' (stopwatch-phone.js).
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

ROUNDS.candle = stopwatch('candle');
ROUNDS.star = stopwatch('star');
