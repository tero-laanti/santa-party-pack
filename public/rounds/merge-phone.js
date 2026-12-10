// Merry Merge Conflict: the paper cut-outs of the round, and the phone view.
//
// 1. The presents, added to the shapes (Shapes.add) for both pages: index.html loads this
//    file too. Cut with <p-shape name="mg-cube-2">.
//      mg-cube, mg-tall, mg-flat   a present, birch, in three cuts, tied with twine. Each
//                         also comes with a small print in kraft brown on its body: -1 dots,
//                         -2 stripes, -3 stars (mg-tall-3)
//      mg-mystery         a birch box with a big ink ?
//    The sack, the Krampus box, the straw star, the gem and the bell are the library's.
//    half="left" or half="right" cuts one half of a shape torn down the middle, the twine
//    torn with it, so two halves laid in one place come apart with Motion.tear.
//    MergeCut.look(item) says which shape a present of the round is.
// 2. VIEWS.grab, the phone view: the same presents as on the TV, in the same order and
//    cut, each with the number it has on the TV. Tap one to grab it, tap another to
//    switch. The last grab before the bell counts. The TV confirms each grab, and until it
//    does the phone sends it again every 1.5 s. Keys too many for the screen scroll, and
//    the line under them says how many are below.
'use strict';

const MergeCut = (() => {
  if (typeof Shapes === 'undefined') return null;
  const circle = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
  const starPath = (x, y, r1, r2, n) => { let d = ''; for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / n, r = i % 2 ? r2 : r1; d += `${i ? 'L' : 'M'}${(x + Math.cos(a) * r).toFixed(1)} ${(y + Math.sin(a) * r).toFixed(1)}`; } return `${d}Z`; };

  // A present: its body, then the lid, lying a little higher. Ribbons run where tie says,
  // and the bow sits on the lid at bow.
  const box = (w, h, top, lidH) => ({
    w, h,
    body: `M8 ${top + lidH - 3}L${w - 8} ${top + lidH - 4}L${w - 7} ${h - 2}L7 ${h - 1}Z`,
    lid: `M3 ${top}L${w - 3} ${top - 1}L${w - 2} ${top + lidH}L2 ${top + lidH + 1}Z`,
  });
  const CUBE = box(100, 100, 22, 16);
  const TALL = box(80, 110, 18, 16);
  const FLAT = box(120, 80, 27, 15);
  // A small print in kraft brown on the body of a present, cut to the body's outline.
  function printPart(b, kind) {
    let d = '';
    if (kind === 1) { for (let y = 14; y < b.h; y += 13) for (let x = 10 + (y % 26 ? 6 : 0); x < b.w; x += 13) d += circle(x, y, 2.6); }
    else if (kind === 2) { for (let x = -b.h; x < b.w + 10; x += 15) d += `M${x} ${b.h + 2}L${x + 4} ${b.h + 2}L${x + 4 + b.h} 0L${x + b.h} 0Z`; }
    else if (kind === 3) { for (let y = 20; y < b.h; y += 22) for (let x = 14 + (y % 44 ? 11 : 0); x < b.w; x += 22) d += starPath(x, y, 5.5, 2.4, 5); }
    return ['@twine', d, { lift: 0.35, clip: b.body }];
  }
  const present = (b, ties, bow, print) => ({
    w: b.w, h: b.h, ties, bow,
    parts: [['birch', b.body], ...(print ? [printPart(b, print)] : []), ['birch', b.lid, { lift: 1.5 }]],
  });
  const FORMS = { cube: [CUBE, [[[50, 21], [50, 99]]], [50, 21]], tall: [TALL, [[[40, 17], [40, 109]], [[8, 72], [72, 71]]], [40, 17]], flat: [FLAT, [[[60, 26], [60, 79]], [[8, 60], [112, 59]]], [60, 26]] };
  for (const [form, [b, ties, bow]] of Object.entries(FORMS)) {
    for (let print = 0; print < 4; print++) Shapes.add(`mg-${form}${print ? `-${print}` : ''}`, present(b, ties, bow, print));
  }
  Shapes.add('mg-mystery', { w: 100, h: 100, parts: [
    ['birch', CUBE.body], ['birch', CUBE.lid, { lift: 1.5 }],
    ['ink', 'M37 55C36 43 64 42 63 55C63 64 51 66 50 76', { s: 8, cap: 'round', lift: 0.5 }],
    ['ink', circle(50, 88, 4.8), { lift: 0.5 }],
  ] });

  // The cut of a present by its number c (0 to 11): its form and its print. No two of the
  // twelve are alike. form names the cut for sizes: cube, tall, flat, mystery,
  // sack or krampus. name is the shape.
  const ORDER = ['cube', 'tall', 'flat'];
  const look = (it) => {
    if (it.k !== 'gift') return { form: it.k, name: it.k === 'mystery' ? 'mg-mystery' : it.k };
    const c = Number(it.c) || 0;
    const form = ORDER[c % 3];
    const print = c % 4;
    return { form, name: `mg-${form}${print ? `-${print}` : ''}` };
  };
  return { look };
})();

