// The lobby (kind 'deck'): cut out your tonttu. North Pole HR asks seven questions,
// one at a time, three answers each, and every answer cuts something on your tonttu,
// here and on the TV. Each answer goes to the TV at once as { t: 'orn', answers }.
// phone.js keeps them in deckAnswers while the lobby is up, and sends them again after
// a reconnect, and keeps them with the room (myAnswers) for your hat all night.
//
// The lobby view from the TV: { kind: 'deck', id, answers, radar, colour }.
//   answers  what the TV kept of your answers, seven of 0, 1, 2 or null. An older TV
//            sends bits, its six digits, and those count only when all six are in.
//   radar    null, { alone }, { twins: [names] } or { near, d }: who else cut the same tonttu.
//   colour   your hat: a seat from 0, a token such as --hat-3, or a colour. Your own
//            colour from the header when it isn't there.
'use strict';

const deck = { change: -1, radar: null, snips: [], busy: null };

// What the TV kept for you, as seven answers.
function deckGiven(view) {
  if (Array.isArray(view.answers) || typeof view.answers === 'string') return Doll.read(view.answers);
  const b = typeof view.bits === 'string' ? [...view.bits].map(Number) : view.bits;
  if (Array.isArray(b) && b.length >= 6 && b.slice(0, 6).every((x) => x === 0 || x === 1)) return Doll.fromBits(b);
  return Doll.read(null);
}

VIEWS.deck = (view) => {
  // Where the answers start: what the TV kept, or else what this phone kept, or nothing yet.
  const given = deckGiven(view);
  const kept = myAnswers || loadAnswers();
  const start = given.some((x) => x !== null) ? given : kept || given;
  deckAnswers = Doll.read(start);
  myHat = hatOf(view.colour) || myHat;
  saveAnswers(deckAnswers.slice());
  if (Doll.code(deckAnswers) !== Doll.code(given)) tellAnswers();
  deck.change = -1;
  deck.radar = view.radar || null;
  deck.snips = [];
  clearTimeout(deck.busy);
  deck.busy = null;
  // The TV sends the lobby again whenever someone joins or answers: only the radar
  // and your hat colour can be news here. Your answers are this phone's.
  onUpdate = (v) => {
    const hat = hatOf(v.colour);
    if (hat && JSON.stringify(hat) !== JSON.stringify(myHat)) { myHat = hat; meChanged(); recutElf(false); }
    if (JSON.stringify(v.radar || null) !== JSON.stringify(deck.radar)) { deck.radar = v.radar || null; showRadar(true); }
  };
  deckScreen();
};

// The question to show, or -1 when your tonttu is done.
const nextQuestion = () => (deck.change >= 0 ? deck.change : deckAnswers.findIndex((x) => x === null));
// Your tonttu is done, and you aren't changing it. The host's strip offers the rounds then.
const deckDone = () => !!deckAnswers && nextQuestion() < 0;

function deckScreen() {
  const i = nextQuestion();
  const box = el('div', { class: 'ph-elfbox' }, myElf());
  const root = el('div', { class: `ph-screen ph-deck${i < 0 ? ' done' : ''}` }, box, ...(i < 0 ? doneParts() : questionParts(i)));
  paperScreen(root, { after: () => fitElf(box, 150) });
  if (i < 0) showRadar(false);
  showStart();
}

// One question: where it is in the seven, the question, and three keys. The question is
// printed on the table in the cut letters, so it reads as a heading and not as a fourth key.
// Each question gets keys of its own, in a box of their own.
function questionParts(i) {
  const q = Doll.QUESTIONS[i];
  const was = deckAnswers[i];
  const keys = el('div', { class: 'ph-keys', role: 'group', 'aria-label': q.q });
  keys.append(...q.a.map((label, k) => key(label, {
    cls: 'option', seed: 700 + i * 10 + k, tilt: [-0.7, 0.5, -0.3][k], paper: deck.change >= 0 && was === k ? 'straw' : undefined,
    onclick: (e) => choose(i, k, e.currentTarget, keys),
  })));
  return [
    el('p', { class: 'ph-meta ph-hr-from p-paint' }, el('span', { text: 'North Pole HR' }), el('span', { text: `${i + 1} of ${Doll.N}` })),
    el('h2', { class: `ph-hr-q p-paint${q.q.length > 30 ? ' long' : ''}`, text: q.q }),
    keys,
  ];
}

// An answer: the key turns straw and goes down, the scissors take a snip off your tonttu,
// and it opens out again, cut the new way. "Windows" and "Dark" leave it as it was, and the
// snip and the straw key still say the answer was taken.
function choose(i, k, button, keys) {
  if (deck.busy) return;
  for (const b of keys.querySelectorAll('button')) { setOff(b, true, false); if (b !== button) b.face.removeAttribute('paper'); }
  button.face.setAttribute('paper', 'straw');
  deckAnswers[i] = k;
  saveAnswers(deckAnswers.slice());
  tellAnswers();
  recutElf(true);
  if (deck.change >= 0) deck.change = deck.change + 1 < Doll.N ? deck.change + 1 : -1;
  // The next question comes once the tonttu is open again.
  const slow = moving() && !Motion.still();
  deck.busy = setTimeout(() => { deck.busy = null; if (shownKind === 'deck') nextOne(); }, slow ? 5 * Motion.STEP : 150);
}

