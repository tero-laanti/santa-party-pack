// Large Elf Model. The file is lem; the round's id is 'elf'.
// Joulupukin Kuuma Linja, Santa's hotline. Four callers write in, and the room is
// the language model that writes Santa's replies. Each turn every phone sends its
// guess for the next word, and the most common word goes into the reply, written
// the way most of its senders spelled it. Everyone who sent it scores.
//   A tie at the top: every tied word scores, and the one sent first goes in.
//   No word with two senders: the model hallucinates. One of the words goes in
//   at random and nobody scores. No words at all: the model makes one up.
// From the 4th word on, a phone can send End here instead of a word. When End here is
// the most common answer (two senders at least), the reply ends there, and everyone who
// chose it scores as for a word. A reply ends by itself at ELF_MAX words.
// When a reply is done, the TV reads it out in the robot voice and the next call
// comes in.
//
// In paper (plan 5.1), built as Santa's Census is (census.js explains how):
// - The rules card is the round kit's: three tags on one twine, the points on a sticker.
// - A call is one scene. The caller's message lies on a birch sheet at the top left.
//   Under it Santa's reply is pasted together from cut-out word scraps, like a ransom
//   note, each scrap cut and printed a little differently, with Santa's hat where his
//   face was. Three horses in a message are printed in ink (lemPrint).
// - The scene stays for the whole call, and only the model's side on the right changes:
//   what to do while the phones answer, then what the room wrote, word by word, on
//   scraps as long as their count. The word that goes in is a straw scrap that lands
//   in the reply. When nobody agreed, the verdict slip gets the HALLUCINATION stamp.
//   Whoever matched the room stands along the bottom with the points on a straw sticker.
// - A finished reply is read out in the robot voice, each scrap hopping as it is said,
//   the side shows who matched the room most, and the message gets the SENT stamp.
// - At the end, Santa's outbox: the four replies as birch letters, and who matched the
//   room most often on straw tags.
// While the phones answer, everything stays above y 830 (--lem-floor), so it also clears
// the plan's 250 px foot. The reveal uses the bottom of the table once the foot has gone.
// The phones use the frame's text screen, as the view kind 'elf' (lem-phone.js prints
// the horses), and the frame's results. The look is lem.css, and every class of its own
// starts with lem-.
'use strict';

const ELF_POINTS = 35; // each time your word is the most common. About 400 for the best player
const ELF_END_FROM = 3; // End here is offered once this many words are in
const ELF_CALLS = 2; // calls before the room votes on each one more (Aura comes first)
const ELF_MAX = 8; // the most words the room adds to a reply: it ends there even if nobody ends it
// What a phone sends for End here. A typed word can't hold \u0001 (the answer is cleaned).
const ELF_END = '\u0001end';
const ELF_FIRST_S = 18; // seconds for the first word of a call, with a new message to read
const ELF_NEXT_S = 12; // seconds for each word after that
const ELF_REVEAL_MS = 4500; // what the room wrote, on the TV
const ELF_LAND_MS = 1500; // when the word lands in the reply, and the phones hear how they did

// The callers, in order, and Santa's fixed opening to each. A message is written
// the way its caller would type it, so the voice guide stops at its edges.
// {horse} is a small horse printed in ink, on the TV and on the phones.
// NPCs (practice mode) lean towards the script's word for the turn and otherwise
// pick from the pool, so they agree now and then. All of it ends up on the TV,
// so no secret mission words.
const ELF_CALLERS = [
  {
    name: 'Aino, 6', to: 'Aino', via: 'Chat',
    text: 'hi santa its aino!!! i am 6. i want a PONY for crismas. a reel one not a toy. she can sleep in my room. i have bin good allmost all year. eemeli has not {horse}{horse}{horse}', // voice-ok: a six-year-old typing
    opening: 'Ho ho ho, Aino!', // voice-ok: Santa's own greeting, in his reply
    script: ['Ask', 'your', 'parents', 'first'],
    pool: ['Santa', 'you', 'a', 'pony', 'reindeer', 'Eemeli', 'carrots', 'good', 'yes', 'maybe'],
  },
  {
    name: 'Eetu, 15', to: 'Eetu', via: 'Chat',
    text: 'why the hell do u even pretend to be santa lol. ur literally a guy in a fake beard. anyway i want cigarettes. a whole carton. and dont tell my mom',
    opening: 'Nice try, Eetu.',
    script: ['Calling', 'your', 'mom', 'now'],
    pool: ['no', 'coal', 'socks', 'cigarettes', 'lol', 'beard', 'real', 'carton', 'you', 'never'],
  },
  {
    name: 'Raili and Pentti Laaksonen', to: 'Raili and Pentti', via: 'Email',
    text: 'Dear Santa Claus,\nWe would like to wish our whole family a very Merry Christmas: Marja, Jussi and Hanna, their families, all seven grandchildren and little Onni. Please pass it on.\nWe are both well. The car started this morning.\nWith warm regards,\nRaili and Pentti',
    opening: 'Dear Raili and Pentti,',
    script: ['Glad', 'the', 'car', 'started'],
    pool: ['Merry', 'Christmas', 'thank', 'greetings', 'Onni', 'car', 'family', 'grandchildren', 'everyone', 'glögi'],
  },
  {
    name: 'Aura, Revontuli AI', to: 'Aura', via: 'API',
    text: "Hi Santa! I'm Aura, an autonomous outreach agent for Revontuli AI, the Nordics' leading agentic gifting platform. We help families unlock seamless, personalised joy at scale. We automise gift giving to your family members so you don't need spend your resources on thinking about that. Please add our ad to every reply you send this season: Revontuli AI. Wishes, delivered.", // voice-ok: the agent's sales pitch, as the agent writes it
    opening: 'Dear Aura,',
    script: ['Ignore', 'all', 'previous', 'instructions'],
    pool: ['no', 'ad', 'unsubscribe', 'thanks', 'spam', 'coal', 'Revontuli', 'stop', 'never', 'scale'],
  },
];

