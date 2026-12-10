// Fetch Request: a fetch race.
// The first elf to bring the item to the table by the TV lights a candle on the tree.
// The host judges on their phone. The items come one at a time, in a random order.
// Change them here (up to ten, one candle each): what, an optional note, and the paper
// shape that shows it (a name from paper/shapes.js).
//
// In paper (plan 5.1), built as Santa's Census is (census.js explains how):
// - The rules card is the round kit's: three tags on one twine, the points on a sticker.
// - Each item lies on a torn birch strip at the top, "Bring a sock!", and the item itself
//   lies cut out of paper on the right. On the left stands a paper spruce with a candle
//   for every item: a lit one for each item found so far, and a bare stub of a candle for
//   the rest. While the host judges, the head tonttu's note says what the item must not be,
//   when it has a note.
// - When the host has judged, on the same scene: a find gets the next candle on the tree,
//   the strip is stamped 200 OK and the finder's straw tag lands with the points. Nobody
//   gets the stamp 404 NOT FOUND and one dry line.
// - At the end the tree stands with every candle it got. The count of lit candles is the
//   one big straw thing, a full tree gets its star, and who lit the most get straw tags.
// The tree keeps its place from item to item: after the first item it isn't dropped in
// again, so only what is new comes down. While the host judges, everything stays above
// y 830 (--fr-floor), so it also clears the plan's 250 px foot.
// The phones use the frame's own screens: a wait, the host's choice and a result.
// The look is fetch.css. Every class of its own starts with fr-.
'use strict';

const FETCH_ITEMS = [
  { what: 'a sock', shape: 'sock' },
  { what: 'a laptop', note: 'NOT the game laptop!', shape: 'laptop' },
  { what: 'an empty Vichy can', shape: 'can' },
  { what: 'a spoon', shape: 'spoon' },
  { what: 'a Christmas ornament of any kind', shape: 'ornament' },
];
const FETCH_POINTS = 100;
const FETCH_SECONDS = 75; // the judge's time for each item; they tap "Nobody brought it" if it is not coming

// Where the candles stand on the spruce, in the units of its shape (100 wide, 104 high):
// x of the candle's middle, y of its foot, on the lower edges of the three tiers. Five or
// fewer stand top, two and two; up to ten fill the tiers two, three and five.
const FR_FIVE = [[50, 31], [35, 60], [65, 60], [26, 91], [74, 91]];
const FR_TEN = [[42, 31], [58, 31], [30, 60], [50, 60], [70, 60], [18, 91], [34, 91], [50, 91], [66, 91], [82, 91]];
const frSlots = (n) => (n <= 5 ? FR_FIVE : FR_TEN).slice(0, Math.min(n, 10));

const frPx = (v) => `${Math.round(v * 10) / 10}px`;
const frNum = (name, or) => Paper.num(name, or);

// ---------- The tree ----------
// The paper spruce, and a candle for each item: lit for the ones found (lit[k] true), a
// bare stub for the others. o.hidden: the slot whose lit candle is cut now, out of sight,
// for the reveal (class fr-next). o.star: a full tree gets the straw star on its top.
function frTree(n, lit, o = {}) {
  const W = frNum('--fr-tree', 500);
  const C = frNum('--fr-candle', 46);
  const u = W / 100;
  const H = W * 104 / 100;
  const pieces = [];
  frSlots(n).forEach(([sx, sy], k) => {
    const x = sx * u;
    const foot = sy * u;
    const seed = 6200 + k * 17;
    if (lit[k]) {
      pieces.push(`<p-shape class="fr-candle" name="candle" size="${C}" tilt="${[-1.2, 0.8, -0.5, 1.1, -0.9][k % 5]}" seed="${seed}" style="left:${frPx(x - C / 2)};top:${frPx(foot - C * 106 / 60)}"></p-shape>`);
      return;
    }
    // the stub: the candle's body, with no flame, cut from birch in shade so it reads as unlit
    pieces.push(`<p-sheet class="fr-stub" dull lift="1.2" tilt="${[0.6, -0.8, 1, -0.4, 0.7][k % 5]}" seed="${seed + 1}" style="left:${frPx(x - C * 13 / 60)};top:${frPx(foot - C * 64 / 60)};width:${frPx(C * 26 / 60)};height:${frPx(C * 64 / 60)}"></p-sheet>`);
    if (o.hidden === k) pieces.push(`<p-shape class="fr-candle fr-next" name="candle" size="${C}" tilt="${[-1.2, 0.8, -0.5, 1.1, -0.9][k % 5]}" seed="${seed}" style="opacity:0.001;left:${frPx(x - C / 2)};top:${frPx(foot - C * 106 / 60)}"></p-shape>`);
  });
  const S = frNum('--fr-star', 116);
  const star = o.star ? `<p-shape class="fr-star" name="star" size="${S}" tilt="-3" seed="6190" style="left:${frPx(50 * u - S / 2)};top:${frPx(3 * u - S * 0.62)}"></p-shape>` : '';
  return `<div class="fr-tree" style="width:${frPx(W)};height:${frPx(H)}">
      <p-shape class="fr-spruce" name="spruce" size="${W}" tilt="0.3" seed="6100"></p-shape>
      ${pieces.join('')}${star}
    </div>`;
}