// The TV has VIEWS too, and never shows this one.
if (typeof VIEWS !== 'undefined') {
  VIEWS.grab = (view) => {
    const id = view.id;
    const items = Array.isArray(view.items) ? view.items : [];
    let phase = view.phase || 'open';
    let pick = Number.isInteger(view.pick) ? view.pick : -1;
    let pending = false; // a grab sent that the TV has not confirmed yet
    let retry = null;
    let tries = 0;

    const fmt = (n) => String(Math.abs(Math.round(Number(n) || 0))).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    const label = (it) => (it.k === 'gift' ? fmt(it.v) : it.k === 'mystery' ? '? box' : it.k === 'sack' ? 'Quorum' : 'Krampus');
    const named = (it) => (it.k === 'gift' ? `the ${fmt(it.v)}` : it.k === 'mystery' ? 'the ? box'
      : it.k === 'sack' ? 'the quorum sack' : 'a Krampus box');
    // The present with its number, as the TV has it.
    const numbered = (i) => `number ${i + 1}, ${named(items[i])}`;

    // Sends the grab, and again every 1.5 s until the TV confirms it.
    const push = () => {
      clearTimeout(retry);
      live(id, { pick });
      retry = setTimeout(() => {
        if (shownId === id && pending && phase === 'open' && tries++ < 8) push();
      }, 1500);
    };
    const grab = (i) => {
      if (phase !== 'open') return;
      pick = i;
      pending = true;
      tries = 0;
      buzz(20);
      push();
      paintState();
    };

    // The clock, and the bell when it has rung.
    const badge = clockBadge(view);
    const bell = el('p-shape', { class: 'mg-bell', name: 'bell', seed: '52', tilt: '-6', 'aria-label': 'The bell rang' });
    const meta = el('div', { class: 'ph-meta' }, paint('span', '', view.prompt || 'Grab a present'), badge || bell);
    const status = el('p', { class: 'ph-text p-paint mg-status', 'aria-live': 'polite' });

    // A key for each present: its number in the corner, the present cut out on it, and its
    // price under it.
    const keys = items.map((it, i) => {
      const lk = MergeCut ? MergeCut.look(it) : { name: 'gift' };
      const cut = el('p-shape', { name: lk.name, seed: String(300 + i * 7), tilt: String([-1.5, 1.2, -0.6, 1.6][i % 4]) });
      const b = key([el('span', { class: 'mg-pno', 'aria-hidden': 'true', text: String(i + 1) }), cut, el('span', { class: 'ph-lab mg-plab', text: label(it) })],
        { kind: '', seed: 340 + i, cls: 'mg-key', onclick: () => grab(i), aria: `Grab ${numbered(i)}` });
      b.cut = cut;
      return b;
    });
    const cols = items.length <= 4 ? 2 : 3;
    const grid = el('div', { class: 'mg-grid', role: 'group', 'aria-label': 'Presents', style: `--cols:${cols};--rows:${Math.ceil(items.length / cols)}` }, ...keys);
    // When the keys don't all fit, the grid scrolls, its lower edge fades, and a line under
    // it says how many are below (phone.js).
    const more = typeof moreBelow === 'function' ? moreBelow(grid) : null;
    // Measured without the fade's own room under the keys, which would make it overflow.
    const fitScroll = () => {
      if (!grid.isConnected) return;
      grid.classList.remove('scroll');
      grid.classList.toggle('scroll', grid.scrollHeight > grid.clientHeight + 4);
      if (more) more.show();
    };

    function paintState() {
      const open = phase === 'open';
      keys.forEach((b, i) => {
        setOff(b, !open, i !== pick);
        const want = i === pick ? 'straw' : null;
        if (b.face.getAttribute('paper') !== want) { if (want) b.face.setAttribute('paper', want); else b.face.removeAttribute('paper'); }
      });
      const it = items[pick];
      if (open) {
        status.textContent = pending ? 'Grabbing…'
          : it ? `You grabbed ${numbered(pick)}. You can switch until the bell.`
            : 'Tap to grab. You can switch until the bell.';
      } else status.textContent = phase === 'closed' ? 'The bell rang. Look at the TV.' : 'Look at the TV.';
      if (!open && badge && badge.isConnected) badge.replaceWith(bell);
    }

    // The presents take the room the rest leaves: each as big as its key allows.
    function fitCuts() {
      if (!grid.isConnected || !keys.length) return;
      const k0 = keys[0].face;
      const kw = k0.clientWidth;
      const kh = k0.clientHeight;
      const lab = keys[0].querySelector('.mg-plab');
      const room = kh - (lab ? lab.offsetHeight : 20) - 14;
      for (const b of keys) {
        const sh = Shapes.get(b.cut.getAttribute('name'));
        if (!sh) continue;
        const w = Math.max(16, Math.floor(Math.min(kw * 0.74, room * sh.w / sh.h)));
        const want = `${w}px`;
        if (b.cut.style.width !== want) { b.cut.style.width = want; if (b.cut._built) Parts.request(b.cut); }
      }
    }

    const grabScreen = () => {
      const root = el('div', { class: 'ph-screen mg-grab' },
        meta,
        view.peek ? el('p-sheet', { class: 'mg-peek', paper: 'spruce', tilt: '-0.8', seed: '61' }, String(view.peek)) : null,
        view.rule ? paint('p', 'ph-text mg-rule', String(view.rule)) : null,
        grid,
        more,
        status);
      paintState();
      paperScreen(root, { after: () => { fitCuts(); requestAnimationFrame(fitScroll); } });
      if (window.ResizeObserver) new ResizeObserver(() => { fitCuts(); fitScroll(); }).observe(grid);
    };

    // The result: your own sheet, straw for points, a torn lingonberry slip for a conflict
    // or a loss, and a plain one otherwise.
    const resultScreen = () => {
      const h = String(view.head || '');
      const tone = h.startsWith('+') ? 'win' : h.startsWith('−') || h === 'Merge conflict' || view.fail ? 'loss' : 'plain';
      const sheet = el('p-sheet', { class: 'ph-result mg-result', tone, seed: '71', tilt: '-0.6' },
        el('div', { class: `ph-big${h.length <= 6 ? ' short' : ''}`, text: h }),
        el('div', { class: 'ph-said', text: String(view.line || '') }));
      if (badge && badge.isConnected) badge.replaceWith(bell);
      paperScreen(el('div', { class: 'ph-screen mg-res' }, meta, el('div', { class: 'ph-grow' }), sheet, el('div', { class: 'ph-grow' })));
    };

    onUpdate = (v) => {
      const was = phase;
      view = v;
      phase = v.phase || phase;
      const theirs = Number.isInteger(v.pick) ? v.pick : -1;
      if (phase !== 'open') pending = false;
      if (!pending) pick = theirs;
      else if (theirs === pick) pending = false;
      if (was === 'open' && phase !== 'open') buzz(40);
      if (phase === 'result') { if (was !== 'result') resultScreen(); }
      else paintState();
    };

    if (phase === 'result') resultScreen();
    else grabScreen();
    countdown(view, (s) => { if (phase === 'open' && badge) badge.secs.textContent = `${s} s`; }, null);
  };
}
