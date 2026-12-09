// Gift Race Condition on the phone (kind 'tap'): one big key, COMMIT. The TV says
// when it is ready, locked, done or in conflict; the phone sends the moment of the
// tap in TV time (startSync and tvTime in phone.js measure it).
// The view: { kind: 'tap', id, state, attempt, target, n, note, how }. how says, in a
// conflict, what happened to this phone's own present: 'torn' for the two who tapped
// together, 'fell' for those whose present was on the sleigh, '' for the rest.
//
// In paper, one screen for the whole race: your own present with your hat on it stands
// over the key, as it stands on the sleigh on the TV. When you have loaded it, a straw
// sticker says which present it was. In a conflict the two who tapped see it torn in two
// and stamped CONFLICT, a present that was on the sleigh falls over, and one still in
// your hands stays as it is. While the mutex holds everyone back, a paper padlock hangs
// on it, the same padlock as on the TV. The pieces only some states need are cut the
// first time they are needed.
'use strict';

// The round's own shapes, for both pages (index.html loads this file too): the long, low
// sleigh, and the present each player loads, a birch box with a snow ribbon and the hat of
// whoever loaded it where the bow would be. Straw means the answer and points (plan 2.2),
// so neither has any. A present tears with coarse teeth, which read as torn from the sofa.
// Cut as <p-shape name="gr-sleigh"> and <p-shape name="gr-gift" half="left">.
if (typeof Shapes !== 'undefined') {
  Shapes.add({
    'gr-sleigh': { w: 220, h: 80, parts: [
      ['birch', 'M16 72L192 72C206 72 211 62 203 56M52 56L52 72M112 56L112 72M172 56L172 72', { s: 4.5, cap: 'round' }],
      ['birch', 'M8 42C6 24 16 12 30 12L33 21C26 23 24 31 27 40L186 40L193 20L212 17L206 56L24 56C14 56 8 50 8 42Z'],
      ['snow', 'M27 45L204 43L203 49L27 51Z', { lift: 1 }],
    ] },
    'gr-gift': { w: 100, h: 74, tear: 'coarse', parts: [
      ['birch', 'M7 16L93 15L94 73L6 74Z'],
      ['birch', 'M2 2L98 1L99 19L1 20Z', { lift: 1.4 }],
      ['snow', 'M44 1L56 1L57 73L43 74Z', { lift: 0.9 }],
    ] },
  });
}