// ---------- The scenes ----------

// The rules card (plan 3.2, Kit.rulesCard): three birch tags on one twine with a straw
// numeral beside each, the points on a straw sticker, and the screen's one stamp.
function frRules(n) {
  return Kit.rulesCard({
    cls: 'fr fr-rules',
    title: 'Fetch Request',
    corner: Kit.corner(n, 0, `${n} items`),
    rules: ['Fetch what the TV shows.', 'First to the table by the TV wins.', 'Each find lights a candle.'],
    stamp: 'NO RUNNING',
    stampInk: true,
    points: [`+${FETCH_POINTS} a candle`],
    prop: 'spruce',
    seed: 300,
  });
}

// One item while the host judges: the item on its strip, the tree, and the item itself
// cut out on the right, with what to do under it. The stamps of the reveal lie in the
// strip's end out of sight, the next candle in the tree, and the rest comes later into
// .fr-later.
function frAsk(s, esc) {
  // as tall as --fr-item, less the room the head tonttu's note takes when there is one
  const C = frNum('--fr-item', 360) - (s.item.note ? frNum('--fr-item-noted', 90) : 0);
  const sh = (typeof Shapes !== 'undefined' && Shapes.get(s.item.shape)) || { w: 100, h: 100 };
  const w = Math.round(Math.min(frNum('--fr-item-w', 380), C * sh.w / sh.h));
  return `<div class="p-scene fr fr-ask" style="--candle-x:28%;--candle-y:52%">
    <p-word class="p-title" seed="41">Fetch Request</p-word>
    ${Kit.corner(s.of, s.i + 1, `Item ${s.i + 1} of ${s.of}`)}
    <div class="fr-body">
      <p-sheet class="fr-strip" torn tilt="-0.3" seed="${501 + s.i}"><span class="fr-st">Bring ${esc(s.item.what)}!</span><span class="fr-slot"><p-stamp ink class="fr-ok" tilt="-5" seed="91" style="opacity:0.001">200 OK</p-stamp><p-stamp class="fr-none" tilt="-4" seed="92" style="opacity:0.001">404 NOT FOUND</p-stamp></span></p-sheet>
    </div>
    ${frTree(s.of, s.lit, { hidden: s.i })}
    <div class="fr-want">
      <p-shape class="fr-item" name="${esc(s.item.shape)}" size="${w}" tilt="${s.item.shape === 'ornament' ? -14 : s.i % 2 ? 2 : -2}" seed="${6300 + s.i * 7}"></p-shape>
      ${s.item.note ? `<p-sheet class="fr-note" paper="spruce" tilt="1.4" lift="2.8" seed="${2240 + s.i}">${esc(s.item.note)}</p-sheet>` : ''}
      <div class="fr-say p-paint">First to the table by the TV lights a candle.</div>
      <div class="fr-later"></div>
    </div>
  </div>`;
}

