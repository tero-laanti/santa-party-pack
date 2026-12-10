// Reindeer Derby: the round's own paper shapes, and the two phone views.
//
// 1. The shapes the round adds to the library (Shapes.add), for both pages, cut with
//    <p-shape name="dy-...">. The library's carrot, note, spruce, reel and laptop carry
//    spruce, straw or night where plan 2.2 keeps those papers for other things, so the round
//    cuts its own:
//      dy-deer     a reindeer running to the right, birch, with a kraft-brown nose (no red)
//      dy-carrot   cut from straw, with its leaves in dark straw (no spruce)
//      dy-dot      a straw dot: a right pick
//      dy-torn     a torn-off corner of birch: a wrong pick
//      dy-laptop   birch, its screen a hole the table shows through (no night paper)
//      dy-note     the library's musical note in birch, not straw
//      dy-tree     a birch spruce on a kraft-brown trunk
//      dy-reel     a birch film reel with a kraft-brown strip of film
//    The seven categories are dy-laptop, dy-note, dy-tree, dy-reel, and the library's
//    keyboard, snowflake and reindeer. The TV loads this file too (derby.js loads it when
//    index.html doesn't).
// 2. The phone views, each a paper screen built from the frame's helpers (phone.js):
//    'carrots': each tap on a rider puts one carrot on them, five in all. The carrots move
//      from the row at the top onto the rider's tag. Every change goes to the TV at once, so
//      the tote board moves as people tap. The straw strip locks the bets; out of time, the
//      carrots already down are sent anyway.
//    'quiz': a rider's question with three birch tags. One tap sends it, with the time it
//      took from the question appearing (faster answers break ties).
// Every class of its own starts with dy-. The look is derby.css.
'use strict';

(() => {
  if (typeof Shapes === 'undefined') return;
  const circle = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
  const oval = (x, y, rx, ry) => `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`;
  // A path of straight cuts (M, L and Z only), turned to face the other way in a box w wide.
  const flip = (d, w) => d.replace(/(-?\d*\.?\d+) (-?\d*\.?\d+)/g, (m, x, y) => `${+(w - Number(x)).toFixed(1)} ${y}`);
  // The library's running reindeer faces left: the derby runs to the right.
  const RUN = 'M42 44L90 38L103 43L110 34L112 45L106 54L102 60L118 78L113 83L94 66L86 64L98 86L92 89L76 66L58 66L40 86L34 82L48 62L42 60L20 80L15 75L34 54L30 46L24 44L13 40L10 34L18 27L26 23L35 28Z';
  const ANTLERS = 'M25 23L21 10L14 3M21 10L27 2M30 24L35 10L43 4M35 10L31 1';
  Shapes.add({
    'dy-deer': { w: 124, h: 92, parts: [
      ['birch', flip(RUN, 124)],
      ['birch', flip(ANTLERS, 124), { s: 4, cap: 'round' }],
      ['@twine-dark', circle(112.5, 36, 3.8), { lift: 0.9 }],
      ['ink', circle(102, 31.5, 1.7), { lift: 0.4 }],
    ] },
    'dy-carrot': { w: 70, h: 110, parts: [
      ['@straw-dark', 'M35 34L22 6L32 16L35 2L39 16L49 6L37 34Z'],
      ['straw', 'M14 36C14 26 56 26 56 36L39 103C37 108 33 108 31 103Z', { lift: 1.8 }],
      ['@straw-dark', 'M22 50L33 52M27 67L37 69M31 84L37 85', { s: 2.6, cap: 'round', lift: 0.4 }],
    ] },
    'dy-dot': { w: 40, h: 40, parts: [['straw', circle(20, 20, 16)]] },
    'dy-torn': { w: 44, h: 44, parts: [['birch', 'M3 3L41 4L38 9L39 13L33 16L32 22L26 24L24 30L18 31L16 37L10 38L8 42L4 41Z']] },
    'dy-laptop': { w: 104, h: 80, parts: [
      ['birch', 'M17 6L87 5L88 58L16 59ZM24 13L80 12L81 51L23 52Z', { eo: true }],
      ['birch', 'M6 60L98 59L102 73L2 74Z', { lift: 1.6 }],
    ] },
    'dy-note': { w: 96, h: 100, parts: [
      ['birch', `M34 18L84 8L84 22L40 31L40 80L34 80ZM78 14L84 14L84 70L78 70Z${oval(27, 80, 13, 10)}${oval(71, 70, 13, 10)}`],
    ] },
    'dy-tree': { w: 100, h: 104, parts: [
      ['@twine-dark', 'M43 88L57 88L58 102L42 102Z'],
      ['birch', 'M50 3L68 33L60 32L79 61L69 60L92 92L8 92L31 60L21 61L40 32L32 33Z'],
    ] },
    'dy-reel': { w: 110, h: 104, parts: [
      ['@twine-dark', 'M70 80L104 86L102 100L60 94Z'],
      ['birch', `${circle(50, 50, 44)}${circle(50, 50, 6)}${circle(50, 24, 10)}${circle(74.7, 42, 10)}${circle(65.3, 71, 10)}${circle(34.7, 71, 10)}${circle(25.3, 42, 10)}`, { eo: true, lift: 2 }],
    ] },
  });
})();