if (typeof VIEWS !== 'undefined') VIEWS.tap = (view) => {
  let state = view.state;
  let retry = null;
  let built = false; // the screen is on the table, so a change of state may move pieces
  const LINES = {
    wait: 'Read the rules on the TV.',
    ready: 'Pick a moment when nobody else is tapping.',
    done: 'You loaded a present.',
    locked: 'Locked for a second after each present.',
    bounced: 'Too soon after the last present. Tap again.',
    conflict: 'Merge conflict! Starting again…',
  };
  const goal = paint('span', '', '');
  const round = paint('span', '', '');
  const rule = paint('p', 'ph-text gr-rule', 'Everyone taps COMMIT once. Two taps together and the sleigh tips over.');
  const say = el('p', { class: 'ph-prompt p-paint gr-say', 'aria-live': 'polite' });
  const hat = el('p-hat', { player: 'me', seed: '611' });
  const gift = el('p-shape', { class: 'gr-gift', name: 'gr-gift', seed: '612', 'aria-label': 'Your present' }, hat);
  const box = el('div', { class: 'gr-box' }, gift);
  const pic = el('div', { class: 'gr-pic' }, box);
  // A buzz needs a page someone has touched: before that Chrome refuses it, and says so in
  // the console (a phone in the practice page's frame, before its first tap).
  const buzz = (pattern) => { if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(pattern); };
  const commit = mainKey('COMMIT', { seed: 616 });
  commit.classList.add('gr-commit');
  const go = (fn) => { if (built && moving()) painted().then(fn); };

  // The pieces only some states need, made the first time: the two halves of a torn
  // present, the CONFLICT stamp, the padlock and the sticker with your present's number.
  const extra = {};
  const piece = (k, make) => {
    if (!extra[k]) { extra[k] = make(); box.append(...[].concat(extra[k])); }
    return extra[k];
  };
  const shows = { torn: false, fell: false, lock: false, done: false };
  const tear = (on) => {
    if (on === shows.torn) return;
    shows.torn = on;
    const [a, b] = piece('halves', () => ['left', 'right'].map((half) => el('p-shape', { class: 'gr-half', name: 'gr-gift', half, seed: '612', 'aria-hidden': 'true' })));
    const stamp = piece('stamp', () => el('p-stamp', { class: 'gr-stamp', tilt: '-6', seed: '615' }, 'CONFLICT'));
    if (moving()) Motion.stopAll(box);
    for (const h of [a, b]) { h.style.opacity = on ? '' : '0.001'; if (h.at) h.at(); }
    gift.style.opacity = on ? '0.001' : '';
    (on ? a : gift).append(hat);
    stamp.style.opacity = on ? '' : '0.001';
    if (on) go(() => { if (shows.torn && a.isConnected) { Motion.tear(a, b, { apart: a.offsetWidth * 0.14, turn: 7 }); Motion.stamp(stamp, 2); } });
  };
  // A present that was on the sleigh falls over onto its side, its hat to the left, moved
  // right so that present and hat stay in the middle, its lowest edge where it stood.
  const fall = (on) => {
    if (on === shows.fell) return;
    shows.fell = on;
    if (!on) {
      if (moving()) Motion.stopAll(gift);
      const rest = gift.rest ? gift.rest() : 'none';
      gift.style.transform = rest === 'none' ? '' : rest;
      return;
    }
    const P = box.offsetWidth;
    const to = `translate(${(P * 0.28).toFixed(1)}px, ${(-P * 0.13).toFixed(1)}px) rotate(-84deg)`;
    if (built && moving()) painted().then(() => { if (shows.fell && gift.isConnected) Motion.fall(gift, to); });
    else gift.style.transform = to;
  };
  const lock = (on) => {
    if (on === shows.lock) return;
    shows.lock = on;
    const padlock = piece('lock', () => el('p-shape', { class: 'gr-lock', name: 'padlock', seed: '613', 'aria-label': 'Locked' }));
    // a piece that goes away mid-move goes at once: a move holds it in sight until it ends
    if (!on && moving()) Motion.stopAll(padlock);
    padlock.style.opacity = on ? '' : '0.001';
    if (on) go(() => { if (shows.lock && padlock.isConnected) Motion.drop(padlock, 0, { height: 12 }); });
  };
  const loaded = (want) => {
    const n = Number(view.n) || 0;
    const on = want && n > 0;
    if (on === shows.done) return;
    shows.done = on;
    const tag = piece('done', () => el('p-sticker', { class: 'gr-n', seed: '614' }, el('span')));
    const words = tag.querySelector(':scope > span');
    if (on && words.textContent !== `#${n}`) { words.textContent = `#${n}`; wake(tag); }
    if (!on && moving()) Motion.stopAll(tag);
    tag.style.opacity = on ? '' : '0.001';
    if (on) go(() => { if (shows.done && tag.isConnected) Motion.stick(tag); });
  };

  const show = (fresh = false) => {
    const n = Number(view.n) || 0;
    goal.textContent = `Load ${view.target} presents`;
    round.textContent = view.attempt ? `Attempt ${view.attempt}` : '';
    // while the tap is on its way, the line and the picture wait for the TV's word
    const line = state === 'done' && n ? `You loaded present #${n}.` : state === 'conflict' && view.note ? view.note : LINES[state];
    if (line !== undefined && say.textContent !== line) say.textContent = line;
    setOff(commit, !(state === 'ready' || state === 'bounced'));
    if (state === 'sending') return;
    const how = state === 'conflict' ? (view.how ?? 'torn') : '';
    tear(how === 'torn');
    fall(how === 'fell');
    lock(state === 'locked');
    loaded(state === 'done');
    if (state === 'bounced' && fresh) go(() => { if (gift.isConnected) Motion.hop(gift); });
  };

  commit.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (!(state === 'ready' || state === 'bounced')) return;
    const tap = { a: view.attempt, at: tvTime(e) };
    live(view.id, tap);
    state = 'sending';
    show();
    buzz(25);
    // No word from the TV: send the same tap again. It is still the same moment.
    clearTimeout(retry);
    retry = setTimeout(() => { if (shownId === view.id && state === 'sending') live(view.id, tap); }, 1500);
  });
  commit.addEventListener('contextmenu', (e) => e.preventDefault());
  onUpdate = (v) => {
    const fresh = v.state !== state || v.state === 'bounced';
    view = v;
    state = v.state;
    if (state === 'conflict') buzz([80, 60, 80]);
    show(fresh);
  };

  // The present takes the room the words and the key leave, with room above it for its hat.
  const fit = () => {
    if (!pic.isConnected) return;
    const most = paper ? Paper.num('--gr-ph-gift', 230) : 230;
    const P = Math.max(64, Math.floor(Math.min(pic.clientWidth * 0.62, pic.clientHeight / 1.42, most)));
    if (box.style.width === `${P}px`) return;
    box.style.width = `${P}px`;
    box.style.marginTop = `${Math.round(P * 0.56)}px`;
    box.style.setProperty('--hat', (P / 92).toFixed(3));
    wake(box);
  };
  show();
  paperScreen(el('div', { class: 'ph-screen gr-tap' },
    el('div', { class: 'ph-meta' }, goal, round),
    rule,
    pic,
    say,
    commit), { after: fit });
  built = true;
  if (window.ResizeObserver) new ResizeObserver(fit).observe(pic);
  startSync(view.id);
};
