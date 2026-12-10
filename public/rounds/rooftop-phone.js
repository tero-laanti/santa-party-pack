// Rooftop Run: the round's own paper shapes, and the phone view.
//
// The shapes Rooftop Run needs that paper/shapes.js lacks are added to it here, for both
// pages (index.html loads this file too). Red is for losses here, straw for points and
// winners:
//   rt-sleigh      a long, low sleigh, cut from birch, with snow runners
//   rt-box, rt-box-b   two presents of the pile: birch with straw ribbons, because they are points
//   rt-roof        cut to any box (<p-shape name="rt-roof" w h>): a roof with its snow and its chimney
//   rt-streak      cut to any box: a sliver of snow, the wind of the ride
// The rest come from the library: reindeer-run, parachute, rosette, snowflake, and the six
// symbols that say what a roof's question compares (calendar, tally, ruler, reindeer-run,
// weight, thermometer: when, how many, how long, how fast, how heavy, how cold or how far
// north). The view says a symbol by its old name (deer); rtShape gives the shape's name.
//
// The phone view (kind 'pair'): the question on its strip with its symbol, the two
// options as two birch halves, and for a rider with presents a key to jump off with a
// paper parachute. One tap sends, as before. (The view is inside a function, so no names
// clash with phone.js.)
'use strict';

const rtShape = (name) => ({ deer: 'reindeer-run', chute: 'parachute', sleigh: 'rt-sleigh', box: 'rt-box', 'box-b': 'rt-box-b', roof: 'rt-roof' }[name] || name);

if (typeof Shapes !== 'undefined') {
  // A roof cut to a box W by H px: the face from its top edge (26 px down) to the bottom,
  // its snow along the top edge and a chimney. Straight cuts, so no tracing: the corners are
  // given, and the scissors bite along them.
  const roof = (W, H) => {
    const t = 26;
    const s = Math.min(42, W * 0.12);
    const c = Math.round(W * 0.74);
    const snow = [[s - 9, t + 3], [s + 3, t - 8]];
    for (let x = s + 3; x < W - s - 3; x += 70) snow.push([x + 35, t - 10 + (x % 3)]);
    snow.push([W - s - 3, t - 8], [W - s + 9, t + 3]);
    let down = true;
    for (let x = W - s + 9; x > s - 9; x -= 24) { snow.push([x, down ? t + 10 : t + 4]); down = !down; }
    return [
      ['birch', [[[c, 3], [c + 30, 2], [c + 31, t + 6], [c - 1, t + 6]]], { lift: 1.4, tone: 0.1 }],
      ['snow', [[[c - 4, 0], [c + 34, -1], [c + 34, 7], [c - 4, 8]]], { lift: 0.8 }],
      ['birch', [[[0, H], [s, t], [W - s, t], [W, H]]], { lift: 1.8, tone: 0.1 }],
      ['snow', [snow], { lift: 0.9 }],
    ];
  };
  Shapes.add({
    'rt-sleigh': { w: 300, h: 66, parts: [
      ['snow', 'M292 58L44 58C26 58 14 52 14 44C14 38 22 36 26 41M110 48L110 58M250 47L250 58', { s: 3.5, cap: 'round', lift: 1.1 }],
      ['birch', 'M66 18L262 16L266 4L296 3L294 46L78 48C50 48 30 40 20 26C14 17 15 8 23 6C30 4 35 10 31 15C42 20 54 19 66 18Z', { lift: 2.2 }],
      ['snow', 'M78 40L292 39L292 44L80 45Z', { lift: 0.8 }],
    ] },
    'rt-box': { w: 100, h: 64, parts: [
      ['birch', 'M4 14L96 12L97 62L3 63Z'],
      ['straw', 'M44 13L56 13L57 62L43 63Z', { lift: 0.9 }],
      ['straw', 'M50 14L33 2L28 12ZM50 14L67 2L72 12Z', { lift: 1.2 }],
    ] },
    'rt-box-b': { w: 100, h: 80, parts: [
      ['birch', 'M6 15L94 14L95 78L5 79Z'],
      ['straw', 'M5 41L95 40L95 51L5 52Z', { lift: 0.9 }],
      ['straw', 'M50 15L36 2L31 13ZM50 15L64 2L69 13Z', { lift: 1.2 }],
    ] },
    'rt-roof': { cut: roof },
    // a streak of wind, cut to any box: thick at the left, where it leaves the reindeer
    'rt-streak': { cut: (W, H) => [['snow', [[[0, 0], [W * 0.3, H * 0.12], [W, H * 0.46], [W, H * 0.58], [W * 0.3, H * 0.92], [0, H]]], { lift: 0.8 }]] },
  });
}