// The next question takes the place of this one. The tonttu and its offcuts stay where they lie.
function nextOne() {
  const root = $('#main .ph-deck');
  if (!root) { deckScreen(); return; }
  const i = nextQuestion();
  for (const old of root.querySelectorAll(':scope > :not(.ph-elfbox)')) old.remove();
  root.classList.toggle('done', i < 0);
  const parts = i < 0 ? doneParts() : questionParts(i);
  root.append(...parts);
  const box = root.querySelector('.ph-elfbox');
  fitElf(box, 150);
  // a snip that would now lie on the question falls off the table
  deck.snips = deck.snips.filter((s) => { if (s.isConnected && !(s.land > box.clientHeight - 2)) return true; s.remove(); return false; });
  if (i < 0) showRadar(false);
  showStart();
  // The new pieces drop in one step apart: the question first, then its keys.
  if (paper && moving()) {
    painted().then(() => {
      let lead = 0;
      for (const part of parts) {
        if (!part.isConnected || part.classList.contains('p-paint')) continue;
        for (const piece of part.classList.contains('p-piece') ? [part] : part.querySelectorAll('.ph-btn > .p-piece')) Motion.drop(piece, lead++, { steps: 4 });
      }
    });
  }
}

// Your tonttu is cut again with your answers, and opens out from its fold.
function recutElf(cut) {
  const box = $('#main .ph-deck .ph-elfbox');
  const old = box && box.querySelector(':scope > p-elf');
  if (!old) return;
  const elf = myElf(parseFloat(old.style.width) || 0);
  elf.hidden = old.hidden;
  if (cut) snip(box, old);
  old.replaceWith(elf);
  if (cut && paper && moving()) painted().then(() => { if (elf.isConnected) Motion.elf(elf, 0, { side: deckAnswers.filter((x) => x !== null).length % 2 ? 'right' : 'left', steps: 5, smooth: true }); });
}

// A snip of birch falls off beside the tonttu and stays on the table. The last three stay.
function snip(box, elf) {
  if (!paper || elf.hidden) return;
  const n = deckAnswers.filter((x) => x !== null).length + deck.snips.length;
  const R = Paper.RNG(9300 + n * 13);
  const w = elf.offsetWidth, h = elf.offsetHeight, x0 = elf.offsetLeft, y0 = elf.offsetTop;
  const side = n % 2 ? 1 : -1;
  const piece = el('p-sheet', { class: 'ph-snip', seed: String(9400 + n), cut: '3', tilt: '0', lift: '1', 'aria-hidden': 'true' });
  piece.style.left = `${(side > 0 ? x0 + w * 0.72 : x0 + w * 0.12).toFixed(1)}px`;
  piece.style.top = `${(y0 + h * (0.3 + R() * 0.2)).toFixed(1)}px`;
  piece.style.width = `${(12 + R() * 8).toFixed(1)}px`;
  piece.style.height = `${(7 + R() * 5).toFixed(1)}px`;
  box.append(piece);
  // it lands near the feet, and never below the box, where the question is
  const top = parseFloat(piece.style.top), tall = parseFloat(piece.style.height);
  const dy = Math.max(0, Math.min(h * 0.48 + R() * 12, box.clientHeight - 6 - top - tall));
  const dx = side * (w * 0.3 + R() * w * 0.2);
  piece.land = top + dy + tall;
  const to = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) rotate(${(side * (30 + R() * 80)).toFixed(0)}deg)`;
  painted().then(() => { if (!piece.isConnected) return; if (moving()) Motion.fall(piece, to, { smooth: true }); else piece.style.transform = to; });
  deck.snips.push(piece);
  while (deck.snips.length > 3) deck.snips.shift().remove();
}

// Your tonttu is done: where to look now, who else cut the same one, and a way to change it.
function doneParts() {
  const host = !!(me && me.host);
  return [
    el('p-sheet', { class: 'ph-done', tilt: '-0.6', seed: '760' },
      el('p', { text: 'Your tonttu is on the TV.' }),
      el('p', { class: 'ph-radar', role: 'status' })),
    paint('p', 'ph-text ph-center', host ? 'Pick the rounds below when everyone is in.' : 'The host starts the game when everyone is in.'),
    el('div', { class: 'ph-row middle' }, key('Change my answers', { seed: 770, tilt: 0.8, onclick: () => { deck.change = 0; nextOne(); } })),
  ];
}

// Who else cut the same tonttu. Twins get a stamp, and that's all: nobody gets points for it.
function showRadar(fresh) {
  const sheet = $('#main .ph-deck .ph-done');
  if (!sheet) return;
  const r = deck.radar;
  sheet.querySelector('.ph-radar').textContent = !r ? 'Looking for your twin…'
    : r.alone ? 'Nobody else has finished a tonttu yet.'
      : r.twins && r.twins.length ? `${joinAnd(['You', ...r.twins])} have the same tonttu.`
        : `Your closest match is ${r.near}, ${r.d} ${r.d === 1 ? 'answer' : 'answers'} apart.`;
  const twins = !!(r && r.twins && r.twins.length);
  let stamp = sheet.querySelector('p-stamp');
  if (twins && !stamp) {
    stamp = el('p-stamp', { seed: '761', tilt: '-5' }, 'HASH COLLISION');
    sheet.prepend(stamp);
    if (fresh && paper && moving()) painted().then(() => { if (stamp.isConnected) Motion.stamp(stamp); });
  } else if (!twins && stamp) stamp.remove();
}