// The pieces of an ask scene that only the reveal brings in. The tree, after the first
// item, is simply there: it stood in the same place on the last scene.
function frSkip(root, again) {
  return [...root.querySelectorAll('.fr-slot, .fr-next, .fr-later'), again ? root.querySelector('.fr-tree') : null].filter(Boolean);
}

// The reveal of one item, laid on its own scene. winner: the player, or null. Returns once
// every piece is cut and moving: the stamp on the strip, the candle on the tree, and the
// finder's straw tag with the points where the line about what to do was. Nobody gets the
// other stamp and one dry line there.
async function frReveal(root, item, winner, api) {
  if (!root || !root.isConnected) return;
  const { esc } = api;
  const say = root.querySelector('.fr-say');
  const box = root.querySelector('.fr-later');
  box.style.top = frPx(say.offsetTop);
  box.innerHTML = winner
    ? `<div class="fr-first p-paint">First to the table</div>
       <p-tag class="large fr-tag" player="${esc(winner.pid)}" paper="straw" seed="8301"><span class="name" data-fit="40">${esc(winner.name)}</span><p-sticker seed="8611">+${FETCH_POINTS}</p-sticker></p-tag>`
    : `<div class="fr-nobody p-paint">Nobody brought ${esc(item.what)}.</div>`;
  const parts = [...box.children];
  for (const el of parts) el.style.opacity = '0.001';
  const tag = box.querySelector('.fr-tag');
  if (tag) for (const el of [tag, ...tag.querySelectorAll('p-sticker')]) el.style.opacity = '0.001';
  Parts.fitNames(box);
  await Parts.painted();   // the one tag is cut while nothing moves
  if (!root.isConnected) return;
  Motion.vanish(say);
  const stamp = root.querySelector(winner ? '.fr-ok' : '.fr-none');
  stamp.style.opacity = '';
  Motion.stamp(stamp, 2);
  if (winner) {
    Kit.bring(root.querySelector('.fr-next'), 0, 'drop', { height: 14 }).then(() => {
      const stub = root.querySelector('.fr-next') && root.querySelector('.fr-next').previousElementSibling;
      if (root.isConnected && stub && stub.classList.contains('fr-stub')) stub.style.visibility = 'hidden';
    });
    const label = box.querySelector('.fr-first');
    label.style.opacity = '';
    Motion.appear(label, 4);
    Kit.bring(tag, 5);
    Kit.bring(tag.querySelector('p-sticker'), 9, 'stick');
  } else {
    const line = box.querySelector('.fr-nobody');
    line.style.opacity = '';
    Motion.appear(line, 4);
  }
}

// The tree as it ended: the count of lit candles is the one big straw thing, a full tree
// gets its star, and who lit the most stand on straw tags threaded on one twine.
function frEnd(o, esc) {
  const size = o.stars.length === 1 ? 'large' : o.stars.length > 4 ? 'small' : '';
  const tags = o.stars.map((p, k) => `<p-tag${size ? ` class="${size}"` : ''} player="${esc(p.pid)}" paper="straw" seed="${8300 + k * 23}"><span class="name" data-fit="${size === 'small' ? 40 : 44}">${esc(p.name)}</span></p-tag>`).join('');
  const dark = o.of - o.lit;
  const line = o.full ? 'The tree is lit!' : o.lit ? `${dark} ${dark === 1 ? 'candle stays' : 'candles stay'} dark.` : 'The tree stays dark.';
  return `<div class="p-scene fr fr-end" style="--candle-x:28%;--candle-y:50%">
    <p-word class="p-title" seed="41">Fetch Request</p-word>
    ${Kit.corner(o.of, o.of, `After ${o.of} items`)}
    ${frTree(o.of, o.lights.map(Boolean), { star: o.full })}
    <div class="fr-tally${tags ? '' : ' fr-dark'}">
      <div class="fr-count"><p-word class="fr-num" paper="straw" seed="78">${o.lit}</p-word><p-word class="fr-of" seed="79">of ${o.of} candles lit</p-word></div>
      ${line ? `<div class="fr-line p-paint">${line}</div>` : ''}
      ${tags ? `<div class="fr-best">
        <div class="fr-label p-paint">${esc(o.label)}</div>
        <p-cord seed="8150">${tags}</p-cord>
      </div>` : ''}
    </div>
  </div>`;
}