(() => {
  const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
  const SYMBOLS = ['calendar', 'tally', 'ruler', 'deer', 'weight', 'thermometer'];

  VIEWS.pair = (view) => {
    const rider = view.role === 'rider';
    const sack = Math.max(0, Number(view.sack) || 0);
    const per = Math.max(1, Number(view.per) || 1);
    const riders = Number(view.riders) || 0;
    const more = Number(view.more) || 0;
    const badge = clockBadge(view);
    const status = el('p', { class: 'ph-error', role: 'status' });
    const keys = [];
    let retry = null;

    // Where we are, as the TV's corner says it, and the clock.
    const where = view.eve ? `Christmas Eve, roof ${view.roof} of ${view.roofs || 5}` : `Ride ${view.ride} of ${view.rides || 3}, roof ${view.roof} of ${view.roofs || 5}`;
    const meta = el('div', { class: 'ph-meta' }, paint('span', '', where), badge);

    // The tap is on its way at once. The key tapped turns straw, and if the answer gets lost
    // the keys can be tapped again.
    const lock = (on, which) => keys.forEach((b) => {
      setOff(b, on, false);
      const want = b === which ? 'straw' : null;
      if ((b.face.getAttribute('paper') || null) !== want) { if (want) b.face.setAttribute('paper', want); else b.face.removeAttribute('paper'); }
    });
    const send = (value, b, said) => {
      lock(true, b);
      status.textContent = 'Sending…';
      status.classList.add('calm');
      answer(view.id, value, said);
      clearTimeout(retry);
      retry = setTimeout(() => {
        if (shownId !== view.id) return;
        lock(false, null);
        status.textContent = "That didn't reach the TV. Tap again.";
        status.classList.remove('calm');
      }, 4000);
    };

    const items = Array.isArray(view.items) ? view.items.slice(0, 2) : [];
    const picks = items.map((item, i) => {
      const label = String((item && item.label) || '');
      const b = key(label, { seed: 360 + i, tilt: i ? 0.6 : -0.7, cls: 'rtp-pick', onclick: () => send({ pick: i }, b, { label: 'Your answer', text: label }) });
      keys.push(b);
      return b;
    });

    let jump = null;
    if (rider && sack > 0) {
      jump = key([
        el('p-shape', { name: 'parachute', class: 'rtp-chute', seed: '371', 'aria-hidden': 'true' }),
        el('span', { class: 'rtp-jumpwords' }, el('span', { class: 'ph-lab', text: 'Jump off' }), el('span', { class: 'rtp-keep', text: `and bank ${plural(sack, 'present')}` })),
      ], { seed: 370, tilt: -0.5, cls: 'rtp-jump', aria: `Jump off and bank ${plural(sack, 'present')}`, onclick: () => send({ jump: true }, jump, { label: 'You jumped', text: `${plural(sack, 'present')} banked` }) });
      keys.push(jump);
    }

    // What you have, beside the sleigh or the snowflake: a rider's sack, or the snowbank.
    const said = rider
      ? `${plural(sack, 'present')} in your sack. ${riders === 1
        ? `Alone on the sleigh, a right guess is worth a third of the pile, ${plural(more, 'present')}.`
        : `A right guess is worth at least ${plural(more, 'present')}.`}`
      : `A right guess from the snowbank wins ${plural(per, 'present')}.`;
    const mine = el('div', { class: 'rtp-mine' },
      el('p-shape', { name: rider ? 'rt-sleigh' : 'snowflake', class: `rtp-icon ${rider ? 'sleigh' : 'flake'}`, seed: rider ? '372' : '373', 'aria-hidden': 'true' }),
      paint('p', 'ph-text', said));

    const sym = SYMBOLS.includes(view.sym) ? view.sym : 'tally';
    const prompt = String(view.prompt || '');
    paperScreen(el('div', { class: 'ph-screen rtp' },
      meta,
      view.news ? paint('p', 'ph-text rtp-news', String(view.news)) : null,
      mine,
      el('p-sheet', { class: `ph-question rtp-q${prompt.length > 30 ? ' long' : ''}`, torn: true, tilt: '-0.5', seed: '361' },
        el('p-shape', { name: rtShape(sym), class: `rtp-sym ${sym}`, seed: '374', 'aria-hidden': 'true' }), el('span', { text: prompt })),
      el('div', { class: 'rtp-halves', role: 'group', 'aria-label': 'Your answer' }, ...picks),
      jump,
      status));
    countdown(view, tickBadge(badge), null);
  };
})();
