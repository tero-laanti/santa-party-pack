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

// The present and the padlock, cut as the TV cuts them. The phone has no shapes.js, so the
// round brings its own two: the present of race.js and the padlock of shapes.js.
const grpCircle = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const GRP_SHAPES = {
  gift: { w: 100, h: 74, parts: [
    ['birch', 'M7 16L93 15L94 73L6 74Z'],
    ['birch', 'M2 2L98 1L99 19L1 20Z', { lift: 1.4 }],
    ['snow', 'M44 1L56 1L57 73L43 74Z', { lift: 0.9 }],
  ] },
  padlock: { w: 90, h: 104, parts: [
    ['snow', 'M27 50L27 32A18 18 0 0 1 63 32L63 50', { s: 9 }],
    ['straw', `M12 46L78 45L79 100L11 101Z${grpCircle(45, 68, 7)}M41 72L49 72L52 88L38 88Z`, { eo: true, lift: 2 }],
  ] },
};
const grpTraced = new Map();
// The layers of a shape for Paper.paintPiece, as race.js (grLayers) and shapes.js make them.
function grpLayers(name, o) {
  const sh = GRP_SHAPES[name];
  const k = (o.width || sh.w) / sh.w;
  const seed = o.seed || Paper.hash(name);
  const R = Paper.RNG(seed);
  const edge = Math.min(Paper.env.edge, Math.max(0.35, k) * Paper.env.edge);
  const tear = () => {
    const Rt = Paper.RNG(Paper.hash(`tear|${name}`));
    const pts = [];
    let drift = 0;
    for (let y = -4; y < sh.h * k + 8; y += Rt.range(4, 9)) {
      drift = drift * 0.75 + Rt.sym(3.2);
      pts.push([sh.w * k / 2 + drift + Math.sin(y / 14) * 3, y]);
    }
    return pts;
  };
  const cut = sh.parts.map((part, i) => {
    const key = `${name}|${i}|${k.toFixed(3)}|${o.half || ''}`;
    if (!grpTraced.has(key)) {
      const line = o.half ? tear() : null;
      grpTraced.set(key, Paper.trace((g) => {
        if (line) {
          const x = o.half === 'left' ? -8 : sh.w * k + 8;
          g.beginPath();
          g.moveTo(x, -8);
          for (const p of line) g.lineTo(p[0], p[1]);
          g.lineTo(x, sh.h * k + 8);
          g.closePath();
          g.clip();
        }
        g.scale(k, k);
        const [, d, opt = {}] = part;
        const path = new Path2D(d);
        if (opt.s) { g.lineWidth = opt.s; g.lineCap = opt.cap || 'butt'; g.lineJoin = 'round'; g.stroke(path); } else g.fill(path, opt.eo ? 'evenodd' : 'nonzero');
      }, sh.w * k, sh.h * k, { scale: k < 0.8 ? 4 : 2, eps: k < 0.8 ? 0.55 : 1.05 }));
    }
    return grpTraced.get(key);
  });
  const jit = Math.min(0.6, 0.6 * k);
  const out = [];
  sh.parts.forEach((part, i) => {
    if (!cut[i].length) return;
    const opt = part[2] || {};
    const first = out.length === 0;
    out.push({
      polys: cut[i].map((p) => p.map((q) => [q[0] + R.sym(jit), q[1] + R.sym(jit)])),
      paper: part[0],
      lift: (opt.lift ?? (first ? 2 : 1.3)) * Math.max(0.5, Math.min(1.3, k)),
      ao: first ? 0.13 : 0.08, aoBlur: first ? 6 * Math.min(1, k) : 3, seed: seed + i * 13, wave: 0.05, edge,
    });
  });
  return out;
}
// <gr-shape name half seed>: a <p-shape> cut from the two shapes above (race.js defines the
// same part on the TV, from its own shapes).
function grpDefine() {
  const Shape = typeof customElements !== 'undefined' && customElements.get('p-shape');
  if (!Shape || customElements.get('gr-shape')) return;
  customElements.define('gr-shape', class extends Shape {
    frame() {
      const sh = GRP_SHAPES[this.getAttribute('name')] || null;
      this._shape = sh;
      if (sh) this.style.aspectRatio = `${sh.w} / ${sh.h}`;
    }
    paint() {
      if (!this._shape) return;
      this.put(Paper.paintPiece(grpLayers(this.getAttribute('name'), { width: this._w, seed: this._seed + 6100, half: this.getAttribute('half') }), this.light()));
    }
  });
}

VIEWS.tap = (view) => {
  grpDefine();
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
  const gift = el('gr-shape', { class: 'gr-gift', name: 'gift', seed: '612', 'aria-label': 'Your present' }, hat);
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
    const [a, b] = piece('halves', () => ['left', 'right'].map((half) => el('gr-shape', { class: 'gr-half', name: 'gift', half, seed: '612', 'aria-hidden': 'true' })));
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
    const padlock = piece('lock', () => el('gr-shape', { class: 'gr-lock', name: 'padlock', seed: '613', 'aria-label': 'Locked' }));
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