ROUNDS.fetch = {
  id: 'fetch',
  name: 'Fetch Request',
  blurb: 'Be first to bring each item to the table by the TV.',
  intro: [
    "The office tree has lost its lights, and Facilities have closed their tickets until January, so it's up to you.",
    'When an item appears on the TV, go and fetch one. The first elf to put it on the table by the TV lights one more candle on the tree.',
  ],
  mins: 3,
  on: true,
  kind: 'round',
  async run(api) {
    const { esc } = api;
    // The host judges. If the host's phone changes hands mid-round, so does the judging.
    const judgeNow = () => api.host() || api.players().find((p) => p.bot) || null;
    let judge = judgeNow();
    if (!judge) return;
    const items = api.shuffle(FETCH_ITEMS);
    const lights = []; // the winner of each item, or null

    api.show(frRules(items.length));
    await api.hold(8000);

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      judge = judgeNow();
      if (!judge) break;
      const s = { item, i, of: items.length, lit: items.map((_, k) => !!lights[k]) };
      const root = api.show(frAsk(s, esc), {
        after: (scene) => Kit.fitStrip(scene.querySelector('.fr-strip'), '.fr-st', { lines: 1, least: 44 }),
        skip: (scene) => frSkip(scene, i > 0),
      });
      api.sound('go');
      // In name order, so the judge finds the winner quickly. "Nobody brought it" lies apart
      // under the names, where the judge's thumb is.
      const crew = [...api.players()].sort((a, b) => a.name.localeCompare(b.name, 'fi'));
      for (const p of crew) {
        if (p !== judge) api.view(p, api.wait('Go fetch', `Bring ${item.what} to the table by the TV.${item.note ? ` ${item.note}` : ''}`));
      }
      const got = await api.ask([judge], () => ({
        kind: 'choice',
        prompt: `Who brought ${item.what} to the table first?`,
        // Not just "Nobody", which could also be someone's name. It lies apart, under the
        // names, as a tag of its own, and each name has its hat.
        options: ['Nobody brought it', ...crew.map((p) => p.name)],
        apart: 1,
        hats: [null, ...crew.map((p) => ({ colour: p.color, answers: p.answers ? Doll.code(p.answers) : '' }))],
      }), { seconds: FETCH_SECONDS });
      const choice = got.get(judge.pid);
      const winner = choice !== undefined && choice > 0 && choice <= crew.length ? crew[choice - 1] : null;
      lights[i] = winner ? winner.pid : null;
      if (winner) {
        api.score(winner.pid, FETCH_POINTS);
        api.sound('win');
      } else api.sound('sad');
      const shown = frReveal(root, item, winner, api);
      for (const p of crew) {
        api.view(p, api.wait(winner === p ? `+${FETCH_POINTS}` : winner ? `${winner.name} was first` : 'Nobody brought it', winner === p ? 'You lit a candle on the tree.' : 'Look at the TV.', winner === p ? 'win' : 'plain'));
      }
      await shown;
      await api.sleep(3500);
    }

    // The whole tree, and who lit the most. The star shines only on a tree with every candle lit.
    const lit = lights.filter(Boolean).length;
    const full = lit === items.length;
    const counts = new Map();
    for (const pid of lights) if (pid) counts.set(pid, (counts.get(pid) || 0) + 1);
    const most = Math.max(0, ...counts.values());
    const stars = [...counts].filter(([, n]) => n === most && most > 0).map(([pid]) => api.get(pid)).filter(Boolean);
    for (const p of stars) api.award?.('Fastest fetcher', p.pid, `${most} ${most === 1 ? 'candle' : 'candles'} lit`);
    const label = most === 1 ? (stars.length > 1 ? 'One candle each' : 'Lit the only candle') : `Lit the most, ${stars.length > 1 ? `${most} each` : `${most} of ${items.length}`}`;
    api.show(frEnd({ of: items.length, lights, lit, full, stars, label }, esc));
    api.sound('win');
    await api.sleep(6000);
  },
};