// The TV has VIEWS too, and never shows these.
if (typeof VIEWS !== 'undefined') {
  // A category's picture and its name, painted on the table.
  const dyCategory = (view, cls) => {
    const line = el('p', { class: `ph-text dy-cat ${cls || ''}`.trim() });
    if (view.shape) line.append(el('p-shape', { class: 'dy-cat-icon', name: String(view.shape), seed: '77', 'aria-hidden': 'true' }));
    line.append(paint('span', '', String(view.cat || '')));
    return line;
  };

  VIEWS.carrots = (view) => {
    const max = view.max || 5;
    const riders = Array.isArray(view.riders) ? view.riders : [];
    const n = riders.length;
    const sum = (list) => list.reduce((a, b) => a + b, 0);
    const valid = (list) => Array.isArray(list) && list.length === n
      && list.every((c) => Number.isInteger(c) && c >= 0) && sum(list) <= max;
    const saved = drafts.get(view.id);
    const bets = valid(saved) ? saved.slice() : new Array(n).fill(0);
    let locked = false;
    let retry = null;
    // The riders' hats, cut as each answered in the lobby, as the TV has them. (The frame's
    // knowPlayers leaves out the answers, so every hat would be a plain one.)
    if (paper) {
      const me = Paper.players.get('me');
      Paper.setPlayers([...(me ? [me] : []), ...riders.filter((r) => r.pid).map((r) => ({ pid: r.pid, name: r.name, color: r.color, letters: r.initial, answers: r.answers ?? null }))]);
    }
    const badge = clockBadge(view);
    const status = statusLine(366);
    const say = (text, calm) => status.say(text, calm);
    // The carrots still in hand, in a row, and how many that is.
    const hand = Array.from({ length: max }, (_, k) => el('p-shape', { class: 'dy-hand', name: 'dy-carrot', seed: String(500 + k), tilt: String(-12 + k * 6) }));
    const left = el('span', { class: 'dy-left p-paint' });
    const reset = key('Reset', { seed: 362, tilt: 0.8, onclick: () => {
      if (locked || !sum(bets)) return;
      bets.fill(0);
      changed();
    } });
    const lock = mainKey('Lock bets', { seed: 368, onclick: () => submit(false) });
    // A tag for each rider: their hat, their name and their reindeer, and the carrots on them.
    const picks = riders.map((r, i) => {
      const mine = Array.from({ length: max }, (_, k) => el('p-shape', { class: 'dy-on-tag', name: 'dy-carrot', seed: String(520 + i * 10 + k), tilt: String(((k * 7) % 5) * 4 - 8) }));
      const b = key([
        r.pid ? el('p-hat', { class: 'dy-pick-hat', player: r.pid }) : null,
        el('span', { class: 'dy-who' },
          el('span', { class: 'dy-name', 'data-fit': '16', text: r.name }),
          el('span', { class: 'dy-steed' }, el('span', { text: `on ${r.deer}` }), el('span', { class: 'dy-mine', 'aria-hidden': 'true' }, ...mine))),
      ].filter(Boolean), { cls: 'option dy-pick', seed: 390 + i, tilt: [-0.6, 0.5, -0.3, 0.7, -0.5][i % 5], onclick: () => add(i) });
      b.mine = mine;
      return b;
    });
    const shown = { hand: max, mine: bets.slice() };
    const paintIt = (drop) => {
      const used = sum(bets);
      left.textContent = `${max - used} left`;
      hand.forEach((c, k) => {
        const on = k < max - used;
        c.classList.toggle('dy-gone', !on);
      });
      picks.forEach((b, i) => {
        b.mine.forEach((c, k) => c.classList.toggle('dy-gone', k >= bets[i]));
        b.setAttribute('aria-label', `${riders[i].name} on ${riders[i].deer}${bets[i] ? `, ${bets[i]} ${bets[i] === 1 ? 'carrot' : 'carrots'}` : ''}`);
        // the carrot put down last drops onto the tag
        if (drop && bets[i] > shown.mine[i] && paper && moving()) Motion.drop(b.mine[bets[i] - 1], 0, { steps: 3, height: 5, turn: 4 });
        setOff(b, locked, false);
      });
      shown.mine = bets.slice();
      setOff(reset, locked || !used);
      setOff(lock, locked, false);
      if (!locked) setLabel(lock, used ? `Lock ${used} ${used === 1 ? 'carrot' : 'carrots'}` : 'No bet this heat');
    };
    const changed = () => {
      drafts.set(view.id, bets.slice());
      live(view.id, { bets: bets.slice() });
      say('');
      paintIt(true);
    };
    const add = (i) => {
      if (locked) return;
      if (sum(bets) >= max) { say(`All ${max} carrots are down. Reset to move them.`, 'hint'); return; }
      bets[i]++;
      buzz(15);
      changed();
    };
    // quiet: time is up. Carrots already down are sent; with none down there is nothing to send.
    const submit = (quiet) => {
      if (locked || (quiet && !sum(bets))) return;
      locked = true;
      paintIt(false);
      setLabel(lock, 'Sending…');
      live(view.id, { bets: bets.slice() });
      answer(view.id, { bets: bets.slice() });
      lastSent = { label: 'Your bet', text: riders.map((r, i) => (bets[i] ? `${bets[i]} on ${r.deer}` : '')).filter(Boolean).join(', ') || 'No bet' };
      clearTimeout(retry);
      retry = setTimeout(() => {
        if (shownId !== view.id || !lock.isConnected) return;
        locked = false;
        paintIt(false);
        setLabel(lock, 'Lock again');
      }, 4000);
    };
    // The TV sent the view again (a reconnect): it may have missed a tap, so tell it again.
    onUpdate = () => { if (!locked) live(view.id, { bets: bets.slice() }); };
    const list = el('div', { class: 'ph-options dy-picks' }, ...picks);
    const rolled = view.jackpot ? `${view.jackpot} ${view.jackpot === 1 ? 'carrot' : 'carrots'} rolled over into this pot.` : '';
    paperScreen(el('div', { class: 'ph-screen dy-bet' },
      el('div', { class: 'ph-meta' }, paint('span', '', `Heat ${view.heat} of ${view.heats}`), badge),
      el('p-sheet', { class: 'ph-question long', torn: true, tilt: '-0.5', seed: '361' }, String(view.prompt || '')),
      dyCategory(view),
      rolled ? paint('p', 'ph-text ph-soft dy-rolled', rolled) : null,
      el('div', { class: 'dy-hand-row' }, el('span', { class: 'dy-hand-box', 'aria-hidden': 'true' }, ...hand), left, reset),
      list,
      status,
      el('div', { class: 'ph-grow' }),
      lock), { after: (root) => fitOptions(root, list, { options: riders.map((r) => `${r.name} on ${r.deer}`) }), dock: true });
    paintIt(false);
    if (sum(bets)) live(view.id, { bets: bets.slice() }); // back after a reload: the TV hears the bets again
    countdown(view, tickBadge(badge), () => submit(true));
  };

  VIEWS.quiz = (view) => {
    const shown = performance.now();
    const badge = clockBadge(view);
    const status = statusLine(386);
    let retry = null;
    const options = Array.isArray(view.options) ? view.options : [];
    const lockAll = (on, which) => buttons.forEach((b, i) => {
      setOff(b, on, false);
      const want = i === which ? 'straw' : 'birch';
      if ((b.face.getAttribute('paper') || 'birch') !== want) b.face.setAttribute('paper', want);
    });
    const buttons = options.map((text, index) => key([el('span', { class: 'label', text: String(text) })], {
      cls: 'option', seed: 390 + index, tilt: [-0.6, 0.5, -0.3][index % 3],
      onclick: (e) => {
        const ms = Math.max(0, Math.round(touchTime(e) - shown));
        // Show at once that the answer is on its way, and let it be tapped again if it gets lost.
        lockAll(true, index);
        status.say('Sending…', true);
        answer(view.id, { pick: index, ms });
        lastSent = { label: 'Your answer', text: String(text) };
        clearTimeout(retry);
        retry = setTimeout(() => {
          if (shownId !== view.id) return;
          lockAll(false, -1);
          status.say("That didn't reach the TV. Tap again.");
          outbox = null;
          if (ws) ws.close();
        }, 3000);
      },
    }));
    const list = el('div', { class: 'ph-options' }, ...buttons);
    const prompt = String(view.prompt || '');
    paperScreen(el('div', { class: 'ph-screen ph-choose dy-quiz' },
      el('div', { class: 'ph-meta' }, paint('span', '', `${view.deer}, leg ${view.leg} of ${view.legs}`), badge),
      el('p-sheet', { class: `ph-question${prompt.length > 70 ? ' longer' : prompt.length > 44 ? ' long' : ''}`, torn: true, tilt: '-0.5', seed: '381' }, prompt),
      list,
      status), { after: (root) => fitOptions(root, list, view), dock: true });
    countdown(view, tickBadge(badge), null);
  };
}
