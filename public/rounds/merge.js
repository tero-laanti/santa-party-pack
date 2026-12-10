// Merry Merge Conflict: the round on the TV. Presents with price tags lie on the table,
// as many as there are players, and everyone secretly grabs one on their phone. Alone,
// the present is yours. Two or more on the same present and it rips: MERGE CONFLICT, and
// nobody gets it. Four grabs. Then the room votes on an extra grab with the Krampus box
// (two of them with 8 players or more), and after it on one more with the quorum sack.
// (The ? box's code stays, unused since 10 Dec.)
//
// In paper (plan 5.1), built as Santa's Census is (census.js explains how):
// - The rules card is the round kit's, with a present that is yours and a present that
//   tore on the right. The screen's one stamp is on the torn one.
// - A grab: what is new on a torn birch strip at the top, the presents in a row (two rows
//   when one row would make them too small), each with a birch price tag and its number
//   painted beside the tag, the same number as on the phones. Along the bottom a token
//   for everyone, as the frame's foot has them: a hat lands on a token when its player
//   has grabbed. While the room grabs, everything else stays above y 830, so the scene
//   also clears the plan's 250 px foot. Where the tokens and the count lie comes from the
//   frame's foot itself.
// - The reveal, one present at a time, with the sounds where they always were: the
//   grabbers' tokens fly up onto their present. Alone, a straw sticker with the points.
//   Two or more, the present tears in two for real, and the first tear of a grab stamps
//   MERGE CONFLICT on the strip. The ? box shows what it held, cut out of paper: a lump
//   of coal, a sock, a straw star or a folded gem. The Krampus box is a horned mask, and
//   its force push stamps FORCE PUSH when nothing has torn. A present nobody grabbed is
//   toned down. Then the head tonttu's spruce note says what the conflicts have cost, and
//   who scored lie on name tags with their points.
// - At the end, the best mergers on straw tags, and the pile-up in a spruce note.
// The pieces of a reveal are cut while the room grabs, one a frame (Kit.ahead), out of
// sight, and those whose words the reveal decides are cut while it plays.
// The cut-outs of the presents (MergeCut, shapes mg-*) and the phone's view are in
// merge-phone.js, which the TV loads too. The look is merge.css. Every class of its own starts with mg-.
'use strict';