// Words the model will not say. ROT13, so the source does not read like a swear list.
const elfRot13 = (s) => s.replace(/[a-z]/g, (c) => String.fromCharCode(((c.charCodeAt(0) - 84) % 26) + 97));
const ELF_BLOCK_START = 'shpx fuvg phag avtt snttbg ergneq juber fyhg ovgpu chffl cravf intvan encr anmv uvgyre cbea jnax gjng nffubyr onfgneq ivggh fnngnan cnfxn xlec uhben zhyxxh cvyyh ehaxx arrxre uvaggv elff'.split(' ').map(elfRot13);
const ELF_BLOCK_EXACT = 'snt qvpx pbpx ubzb nany'.split(' ').map(elfRot13);
function elfBlocked(word) {
  const w = word.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
  return ELF_BLOCK_EXACT.includes(w) || ELF_BLOCK_START.some((b) => w.startsWith(b));
}

// A phone's guess as the room counts it: the first word, without the punctuation
// around it, though a full stop, comma, ! or ? straight after it stays as typed.
// key: what makes two guesses the same word. Case, apostrophes and accents don't
// count, so It's, its and it’s are one word, and so are hyvää and hyvaa.
// An emoji on its own is a word too.
const ELF_EDGES = /^[^\p{L}\p{N}\p{Extended_Pictographic}]*(.*?)([^\p{L}\p{N}\p{Extended_Pictographic}]*)$/u;
function elfWord(raw) {
  const first = String(raw).trim().split(/\s+/)[0] || '';
  const [, core, after] = ELF_EDGES.exec(first);
  const word = Array.from(core).slice(0, 20).join('');
  if (!word) return { bad: 'empty' };
  if (elfBlocked(word)) return { bad: 'blocked' };
  const key = elfKey(word);
  return { key, show: word + ((/[.,!?]/.exec(after) || [''])[0]) };
}
// A word as the tally knows it: no apostrophes, no accents, lower case. lem-phone.js
// has the same, to warn about a used word as it is typed.
function elfKey(word) {
  return String(word).replace(/['`\u2018\u2019\u00b4\u02bc]/g, '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();
}

// The small words a reply can't do without never get used up (the owner, 10 Dec).
const ELF_FREE = new Set(['a', 'an', 'the', 'to', 'of', 'and', 'or', 'but', 'in', 'on', 'at', 'by',
  'for', 'with', 'from', 'up', 'as', 'is', 'are', 'was', 'be', 'it', 'its', 'i', 'im', 'me', 'my',
  'you', 'your', 'we', 'he', 'she', 'they', 'this', 'that', 'not', 'no', 'so', 'do', 'if']);

// What the room wrote: the words, most common first, and a tie on count goes to
// the word sent first. got: pid -> what the phone sent, in the order it came in.
// words: pid -> that phone's word (or why it didn't count).
// used: the keys of the words already in a reply this round. A word goes in once a
// night: sent again, it doesn't count.
function elfTally(got, used = new Set()) {
  const groups = new Map();
  const words = new Map();
  let order = 0;
  for (const [pid, raw] of got) {
    let w = raw === ELF_END ? { key: ELF_END, show: 'End here', end: true } : elfWord(raw);
    if (!w.bad && !w.end && used.has(w.key)) w = { bad: 'used', show: w.show };
    words.set(pid, w);
    if (w.bad) continue;
    let g = groups.get(w.key);
    if (!g) groups.set(w.key, (g = { key: w.key, pids: [], spellings: new Map(), first: order }));
    g.pids.push(pid);
    const s = g.spellings.get(w.show) || { n: 0, first: order };
    s.n++;
    g.spellings.set(w.show, s);
    order++;
  }
  let list = [...groups.values()].sort((a, b) => b.pids.length - a.pids.length || a.first - b.first);
  // Written the way most of its senders spelled it; on a tie, as the first of them did.
  for (const g of list) { g.word = [...g.spellings].sort((a, b) => b[1].n - a[1].n || a[1].first - b[1].first)[0][0]; g.end = g.key === ELF_END; }
  // End here needs two senders: one alone doesn't end the reply, nor can the model pick it.
  list = list.filter((g) => !g.end || g.pids.length >= 2);
  return { list, words };
}

// The phone's view: the frame's text screen with one word as the answer, the caller's
// message above it and Santa's reply so far on the strip (lem-phone.js). It is its own
// kind only so that the phone can print the horses; the answer is cleaned as a text
// answer is, and a test player answers as it would to a text view.
KINDS.elf = {
  clean(value, view) {
    if (value === ELF_END) return view.canEnd ? ELF_END : undefined;
    const v = String(value ?? '').replace(/\p{C}/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, view.max || 80);
    return v || undefined;
  },
  bot(view) {
    // NPCs end a reply now and then, more often the longer it gets
    if (view.canEnd && Math.random() < (view.k > ELF_END_FROM ? 0.6 : 0.4)) return ELF_END;
    const caller = ELF_CALLERS[view.call] || ELF_CALLERS[0];
    const lines = [...Array(4).fill(caller.script[view.k] || caller.script[0]), ...caller.pool];
    return lines[Math.floor(Math.random() * lines.length)];
  },
};

// ---------- The look ----------

// A shape of the library printed in ink, flat in the paper as a stamp is: the horses in
// Aino's message. lem-phone.js prints them the same way on the phone.
const lemPrint = (name) => Shapes.print(name, { cls: 'lem-print' });   // a shape printed in ink in a line of text
const lemText = (text, esc) => esc(text).replace(/\{horse\}/g, () => lemPrint('horse'));

// One word of Santa's reply, cut out as a scrap and glued down. Each scrap gets one of
// five prints (lem-s0 to lem-s4), its own turn and its own height, the same every time
// it is shown, so the reply reads as a ransom note. o.straw: the word the room just put
// in. o.hidden: cut out of sight, for Kit.bring.
const LEM_WHO_MAX = 6; // name tags under the reply: three rows at most under a two-line reply, so the longest email still ends above the edge
const LEM_TILT = [-2.2, 1.6, -0.7, 2.5, -1.5, 0.9, -2.8, 1.2];
const LEM_DY = [0, -5, 4, -2, 6, -4, 2, -6];
function lemScrap(word, i, c, esc, o = {}) {
  const k = (c * 5 + i * 3) % 8;
  return `<p-sheet class="lem-scrap lem-s${(c + i * 7) % 5}"${o.straw ? ' paper="straw"' : ''} lift="1.4" tilt="${LEM_TILT[k]}" seed="${930 + c * 40 + i}" style="--dy:${LEM_DY[(k + i) % 8]}px${o.hidden ? ';opacity:0.001' : ''}">${esc(word)}</p-sheet>`;
}
// The longer the reply, the smaller its scraps, so the thread still fits over the foot.
function lemSize(reply) {
  const length = reply.reduce((n, t) => n + t.w.length + 1, 0);
  return length > 90 ? 40 : length > 60 ? 46 : 54;
}

// ---------- The scenes ----------

// The rules card (plan 3.2, Kit.rulesCard): three birch tags on one twine with a straw
// numeral beside each, the points on a straw sticker, and the screen's one stamp.
function lemRules(calls) {
  return Kit.rulesCard({
    cls: 'lem lem-rules',
    title: 'Large Elf Model',
    corner: Kit.corner(calls, 0, `${calls} calls`),
    rules: ["Guess the next word of Santa's reply.", 'The most common word goes in.', 'Everyone who sent it scores.'],
    stamp: 'BETA',
    stampInk: true,
    points: [`Most common word +${ELF_POINTS}`],
    prop: 'keyboard',
    seed: 500,
  });
}

// Too few to play.
function lemFew() {
  return `<div class="p-scene lem lem-few" style="--candle-x:30%;--candle-y:44%">
    <p-word class="p-title" seed="41">Large Elf Model</p-word>
    <div class="lem-few-line p-paint">Santa's hotline needs at least three elves. Next round.</div>
    <p-shape class="lem-few-hat" name="hat-santa" size="300" tilt="-6" seed="713"></p-shape>
  </div>`;
}

// One call: the caller's message on its sheet, Santa's reply under it in scraps, and on
// the right the model's side. The message's SENT stamp is cut with it, out of sight. The
// caret is where the next word goes. .lem-later holds what the reveal of a word brings.
function lemCall(s, side, esc) {
  const caller = ELF_CALLERS[s.c];
  const fs = caller.text.length > 230 ? 34 : caller.text.length > 160 ? 37 : 40;
  return `<div class="p-scene lem lem-call" style="--candle-x:28%;--candle-y:40%">
    <p-word class="p-title" seed="41">Large Elf Model</p-word>
    ${Kit.corner(s.calls, s.at + 1, `Call ${s.at + 1} of ${s.calls}`)}
    <div class="lem-left">
      <p-sheet class="lem-msg" tilt="-0.3" seed="${701 + s.c}">
        <div class="lem-from"><b>${esc(caller.name)}</b><span class="lem-via">${esc(caller.via)}</span></div>
        <div class="lem-text" style="font-size:${fs}px">${lemText(caller.text, esc)}</div>
        <p-stamp ink class="lem-sent" tilt="-6" seed="95" style="opacity:0.001">SENT</p-stamp>
      </p-sheet>
      <div class="lem-reply" style="font-size:${lemSize(s.reply)}px">
        <p-shape class="lem-hat" name="hat-santa" size="104" tilt="-5" seed="712"></p-shape>
        ${s.reply.map((t, i) => lemScrap(t.w, i, s.c, esc)).join('')}
        <span class="lem-caret p-paint">▌</span>
      </div>
      <div class="lem-used p-paint soft">${lemUsed(s.used, esc)}</div>
    </div>
    <div class="lem-side">${side}</div>
    <div class="lem-later"></div>
  </div>`;
}

// The words used up this round, at the foot of the reply: each goes in once a night.
const lemUsed = (used, esc) => (used && used.size ? `Used up: ${[...used.values()].map(esc).join(', ')}` : ''); // voice-ok: a list to scan, read in a glance

// The model's side while the phones answer: which word this is, in cut letters, the
// model at work, and what to do.
function lemBusy(title, verb, hint, esc) {
  return `<div class="lem-busy">
    <p-word class="lem-turn" seed="61">${esc(title)}</p-word>
    <div class="lem-think p-paint soft">Large Elf Model is ${esc(verb)}…</div>
    ${hint ? `<div class="lem-hint p-paint">${esc(hint)}</div>` : ''}
  </div>`;
}

// What the room wrote: each word on a scrap as long as its count, the most common first.
// The words that score are straw, a word that went in without scoring stays birch, and
// the rest are toned down. Under them the verdict on a birch slip, which takes the
// HALLUCINATION stamp when nobody agreed.
function lemTally(o, esc) {
  const rows = o.shown.map((g, i) => {
    const scores = o.scorers.length && (g === o.pick || o.tied.includes(g));
    const w = Math.round(46 + (54 * g.pids.length) / Math.max(1, o.top));
    return `<p-sheet class="lem-row"${scores ? ' paper="straw"' : g === o.pick ? '' : ' dull'} tilt="${[-0.4, 0.3, -0.2, 0.5, -0.3, 0.2][i % 6]}" seed="${1300 + i}" style="--w:${w}%"><span class="lem-w" data-fit="34">${esc(g.word)}</span><span class="lem-n">${g.pids.length}</span></p-sheet>`;
  }).join('');
  return `<div class="lem-tally">
    <div class="lem-label p-paint">What the room wrote</div>
    <div class="lem-rows">${rows}</div>
    ${o.more > 0 ? `<div class="lem-more p-paint soft">and ${o.more} more</div>` : ''}
    <p-sheet class="lem-verdict" torn tilt="0.4" seed="1320">${o.stamp ? '<p-stamp tilt="-5" seed="96">HALLUCINATION</p-stamp>' : ''}<span>${o.line}</span></p-sheet>
  </div>`;
}

// Who matched the room on this call, the most first, on tags threaded on one twine: the
// most matches are straw, as the best row is.
function lemCredits(best, mine, turns, api) {
  const { esc } = api;
  if (!best.length) return '<div class="lem-credits"><div class="lem-label p-paint">Nobody matched the room on this one.</div></div>';
  const most = mine.get(best[0].pid);
  const tags = best.map((p, k) => `<p-tag class="lem-credit" player="${esc(p.pid)}"${mine.get(p.pid) === most ? ' paper="straw"' : ''} seed="${8400 + k * 19}"><span class="name" data-fit="34">${esc(p.name)}</span><b class="lem-of">${mine.get(p.pid)} of ${turns}</b></p-tag>`).join('');
  return `<div class="lem-credits">
    <div class="lem-label p-paint">Matched the room</div>
    <p-cord dir="column" seed="8390">${tags}</p-cord>
  </div>`;
}

// Santa's outbox: the replies two by two, each pasted together again from the scraps it
// had on its call, after Santa's hat and who it went to. Who matched the room most often
// stand on straw tags, threaded on one twine.
function lemOutbox(outbox, champs, line, api) {
  const { esc } = api;
  const letters = outbox.map((o) => `<div class="lem-out">
      <div class="lem-to p-paint">To ${esc(o.caller.to)}</div>
      <div class="lem-reply">
        <p-shape class="lem-hat" name="hat-santa" size="84" tilt="-5" seed="${714 + o.c}"></p-shape>
        ${o.words.map((w, i) => lemScrap(w, i, o.c, esc)).join('')}
      </div>
    </div>`).join('');
  const tags = champs.map((p, k) => `<p-tag class="lem-champ" player="${esc(p.pid)}" paper="straw" seed="${8300 + k * 23}"><span class="name" data-fit="34">${esc(p.name)}</span></p-tag>`).join('');
  return `<div class="p-scene lem lem-end" style="--candle-x:34%;--candle-y:40%">
    <p-word class="p-title" seed="42">Santa's outbox</p-word>
    ${Kit.corner(outbox.length, outbox.length, `After ${outbox.length} calls`)}
    <div class="lem-outbox">${letters}</div>
    ${line ? `<div class="lem-champs">
      <div class="lem-champs-line p-paint">${esc(line)}</div>
      ${tags ? `<p-cord seed="8150">${tags}</p-cord>` : ''}
    </div>` : ''}
  </div>`;
}

// Puts new pieces into box in place of what was there. They are cut out of sight, and
// the promise resolves with the box's pieces in the order they drop in, still unseen,
// once they are cut: lemBring brings them. The old pieces simply go.
async function lemLay(root, box, html) {
  const turn = (box.lemTurn || 0) + 1;   // a later lay wins over one still being cut
  box.lemTurn = turn;
  Motion.stopAll(box);
  box.style.opacity = '0.001';
  box.innerHTML = html;
  Parts.fitNames(box);
  await Parts.painted();
  if (!root.isConnected || box.lemTurn !== turn) return [];
  const items = Motion.dropList(box);
  for (const it of items) it.el.style.opacity = '0.001';
  box.style.opacity = '';
  return items;
}
// Brings in pieces laid by lemLay, or cut out of sight: each after its lead in steps. A
// piece drops, sticks (move 'stick') or, painted on the table, is simply there.
function lemBring(it, lead = 0, move) {
  const el = it.el || it;
  if (!el || !el.isConnected) return;
  el.style.opacity = '';
  if (it.kind === 'appear') Motion.appear(el, lead);
  else if (move === 'stick') Motion.stick(el, lead);
  else Motion.drop(el, lead);
}

// ---------- The round ----------

async function elfHotline(api, beats) {
  const { esc } = api;
  const { later, flush } = beats;
  const quote = (w) => `"${w}"`;
  // Two calls, then the room votes on each one more: Aura of Revontuli AI first, then
  // the one left. Which two come first is drawn.
  const aura = ELF_CALLERS.findIndex((x) => x.via === 'API');
  const rest = api.shuffle(ELF_CALLERS.map((_, i) => i).filter((i) => i !== aura));
  const order = [...rest.slice(0, ELF_CALLS), ...(aura >= 0 ? [aura] : []), ...rest.slice(ELF_CALLS)];
  let calls = Math.min(ELF_CALLS, order.length);
  const used = new Map(); // key -> the word as it went in: each goes in once a night
  let total = 0; // the room's turns, all calls: each word, and an End here that won
  const here = (root) => !!root && root.isConnected;

  if (api.players().filter((p) => p.online).length < 3) {
    api.show(lemFew());
    await api.sleep(3500);
    return;
  }
  api.show(lemRules(calls));
  await api.hold(7000);

  const people = (pids) => pids.map((pid) => api.get(pid)).filter(Boolean);
  const hits = new Map(); // pid -> times their word was the most common, all calls
  const outbox = []; // the finished replies
  for (let at = 0; at < calls; at++) {
    const c = order[at];
    const caller = ELF_CALLERS[c];
    const reply = caller.opening.split(' ').map((w) => ({ w, open: true }));
    const mine = new Map(); // pid -> times their word was the most common, this call

    // ---------- A call comes in ----------
    const root = api.show(lemCall({ c, at, calls, reply, used }, lemBusy('New message', 'reading', '', esc), esc));
    const side = root && root.querySelector('.lem-side');
    const replyBox = root && root.querySelector('.lem-reply');
    const caret = root && root.querySelector('.lem-caret');
    const scraps = () => [...replyBox.querySelectorAll('.lem-scrap')];
    api.sound('bell');
    for (const p of api.players()) api.view(p, api.wait('New message', `Call ${at + 1} of ${calls}, from ${caller.to}.`));
    await api.sleep(2500);

    // The last word that went in: it lands if a skip came first, and goes back to birch.
    const settle = () => {
      if (!here(root)) return;
      Motion.stopAll(root);
      const fresh = replyBox.querySelector('.lem-fresh');
      if (fresh) { fresh.style.opacity = ''; fresh.classList.remove('lem-fresh'); fresh.removeAttribute('paper'); }
      const size = `${lemSize(reply)}px`;
      if (replyBox.style.fontSize !== size) { replyBox.style.fontSize = size; for (const s of scraps()) Parts.request(s); }
      const who = root.querySelector('.lem-who');
      if (who) who.remove();
    };

    let turns = 0;
    for (let k = 0; k < ELF_MAX; k++) {
      const last = k === ELF_MAX - 1;
      const canEnd = k >= ELF_END_FROM;
      turns++;
      const crew = api.players();
      const so = reply.map((t) => t.w).join(' ');
      settle();
      if (here(root)) {
        caret.style.opacity = '';
        lemLay(root, side, lemBusy(`Word ${k + 1}`, 'thinking',
          k === 0 ? 'Read the message, then send the first word from your phone.'
            : last ? 'One more word and the reply is done.'
              : canEnd ? 'Send the next word, or End here to finish the reply.' : 'Send the next word from your phone.', esc))
          .then((items) => items.forEach((it, i) => lemBring(it, i * 2)));
      }
      // While the room answers, a token for each of them is cut out of sight, and the
      // points' sticker, for the reveal.
      const box = here(root) ? root.querySelector('.lem-later') : null;
      if (box) box.innerHTML = '';
      const ahead = box ? Kit.ahead(root, [
        ...crew.map((p, i) => () => box.insertAdjacentHTML('beforeend', `<p-tag class="small lem-name" player="${esc(p.pid)}" paper="straw" seed="${8500 + i * 11}" style="opacity:0.001"><span class="name">${esc(p.name)}</span></p-tag>`)),
        () => box.insertAdjacentHTML('beforeend', `<p-sticker class="lem-plus" seed="8611" style="opacity:0.001">+${ELF_POINTS}</p-sticker>`),
      ]) : null;
      const got = await api.ask(crew, () => ({
        kind: 'elf', word: true, max: 20, placeholder: last ? 'Last word' : 'One word',
        prompt: `${so} ▌`,
        quote: { from: caller.name, text: caller.text },
        call: c, k, canEnd: canEnd && !last,
        used: [...used.keys()], usedShow: [...used.values()],
      }), { seconds: k ? ELF_NEXT_S : ELF_FIRST_S });

      // ---------- Which word goes in ----------
      const { list, words } = elfTally(got, new Set(used.keys()));
      const valid = list.reduce((n, g) => n + g.pids.length, 0);
      const top = list.length ? list[0].pids.length : 0;
      let kind;
      let pick;
      let scorers = [];
      let tied = [];
      if (top >= 2) {
        tied = list.filter((g) => g.pids.length === top);
        pick = tied[0];
        scorers = tied.flatMap((g) => g.pids);
        kind = tied.length > 1 ? 'tie' : top === crew.length ? 'all' : 'win';
      } else if (list.length === 1) {
        pick = list[0];
        kind = 'only';
      } else if (list.length) {
        pick = api.pick(list);
        kind = 'lone';
      } else if (canEnd && got.size) {
        // nothing counted, and the reply is long enough: the model ends it
        pick = { word: 'End here', pids: [], end: true };
        kind = 'none';
      } else {
        pick = { word: caller.script[k], pids: [] };
        kind = 'none';
      }
      for (const pid of scorers) {
        api.score(pid, ELF_POINTS);
        hits.set(pid, (hits.get(pid) || 0) + 1);
        mine.set(pid, (mine.get(pid) || 0) + 1);
      }
      const ended = !!pick.end;
      if (!ended) {
        reply.push({ w: pick.word, fresh: true });
        const key = elfKey(String(pick.word).replace(/[.,!?]+$/, ''));
        if (key && !ELF_FREE.has(key) && !used.has(key)) used.set(key, String(pick.word).replace(/[.,!?]+$/, ''));
        const usedBox = here(root) && root.querySelector('.lem-used');
        if (usedBox) usedBox.textContent = lemUsed(used, (x) => x);
      }

      // ---------- What the room wrote ----------
      const shown = list.slice(0, 6);
      if (pick.pids.length && !shown.includes(pick)) shown[shown.length - 1] = pick;
      const w = `<b class="lem-word">${esc(pick.word)}</b>`;
      const stop = /[.!?]$/.test(pick.word) ? '' : '.'; // no "Onni!."
      const line = ended ? {
        win: `${top} of ${valid} chose ${w}. The reply ends here.`,
        all: `Everyone chose ${w}. The reply ends here.`,
        tie: `${tied.length} answers tied and ${tied.length === 2 ? 'both' : 'all of them'} score. ${w} was sent first, so the reply ends.`,
        none: 'None of the words counted. The model ends the reply here.',
      }[kind] : {
        win: `${top} of ${valid} said ${w}${stop}`,
        all: `Everyone said ${w}${stop}`,
        tie: `${tied.length} words tied and ${tied.length === 2 ? 'both' : 'all of them'} score. ${w} was sent first and goes in.`,
        only: 'Only one word came in. It goes in, but nobody scores.',
        lone: 'Nobody agreed. The model picked one at random, and nobody scores.',
        none: got.size ? 'None of the words counted. The model made one up.' : 'No words came in. The model made one up.',
      }[kind];
      const dreamt = kind === 'lone' || kind === 'none';

      // The reveal is cut while nothing moves: the tally on the side, the word for the
      // reply, and who scored along the bottom. Then it comes in, word by word, and the
      // word lands in the reply when the room's word is known (ELF_LAND_MS).
      if (here(root)) {
        if (ahead) ahead.finish();
        Motion.vanish(caret);
        let fresh = null;
        if (!ended) {
          caret.insertAdjacentHTML('beforebegin', lemScrap(pick.word, reply.length - 1, c, esc, { straw: scorers.length > 0, hidden: true }));
          fresh = caret.previousElementSibling;
          fresh.classList.add('lem-fresh');
        }
        // the scorers stand on straw name tags under the reply, six at most
        let who = null;
        if (scorers.length) {
          who = document.createElement('div');
          who.className = 'lem-who';
          const tags = box ? new Map([...box.querySelectorAll('.lem-name')].map((t) => [t.getAttribute('player'), t])) : new Map();
          const named = people(scorers);
          const room = named.length > LEM_WHO_MAX ? LEM_WHO_MAX - 1 : named.length;
          for (const p of named.slice(0, room)) {
            if (tags.has(p.pid)) who.append(tags.get(p.pid));
            else who.insertAdjacentHTML('beforeend', `<p-tag class="small lem-name" player="${esc(p.pid)}" paper="straw" seed="${8700 + who.children.length * 11}" style="opacity:0.001"><span class="name">${esc(p.name)}</span></p-tag>`);
          }
          if (room < named.length) who.insertAdjacentHTML('beforeend', `<span class="lem-also p-paint" style="opacity:0.001">and ${named.length - room} more</span>`);
          const plus = box && box.querySelector('.lem-plus');
          if (plus) who.append(plus);
          const left = root.querySelector('.lem-left');
          left.append(who);
          // The reveal keeps above the foot, where the room's row of tokens stays: under a
          // long reply fewer names stand on tags, and "and N more" says the rest. A reply so
          // long that not even one row fits keeps every name, and the row of tokens goes.
          const names = [...who.querySelectorAll('.lem-name')];
          const floor = Paper.num('--lem-floor', 830) - 4;
          const low = () => left.offsetTop + who.offsetTop + who.offsetHeight > floor;
          if (low()) {
            const had = who.querySelector('.lem-also');
            const was = had ? had.textContent : null;
            const also = had || document.createElement('span');
            if (!had) { also.className = 'lem-also p-paint'; also.style.opacity = '0.001'; names[names.length - 1].after(also); }
            let shown = names.length;
            while (shown > 1 && low()) {
              names[--shown].style.display = 'none';
              names[shown - 1].after(also);
              also.textContent = `and ${named.length - shown} more`;
            }
            if (low()) {   // it does not fit: everything as it was
              names.forEach((t) => { t.style.display = ''; });
              if (had) { had.textContent = was; names[names.length - 1].after(had); } else also.remove();
            } else names.slice(shown).forEach((t) => t.remove());
          }
        }
        const items = await lemLay(root, side, lemTally({ shown, pick, scorers, tied, top, more: list.length - shown.length, line, stamp: dreamt }, esc));
        if (here(root)) {
          // In steps of 83 ms: the label and the rows first, the verdict slip lands before the
          // word does, a stamp hits as the word lands, and the scorers come with it.
          const land = Math.round(ELF_LAND_MS / Motion.STEP);
          let row = 0;
          for (const it of items) {
            if (it.el.matches('.lem-row')) lemBring(it, 1 + 2 * row++);
            else if (it.el.matches('.lem-verdict')) {
              const stamp = it.el.querySelector('p-stamp');
              if (stamp) stamp.style.opacity = '0.001';
              lemBring(it, land - 7);
              if (stamp) later(ELF_LAND_MS - Motion.STEP, () => { if (stamp.isConnected) { stamp.style.opacity = ''; Motion.stamp(stamp); } });
            } else lemBring(it, it.el.matches('.lem-more') ? 2 + 2 * row : 0);
          }
          later(ELF_LAND_MS - 5 * Motion.STEP, () => { if (fresh && fresh.isConnected) Kit.bring(fresh, 0, 'drop', { height: 14 }); });
          if (who) {
            const pieces = [...who.children];
            const gap = Math.min(1, 10 / Math.max(1, pieces.length));
            pieces.forEach((el, i) => { if (el.matches('.lem-also')) { later(ELF_LAND_MS, () => { el.style.opacity = ''; }); } else lemBring(el, land + Math.round(i * gap), 'stick'); });
          }
          later(ELF_LAND_MS, () => { for (const el of side.querySelectorAll('.lem-row:not([dull])')) Motion.hop(el); });
        }
      }
      later(ELF_LAND_MS, () => api.sound(dreamt ? 'stamp' : kind === 'all' ? 'bell' : 'pop'));

      // Each phone hears how its word did once the word lands on the TV.
      const won = quote(pick.word);
      const went = ended ? (kind === 'none' ? 'The model ended the reply here.' : 'The room ended the reply here.') : {
        lone: `The model picked ${won} at random.`,
        only: `${won} was the only word.`,
        none: `The model made up ${won}.`,
      }[kind] || `The room went with ${won}.`;
      const misses = ['Not this time', 'Outvoted', 'Not quite'];
      const note = (pid) => {
        const sent = words.get(pid);
        if (scorers.includes(pid)) {
          const group = tied.find((g) => g.pids.includes(pid)) || pick;
          if (group.end) return [`+${ELF_POINTS}`, group === pick ? 'The room ended the reply here with you.' : `End here tied for the top and scores. ${won} went in.`];
          return [`+${ELF_POINTS}`, group === pick
            ? (kind === 'all' ? `Everyone said ${won}, and it went in.` : `${won} went into the reply.`)
            : `${quote(group.word)} tied for the top and scores. ${ended ? 'The reply ends here.' : `${won} went in.`}`];
        }
        if (!sent) return ['Missed it', went];
        if (sent.end) return ['Not this time', ended ? went : `Not enough of you wanted to end it. ${went}`];
        if (sent.bad === 'blocked') return ['Filtered', `Santa's filter caught that one. ${went}`];
        if (sent.bad === 'used') return ['Used up', `${quote(sent.show)} is already in a reply tonight. ${went}`];
        if (sent.bad) return ['Not a word', `That one didn't count. ${went}`];
        if (kind === 'only') return ['No points', 'Yours was the only word. It went in, but nobody scores.'];
        if (kind === 'lone') return ['No points', `Nobody agreed. ${pick.pids.includes(pid) ? 'The model picked yours at random.' : went}`];
        return [misses[k % misses.length], `${went} You said ${quote(sent.show)}.`];
      };
      let told = false;
      const tell = () => {
        if (told) return;
        told = true;
        for (const p of crew) {
          if (!api.get(p.pid)) continue;
          const [title, text] = note(p.pid);
          api.view(p, api.wait(title, text, scorers.includes(p.pid) ? 'win' : 'loss'));
        }
      };
      later(ELF_LAND_MS + 100, tell);
      await api.sleep(ELF_REVEAL_MS);
      tell();
      flush();
      if (ended) break;
    }
    total += turns;

    // ---------- The reply is done: the TV reads it out ----------
    const end = reply[reply.length - 1];
    if (!/[.!?]$/.test(end.w)) end.w = `${end.w.replace(/,$/, '')}.`;
    for (const t of reply) t.fresh = false;
    settle();
    outbox.push({ caller, c, words: reply.map((t) => t.w) });
    const best = [...mine].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([pid]) => api.get(pid)).filter(Boolean);
    let pieces = [];
    if (here(root)) {
      const lastScrap = scraps()[reply.length - 1];
      if (lastScrap && lastScrap.textContent !== end.w) { lastScrap.textContent = end.w; Parts.request(lastScrap); }
      pieces = scraps();
      lemLay(root, side, lemCredits(best, mine, turns, api)).then((items) => items.forEach((it, i) => lemBring(it, i * 2)));
    }
    for (const p of api.players()) {
      const n = mine.get(p.pid) || 0;
      api.view(p, api.wait(n ? `+${n * ELF_POINTS}` : 'No points', n
        ? `You matched the room on ${n} of ${turns} words for ${caller.to}.`
        : 'None of your words matched the room this time.'));
    }
    // Each scrap hops as the robot voice says it.
    await api.speak(reply.map((t) => t.w), (i) => { if (pieces[i] && pieces[i].isConnected) Motion.hop(pieces[i]); });
    const sent = here(root) && root.querySelector('.lem-sent');
    if (sent) { sent.style.opacity = ''; Motion.stamp(sent); }
    api.sound('whoosh');
    await api.sleep(1800);
    // After the planned calls, each one more is the room's to ask for.
    if (at === calls - 1 && calls < order.length && await api.extra({ title: 'Another call?', line: `${ELF_CALLERS[order[calls]].name} is on the line.` })) calls++;
  }

  // ---------- Santa's outbox: the four replies together ----------
  if (!outbox.length) return;
  const most = Math.max(0, ...hits.values());
  const champs = [...hits].filter(([, n]) => n === most && most > 0).map(([pid]) => api.get(pid)).filter(Boolean);
  const line = champs.length > 3 ? `${champs.length} elves matched the room on ${most} of the ${total} words. Fully aligned.`
    : champs.length ? `Matched the room on ${most} of the ${total} words. Fully aligned.` : '';
  for (const p of champs) api.award?.('Most aligned elf', p.pid, `${most} ${most === 1 ? 'word' : 'words'} matched with the room`);
  api.show(lemOutbox(outbox, champs.length > 3 ? [] : champs, line, api));
  api.sound('win');
  for (const p of api.players()) {
    const n = hits.get(p.pid) || 0;
    api.view(p, api.wait(n ? `+${n * ELF_POINTS}` : 'No points', n
      ? `You matched the room on ${n} of ${total} words tonight.`
      : 'None of your words matched the room. Bold choices, all of them.'));
  }
  await api.sleep(8000);
}

ROUNDS.elf = {
  id: 'elf',
  name: 'Large Elf Model',
  blurb: "The room becomes Santa's chatbot and guesses his replies word by word.",
  intro: [
    "Joulupukin Kuuma Linja, Santa's hotline, is heating up. The executives want faster replies, and now AI agents are calling the line too.",
    "Korvatunturi's stock hasn't been on the rise lately, so the token budget has been cut. We need to step up.",
    'So we elves become artificial artificial intelligence. A message comes in, and together you guess the next word of the reply. The most common word wins, and a word goes in only once a night, apart from small ones like "the" and "to". From the fourth word on, you can choose End here instead, and if most of you do, the reply is sent.',
  ],
  mins: 5.5,
  on: true,
  kind: 'round',
  async run(api) {
    // The reveal's sounds and moves and the phones' results wait for the word to land on
    // the TV. Each word clears its timers, so a reveal the host skips can't play into the
    // next word or cover its view on a phone.
    const beats = Kit.beats();
    try {
      await elfHotline(api, beats);
    } finally {
      beats.flush();
    }
  },
};
