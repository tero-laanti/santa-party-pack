/* The round kit: the parts of a round that more than one round needs, so no round cuts
   its own. They come from Santa's Census, the pattern: rounds/census.js uses every one.
   README.md, "Round kit", says what each is for and how to call it.

   The TV loads round-kit.js and round-kit.css after the other paper files. The phone
   loads round-kit.js only. Nothing here runs by itself, and nothing here plays a sound:
   a round calls Kit.something, and its sounds stay where they are.
   The --kit- tokens (round-kit.css) are read once, from :root, as every token is. A
   round that wants another value passes it as an option. */
'use strict';

const Kit = (() => {
  const px = (v) => `${Math.round(v * 10) / 10}px`;

  // A timeline: later(ms, fn) runs fn after ms, and flush() drops what hasn't run yet, so
  // a reveal the host skips can't play into the next question or cover its view on a phone.
  function beats() {
    const timers = new Set();
    return {
      later(ms, fn) {
        const t = setTimeout(() => { timers.delete(t); fn(); }, ms);
        timers.add(t);
      },
      flush() { for (const t of timers) clearTimeout(t); timers.clear(); },
    };
  }

  // Work done one job a frame once the scene root has arrived, such as cutting the pieces
  // of a reveal while the room answers. A job that adds a piece pays for its cut in that
  // frame. finish() does what is left at once: the reveal has come, and nothing moves yet.
  // It stops by itself when the scene leaves the table.
  //   o.quiet: a job only runs in a frame where nothing on the table moves (Sweater's rule:
  //   a cut never lands in a frame of a drop). The candle's flicker doesn't count.
  // add(job) queues one more job, also after the first ones are done or finish() was called.
  const moving = () => typeof document.getAnimations === 'function' && document.getAnimations().some((a) => {
    if (a.playState !== 'running' || !a.effect || !a.effect.getTiming) return false;
    return a.effect.getTiming().iterations !== Infinity;   // the candle's flicker never stops
  });
  function ahead(root, jobs = [], o = {}) {
    const list = [...jobs];
    let i = 0;
    let over = false;
    let going = false;
    let arrived = false;
    const soon = () => { going = true; requestAnimationFrame(() => setTimeout(next, 0)); };   // early in a frame, with the most time to spare
    function next() {
      going = false;
      if (over || !root.isConnected) { over = true; return; }
      if (i >= list.length) return;
      if (!o.quiet || !moving()) list[i++]();
      soon();
    }
    Promise.resolve(root.arrived).then((r) => { arrived = !!r; if (r && !going && !over) soon(); });
    return {
      add(job) { list.push(job); if (arrived && !going && !over) soon(); },
      // what is queued runs now; a job added after it runs one a frame again
      finish() {
        while (!over && i < list.length && root.isConnected) list[i++]();
      },
    };
  }

  // A slip whose words wrap is as wide as its longest line, not as wide as the room it was
  // given. Only a slip of two lines or more changes, and only if its lines stay as they were.
  // (Sweater's slogans; for any p-sheet or p-tag of words that wrap.)
  function hug(sheet) {
    if (!sheet || !sheet.isConnected) return;
    const was = sheet.style.width;
    sheet.style.width = '';
    const lines = new Map();
    const range = document.createRange();
    const walk = document.createTreeWalker(sheet, NodeFilter.SHOW_TEXT);
    for (let t = walk.nextNode(); t; t = walk.nextNode()) {
      if (!t.nodeValue.trim()) continue;
      range.selectNodeContents(t);
      for (const r of range.getClientRects()) {
        if (!r.width) continue;
        const k = Math.round(r.top / 8);
        const l = lines.get(k) || [Infinity, -Infinity];
        lines.set(k, [Math.min(l[0], r.left), Math.max(l[1], r.right)]);
      }
    }
    if (lines.size > 1) {
      // the TV may be scaled to its window: the lines are measured on the screen, the slip in px
      const scale = sheet.getBoundingClientRect().width / sheet.offsetWidth || 1;
      const widest = Math.max(...[...lines.values()].map(([a, b]) => b - a)) / scale;
      const cs = getComputedStyle(sheet);
      const w = Math.ceil(widest + parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight)) + 2;
      if (w < sheet.offsetWidth - 2) {
        const h = sheet.offsetHeight;
        sheet.style.width = `${w}px`;
        if (sheet.offsetHeight > h) sheet.style.width = '';
      }
    }
    if (sheet.style.width !== was && sheet._built) Parts.request(sheet);
  }

  // A piece that was cut out of sight (style opacity 0.001: a hidden piece is not cut) comes
  // in after lead steps. It drops, or sticks when move is 'stick', and is seen from its first
  // pose. o goes to Motion.drop. Returns the move's promise.
  function bring(el, lead = 0, move = 'drop', o) {
    if (!el || !el.isConnected) return Promise.resolve();
    el.style.opacity = '';
    return move === 'stick' ? Motion.stick(el, lead) : Motion.drop(el, lead, o);
  }

  // The corner top right for a round of several parts, such as questions: a himmeli with a
  // straw unit for each part, done as far as done, beside one painted line. A round opts in
  // by putting it in its scenes; without it, the frame's corner is the night's himmeli.
  function corner(units, done, line) {
    return `<div class="p-corner"><p-himmeli units="${units}" done="${done}" seed="1" style="width:${Math.min(460, units * 46)}px"></p-himmeli><div class="p-paint">${Parts.esc(line)}</div></div>`;
  }

  // A short quote in a line, such as "quick question", stays on one line: its spaces become
  // spaces that don't break. Escape after this, not before.
  function keep(text) {
    return String(text).replace(/"[^"\n]{1,24}"/g, (quote) => quote.replace(/ /g, ' '));
  }

  // A line on its strip takes o.lines lines at most (2). A longer one is set smaller, 2 px at
  // a time, down to o.least px (40). The size goes on the strip. text is the element in it
  // that holds the words, or a selector for it. o.leading is the strip's line-height (1.2).
  function fitStrip(strip, text, o = {}) {
    const words = typeof text === 'string' ? strip && strip.querySelector(text) : text;
    if (!strip || !words) return;
    const most = o.lines || 2;
    const least = o.least || 40;
    const leading = o.leading || 1.2;
    let size = parseFloat(getComputedStyle(strip).fontSize);
    const lines = () => Math.round(words.offsetHeight / (size * leading));
    while (lines() > most && size > least) {
      size -= 2;
      strip.style.fontSize = `${size}px`;
    }
  }

  // Pieces piled on a ruler, such as the room's guesses. Each item { v } wants the x of its
  // number, o.x(v). A pile stands as one column on its number, its pieces o.pitch apart, or
  // closer, down to o.least, when the room over the ruler is short: o.room(v) px from the
  // lowest piece to the highest. So a pile keeps to its number as long as it can. One that
  // still doesn't fit stands as columns side by side, the fuller ones first, and piles that
  // would then touch are pushed apart as little as they can be: columns o.w apart, the
  // outermost column centres at o.lo and o.hi. Each item gets x, row and lift, how far it
  // stands over the lowest row. Returns the piles, low numbers first:
  // { v, list, cols, rows, pitch, mid, top }, top being the lift of the highest piece.
  // o.pitch and o.least default to --kit-pitch and --kit-pitch-least.
  function pile(items, o) {
    const pitch = o.pitch ?? Paper.num('--kit-pitch', 88);
    const least = o.least ?? Paper.num('--kit-pitch-least', 50);
    const byV = new Map();
    for (const it of items) { if (!byV.has(it.v)) byV.set(it.v, []); byV.get(it.v).push(it); }
    const piles = [...byV.keys()].sort((a, b) => a - b).map((v) => {
      const list = byV.get(v);
      const room = Math.max(0, o.room(v));
      const cols = Math.ceil(list.length / (1 + Math.floor(room / least)));
      const rows = Math.ceil(list.length / cols);
      return { v, list, cols, rows, pitch: rows > 1 ? Math.min(pitch, room / (rows - 1)) : pitch, want: o.x(v) };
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

  // Where a piece w px wide, such as the head tonttu's note, can lie over the piles: of the
  // left edges from o.hi - w down to o.lo, o.step px apart (12), the one where it can lie
  // lowest, and of those the one furthest right. o.floor(a, b) says how low its lower edge
  // can go over a..b, or null when it can't lie there at all (a sticker is there, or the piles
  // under it would have to stand as more columns). Returns { left, bottom }, or null.
  function spot(w, o) {
    const step = o.step || 12;
    let at = null;
    for (let a = o.hi - w; a >= o.lo - 0.5; a -= step) {
      const bottom = o.floor(a, a + w);
      if (bottom === null || bottom === undefined) continue;
      if (!at || bottom > at.bottom + 0.5) at = { left: a, bottom };
    }
    return at;
  }

  // A ruler: a birch strip with a mark for every whole number from o.from (0) to o.to, and the
  // numbers printed under the marks, every one, every other or every fifth, as the room allows.
  // It takes the room from o.left to o.right, one number gets o.most px at most
  // (--kit-step-max), and it stands in the middle of the room it doesn't need. o.top is its
  // upper edge, its height --kit-ruler-h. It is cut out of sight, for Kit.bring, unless
  // o.hidden is false. Returns { html, x, left, width, step }: x(v) is where number v lies.
  function ruler(o) {
    const from = o.from || 0;
    const count = Math.max(1, o.to - from);
    const pad = o.pad ?? Paper.num('--kit-ruler-pad', 40);
    const span = o.right - o.left;
    const step = Math.min(o.most ?? Paper.num('--kit-step-max', 150), (span - 2 * pad) / count);
    const width = count * step + 2 * pad;
    const left = o.left + Math.max(0, (span - width) / 2);
    const x = (v) => left + pad + (v - from) * step;
    const every = step >= 46 ? 1 : step >= 23 ? 2 : 5;
    const ticks = Array.from({ length: count + 1 }, (_, k) => `<span class="kit-tick" style="left:${px(pad + k * step)}">${k % every ? '' : `<span>${from + k}</span>`}</span>`).join('');
    const hide = o.hidden === false ? '' : 'opacity:0.001;';
    const html = `<p-sheet class="kit-ruler" seed="${o.seed ?? 611}" tilt="0.12" lift="1.6" style="${hide}left:${px(left)};top:${px(o.top)};width:${px(width)}">${ticks}</p-sheet>`;
    return { html, x, left, width, step };
  }

  // Who is in the room, for a round of a live view (api.channel), whose foot the frame leaves
  // empty: a token on a cord for each player, where the frame's own row lies while phones
  // answer, and as it looks there. crew: the players. o = { cls, seed (900), on: the pids
  // whose hat is on }. Markup to put in the scene; Kit.footTop() is where the foot begins,
  // for words that go above the row (the frame's count lies at footTop - 8).
  const footTop = () => {
    const f = document.getElementById('foot');
    return Paper.num('--tv-h', 1080) - ((f && f.offsetHeight) || Paper.num('--tv-foot', 250));
  };
  function whoRow(crew, o = {}) {
    const esc = Parts.esc;
    const n = crew.length;
    const T = Paper.num('--tv-token', 66);
    const gap = Math.max(6, Math.min(46, (1752 - n * T) / Math.max(1, n - 1))); // 40 px kept for the hat lying beside the last token
    const on = o.on || new Set();
    const tokens = crew.map((p, i) => `<p-token player="${esc(p.pid)}" seed="${9100 + i * 13}"${on.has(p.pid) ? ' on' : ''}${p.online === false ? ' away' : ''}></p-token>`).join('');
    return `<p-cord class="kit-who${o.cls ? ` ${o.cls}` : ''}" seed="${o.seed || 900}" style="top:${footTop() + Paper.num('--tv-foot-row', 124)}px;--f-gap:${gap.toFixed(1)}px">${tokens}</p-cord>`;
  }

  // The rules card (plan 3.2), a whole scene: the round's name, its corner, one painted lead
  // line, then the rules on birch tags threaded on one twine, a straw numeral beside each.
  // The one stamp of the screen goes on the first tag, the points are straw stickers stuck
  // on the last, and a shape stands on the right.
  //   o = { title, corner, lead, rules: [sentence, ...], stamp, points: [sticker, ...],
  //         prop: a shape's name, propSize (360), cls: the round's own scene classes,
  //         seed: added to every piece's seed (0), so two rounds' cards are cut apart,
  //         stampInk: the stamp is printed in ink (not a loss or a failure, p-stamp ink),
  //         propHtml: markup of the round's own in place of prop (a team of shapes, a demo),
  //         more: markup put last in the scene, such as pieces that come later }
  // A rule is one short sentence: its tag stays one line. Returns the scene's markup.
  function rulesCard(o) {
    const esc = Parts.esc;
    const s = o.seed || 0;
    const rules = o.rules || [];
    const nums = rules.map((_, k) => `<div><p-word paper="straw" seed="${81 + s + k}">${k + 1}</p-word></div>`).join('');
    const tags = rules.map((rule, k) => `<p-tag class="kit-rule" seed="${8201 + s + k}"><span>${esc(rule)}</span>${k === 0 && o.stamp ? `<p-stamp${o.stampInk ? ' ink' : ''} tilt="-4" seed="${88 + s}">${esc(o.stamp)}</p-stamp>` : ''}</p-tag>`).join('');
    const points = (o.points || []).map((text, k) => `<p-sticker seed="${8601 + s + k}">${esc(text)}</p-sticker>`).join('');
    return `<div class="p-scene kit-rules${o.cls ? ` ${o.cls}` : ''}" style="--candle-x:30%;--candle-y:40%">
    <p-word class="p-title" seed="${41 + s}">${esc(o.title)}</p-word>
    ${o.corner || ''}
    ${o.lead ? `<div class="kit-lead p-paint">${esc(o.lead)}</div>` : ''}
    <div class="kit-steps">
      <div class="kit-nums">${nums}</div>
      <div class="kit-col">
        <p-cord dir="column" seed="${8100 + s}">${tags}</p-cord>
        ${points ? `<div class="kit-points">${points}</div>` : ''}
      </div>
    </div>
    ${o.propHtml || (o.prop ? `<p-shape class="kit-prop" name="${esc(o.prop)}" size="${o.propSize || 360}"></p-shape>` : '')}
    ${o.more || ''}
  </div>`;
  }

  return { beats, ahead, hug, bring, corner, keep, fitStrip, pile, spot, ruler, rulesCard, whoRow, footTop };
})();