(() => {
  const GRABS = 4;
  const PLAN = [
    { shape: 'mixed', news: 'Grab a present on your phone. If anyone else grabs it too, it rips.', rule: "It's yours if nobody else grabs it, and it rips if they do." },
    { shape: 'twins', news: 'Most presents are worth the same this time. No point fighting over one.', rule: 'Most presents are worth the same this time.' },
    { shape: 'jackpot', news: 'Small presents and one big one. Everyone wants the big one.', rule: 'Small presents and one big one.' },
    { shape: 'mixed', news: 'The last of the four grabs. The prices are mixed again.', rule: "It's yours if nobody else grabs it, and it rips if they do." },
  ];
  const KRAMPUS_TWO = 8; // from this many players, a Krampus grab has two Krampus boxes
  // After the four, the room votes on each of these in turn, and the first No ends the round.
  // vote(n) is what the vote says, for n players.
  const EXTRA = [
    { shape: 'mixed', special: 'krampus', corner: 'Extra grab',
      vote: (n) => ({ title: 'One more grab?', line: n >= KRAMPUS_TWO ? 'Two Krampus boxes join the presents, and each steals from a leader.' : 'The Krampus box joins the presents, and it steals from the leader.' }) },
    { shape: 'jackpot', special: 'sack', corner: 'Last extra grab',
      vote: () => ({ title: 'One last grab?', line: 'This one has the quorum sack, which pays out when enough of you grab it together.' }) },
  ];

  // ---------- Values ----------
  // A present for every player, so in a model of random grabs about 4 presents in 10 are
  // grabbed alone, whatever the room's size. The tables keep the presents worth about 150
  // on average, and a typical player gains 50-70 a grab: 200-300 in the four grabs.
  const MIXED = {
    2: [50, 400],
    3: [50, 150, 400],
    4: [50, 100, 250, 400],
    5: [50, 50, 150, 250, 400],
    6: [50, 50, 100, 150, 250, 400],
    7: [50, 50, 100, 150, 200, 250, 400],
    8: [50, 50, 100, 100, 150, 200, 250, 400],
    9: [50, 50, 100, 100, 150, 150, 200, 250, 400],
    10: [50, 50, 100, 100, 100, 150, 200, 250, 300, 400],
    11: [50, 50, 100, 100, 100, 150, 150, 200, 250, 300, 400],
    12: [50, 50, 50, 100, 100, 100, 150, 150, 200, 250, 300, 400],
    13: [50, 50, 50, 100, 100, 100, 150, 150, 200, 200, 250, 300, 400],
    14: [50, 50, 50, 100, 100, 100, 100, 150, 150, 200, 200, 250, 300, 400],
    15: [50, 50, 50, 50, 100, 100, 100, 150, 150, 150, 200, 200, 250, 300, 400],
    16: [50, 50, 50, 50, 100, 100, 100, 100, 150, 150, 150, 200, 200, 250, 300, 400],
  };
  const SMALL = [50, 100, 50, 50, 100, 50, 100, 50, 50, 100, 50, 100, 50, 50, 100];
  const SHAPES = {
    mixed: (k) => MIXED[k],
    // Most presents worth the same, so the room tries to share them out.
    twins: (k) => {
      const t = Math.ceil(k * 0.7);
      return [...Array(t).fill(150), ...Array(k - t).fill(50)];
    },
    // Small ones and one big one.
    jackpot: (k) => [...SMALL.slice(0, k - 1), 500],
  };
  // What the ? box can hold, and the paper cut-out that shows it: coal and the sock from
  // the shape library (the sock cut from birch, since red is for losses), the star and
  // the gem cut in straw. A small room gets less (see roomScale), so a
  // prize is named by its value.
  const BOX = [
    { name: 'coal', v: -100, cut: '<p-shape name="coal"', w: 100, h: 92 },
    { name: 'socks', v: 0, cut: '<p-shape name="sock" paper="birch"', w: 100, h: 104 },
    { v: 300, cut: '<p-shape name="straw-star"', w: 100, h: 100 },
    { v: 500, cut: '<p-shape name="gem"', w: 100, h: 92 },
  ];
  const STEAL = 150; // a Krampus box, grabbed alone: taken from the leader (see grab)
  const FINE = 50; // a Krampus box, two or more: each of them loses this
  const SACK = 240; // the quorum sack pays each grabber SACK / room size × grabbers (30 × in a room of 8)
  const COLOURS = 12; // the twelve cuts of a present (MergeCut.look, merge-phone.js): no two alike

  // Presents: one for each player, three at least and sixteen at most.
  const count = (n) => Math.max(3, Math.min(16, n));
  // A small room's presents have the bigger values of their table, so they are worth a little
  // less: points per player stay about the same.
  const roomScale = (n) => (n <= 4 ? 0.8 : n === 5 ? 0.9 : 1);
  // Round to tens below 100, to fifties above.
  const nice = (v) => {
    const a = Math.abs(v);
    if (!a) return 0;
    const r = a < 100 ? Math.max(10, Math.round(a / 10) * 10) : Math.round(a / 50) * 50;
    return v < 0 ? -r : r;
  };
  const fmt = (n) => String(Math.abs(Math.round(n))).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const signed = (n) => (n > 0 ? `+${fmt(n)}` : n < 0 ? `−${fmt(n)}` : '0');

  // ---------- Sizes ----------
  const px = (v) => `${Math.round(v * 10) / 10}px`;
  const tok = (name, or) => Paper.num(name, or);
  // The tokens and the count lie where the frame's own would (Kit.whoRow, Kit.footTop).
  // A present's cut is as wide as this, for a slot of width P: the tall one is narrower.
  const CUT_W = { cube: 0.92, tall: 0.74, flat: 1, mystery: 0.92, sack: 0.9, krampus: 0.92 };
  // Words for the table, escaped, and a name with a hyphen in it never broken at the hyphen.
  const nb = (text) => Parts.esc(text).replace(/ \(/g, ' (').replace(/\S*-\S*/g, (w) => `<span class="mg-nb">${w}</span>`);
  const label = (it) => (it.k === 'gift' ? fmt(it.v) : it.k === 'mystery' ? '? box' : it.k === 'sack' ? 'Quorum' : 'Krampus');
  // How far a token sinks over its present's top, in tokens: less in two rows, where the
  // room over a present is short.
  const sinkOf = (two) => tok(two ? '--mg-sink-two' : '--mg-sink', two ? 0.4 : 0.62);
  // How high a hat stands over its token (Kit's piles).
  const hatUp = () => Math.ceil(56 * tok('--kit-hat', 1) - tok('--tv-token', 66) * 0.04);

  // The presents: as big as the room allows, up to --mg-present, each slot as wide as its
  // present, or its number and price tag side by side. One row, or two when one row would
  // make the presents smaller than --mg-one-least: then the first half of them stand at the
  // back, and the presents are as big as the room between the strip and the front row's
  // floor allows. Returns the slots in the presents' order, in the scene's px, each with
  // its row (0 the back or only one, 1 the front) and the floor it stands on.
  function rowOf(items) {
    const W = tok('--tv-w', 1920);
    const most = tok('--mg-present', 200);
    const gap = tok('--mg-gap', 34);
    const room = W - 2 * tok('--mg-edge', 52);
    const floor = tok('--mg-floor', 680);
    const font = Paper.token('--font-text');
    const k = items.length;
    const side = items.map((it, i) => Paper.textWidth(label(it), tok('--mg-price', 40), font, 700) + tok('--mg-price-pad', 58)
      + Paper.textWidth(String(i + 1), tok('--mg-no', 40), font, 700) + tok('--mg-no-gap', 12));
    const shape = items.map((it) => MergeCut.look(it));
    const lay = (P, from, to) => items.slice(from, to).map((it, j) => {
      const i = from + j;
      const sh = Shapes.get(shape[i].name);
      const w = Math.round(P * CUT_W[shape[i].form]);
      return { name: shape[i].name, w, h: Math.round(w * sh.h / sh.w), slot: Math.max(w, side[i]) };
    });
    const total = (r) => r.reduce((s, x) => s + x.slot, 0) + gap * (r.length - 1);
    const widest = (from, to) => {
      let P = most;
      while (P > 60 && total(lay(P, from, to)) > room) P -= 4;
      return P;
    };
    const place = (row, f, n) => {
      let x = (W - total(row)) / 2;
      for (const r of row) { r.x = x; r.cx = x + r.slot / 2; r.floor = f; r.row = n; x += r.slot + gap; }
      return row;
    };
    const P1 = widest(0, k);
    if (P1 >= tok('--mg-one-least', 130) || k < 4) return place(lay(P1, 0, k), floor, 0);
    // Two rows. Over the front row, its tokens with their hats, then the back row's price
    // tags; over the back row, its tokens with their hats, under --mg-two-top.
    const a = Math.floor(k / 2);
    const over = tok('--tv-token', 66) * sinkOf(true) + hatUp();
    const high = (row) => Math.max(...row.map((r) => r.h));
    const tagH = tok('--mg-tag-h', 70);
    let P = Math.min(widest(0, a), widest(a, k));
    let back = lay(P, 0, a);
    let front = lay(P, a, k);
    while (P > 60 && high(back) + high(front) > floor - tok('--mg-two-top', 290) - 2 * over - tagH - 6) {
      P -= 2;
      back = lay(P, 0, a);
      front = lay(P, a, k);
    }
    place(front, floor, 1);
    place(back, floor - high(front) - over - tagH - 6, 0);
    return back.concat(front);
  }

  // ---------- The scenes ----------
  // The rules card (plan 3.2, Kit.rulesCard): three birch tags on one twine. On the right
  // a present that is yours, with a straw sticker, and a present torn in two with two
  // tokens on it and the screen's one stamp. The tokens are the room's own.
  function mgRules(crew, esc) {
    const n = crew.length;
    const t = (p, seed) => (p ? `<p-token class="mg-demo-tok" player="${esc(p.pid)}" on seed="${seed}"></p-token>` : '');
    const demo = `<div class="mg-demo" aria-hidden="true">
      <div class="mg-demo-one">${t(crew[0], 9401)}
        <div class="mg-demo-box"><p-shape name="mg-cube-1" seed="7301" tilt="-1.5"></p-shape><p-sticker class="mg-demo-win" seed="8701">+300</p-sticker></div>
      </div>
      <div class="mg-demo-two"><div class="mg-demo-toks">${t(crew[1 % n], 9402)}${t(crew[2 % n], 9403)}</div>
        <div class="mg-demo-box"><p-shape class="mg-demo-half" name="mg-flat-2" half="left" seed="7302" tilt="1"></p-shape><p-shape class="mg-demo-half" name="mg-flat-2" half="right" seed="7302" tilt="1"></p-shape></div>
        <p-stamp class="mg-demo-stamp" tilt="-5" seed="88">MERGE CONFLICT</p-stamp>
      </div>
    </div>`;
    return Kit.rulesCard({
      cls: 'mg mg-rules',
      title: 'Merry Merge Conflict',
      corner: Kit.corner(GRABS, 0, `${GRABS} grabs`),
      rules: ['Grab a present on your phone.', 'If anyone else grabs it too, it rips.', 'Switch and bluff until the bell.'],
      seed: 400,
      propHtml: demo,
    });
  }
  // The torn present of the rules card lies torn.
  const mgRulesAfter = (root) => {
    const [a, b] = root.querySelectorAll('.mg-demo-half');
    if (a && a.at) { a.at(-18, 4, -6); b.at(18, -3, 4); }
  };

  // A grab: the strip, the presents with their price tags, and the room along the bottom.
  // s = { g, plan, items, news, crew, row }. The two stamps lie in the strip's end out of
  // sight, and the reveal's pieces come later into .mg-later and the presents' boxes.
  function mgAsk(s, esc) {
    const footTop = Kit.footTop();
    const floor = tok('--mg-floor', 680);
    const secs = Paper.textWidth('88 s', tok('--tv-seconds', 48), Paper.token('--font-text'), 700);
    const slots = s.items.map((it, i) => {
      const r = s.row[i];
      return `<div class="mg-slot" style="left:${px(r.x)};top:${px(r.floor - r.h)};width:${px(r.slot)}">
        <div class="mg-box" style="width:${px(r.w)};height:${px(r.h)}"><p-shape class="mg-whole" name="${r.name}" seed="${7000 + i * 31}" tilt="${it.tilt}"></p-shape></div>
        <div class="mg-label"><span class="mg-no p-paint">${i + 1}</span><p-tag class="mg-price" seed="${3300 + i * 7}">${esc(label(it))}</p-tag></div>
      </div>`;
    }).join('');
    return `<div class="p-scene mg mg-ask${s.row.some((r) => r.row === 1) ? ' mg-two' : ''}" style="--candle-x:50%;--candle-y:46%">
      <p-word class="p-title" seed="41">Merry Merge Conflict</p-word>
      ${Kit.corner(s.units, s.g, s.say)}
      <div class="mg-body"><p-sheet class="mg-strip" torn tilt="-0.3" seed="${520 + s.g}"><span class="mg-st">${nb(s.news)}</span><span class="mg-stamps"><p-stamp class="mg-conflict" tilt="-5" seed="88" style="opacity:0.001">MERGE CONFLICT</p-stamp><p-stamp class="mg-push" tilt="-4" seed="89" style="opacity:0.001">FORCE PUSH</p-stamp></span></p-sheet></div>
      ${slots}
      <div class="mg-line p-paint" style="top:${px(floor + tok('--mg-line-gap', 88))}"><span class="mg-lt"></span></div>
      <div class="mg-count p-paint" style="top:${px(footTop - 8)};right:${px(tok('--tv-edge-x', 64) + secs + 44)}">Grabbing opens in a moment.</div>
      ${Kit.whoRow(s.crew, { cls: 'mg-who' })}
      <div class="mg-later"></div>
    </div>`;
  }

  // The pieces of the reveal that are known before anyone grabs, cut one a frame while the
  // room grabs: the halves of every present that can rip, the stickers a present gives,
  // what the ? box holds, a token for each player to pile on a present, and each player's
  // name tag for the end of the grab.
  function mgLaterJobs(root, s, api) {
    const { esc } = api;
    const g = { s, halves: [], win: [], loss: [], content: null, piles: new Map(), tags: new Map(), boxes: [...root.querySelectorAll('.mg-box')] };
    root.mg = g;
    const later = root.querySelector('.mg-later');
    const put = (box, html) => { box.insertAdjacentHTML('beforeend', html); return box.lastElementChild; };
    const sticker = (box, text, seed, loss, cls = '') => put(box, `<p-sticker class="mg-sticker ${cls}" seed="${seed}"${loss ? ' tone="loss"' : ''} style="opacity:0.001">${esc(text)}</p-sticker>`);
    const jobs = [];
    s.items.forEach((it, i) => {
      const r = s.row[i];
      const box = g.boxes[i];
      if (it.k !== 'sack') {
        g.halves[i] = [];
        for (const half of ['left', 'right']) {
          jobs.push(() => { g.halves[i].push(put(box, `<p-shape class="mg-half" name="${r.name === 'mg-mystery' ? 'mg-cube' : r.name}" half="${half}" seed="${7000 + i * 31}" tilt="${it.tilt}" style="opacity:0.001"></p-shape>`)); });
        }
      }
      if (it.k === 'gift') jobs.push(() => { g.win[i] = sticker(box, `+${fmt(it.v)}`, 8700 + i, false); });
      if (it.k === 'mystery') {
        const b = s.box;
        jobs.push(() => {
          const w = Math.round(r.w * 0.62);
          g.content = put(box, `${b.cut} class="mg-content" size="${w}" seed="6401" tilt="-8" style="opacity:0.001;left:${px((r.w - w) / 2)};top:${px(r.h - w * b.h / b.w - r.h * 0.05)}"></p-shape>`);
        });
        if (b.v) jobs.push(() => { (b.v > 0 ? g.win : g.loss)[i] = sticker(box, signed(b.v), 8760, b.v < 0); });
      }
      if (it.k === 'krampus') jobs.push(() => { g.loss[i] = sticker(box, `−${s.krampus.fine} each`, 8770, true, 'mg-low'); });
    });
    s.crew.forEach((p, k) => {
      jobs.push(() => { g.piles.set(p.pid, put(later, `<p-token class="mg-pile kit-piled" player="${esc(p.pid)}" on seed="${9300 + k * 17}" style="opacity:0.001"></p-token>`)); });
      jobs.push(() => {
        const tag = put(later, `<p-tag class="small mg-res" player="${esc(p.pid)}" seed="${8300 + k * 23}" style="opacity:0.001"><span class="name" data-fit="${tok('--tv-name-small', 40)}">${esc(p.name)}</span><p-sticker seed="${8800 + k}" style="opacity:0.001">+0</p-sticker></p-tag>`);
        Parts.fitNames(tag);
        g.tags.set(p.pid, tag);
      });
    });
    jobs.push(() => { g.note = put(later, `<p-sheet class="mg-note" paper="spruce" tilt="0.6" seed="2230" style="opacity:0.001">${esc('No points lost to merge conflicts so far')}</p-sheet>`); });
    return jobs;
  }

  // Where the reveal will put everything, once the room has grabbed: the piles of tokens
  // over their presents (Kit.pile), the stickers whose words only the grab decides, and the
  // name tags of the end of the grab. Returns the jobs that cut what changed, one a frame.
  function mgLayout(root, d) {
    const g = root.mg;
    const { s } = g;
    const T = tok('--tv-token', 66);
    const ex = tok('--tv-edge-x', 64);
    const body = root.querySelector('.mg-body');
    const strip = root.querySelector('.mg-strip');
    const stripBottom = body.offsetTop + strip.offsetTop + strip.offsetHeight;
    const two = s.row.some((r) => r.row === 1);
    const base = (i) => s.row[i].floor - s.row[i].h - T * sinkOf(two);
    // What a pile can rise to: the strip over the back row, the back row's price tags over the front.
    const backTags = Math.max(0, ...g.boxes.filter((b, i) => s.row[i].row === 0).map((b) => b.parentElement.offsetTop + b.parentElement.offsetHeight));
    const ceiling = (i) => (s.row[i].row === 1 ? backTags : stripBottom) + hatUp() + 12;
    // Each row is a ruler of its own (Kit.pile).
    for (const row of two ? [0, 1] : [0]) {
      const items = [];
      d.res.forEach((r, i) => { if (s.row[i].row === row) for (const pid of r.who) if (g.piles.has(pid)) items.push({ v: i, el: g.piles.get(pid) }); });
      Kit.pile(items, {
        x: (i) => s.row[i].cx, w: T + tok('--kit-token-gap', 4), lo: ex + T / 2, hi: tok('--tv-w', 1920) - ex - T / 2,
        // a pile never closes up over its hats: when it is too tall it stands as columns side by side
        pitch: tok('--kit-pitch', 88), least: tok('--kit-pitch', 88), room: (i) => base(i) - ceiling(i),
      });
      for (const it of items) {
        it.el.style.left = px(it.x - T / 2);
        it.el.style.top = px(base(it.v) - it.lift);
        it.el.style.zIndex = String(it.row + 1 + row * 10);
      }
    }
    const jobs = [];
    const fix = (el, text) => { if (el && el.textContent !== text) { el.textContent = text; jobs.push(() => Parts.request(el)); } };
    d.res.forEach((r, i) => {
      const it = s.items[i];
      const box = g.boxes[i];
      if (it.k === 'mystery' && r.who.length === 1) {
        // the points it really gave: nobody's total goes under 0
        const el = g.win[i] || g.loss[i];
        if (el && r.real) fix(el, signed(r.real));
        else g.win[i] = g.loss[i] = null;   // nothing to take from a total of 0
      }
      if ((it.k === 'sack' && r.look === 'win') || (it.k === 'krampus' && r.look === 'push' && r.amt)) {
        const text = it.k === 'sack' ? r.mark : `+${fmt(r.amt)}`;
        jobs.push(() => { box.insertAdjacentHTML('beforeend', `<p-sticker class="mg-sticker" seed="${8780 + i}" style="opacity:0.001">${d.esc(text)}</p-sticker>`); g.win[i] = box.lastElementChild; });
      }
    });
    // The head tonttu's note, where the reveal's line was.
    fix(g.note, d.note);
    // Who scored, on name tags in rows of three under the note: as many as two rows hold.
    const list = d.list;
    const fit = list.length > 6 ? 5 : 6;
    g.shownTags = [];
    list.slice(0, fit).forEach(([pid, dlt]) => {
      const tag = g.tags.get(pid);
      if (!tag) return;
      const st = tag.querySelector('p-sticker');
      if (st.textContent !== signed(dlt) || (dlt < 0) !== (st.getAttribute('tone') === 'loss')) {
        st.textContent = signed(dlt);
        if (dlt < 0) st.setAttribute('tone', 'loss'); else st.removeAttribute('tone');
        jobs.push(() => Parts.request(st));
      }
      g.shownTags.push(tag);
    });
    g.scored = list.length;
    g.none = list.length ? '' : 'Nobody scored in this grab.';
    jobs.push(() => mgPlaceTags(root));
    return jobs;
  }

  // The name tags of the end of the grab, in rows of three at most, each row in the middle.
  // Two rows: a row takes only as many tags as fit between the edges, and the tags that don't
  // fit in two rows are counted in "and N more", which goes last in the second row.
  function mgPlaceTags(root) {
    const g = root.mg;
    const floor = tok('--mg-floor', 680);
    const W = tok('--tv-w', 1920);
    const room = W - 2 * tok('--tv-edge-x', 64);
    const top0 = floor + tok('--mg-tags-gap', 186);
    const pitch = tok('--mg-tags-pitch', 84);
    const gap = 70;
    const sw = (tag) => tag.offsetWidth + 6 + (tag.querySelector('p-sticker') || { offsetWidth: 0 }).offsetWidth;
    const later = root.querySelector('.mg-later');
    const tags = g.shownTags.map((tag) => ({ el: tag, w: sw(tag) }));
    // the line under the tags: how many more scored, or that nobody did
    const line = (text) => {
      if (!g.moreEl) {
        later.insertAdjacentHTML('beforeend', '<div class="mg-more p-paint" style="opacity:0.001"></div>');
        g.moreEl = later.lastElementChild;
      }
      g.moreEl.textContent = text;
      return { el: g.moreEl, w: g.moreEl.offsetWidth };
    };
    const rowsOf = (cells) => {
      const rows = [];
      let row = [];
      let used = 0;
      for (const c of cells) {
        if (row.length && (row.length === 3 || used + gap + c.w > room)) { rows.push(row); row = []; used = 0; }
        used += (row.length ? gap : 0) + c.w;
        row.push(c);
      }
      if (row.length) rows.push(row);
      return rows;
    };
    let shown = tags.length;
    let rows;
    for (;;) {
      const extra = g.scored - shown;
      const cells = tags.slice(0, shown);
      if (extra > 0) cells.push(line(`and ${extra} more`));
      else if (g.none) cells.push(line(g.none));
      rows = rowsOf(cells);
      if (rows.length <= 2 || shown === 0) break;
      shown--;
    }
    if (g.moreEl && g.scored - shown <= 0 && !g.none) { g.moreEl.remove(); g.moreEl = null; }
    g.shownTags = g.shownTags.slice(0, shown);
    rows.forEach((row, r) => {
      let x = (W - (row.reduce((a, c) => a + c.w, 0) + gap * (row.length - 1))) / 2;
      for (const c of row) {
        c.el.style.left = px(x);
        c.el.style.top = px(top0 + r * pitch + (c.el === g.moreEl ? 8 : 0));
        x += c.w + gap;
      }
    });
    if (g.note) {
      g.note.style.left = px((W - g.note.offsetWidth) / 2);
      g.note.style.top = px(floor + tok('--mg-line-gap', 88));
    }
  }

  // The reveal of one present. quiet: the host skipped, so everything simply lies where it
  // ends, with no move.
  function mgShow(root, i, r, o = {}) {
    const g = root && root.isConnected && root.mg;
    if (!g) return;
    const { s } = g;
    const it = s.items[i];
    const quiet = !!o.quiet;
    const box = g.boxes[i];
    const whole = box.querySelector('.mg-whole');
    const slot = box.parentElement;
    const zoom = root.getBoundingClientRect().width / root.offsetWidth || 1;
    // the grabbers' tokens leave the bottom row for the present
    for (const pid of r.who) {
      const pile = g.piles.get(pid);
      const foot = root.querySelector(`.mg-who > p-token[player="${CSS.escape(pid)}"]`);
      if (!pile) continue;
      pile.style.opacity = '';
      if (foot && !quiet) {
        const a = foot.getBoundingClientRect();
        const b = pile.getBoundingClientRect();
        Motion.from(pile, (a.left - b.left) / zoom, (a.top - b.top) / zoom, Motion.STEPS.short, { lift: 6 });
      }
      if (foot) foot.style.visibility = 'hidden';
    }
    // a bare twine at the bottom, once every token has flown up, would look as if something failed to load
    const row = root.querySelector('.mg-who');
    if (row && row.style.opacity !== '0' && ![...row.querySelectorAll('p-token')].some((t) => t.style.visibility !== 'hidden')) Motion.vanish(row, quiet ? 0 : 3);
    const show = (el, lead, move = 'drop') => { if (!el) return; if (quiet) el.style.opacity = ''; else Kit.bring(el, lead, move); };
    const stamp = (el) => {
      if (!el || g.stamped) return;
      g.stamped = true;
      el.style.opacity = '';
      if (!quiet) Motion.stamp(el, 3);
    };
    const tear = () => {
      const [a, b] = g.halves[i] || [];
      if (!a || !b) return;
      whole.style.visibility = 'hidden';
      a.style.opacity = '';
      b.style.opacity = '';
      if (quiet) { a.at(-22, 3, -5); b.at(22, -4, 3); } else Motion.tear(a, b, { lead: 1 });
    };
    const dim = () => { slot.classList.add('mg-none'); };
    if (r.look === 'rip') {
      tear();
      stamp(root.querySelector('.mg-conflict'));
    }
    if (it.k === 'mystery') {
      show(g.content, 2, 'drop');
      // open, the ? box has the price of what it held
      const price = slot.querySelector('.mg-price');
      const v = g.s.box.v;
      if (price) { price.textContent = v < 0 ? signed(v) : fmt(v); Parts.request(price); }
    }
    if (r.look === 'none' || r.look === 'shut') dim();
    if (r.look === 'win' || r.look === 'push' || (r.look === 'dud' && g.loss[i])) {
      show(g.win[i] || g.loss[i], 4, 'stick');
      if (!quiet && r.look !== 'dud') Motion.hop(whole, 2);
    }
    if (r.look === 'rip' && it.k === 'krampus') show(g.loss[i], 4, 'stick');
    if (r.look === 'push') stamp(root.querySelector('.mg-push'));
    g.done = g.done || new Set();
    g.done.add(i);
  }

  // The line under the presents: what just happened.
  function mgSay(root, text) {
    const line = root && root.isConnected && root.querySelector('.mg-line');
    if (!line) return;
    const words = line.firstElementChild;
    if (words.dataset.said === text) return;
    words.dataset.said = text;
    line.style.fontSize = '';
    words.innerHTML = nb(text);
    Kit.fitStrip(line, words, { lines: 2, least: tok('--mg-line-least', 38), leading: 1.15 });
  }

  // The end of the grab: the line and the bottom row go, the head tonttu's note and the
  // name tags of who scored come.
  function mgSum(root) {
    const g = root && root.isConnected && root.mg;
    if (!g) return;
    Motion.vanish(root.querySelector('.mg-line'));
    Motion.vanish(root.querySelector('.mg-who'));
    Kit.bring(g.note, 1);
    g.shownTags.forEach((tag, k) => { Kit.bring(tag, 3 + k); Kit.bring(tag.querySelector('p-sticker'), 6 + k, 'stick'); });
    if (g.moreEl) { g.moreEl.style.opacity = ''; Motion.appear(g.moreEl, 4 + g.shownTags.length); }
  }

  // The end of the round: the best mergers on straw tags, what the conflicts cost, and the
  // biggest pile-up in the head tonttu's note.
  function mgEnd(o, esc) {
    const size = o.top.length === 1 ? 'large' : '';
    const tags = o.top.slice(0, 4).map((p, k) => `<p-tag${size ? ` class="${size}"` : ''} player="${esc(p.pid)}" paper="straw" seed="${8300 + k * 23}"><span class="name" data-fit="${tok('--tv-name-small', 40)}">${esc(p.name)}</span><p-sticker seed="${8611 + k}" paper="birch">+${fmt(o.best)}</p-sticker></p-tag>`).join('');
    const title = o.top.length > 1 ? 'Best mergers' : o.top.length ? 'Best merger' : 'Everything ripped';
    return `<div class="p-scene mg mg-end" style="--candle-x:40%;--candle-y:46%">
      <p-word class="p-title" seed="41">${title}</p-word>
      ${Kit.corner(o.played, o.played, `After ${o.played} grabs`)}
      <div class="mg-end-body">
        ${tags ? `<p-cord class="mg-best" dir="column" seed="8150">${tags}</p-cord>` : ''}
        <div class="mg-total p-paint">${fmt(o.lost)} points lost to merge conflicts</div>
        ${o.pile ? `<p-sheet class="mg-endnote" paper="spruce" tilt="-0.5" seed="2231">${esc(o.pile)}</p-sheet>` : ''}
      </div>
    </div>`;
  }

  ROUNDS.merge = {
    id: 'merge',
    name: 'Merry Merge Conflict',
    blurb: 'Grab the present nobody else wants.',
    intro: [
      'Every elf has been working on their own branch since November. Tonight it all gets merged into main.',
      "Grab a present on your phone. If nobody else grabs the same one, it's yours. If two of you grab it, it rips and nobody gets it.",
    ],
    mins: 3.5,
    on: true,
    kind: 'round',
    async run(api) {
      const { esc } = api;
      if (api.players().length < 2) {
        api.show(`<div class="p-scene mg mg-few"><p-word class="p-title" seed="41">Merry Merge Conflict</p-word><div class="mg-few-say p-paint">Merry Merge Conflict needs at least two elves. Next round.</div></div>`);
        await api.sleep(3500);
        return;
      }
      const gains = new Map(); // pid -> points this round
      let lost = 0; // points lost to merge conflicts
      let pileUp = null; // the most elves on one present: { n, what, g }
      // A player who left keeps their place in the story.
      const who = (pid) => api.get(pid) || { pid, name: 'an elf', color: '#7a8399', score: 0 };
      const nameList = (pids) => api.andList(pids.map((pid) => who(pid).name));
      // On the TV: up to four names, or a count.
      const crowd = (pids) => (pids.length > 4 ? `${pids.length} elves` : nameList(pids));

      // Every wait goes through here. It returns false if the host skipped it.
      // When the host ends the game, every sleep has resolved before it starts:
      // then the round stops (over).
      let over = false;
      let instant = 0;
      const wait = async (ms) => {
        if (over) return false;
        const t0 = api.now();
        const nap = api.sleep(ms);
        let done = false;
        nap.then(() => { done = true; });
        await null;
        if (done) { over = true; return false; }
        await nap;
        const took = api.now() - t0;
        // Just in case: three near-instant waits in a row also mean the game is ending.
        instant = took < 20 ? instant + 1 : 0;
        if (instant >= 3) over = true;
        return took >= ms * 0.9 - 40;
      };

      const what = (it) => (it.k === 'gift' ? `the ${fmt(it.v)}` : it.k === 'mystery' ? 'the ? box'
        : it.k === 'sack' ? 'the quorum sack' : it.two ? 'a Krampus box' : 'the Krampus box');

      // ---------- The presents of one grab ----------
      function layout(plan, n) {
        const k = count(n);
        const f = roomScale(n);
        // Two Krampus boxes in a room of KRAMPUS_TWO or more.
        const specials = !plan.special ? 0 : plan.special === 'krampus' && n >= KRAMPUS_TWO ? 2 : 1;
        const values = SHAPES[plan.shape](k - specials);
        const items = api.shuffle(values.map((v) => ({ k: 'gift', v: nice(v * f) })));
        // Twelve cuts, left to right: in a bigger room the cuts come round again, and the
        // same cut never stands twice in a row.
        let cuts = [];
        items.forEach((it, j) => {
          if (!cuts.length) {
            do cuts = api.shuffle(Array.from({ length: COLOURS }, (_, m) => m));
            while (j && cuts[0] === items[j - 1].c);
          }
          it.c = cuts.shift();
        });
        for (let m = 0; m < specials; m++) {
          let at = Math.floor(Math.random() * (items.length + 1));
          if (plan.special === 'sack') {
            // A tempting lone big present right next to the sack.
            const big = items.reduce((b, it, j) => (it.v > items[b].v ? j : b), 0);
            at = Math.random() < 0.5 ? big : big + 1;
          }
          // The second Krampus box never lies beside the first.
          const first = m ? items.findIndex((it) => it.k === 'krampus') : -9;
          while (at === first || at === first + 1) at = Math.floor(Math.random() * (items.length + 1));
          items.splice(at, 0, { k: plan.special, v: 0, c: 0, two: specials > 1 });
        }
        for (const it of items) it.tilt = Math.round(Math.random() * 6 - 3);
        return items;
      }
      // Smallest first; the biggest last, with a drumroll if it is the only one that big. The ? box and the
      // Krampus box come last; the quorum sack just before the big one beside it.
      function revealOrder(items) {
        const top = Math.max(0, ...items.filter((it) => it.k === 'gift').map((it) => it.v));
        const key = (it) => (it.k === 'gift' ? it.v : it.k === 'sack' ? top - 0.5 : Infinity);
        return api.shuffle(items.map((_, i) => i)).sort((a, b) => key(items[a]) - key(items[b]));
      }

      // g: the grab's number. units: how many the corner's himmeli has. say: the corner's words.
      async function grab(g, plan, crew, units, say) {
        const n = crew.length;
        const online = crew.filter((p) => p.online).length || n;
        const f = roomScale(n);
        const items = layout(plan, n);
        let news = plan.news || '';
        let rule = plan.rule || '';
        const ruleFor = new Map(); // a different rule line for one player
        const peekers = new Set();
        let box = null;
        let sack = null;
        let krampus = null;
        if (plan.special === 'mystery') {
          box = { ...api.pick(BOX) };
          box.v = nice(box.v * f);
          if (!box.name) box.name = `${fmt(box.v)} points`;
          const vals = BOX.map((b) => nice(b.v * f));
          for (const p of api.shuffle(crew.filter((q) => q.online)).slice(0, n >= 7 ? 2 : 1)) peekers.add(p.pid);
          const what3 = `coal (${signed(vals[0])}), socks (0), ${fmt(vals[2])} or ${fmt(vals[3])}`;
          news = `The new ? box holds ${what3}.${peekers.size ? ` ${peekers.size === 1 ? 'One of you has' : 'Two of you have'} peeked.` : ''}`;
          rule = `The ? box holds ${what3}.`;
        } else if (plan.special === 'sack') {
          sack = { q: Math.max(1, Math.ceil(online / 2)), u: Math.max(10, Math.round((SACK * f) / n / 10) * 10) };
          news = `The quorum sack never rips. If ${sack.q} or more grab it, each gets ${sack.u} for every elf on it.`;
          rule = news;
        } else if (plan.special === 'krampus') {
          // Who has points, the leader first, as the grab starts (ties in random order). A
          // Krampus box grabbed alone steals from the first of them who isn't its grabber
          // and hasn't been robbed in this grab yet. With two boxes grabbed alone, that is
          // the leader and the one after: nobody is robbed twice in one grab.
          const ranked = api.shuffle(crew).sort((a, b) => b.score - a.score).filter((p) => p.score > 0);
          const [lead, next] = ranked;
          const two = items.filter((it) => it.k === 'krampus').length > 1;
          krampus = { steal: nice(STEAL * f), fine: nice(FINE * f), ranked: ranked.map((p) => p.pid) };
          const { steal } = krampus;
          const fine = two ? `If one rips, its grabbers each lose ${krampus.fine}.` : `If it rips, you each lose ${krampus.fine}.`;
          const none = `Nobody has points yet. The Krampus box${two ? 'es have' : ' has'} nothing to steal. ${fine}`;
          if (!lead) news = rule = none;
          else if (!two) {
            news = `Grab the Krampus box alone to steal ${steal} from ${lead.name}, the leader. ${fine}`;
            rule = `Grab the Krampus box alone to steal ${steal} from ${lead.name}. ${fine}`;
          } else {
            news = next ? `Two Krampus boxes. Grabbed alone, one steals ${steal} from ${lead.name} and the other from ${next.name}. ${fine}`
              : `Two Krampus boxes. Grab one alone to steal ${steal} from ${lead.name}, the leader. ${fine}`;
            rule = news;
          }
          if (lead) {
            ruleFor.set(lead.pid, next ? `Grab ${two ? 'a' : 'the'} Krampus box alone to steal ${steal} from ${next.name}, since you lead. ${fine}`
              : `You're the only one with points. ${two ? 'A Krampus box you grab' : 'The Krampus box'} has nothing to steal. ${fine}`);
          }
        }

        // 1. The presents appear.
        const s = { g, units, say, plan, items, news, crew, box, krampus, row: rowOf(items) };
        const root = api.show(mgAsk(s, esc), {
          after: (scene) => Kit.fitStrip(scene.querySelector('.mg-strip'), '.mg-st', { lines: 2, least: tok('--mg-news-least', 40) }),
          skip: (scene) => [scene.querySelector('.mg-stamps')],
        });
        const ahead = root ? Kit.ahead(root, mgLaterJobs(root, s, api)) : null;
        const countEl = root && root.querySelector('.mg-count');
        api.sound(plan.special ? 'knock' : 'pop');
        // The phones keep the last result on screen; only the peekers hear something new.
        for (const p of crew) {
          if (peekers.has(p.pid)) api.view(p, api.wait('Psst…', `The ? box holds ${box.name}. Keep it to yourself, or don't.`));
        }
        await wait(plan.special ? 4500 : 3000);
        if (over) return;

        // 2. Everyone grabs; the last choice counts.
        const seconds = plan.special ? 14 : 12;
        const picks = new Map(); // pid -> index
        const seen = new Set(); // who has grabbed
        let open = true;
        const pub = items.map((it) => ({ k: it.k, v: it.k === 'gift' ? it.v : 0, c: it.c }));
        const endAt = Date.now() + seconds * 1000;
        const counter = () => { if (countEl) countEl.textContent = `${seen.size} of ${crew.length} ${seen.size === 1 ? 'has' : 'have'} grabbed`; };
        // A hat lands on the token of whoever grabs first.
        const landHat = (pid) => {
          const t = root && root.querySelector(`.mg-who > p-token[player="${CSS.escape(pid)}"]`);
          if (!t || t.hasAttribute('on')) return;
          t.setAttribute('on', '');
          t.removeAttribute('away');
          Parts.painted().then(() => { if (t.isConnected) Motion.land(t._hat); });
        };
        const ch = api.channel(crew, (p) => ({
          kind: 'grab',
          prompt: say,
          g, of: units,
          items: pub,
          pick: -1,
          phase: 'open',
          endAt,
          peek: peekers.has(p.pid) ? `Psst, the ? box holds ${box.name}.` : '',
          rule: ruleFor.get(p.pid) || rule,
          head: '',
          line: '',
        }), (p, v) => {
          const i = v && v.pick;
          // Phones are untrusted: a pick must be a present, while the grab is open.
          if (!open || !Number.isInteger(i) || i < 0 || i >= items.length) { ch.update(p, {}); return; }
          picks.set(p.pid, i);
          ch.update(p, { pick: i });
          if (!seen.has(p.pid)) {
            seen.add(p.pid);
            api.sound('lock');
            counter();
            landHat(p.pid);
          }
        });
        try {
          counter();
          api.sound('go');
          api.timer(seconds);
          let full = await wait(seconds * 1000 - 3000);
          for (let t = 0; full && t < 3; t++) {
            api.sound('tick');
            full = await wait(1000);
          }
          open = false;
          api.timer(0);
          if (over) return;
          api.step(); // the reveal: a skip meant for the grab doesn't cut it
          api.sound('timeUp');
          for (const p of crew) ch.update(p, { phase: 'closed' });

          // 3. Who got what. Worked out on a copy of the scores (no total goes
          // below 0), and paid out after the reveal, so no phone shows it early.
          const score = new Map();
          const cur = (pid) => (score.has(pid) ? score.get(pid) : Number(who(pid).score) || 0);
          const delta = new Map();
          const add = (pid, d) => {
            const real = Math.max(-cur(pid), d);
            score.set(pid, cur(pid) + real);
            delta.set(pid, (delta.get(pid) || 0) + real);
            return real;
          };
          const robbed = new Map(); // pid -> what the Krampus box took from them
          let lostNow = 0;
          const grabbers = items.map(() => []);
          for (const p of crew) if (picks.has(p.pid)) grabbers[picks.get(p.pid)].push(p.pid);
          const order = revealOrder(items);
          const res = new Array(items.length).fill(null);
          for (const i of order) {
            const it = items[i];
            const pids = grabbers[i];
            const r = { who: pids, look: 'none', mark: 'untouched', tv: '', sound: null, box };
            res[i] = r;
            if (it.k === 'gift') {
              if (!pids.length) r.tv = `Nobody grabbed ${what(it)}.`;
              else if (pids.length === 1) {
                add(pids[0], it.v);
                Object.assign(r, { look: 'win', mark: `+${fmt(it.v)}`, sound: 'unfold',
                  tv: `${crowd(pids)} gets ${fmt(it.v)} points.` });
              } else {
                lostNow += it.v;
                Object.assign(r, { look: 'rip', mark: 'conflict', sound: 'tear',
                  tv: `${crowd(pids)} grabbed ${what(it)}. Nobody gets it.` });
              }
            } else if (it.k === 'mystery') {
              r.mark = box.name;
              if (!pids.length) r.tv = `Nobody dared. The ? box held ${box.name}.`;
              else if (pids.length === 1) {
                const real = add(pids[0], box.v);
                Object.assign(r, { look: box.v > 0 ? 'win' : 'dud', mark: real ? signed(real) : box.name, real,
                  sound: box.v > 0 ? (box.v >= nice(BOX[3].v * f) ? 'win' : 'unfold') : 'sad',
                  tv: `${crowd(pids)} opens the ? box and finds ${box.name}.${real ? ` ${signed(real)}` : ''}` });
              } else {
                lostNow += Math.max(0, box.v);
                Object.assign(r, { look: 'rip', mark: 'conflict', sound: 'tear',
                  tv: `${crowd(pids)} grabbed the ? box. It held ${box.name}.` });
              }
            } else if (it.k === 'sack') {
              const k = pids.length;
              if (!k) r.tv = 'Nobody grabbed the quorum sack.';
              else if (k >= sack.q) {
                for (const pid of pids) add(pid, sack.u * k);
                Object.assign(r, { look: 'win', mark: `+${fmt(sack.u * k)} each`, sound: 'win',
                  tv: `Quorum! ${crowd(pids)} opened the sack. +${fmt(sack.u * k)} each.` });
              } else {
                Object.assign(r, { look: 'shut', mark: 'no quorum', sound: 'sad',
                  tv: `Only ${crowd(pids)} grabbed the sack and it needed ${sack.q}, so it stays shut.` });
              }
            } else if (it.k === 'krampus') {
              if (!pids.length) r.tv = `Nobody touched ${what(it)}.`;
              else if (pids.length === 1) {
                const pid = pids[0];
                const victim = krampus.ranked.find((v) => v !== pid && !robbed.has(v)) || null;
                const amt = victim ? Math.min(krampus.steal, cur(victim)) : 0;
                if (amt > 0) {
                  add(victim, -amt);
                  add(pid, amt);
                  robbed.set(victim, amt);
                }
                Object.assign(r, { look: 'push', mark: amt ? `+${fmt(amt)}` : 'nothing', sound: 'crash', victim, amt,
                  tv: amt ? `Force push! ${crowd(pids)} takes ${fmt(amt)} from ${who(victim).name}.`
                    : `Force push by ${crowd(pids)}, but there was nothing to take.` });
              } else {
                let fined = 0;
                for (const pid of pids) fined -= add(pid, -krampus.fine);
                lostNow += fined;
                Object.assign(r, { look: 'rip', mark: `−${krampus.fine} each`, sound: 'tear',
                  tv: `${crowd(pids)} grabbed ${what(it)}. −${krampus.fine} each.` });
              }
            }
            if (pids.length >= 2 && it.k !== 'sack' && (!pileUp || pids.length > pileUp.n)) pileUp = { n: pids.length, what: what(it), when: g > GRABS ? `in the ${say.toLowerCase()}` : `in grab ${g}` };
          }

          // The reveal is laid out now, while nothing moves: what is left to cut ahead is cut,
          // and what the grab decided is cut while the reveal plays.
          const list = [...delta].filter(([, d]) => d).sort((a, b) => b[1] - a[1]);
          const lostThen = lost + lostNow;
          if (ahead) ahead.finish();
          const cuts = root && root.isConnected && root.mg ? Kit.ahead(root, mgLayout(root, {
            res, list, esc, note: lostThen ? `${fmt(lostThen)} points lost to merge conflicts so far` : 'No points lost to merge conflicts so far',
          })) : null;
          if (countEl) Motion.vanish(countEl);

          // 4. The reveal, one present at a time.
          const step = items.length >= 13 ? 850 : items.length >= 9 ? 1000 : 1200;
          let cut = false;
          // Drum rolls (the owner, 10 Dec): every Krampus or ? box, which come last; else the
          // last present when it is worth more than any other; else, when two presents are
          // left and two or more players still wait to hear, one roll for the last two.
          const lastK = order.length - 1;
          const drums = new Set();
          order.forEach((i, k) => { if (items[i].k === 'krampus' || items[i].k === 'mystery') drums.add(k); });
          const end = order.length ? items[order[lastK]] : null;
          if (!drums.size && end && end.k === 'gift' && items.filter((o) => o.k === 'gift' && o.v === end.v).length === 1) drums.add(lastK);
          const pairK = !drums.size && order.length >= 2 && new Set([...res[order[lastK - 1]].who, ...res[order[lastK]].who]).size > 1 ? lastK - 1 : -1;
          if (pairK >= 0) drums.add(pairK);
          for (let k = 0; k < order.length && !cut; k++) {
            const i = order[k];
            const r = res[i];
            const roll = drums.has(k);
            const last = roll && k !== pairK; // a roll for this present alone
            if (roll) {
              const hop = k === pairK ? [i, order[lastK]] : [i];
              mgSay(root, k === pairK ? 'And the last two…' : `And ${what(items[i])}…`);
              for (const j of hop) {
                const whole = root && root.mg && root.mg.boxes[j] && root.mg.boxes[j].querySelector('.mg-whole');
                if (whole) Motion.hop(whole, 0, { steps: 4, turn: 9 });
              }
              api.sound('drumroll');
              if (!(await wait(1100))) cut = true;
            }
            if (cut) break;
            mgShow(root, i, r);
            mgSay(root, `${r.tv}${last && !r.who.length ? ' It sits there sadly.' : ''}`);
            // The last one comes after a drum roll, and its sound ends the roll. When nobody
            // grabbed it, it sits there sadly: the low string.
            if (r.sound || last) api.sound(r.sound || 'sad');
            if (!(await wait(last ? 2000 : r.who.length ? step : 650))) cut = true;
          }
          if (over) return;
          // A skip shows every present as it ended, with no move.
          if (root && root.mg) for (const i of order) if (!(root.mg.done && root.mg.done.has(i))) mgShow(root, i, res[i], { quiet: true });

          // 5. The strip: who scored, and what the conflicts cost so far.
          for (const [pid, d] of delta) {
            if (!d) continue;
            api.score(pid, d);
            gains.set(pid, (gains.get(pid) || 0) + d);
          }
          for (const p of crew) if (!gains.has(p.pid)) gains.set(p.pid, 0);
          lost += lostNow;
          const others = (r, pid) => {
            const rest = r.who.filter((x) => x !== pid).map((x) => who(x).name);
            return rest.length > 3 ? `${rest.slice(0, 2).join(', ')} and ${rest.length - 2} more` : api.andList(rest);
          };
          for (const p of crew) {
            const i = picks.get(p.pid);
            const d = delta.get(p.pid) || 0;
            let text;
            if (i === undefined) text = 'You grabbed nothing.';
            else {
              const it = items[i];
              const r = res[i];
              if (it.k === 'gift') text = r.look === 'win' ? 'Nobody else grabbed it.' : `${others(r, p.pid)} grabbed it too.`;
              else if (it.k === 'mystery') text = `${r.look === 'rip' ? `${others(r, p.pid)} grabbed it too. ` : ''}The ? box held ${box.name}.`;
              else if (it.k === 'sack') {
                const k = r.who.length;
                text = r.look === 'win' ? `Quorum! ${k} of you opened the sack.`
                  : k === 1 ? `Nobody joined you on the sack, and it needed ${sack.q}.` : `Only ${k} of you grabbed the sack, and it needed ${sack.q}.`;
              } else if (r.look === 'push') text = r.amt ? `Force push! You took ${r.amt} from ${who(r.victim).name}.` : 'Force push, but there was nothing to take.';
              else text = `${others(r, p.pid)} grabbed it too.`;
            }
            if (robbed.has(p.pid)) text += ` ${items.some((it) => it.two) ? 'A' : 'The'} Krampus box took ${robbed.get(p.pid)} from you.`;
            const head = d ? signed(d) : i === undefined ? 'No grab' : res[i].look === 'rip' ? 'Merge conflict' : 'No points this time.';
            // Krampus took something: a real loss, red on the phone even when a grab made up for it
            ch.update(p, { phase: 'result', head, line: text, fail: robbed.has(p.pid) });
          }
          if (cuts) cuts.finish();
          mgSum(root);
          api.step(); // the points: a skip meant for the reveal doesn't cut them
          await wait(list.length > 4 ? 4000 : 3200);
        } finally {
          open = false;
          ch.close();
          api.timer(0);
        }
      }

      // ---------- The round ----------
      api.show(mgRules(api.players(), esc), { after: mgRulesAfter });
      await api.hold(10000);

      let played = 0;
      for (let g = 1; g <= GRABS && !over; g++) {
        const crew = api.players();
        if (!crew.length) break;
        await grab(g, PLAN[g - 1], crew, GRABS, `Grab ${g} of ${GRABS}`);
        played = g;
      }
      // The extra grabs, each when the room votes for it.
      for (const [e, plan] of EXTRA.entries()) {
        if (over || played < GRABS + e) break;
        if (!(await api.extra(plan.vote(api.players().length)))) break;
        const crew = api.players();
        if (!crew.length) break;
        await grab(GRABS + e + 1, plan, crew, GRABS + e + 1, plan.corner);
        played = GRABS + e + 1;
      }
      if (over) return;

      // The round's best merger, and what the conflicts cost.
      const best = Math.max(0, ...gains.values());
      const top = best > 0 ? [...gains].filter(([, d]) => d === best).map(([pid]) => who(pid)) : [];
      for (const p of top) api.award?.('Best merger', p.pid, `${best} points from grabs`);
      const pile = pileUp ? `The biggest pile-up was ${pileUp.n} elves on ${pileUp.what} ${pileUp.when}.` : '';
      api.show(mgEnd({ top, best, lost, pile, played }, esc));
      api.sound('win');
      const bestNames = api.andList(top.slice(0, 4).map((p) => p.name));
      for (const p of api.players()) {
        const mine = gains.get(p.pid) || 0;
        api.view(p, top.includes(p)
          ? api.wait('Best merger!', `You gained ${fmt(mine)} points in this round.`, 'win')
          : api.wait(mine ? `${signed(mine)} this round` : 'No points this round', top.length ? `${bestNames} gained the most.` : 'Look at the TV.', mine > 0 ? 'win' : 'loss'));
      }
      await wait(6500);
    },
  };

  // Test players grab a random present after 1-8 s, and sometimes switch once.
  // The quorum sack is popular with them, so it reaches its quorum now and then.
  KINDS.grab = {
    live(view) {
      const items = Array.isArray(view.items) ? view.items : [];
      if (!items.length) return [];
      const sack = items.findIndex((it) => it && it.k === 'sack');
      const choose = () => (sack >= 0 && Math.random() < 0.45 ? sack : Math.floor(Math.random() * items.length));
      const first = choose();
      const t1 = 1000 + Math.random() * 7000;
      const out = [[t1, { pick: first }]];
      if (items.length > 1 && Math.random() < 0.35) {
        let next = choose();
        if (next === first) next = (first + 1 + Math.floor(Math.random() * (items.length - 1))) % items.length;
        out.push([Math.min(t1 + 1500 + Math.random() * 3500, 11000), { pick: next }]);
      }
      return out;
    },
  };
})();
