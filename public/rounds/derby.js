// Reindeer Derby: the round on the TV.
//
// Each heat, a few players ride as reindeer through three quick questions in a
// surprise category, on their phones (view kind 'quiz'). Everyone else bets five
// carrots on the winner (view kind 'carrots') on a parimutuel tote: the winner's
// backers share the pot in proportion to their carrots. Both phone views are in
// derby-phone.js. Everyone rides exactly once.
//   Heats: four from 8 players up (16 → 4 4 4 4, 10 → 3 3 2 2), else about two
//   riders a heat (3 players: one heat, everyone rides, no bets).
//   A heat: paddock 6 s, bets 15 s, three legs (question 10 s, reveal 5 s), photo
//   finish 8 s. The most right answers wins; a lower total answer time breaks a
//   tie (an unanswered leg counts as the full 10 s); an exact tie is a dead heat.
//   Nobody wins without a right answer.
// Points: riders +40 per right answer and +80 for the win. The pot is every carrot
// bet in the heat plus any jackpot; the winner's backers share it, and each carrot
// won is 10 points, at most 30 carrots per bettor a heat. If the winner is the dark
// horse (the backed reindeer with the fewest carrots), its backers' winnings double.
// If nobody backed the winner, or nobody won, the pot rolls into the next heat;
// after the last heat the reindeer eat it.
'use strict';

const DERBY = {
  rulesMs: 10000,
  paddockMs: 6000,
  betS: 15,
  closedMs: 3500,
  legS: 10,
  revealMs: 5000,
  finishMs: 8000,
  finaleMs: 10000,
  carrots: 5, // each bettor's carrots in a heat
  legs: 3, // questions in a heat
  perRight: 40, // rider points per right answer
  winBonus: 80, // rider points for winning the heat
  carrot: 10, // points per carrot won
  maxWin: 30, // the most carrots one bettor can win in a heat
};

// The reindeer the riders ride (a name is used once a heat).
const DERBY_DEER = ['Dasher', 'Dancer', 'Prancer', 'Vixen', 'Comet', 'Cupid', 'Donner', 'Blitzen', 'Rudolph'];

// ---------- The questions ----------
// A heat asks three from one category. Each is [question, the right answer, two
// wrong ones], at most ten words; the options are shuffled when asked. Every fact
// was checked against the source in the comment above it. (Nothing here repeats
// the facts of Korvatunturi's Casino, so the two rounds can share a pack.)
const DERBY_CATS = [
  {
    name: 'Finnish tech', icon: '💻', qs: [
      // https://en.wikipedia.org/wiki/Secure_Shell (Tatu Ylönen designed the first version, SSH-1, in 1995)
      ['Who wrote the first version of SSH, in 1995?', 'Tatu Ylönen', 'Jarkko Oikarinen', 'Michael Widenius'],
      // https://www.ssh.com/academy/ssh/port (Ylönen asked IANA for port 22 for SSH, and got it)
      ['Which port number did Tatu Ylönen get for SSH?', '22', '23', '443'],
      // https://en.wikipedia.org/wiki/IRC (created by Jarkko Oikarinen in August 1988 at the University of Oulu)
      ['IRC was created in 1988 at which Finnish university?', 'University of Oulu', 'University of Helsinki', 'University of Turku'],
      // https://en.wikipedia.org/wiki/MySQL (named after My, the daughter of co-founder Monty Widenius)
      // https://en.wikipedia.org/wiki/MariaDB (named after his younger daughter, Maria)
      // https://en.wikipedia.org/wiki/Michael_Widenius (MaxDB is named after his son, Max)
      ["MySQL is named after which of Monty Widenius's children?", 'My', 'Maria', 'Max'],
      // https://en.wikipedia.org/wiki/Clash_of_Clans (developed and published by Supercell, Helsinki)
      ['Which Finnish company made Clash of Clans?', 'Supercell', 'Remedy', 'Colossal Order'],
      // https://en.wikipedia.org/wiki/Alan_Wake (developed by Remedy Entertainment, Espoo)
      ['Which Finnish studio made the game Alan Wake?', 'Remedy', 'Housemarque', 'Colossal Order'],
    ],
  },
  {
    name: 'Christmas songs', icon: '🎵', qs: [
      // https://en.wikipedia.org/wiki/All_I_Want_for_Christmas_Is_You (recorded by Mariah Carey, 1994)
      ['Who first sang "All I Want for Christmas Is You"?', 'Mariah Carey', 'Whitney Houston', 'Celine Dion'],
      // https://en.wikipedia.org/wiki/Last_Christmas (by the duo Wham!, December 1984)
      ['"Last Christmas" (1984) was a hit for which duo?', 'Wham!', 'Pet Shop Boys', 'Roxette'],
      // https://en.wikipedia.org/wiki/Feliz_Navidad_(song) (written and recorded by José Feliciano in 1970)
      ['Who wrote and first recorded "Feliz Navidad" in 1970?', 'José Feliciano', 'Julio Iglesias', 'Ricky Martin'],
      // https://en.wikipedia.org/wiki/Do_They_Know_It%27s_Christmas%3F (first recorded by the supergroup Band Aid, 1984)
      ['Which charity supergroup first recorded "Do They Know It\'s Christmas?"', 'Band Aid', 'Live Aid', 'USA for Africa'],
      // https://en.wikipedia.org/wiki/Fairytale_of_New_York (The Pogues, sung by Shane MacGowan, featuring Kirsty MacColl, 1987)
      ['Who duets with Shane MacGowan on "Fairytale of New York"?', 'Kirsty MacColl', "Sinéad O'Connor", "Dolores O'Riordan"],
      // https://en.wikipedia.org/wiki/Rockin%27_Around_the_Christmas_Tree (recorded by Brenda Lee in 1958, when she was 13)
      ['Who first recorded "Rockin\' Around the Christmas Tree", aged 13?', 'Brenda Lee', 'Dolly Parton', 'Patsy Cline'],
      // https://en.wikipedia.org/wiki/Driving_Home_for_Christmas (written and recorded by Chris Rea, first released 1986)
      ['Who wrote and sang "Driving Home for Christmas"?', 'Chris Rea', 'Phil Collins', 'Sting'],
    ],
  },
  {
    name: 'Finnish Christmas', icon: '🎄', qs: [
      // https://en.wikipedia.org/wiki/Declaration_of_Christmas_Peace (declared in Turku on Christmas Eve)
      ["In which city is Finland's Christmas Peace declared?", 'Turku', 'Helsinki', 'Porvoo'],
      // https://en.wikipedia.org/wiki/Joulupukki (the name literally means 'Christmas goat' or 'Yule goat')
      ['What does joulupukki literally mean?', 'Yule goat', 'Christmas elf', 'Winter father'],
      // https://en.wikipedia.org/wiki/Joulutorttu (Finnish Christmas pastry, traditionally star-shaped)
      ["What is Finland's star-shaped Christmas pastry called?", 'Joulutorttu', 'Korvapuusti', 'Karjalanpiirakka'],
      // https://en.wikipedia.org/wiki/Lanttulaatikko (a swede, or rutabaga, casserole eaten at Christmas)
      ['Lanttulaatikko is a Christmas casserole made from what?', 'Swede', 'Carrot', 'Potato'],
      // https://en.wikipedia.org/wiki/Rosolli (a Christmas salad; the beetroot colours it red)
      ['Which vegetable turns the Christmas salad rosolli red?', 'Beetroot', 'Carrot', 'Tomato'],
      // https://finland.fi/?p=113931 (Joulupukki knocks on the door on Christmas Eve)
      ['On which date does Joulupukki knock on Finnish doors?', '24 December', '25 December', '6 January'],
      // https://en.wikipedia.org/wiki/Joulup%C3%B6yt%C3%A4 ("The main dish is usually a large Christmas ham")
      ['What is the main dish of a Finnish Christmas dinner?', 'Ham', 'Turkey', 'Goose'],
    ],
  },
  {
    name: 'Christmas films', icon: '🎬', qs: [
      // https://en.wikipedia.org/wiki/Home_Alone (the McCallister family flies to Paris for Christmas)
      ["In Home Alone, where is Kevin's family flying to?", 'Paris', 'London', 'Rome'],
      // https://en.wikipedia.org/wiki/Die_Hard (Hans Gruber's men take over Nakatomi Plaza on Christmas Eve)
      ['In Die Hard, which building is taken over?', 'Nakatomi Plaza', 'Gruber Tower', 'Pacific Tower'],
      // https://en.wikipedia.org/wiki/How_the_Grinch_Stole_Christmas_(2000_film) (Jim Carrey as the Grinch)
      ['Who played the Grinch in the 2000 live-action film?', 'Jim Carrey', 'Robin Williams', 'Steve Martin'],
      // https://en.wikipedia.org/wiki/Elf_(film) (2003; Will Ferrell as Buddy)
      ['Who plays Buddy in the 2003 film Elf?', 'Will Ferrell', 'Jack Black', 'Adam Sandler'],
      // https://en.wikipedia.org/wiki/Love_Actually (Hugh Grant plays the Prime Minister)
      ['Who plays the Prime Minister in Love Actually?', 'Hugh Grant', 'Colin Firth', 'Alan Rickman'],
      // https://en.wikipedia.org/wiki/It%27s_a_Wonderful_Life (the angel Clarence earns his wings)
      ["In It's a Wonderful Life, what does Clarence earn?", 'His wings', 'A halo', 'A harp'],
      // https://en.wikipedia.org/wiki/Rare_Exports:_A_Christmas_Tale (a 2010 Finnish Christmas fantasy horror film)
      ['Rare Exports, a Christmas horror film, comes from which country?', 'Finland', 'Iceland', 'Canada'],
      // https://en.wikipedia.org/wiki/The_Polar_Express_(film) (the boy picks a bell from the sleigh as the first gift of Christmas)
      ["In The Polar Express, what's the first gift of Christmas?", 'A bell', 'A train ticket', 'A snow globe'],
    ],
  },
  {
    name: 'Developer culture', icon: '⌨️', qs: [
      // https://en.wikipedia.org/wiki/Hyper_Text_Coffee_Pot_Control_Protocol (RFC 2324, 1 April 1998: 418 I'm a teapot)
      ["HTTP 418, an April Fools' joke from 1998, means what?", "I'm a teapot", "I'm on holiday", 'Too much coffee'],
      // https://en.wikipedia.org/wiki/Year_2038_problem (time kept as a signed 32-bit integer overflows in 2038)
      ['The year 2038 problem overflows which integer type?', 'Signed 32-bit', 'Signed 64-bit', 'Unsigned 16-bit'],
      // https://en.wikipedia.org/wiki/Unix_time (seconds since 00:00:00 UTC on 1 January 1970)
      ['Unix time counts seconds since which date?', '1 January 1970', '1 January 1980', '1 January 2000'],
      // https://en.wikipedia.org/wiki/Software_bug (1947: a moth found in the Harvard Mark II was taped into its logbook)
      ['In 1947, which insect was taped into a computer logbook?', 'A moth', 'A beetle', 'A cricket'],
      // https://en.wikipedia.org/wiki/Ada_Lovelace (often regarded as the first computer programmer)
      ['Who is often called the first computer programmer?', 'Ada Lovelace', 'Grace Hopper', 'Alan Turing'],
      // https://en.wikipedia.org/wiki/Brendan_Eich (created JavaScript in ten days in 1995)
      ['Brendan Eich created which language in about 10 days?', 'JavaScript', 'Java', 'PHP'],
      // https://en.wikipedia.org/wiki/GNU (a recursive acronym for "GNU's Not Unix")
      ['What does the recursive acronym GNU stand for?', "GNU's Not Unix", 'General New Utilities', 'Great Network Unit'],
    ],
  },
  {
    name: 'Winter in Finland', icon: '❄️', qs: [
      // https://en.wiktionary.org/wiki/kaamos (polar night)
      ['What is kaamos, a Finnish winter word?', 'The polar night', 'The first snow', 'A snowstorm'],
      // https://en.wiktionary.org/wiki/revontulet (the northern lights; literally 'fox fires')
      ['Revontulet, the Finnish northern lights, literally means what?', 'Fox fires', 'Sky curtains', 'Cold lights'],
      // https://en.ilmatieteenlaitos.fi/weather-records (lowest temperature: −51.5 °C, Kittilä Pokka, 28 January 1999)
      ["How cold is Finland's official record, from Kittilä in 1999?", '−51.5 °C', '−41.5 °C', '−61.5 °C'],
      // https://en.wiktionary.org/wiki/lumiukko (lumi 'snow' + ukko 'old man')
      ['Lumiukko is Finnish for snowman. What does ukko mean?', 'Old man', 'Ball', 'Friend'],
      // https://en.wiktionary.org/wiki/loska (slush)
      ['What is loska, a common Finnish winter word?', 'Slush', 'Powder snow', 'Black ice'],
      // https://en.wiktionary.org/wiki/avanto (a hole in the ice)
      ['In Finnish, an avanto is a hole in what?', 'The ice', 'A snowdrift', 'A fence'],
      // https://www.timeanddate.com/sun/finland/helsinki?month=12 (5 h 49 min of daylight at the December solstice)
      ['About how long is the shortest day in Helsinki?', 'About 6 hours', 'About 3 hours', 'About 9 hours'],
    ],
  },
  {
    name: 'Reindeer', icon: '🦌', qs: [
      // https://en.wikipedia.org/wiki/Reindeer (unlike other deer, the females grow antlers too)
      ['Which reindeer can grow antlers?', 'Males and females', 'Only males', 'Only females'],
      // https://en.wikipedia.org/wiki/Reindeer ("They mainly eat lichens in winter, especially reindeer lichen")
      ['What do reindeer mainly eat in winter?', 'Lichen', 'Pine needles', 'Berries'],
      // https://en.wikipedia.org/wiki/Reindeer (the knees of many reindeer make a clicking sound as they walk)
      ['What sound do reindeer knees make when they walk?', 'A click', 'A squeak', 'A hum'],
      // https://en.wikipedia.org/wiki/Reindeer (wild reindeer are called caribou in North America)
      ['What are wild reindeer called in North America?', 'Caribou', 'Wapiti', 'Pronghorn'],
      // https://en.wikipedia.org/wiki/Reindeer (the tapetum lucidum of Arctic reindeer turns from gold in summer to blue in winter)
      ['In winter, Arctic reindeer eyes reflect which colour?', 'Blue', 'Red', 'Green'],
      // https://en.wikipedia.org/wiki/Santa_Claus%27s_reindeer (A Visit from St. Nicholas, 1823, names eight)
      ['How many reindeer does "The Night Before Christmas" name?', '8', '9', '6'],
    ],
  },
];

// ---------- Maths: pure, so the scratch tests can check them ----------

// How many ride in each heat: four heats from eight players up, else about two
// to a heat, and never more riders in a heat than there are reindeer names.
function derbyHeatSizes(n) {
  if (!(n > 0)) return [];
  const heats = Math.max(n >= 8 ? 4 : Math.max(1, Math.floor(n / 2)), Math.ceil(n / DERBY_DEER.length));
  const base = Math.floor(n / heats);
  return Array.from({ length: heats }, (_, i) => base + (i < n % heats ? 1 : 0));
}

// A bet from a phone: a whole number of carrots for each of the n riders, at most
// max in all. Returns a clean copy, or null.
function derbyCleanBets(value, n, max) {
  const bets = value && Array.isArray(value.bets) ? value.bets : null;
  if (!bets || bets.length !== n) return null;
  let sum = 0;
  for (const c of bets) {
    if (!Number.isInteger(c) || c < 0 || c > max) return null;
    sum += c;
  }
  return sum <= max ? bets.slice() : null;
}

// The carrots on each rider, from every bettor's bets.
function derbyTotals(list, n) {
  const totals = new Array(n).fill(0);
  for (const bets of list) for (let i = 0; i < n; i++) totals[i] += bets[i] || 0;
  return totals;
}

// The dark horse: of the reindeer with carrots on them, the one with the fewest,
// when just one has the fewest and at least two are backed. -1 when there is none.
function derbyDarkHorse(totals) {
  const backed = totals.filter((c) => c > 0);
  if (backed.length < 2) return -1;
  const least = Math.min(...backed);
  const at = totals.reduce((list, c, i) => (c === least ? [...list, i] : list), []);
  return at.length === 1 ? at[0] : -1;
}

// The odds on the tote: the pot over the carrots on that reindeer.
function derbyOdds(pot, carrots) {
  if (!(carrots > 0)) return '–';
  const x = pot / carrots;
  return x >= 10 ? `${Math.round(x)}×` : `${(Math.round(x * 10) / 10).toFixed(1)}×`;
}

// The heat's winners, as lane indexes: the most right answers, then the lowest
// total time. A rider with none right cannot win. Two or more is a dead heat.
function derbyWinners(riders) {
  let best = null;
  for (const r of riders) {
    if (r.right > 0 && (!best || r.right > best.right || (r.right === best.right && r.ms < best.ms))) best = r;
  }
  if (!best) return [];
  return riders.reduce((list, r, i) => (r.right === best.right && r.ms === best.ms ? [...list, i] : list), []);
}

// The finishing order: [{ i: lane, place }], ties sharing a place.
function derbyRank(riders) {
  const ahead = (a, b) => a.right > b.right || (a.right === b.right && a.ms < b.ms);
  return riders.map((r, i) => i)
    .sort((a, b) => riders[b].right - riders[a].right || riders[a].ms - riders[b].ms || a - b)
    .map((i) => ({ i, place: 1 + riders.filter((r) => ahead(r, riders[i])).length }));
}

// Settles a heat. riders: [{ right, ms }] by lane. bets: [[bettor, carrots per lane]].
// jackpot: carrots rolled over from earlier heats. last: no heat comes after this one.
// Each backed winner gets an equal slice of the pot (all of it, unless it is a dead
// heat), shared among its backers by their carrots; the dark horse pays double, and
// nobody wins more than DERBY.maxWin carrots. Carrots are whole: a share is rounded.
function derbySettle(riders, bets, jackpot, last) {
  const totals = derbyTotals(bets.map(([, b]) => b), riders.length);
  const pot = totals.reduce((a, b) => a + b, 0) + jackpot;
  const dark = derbyDarkHorse(totals);
  const winners = derbyWinners(riders);
  const out = { pot, totals, dark, winners, backed: [], payouts: [], rolled: 0, eaten: 0, reason: '' };
  out.backed = winners.filter((w) => totals[w] > 0);
  if (!out.backed.length) {
    out.reason = winners.length ? 'unbacked' : 'nowin';
    if (last) out.eaten = pot;
    else out.rolled = pot;
    return out;
  }
  const slice = pot / out.backed.length;
  const raw = new Map();
  for (const w of out.backed) {
    for (const [key, b] of bets) {
      if (b[w] > 0) raw.set(key, (raw.get(key) || 0) + slice * b[w] / totals[w] * (w === dark ? 2 : 1));
    }
  }
  for (const [key, r] of raw) {
    const whole = Math.max(1, Math.round(r));
    out.payouts.push({ key, carrots: Math.min(DERBY.maxWin, whole), capped: whole > DERBY.maxWin });
  }
  out.payouts.sort((a, b) => b.carrots - a.carrots);
  return out;
}

// What a bettor has on a heat: '3 on Comet, 2 on Vixen'.
function derbyStake(bets, deer) {
  return (bets || []).map((c, i) => (c > 0 ? `${c} on ${deer[i]}` : '')).filter(Boolean).join(', ');
}

// ---------- Test players ----------
// A test player's bets follow from the view id and their pid, so the taps that
// live() sends and the bet that bot() sends always agree.
function derbyHash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function derbyRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// { bets, events }: a favourite gets most carrots; most players use all five.
function derbyPlan(view, player) {
  const n = view && Array.isArray(view.riders) ? view.riders.length : 0;
  const max = (view && view.max) || DERBY.carrots;
  const bets = new Array(n).fill(0);
  const events = [];
  if (!n) return { bets, events };
  const rnd = derbyRandom(derbyHash(`${view.id}|${player.pid}`));
  if (rnd() < 0.08) return { bets, events }; // sits this heat out
  const fav = Math.floor(rnd() * n);
  const total = rnd() < 0.8 ? max : 2 + Math.floor(rnd() * Math.max(1, max - 2));
  let at = 800 + Math.floor(rnd() * 2500);
  for (let k = 0; k < total; k++) {
    bets[rnd() < 0.6 ? fav : Math.floor(rnd() * n)]++;
    events.push([at, { bets: bets.slice() }]);
    at += 250 + Math.floor(rnd() * 900);
  }
  return { bets, events };
}

// The question on the riders' phones, so test players on the TV can answer it
// believably (only the TV sets it; elsewhere test players guess).
let derbyKey = null;

// ---------- Phone view kinds ----------
KINDS.carrots = {
  clean(value, view) {
    const n = view && Array.isArray(view.riders) ? view.riders.length : 0;
    const bets = derbyCleanBets(value, n, (view && view.max) || DERBY.carrots);
    return bets ? { bets } : undefined;
  },
  bot(view, player) { return { bets: derbyPlan(view, player).bets }; },
  live(view, player) { return derbyPlan(view, player).events; },
};

KINDS.quiz = {
  clean(value, view) {
    const n = view && Array.isArray(view.options) ? view.options.length : 3;
    const pick = value ? value.pick : null;
    const ms = value ? Number(value.ms) : NaN;
    if (!Number.isInteger(pick) || pick < 0 || pick >= n) return undefined;
    if (!Number.isFinite(ms) || ms < 0 || ms > 15000) return undefined;
    return { pick, ms: Math.round(ms) };
  },
  bot(view) {
    const n = view && Array.isArray(view.options) ? view.options.length : 3;
    const key = derbyKey && view && derbyKey.prompt === view.prompt ? derbyKey.answer : -1;
    const pick = key >= 0 && Math.random() < 0.6 ? key : Math.floor(Math.random() * n);
    return { pick, ms: Math.round(1200 + Math.random() * 4000) };
  },
};

// ---------- Art ----------
// A reindeer running to the right, in paper cut-outs. The saddle cloth takes the
// rider's colour (--c); Rudolph's nose glows.
function derbyDeerSvg(rudolph) {
  return `<svg class="derby-svg" viewBox="0 0 160 130" aria-hidden="true">`
    + '<path d="M44 88 L26 118 M54 92 L48 124 M90 92 L98 124 M100 88 L120 114" stroke="#6b4423" stroke-width="9" stroke-linecap="round" fill="none"/>'
    + '<ellipse cx="70" cy="76" rx="46" ry="22" fill="#8b5a2b"/>'
    + '<ellipse cx="72" cy="88" rx="30" ry="7" fill="#a06a36"/>'
    + '<circle cx="26" cy="68" r="7" fill="#f6f1e7"/>'
    + '<path d="M96 62 L114 36 L128 42 L116 74 Z" fill="#8b5a2b"/>'
    + '<path d="M124 35 Q120 16 106 9 M117 22 L106 18 M132 34 Q134 15 146 8 M135 20 L145 17" stroke="#e0c08a" stroke-width="5" stroke-linecap="round" fill="none"/>'
    + '<path d="M120 38 L106 31 L116 44 Z" fill="#6b4423"/>'
    + '<ellipse cx="131" cy="43" rx="17" ry="10" fill="#8b5a2b"/>'
    + '<circle cx="133" cy="40" r="2.6" fill="#0a1428"/>'
    + (rudolph
      ? '<circle cx="147" cy="45" r="10" fill="rgba(255,90,90,0.35)"/><circle cx="147" cy="45" r="6" fill="#e63946"/>'
      : '<circle cx="147" cy="45" r="5" fill="#2b1a0e"/>')
    + '<path class="derby-saddle" d="M58 56 H90 V80 Q90 88 82 88 H66 Q58 88 58 80 Z"/>'
    + '<circle cx="104" cy="70" r="5" fill="#f2b632"/>'
    + '</svg>';
}
const derbyColor = (c) => (/^#[0-9a-f]{3,8}$/i.test(String(c)) ? c : '#d62839');

// ---------- The round ----------
ROUNDS.derby = {
  id: 'derby',
  name: 'Reindeer Derby',
  blurb: 'Ride a reindeer through three questions, or bet carrots on who wins.',
  intro: [
    'Rudolph has called in sick with a red nose, so Santa is holding try-outs for the front of the sleigh.',
    'In each heat a few of you ride as reindeer and answer quick questions on your phone. Everyone else bets carrots on who wins.',
  ],
  mins: 5.5,
  on: true,
  kind: 'round',
  async run(api) {
    const timers = new Set();
    try {
      await derbyRace(api, timers);
    } finally {
      for (const t of timers) clearTimeout(t);
      timers.clear();
      derbyKey = null;
    }
  },
};

async function derbyRace(api, timers) {
  const { esc } = api;
  const later = (ms, fn) => {
    const t = setTimeout(() => { timers.delete(t); fn(); }, ms);
    timers.add(t);
  };
  const hush = () => { for (const t of timers) clearTimeout(t); timers.clear(); };

  const start = api.shuffle(api.players());
  if (!start.length) return;
  const heats = [];
  let k = 0;
  for (const size of derbyHeatSizes(start.length)) {
    heats.push(start.slice(k, k + size).map((p) => p.pid));
    k += size;
  }
  const placed = new Set(start.map((p) => p.pid));
  const cats = api.shuffle(DERBY_CATS);
  const usedDeer = new Set();
  const earned = new Map(); // pid -> points in this round
  const won = new Map(); // pid -> carrots won
  const champions = []; // { heat, cat, lanes } for each heat with a winner
  let fastest = null; // the quickest right answer: { name, color, deer, ms }
  let jackpot = 0;
  const give = (pid, pts) => {
    if (!pts) return;
    api.score(pid, pts);
    earned.set(pid, (earned.get(pid) || 0) + pts);
  };
  const pickDeer = (n) => {
    const fresh = api.shuffle(DERBY_DEER.filter((d) => !usedDeer.has(d)));
    const old = api.shuffle(DERBY_DEER.filter((d) => usedDeer.has(d)));
    const names = [...fresh, ...old].slice(0, n);
    names.forEach((d) => usedDeer.add(d));
    return names;
  };
  const secs = (ms) => `${(ms / 1000).toFixed(1)} s`;
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

  // ----- Scenes -----
  const head = (big, small) => `<div class="derby-head"><div class="derby-big display">${big}</div><div class="derby-small">${small}</div></div>`;
  const tag = (l) => `${api.bauble(l)}<span class="derby-tagtext"><b>${esc(l.name)}</b><small>on ${esc(l.deer)}</small></span>`;
  // mode: '' (standing), 'race' (running in place) or 'reveal' (the right ones leap a stride)
  const track = (lanes, mode = '') => `
    <div class="derby-track${lanes.length > 4 ? ' derby-many' : ''}${mode ? ` derby-${mode}` : ''}">${lanes.map((l) => `
      <div class="derby-lane" style="--c:${l.color};--pos:${l.pos}">
        <div class="derby-tag">${tag(l)}</div>
        <div class="derby-run"><i class="derby-mark" style="--k:1"></i><i class="derby-mark" style="--k:2"></i><i class="derby-line"></i>
          <div class="derby-deer${mode === 'reveal' && l.pos > l.from ? ' derby-leap' : ''}">${derbyDeerSvg(l.deer === 'Rudolph')}</div>
        </div>
      </div>`).join('')}
    </div>`;
  const herd = `<div class="derby-herd">${['#d62839', '#1f9d55', '#3a86ff'].map((c, i) => `<div class="derby-deer" style="--c:${c}">${derbyDeerSvg(i === 1)}</div>`).join('')}</div>`;

  const rulesHtml = (bets) => `
    <div class="center-col derby-rules">
      ${herd}
      <div class="card rules">${bets ? `
        <div>Each heat, a few of you ride reindeer through three quick questions.</div>
        <div>Everyone else bets up to <b>${DERBY.carrots} carrots</b> on who gets the most right.</div>
        <div class="derby-chips"><span>+${DERBY.perRight} for each right answer</span><span>+${DERBY.winBonus} for the win</span><span>+${DERBY.carrot} for each carrot won</span></div>` : `
        <div>You all ride reindeer and answer three quick questions on your phone.</div>
        <div>Whoever gets the most right wins, and faster answers break ties.</div>
        <div class="derby-chips"><span>+${DERBY.perRight} for each right answer</span><span>+${DERBY.winBonus} for the win</span></div>`}
      </div>
    </div>`;

  const toteHtml = (lanes, lists, pot0, title, sub, still) => {
    const totals = derbyTotals(lists, lanes.length);
    const down = totals.reduce((a, b) => a + b, 0);
    const pot = down + pot0;
    const dark = derbyDarkHorse(totals);
    return `
      <div class="derby derby-bet${still ? ' derby-still' : ''}">
        ${head(title, sub)}
        <div class="derby-tote">${lanes.map((l, i) => `
          <div class="card derby-trow${i === dark ? ' derby-dark' : ''}" style="--c:${l.color};--w:${down ? Math.round(totals[i] / down * 100) : 0}%;--i:${i}">
            ${tag(l)}
            <span class="derby-bar"><i></i></span>
            <span class="derby-cnt">🥕 ${totals[i]}</span>
            <span class="derby-odds">${derbyOdds(pot, totals[i])}</span>
            <span class="derby-badge">${i === dark ? 'Dark horse ×2' : ''}</span>
          </div>`).join('')}
        </div>
        <div class="derby-pot"><b>${pot}</b> ${pot === 1 ? 'carrot' : 'carrots'} in the pot${pot0 ? `, ${pot0} rolled over` : ''}. The winner's backers share it.</div>
      </div>`;
  };

  const legHtml = (h, i, cat, lanes) => `
    <div class="derby derby-leg">
      ${head(`Leg ${i + 1} of ${DERBY.legs}`, `<span>Heat ${h + 1} of ${heats.length}</span><span>${cat.icon} ${esc(cat.name)}</span>`)}
      <div class="derby-note">The riders have the question on their phones. You'll see it after.</div>
      ${track(lanes, 'race')}
    </div>`;

  const revealHtml = (i, text, options, right, lanes) => {
    const late = lanes.filter((l) => l.picks[i].pick < 0);
    return `
      <div class="derby derby-reveal">
        <div class="card derby-q"><span class="derby-qleg">Leg ${i + 1} of ${DERBY.legs}</span>${esc(text)}</div>
        <div class="derby-opts">${options.map((o, n) => `
          <div class="card derby-opt ${n === right ? 'derby-right' : 'derby-wrong'}">
            <div class="derby-otext">${esc(o)}</div>
            <div class="derby-pickers">${lanes.filter((l) => l.picks[i].pick === n)
              .map((l) => `<span class="derby-pk">${api.bauble(l)}<small>${secs(l.picks[i].ms)}</small></span>`).join('')}</div>
          </div>`).join('')}
        </div>
        ${late.length ? `<div class="derby-late">${esc(api.andList(late.map((l) => `${l.name} on ${l.deer}`)))} ran out of time.</div>` : ''}
        ${track(lanes, 'reveal')}
      </div>`;
  };

  const finishHtml = (h, lanes, result, bettors, last) => {
    const wins = result.winners.map((w) => lanes[w]);
    const line = wins.length === 1
      ? `<b>${esc(wins[0].deer)}</b> wins! ${esc(wins[0].name)} got ${wins[0].right} right in ${secs(wins[0].ms)}.`
      : wins.length ? `Dead heat! <b>${esc(api.andList(wins.map((l) => l.deer)))}</b> share the win.`
        : 'Nobody got a question right.';
    const ranked = derbyRank(lanes);
    const rows = ranked.map(({ i, place }, n) => {
      const l = lanes[i];
      const win = result.winners.includes(i);
      return `
        <div class="card derby-res${win ? ' derby-win' : ''}" style="--i:${n}">
          <span class="derby-place">${api.ordinal(place)}</span>${tag(l)}
          <span class="derby-legs">${l.picks.map((pk) => `<i class="${pk.ok ? 'derby-ok' : 'derby-no'}">${pk.ok ? '✓' : '✗'}</i>`).join('')}</span>
          <span class="derby-time">${secs(l.ms)}</span>
          <span class="derby-pts">+${l.right * DERBY.perRight + (win ? DERBY.winBonus : 0)}</span>
        </div>`;
    }).join('');
    let pay = '';
    if (bettors || result.pot > 0) {
      const parts = [];
      const fate = last ? `The reindeer eat the <b>${result.pot}</b> ${result.pot === 1 ? 'carrot' : 'carrots'}.`
        : `The <b>${result.pot}</b> ${result.pot === 1 ? 'carrot rolls' : 'carrots roll'} into the next heat.`;
      if (result.payouts.length) {
        const slice = result.pot / result.backed.length;
        parts.push(`<div class="derby-paytop">Pot <b>${result.pot}</b> ${result.pot === 1 ? 'carrot' : 'carrots'}. ${result.backed.map((w) => `${esc(lanes[w].deer)} ${result.winners.length > 1 ? 'pays' : 'wins at'} <b>${derbyOdds(slice, result.totals[w])}</b>`).join(', ')}.</div>`);
        if (result.backed.includes(result.dark)) parts.push(`<div class="derby-dh">${esc(lanes[result.dark].deer)} was the dark horse. Its backers win double.</div>`);
        const list = result.payouts.map((x) => ({ ...x, p: api.get(x.key) })).filter((x) => x.p);
        parts.push(`<div class="derby-backers${list.length > 7 ? ' derby-two' : ''}">${list.map((x) => `
          <div class="derby-backer">${api.bauble(x.p)}<span class="derby-bname">${esc(x.p.name)}</span><span class="derby-won">${x.carrots} 🥕${x.capped ? ' (max)' : ''}</span><span class="derby-bpts">+${x.carrots * DERBY.carrot}</span></div>`).join('')}
        </div>`);
      } else if (!result.pot) {
        parts.push('<div class="derby-paytop">No carrots were bet on this heat.</div>');
      } else {
        parts.push(`<div class="derby-paytop">${result.reason === 'nowin' ? 'No winner, so nobody collects.'
          : `Nobody backed ${esc(api.andList(wins.map((l) => l.deer)))}.`}</div>`, `<div class="derby-paytop">${fate}</div>`);
      }
      pay = `<div class="card derby-pay">${parts.join('')}</div>`;
    }
    return `
      <div class="derby derby-finish">
        <div class="derby-flash"></div>
        ${head('Photo finish', `Heat ${h + 1} of ${heats.length}`)}
        <div class="derby-result">${line}</div>
        <div class="derby-cols"><div class="derby-results">${rows}</div>${pay}</div>
      </div>`;
  };

  const finaleHtml = () => {
    const best = Math.max(0, ...won.values());
    const tipsters = [...won].filter(([, c]) => best > 0 && c === best).map(([pid]) => api.get(pid)).filter(Boolean);
    const awards = [];
    if (tipsters.length) {
      awards.push(`<div class="card derby-award"><span class="derby-atext"><small>Best tipster</small>
        <b>${esc(api.andList(tipsters.map((p) => p.name)))}</b><span>${plural(best, 'carrot', 'carrots')} won${tipsters.length > 1 ? ' each' : ''}</span></span></div>`);
    }
    if (fastest) {
      awards.push(`<div class="card derby-award"><span class="derby-atext"><small>Fastest reindeer</small>
        <b>${esc(fastest.name)} on ${esc(fastest.deer)}</b><span>right in ${secs(fastest.ms)}</span></span></div>`);
    }
    const rows = champions.map((c, n) => `
      <div class="card derby-champ" style="--i:${n}"><span class="derby-champh">Heat ${c.heat}</span><span class="derby-champc">${c.cat.icon}</span>${c.lanes.map(tag).join('')}</div>`).join('');
    return `
      <div class="derby derby-finale">
        <div class="derby-big display">Derby results</div>
        ${awards.length ? `<div class="derby-awards">${awards.join('')}</div>` : ''}
        ${rows ? `<div class="derby-champs">${rows}</div>` : '<div class="derby-note">No reindeer got a question right, so nobody won any carrots.</div>'}
      </div>`;
  };

  // ----- Rules -----
  api.show(rulesHtml(heats.length > 1));
  for (const p of api.players()) {
    const at = heats.findIndex((list) => list.includes(p.pid));
    api.view(p, api.wait('Reindeer Derby', heats.length === 1 ? 'Everyone rides this time. Look at the TV.'
      : at >= 0 ? `You ride in heat ${at + 1} of ${heats.length}. In the other heats you bet carrots.` : 'Look at the TV.'));
  }
  await api.sleep(DERBY.rulesMs);

  for (let h = 0; h < heats.length; h++) {
    hush();
    const crew = api.players();
    // Anyone who joined since the start rides in the smallest heat still to come.
    for (const p of crew) {
      if (placed.has(p.pid)) continue;
      placed.add(p.pid);
      let best = h;
      for (let j = h + 1; j < heats.length; j++) if (heats[j].length < heats[best].length) best = j;
      heats[best].push(p.pid);
    }
    const here = new Set(crew.map((p) => p.pid));
    const riders = heats[h].filter((pid) => here.has(pid)).map((pid) => api.get(pid)).filter(Boolean);
    const next = h + 1 < heats.length ? heats[h + 1] : null;
    // A lone rider joins the next heat. (Riders who left a while ago are gone.)
    if (next && riders.length < 2) { next.push(...riders.map((p) => p.pid)); continue; }
    if (riders.length > DERBY_DEER.length) {
      const extra = riders.splice(DERBY_DEER.length);
      if (next) next.push(...extra.map((p) => p.pid));
    }
    if (!riders.length) continue;

    const last = !heats.slice(h + 1).some((list) => list.some((pid) => here.has(pid)));
    const names = pickDeer(riders.length);
    const lanes = riders.map((p, i) => ({ pid: p.pid, name: p.name, color: derbyColor(p.color), deer: names[i], pos: 0, from: 0, right: 0, ms: 0, picks: [] }));
    const lanePids = new Set(lanes.map((l) => l.pid));
    const others = () => api.players().filter((p) => !lanePids.has(p.pid));
    const cat = cats[h % cats.length];
    const catLabel = `${cat.icon} ${cat.name}`;
    const qs = api.shuffle(cat.qs).slice(0, DERBY.legs);
    const deerOf = lanes.map((l) => l.deer);
    const rider = (l) => api.get(l.pid);
    let bettors = lanes.length > 1 ? others() : [];

    // ----- Paddock -----
    api.show(`
      <div class="derby derby-paddock">
        ${head(`Heat ${h + 1} of ${heats.length}`, `${cat.icon} ${esc(cat.name)}`)}
        ${track(lanes)}
        <div class="derby-note">${bettors.length ? 'Riders, the questions come to your phones. Everyone else, get your carrots ready.'
          : 'Riders, the questions come to your phones. Faster answers break ties.'}</div>
      </div>`);
    api.sound('bell');
    for (const l of lanes) {
      const p = rider(l);
      if (p) api.view(p, api.wait(`You ride ${l.deer}`, bettors.length ? `The category is ${cat.name}. The others bet on you, then your three questions come.`
        : `The category is ${cat.name}. Your three questions come in a moment.`));
    }
    for (const p of bettors) api.view(p, api.wait(`Heat ${h + 1} of ${heats.length}`, `Bets open in a moment. You have ${DERBY.carrots} carrots.`));
    await api.sleep(DERBY.paddockMs);

    // ----- Bets -----
    const bets = []; // [pid, carrots per lane]
    bettors = lanes.length > 1 ? others() : [];
    if (bettors.length) {
      const live = new Map();
      let open = true;
      let queued = false;
      const sub = `<span>Heat ${h + 1} of ${heats.length}</span><span>${cat.icon} ${esc(cat.name)}</span>`;
      const paint = (still) => api.show(toteHtml(lanes, [...live.values()], jackpot, 'Place your bets', sub, still));
      const onLive = (p, v) => {
        const b = open ? derbyCleanBets(v, lanes.length, DERBY.carrots) : null;
        if (!b) return;
        live.set(p.pid, b);
        if (queued) return;
        queued = true;
        later(400, () => { queued = false; if (open) paint(true); });
      };
      for (const l of lanes) {
        const p = rider(l);
        if (p) api.view(p, api.wait(`You ride ${l.deer}`, 'The others are betting carrots on you. Your questions come next.'));
      }
      paint(false);
      api.sound('pop');
      const view = {
        kind: 'carrots',
        prompt: `Bet up to ${DERBY.carrots} carrots on the winner`,
        heat: h + 1, heats: heats.length, cat: catLabel, max: DERBY.carrots, jackpot,
        riders: lanes.map((l) => ({ name: l.name, color: l.color, deer: l.deer, initial: api.letters(l) })),
      };
      const got = await api.ask(bettors, () => view, { seconds: DERBY.betS, onLive });
      open = false;
      for (const p of bettors) {
        const a = got.get(p.pid);
        const b = a ? a.bets : live.get(p.pid);
        if (b && b.some((c) => c > 0)) bets.push([p.pid, b]);
      }
      hush();
      const totals = derbyTotals(bets.map(([, b]) => b), lanes.length);
      api.show(toteHtml(lanes, bets.map(([, b]) => b), jackpot, 'Bets closed', sub, true));
      api.sound('lock');
      lanes.forEach((l, i) => {
        const p = rider(l);
        if (p) api.view(p, api.wait(`${plural(totals[i], 'carrot', 'carrots')} on ${l.deer}`, totals[i] ? 'Your first question comes now. Faster answers break ties.'
          : 'Nobody backed you. Prove them wrong.'));
      });
      const placedBets = new Map(bets);
      for (const p of others()) {
        const mine = derbyStake(placedBets.get(p.pid), deerOf);
        api.view(p, api.wait(mine || 'No carrots down', mine ? 'The race starts now. Look at the TV.' : 'You sit this heat out. Look at the TV.'));
      }
      await api.sleep(DERBY.closedMs);
    }
    const stakes = new Map(bets);
    const stakeTitle = (p) => derbyStake(stakes.get(p.pid), deerOf) || 'No carrots down';

    // ----- Three legs -----
    for (let i = 0; i < DERBY.legs; i++) {
      hush();
      const [text, ...opts] = qs[i];
      const order = api.shuffle([0, 1, 2]);
      const options = order.map((n) => opts[n]);
      const right = order.indexOf(0);
      api.show(legHtml(h, i, cat, lanes));
      api.sound('go');
      for (const p of others()) api.view(p, api.wait(stakeTitle(p), `Leg ${i + 1} of ${DERBY.legs}. The riders are answering.`));
      derbyKey = { prompt: text, answer: right };
      const ask = api.players().filter((p) => lanePids.has(p.pid));
      const got = await api.ask(ask, (p) => ({
        kind: 'quiz', prompt: text, options, leg: i + 1, legs: DERBY.legs, cat: catLabel,
        deer: lanes.find((l) => l.pid === p.pid).deer,
      }), { seconds: DERBY.legS });
      derbyKey = null;
      for (const l of lanes) {
        const a = got.get(l.pid);
        const ms = a ? Math.min(a.ms, DERBY.legS * 1000) : DERBY.legS * 1000;
        const ok = !!a && a.pick === right;
        l.picks.push({ pick: a ? a.pick : -1, ms, ok });
        l.ms += ms;
        l.from = l.pos;
        if (ok) {
          l.right++;
          l.pos++;
          give(l.pid, DERBY.perRight);
          if (!fastest || ms < fastest.ms) fastest = { name: l.name, color: l.color, deer: l.deer, ms };
        }
      }
      api.show(revealHtml(i, text, options, right, lanes));
      api.sound('swish');
      const anyRight = lanes.some((l) => l.picks[i].ok);
      later(1200, () => {
        api.sound(anyRight ? 'bell' : 'sad');
        // The phones hear it as the TV shows it.
        for (const l of lanes) {
          const p = rider(l);
          const pk = l.picks[i];
          if (p) api.view(p, pk.ok ? api.wait('Right!', `${l.deer} leaps ahead. +${DERBY.perRight}`, 'win')
            : api.wait(pk.pick < 0 ? 'Out of time' : 'Wrong', `${options[right]} was the answer.`, 'loss'));
        }
        const standing = lanes.map((l) => `${l.deer} ${l.right}`).join(', ');
        for (const p of others()) api.view(p, api.wait(stakeTitle(p), `Right answers after leg ${i + 1}: ${standing}.`));
      });
      if (anyRight) later(2000, () => api.sound('pop'));
      await api.sleep(DERBY.revealMs);
    }
    hush();

    // ----- Photo finish -----
    const result = derbySettle(lanes, bets, jackpot, last);
    for (const w of result.winners) give(lanes[w].pid, DERBY.winBonus);
    for (const x of result.payouts) {
      give(x.key, x.carrots * DERBY.carrot);
      won.set(x.key, (won.get(x.key) || 0) + x.carrots);
    }
    jackpot = result.rolled;
    if (result.winners.length) champions.push({ heat: h + 1, cat, lanes: result.winners.map((w) => lanes[w]) });
    api.show(finishHtml(h, lanes, result, bettors.length > 0, last));
    api.sound('drumroll');
    later(1100, () => api.sound(result.winners.length ? 'fanfare' : 'sad'));
    const winDeer = api.andList(result.winners.map((w) => lanes[w].deer));
    lanes.forEach((l, i) => {
      const p = rider(l);
      if (!p) return;
      const pts = l.right * DERBY.perRight;
      if (result.winners.includes(i)) {
        api.view(p, api.wait(result.winners.length > 1 ? 'Dead heat!' : 'You won!', `You got ${l.right} right, and with the win that's ${pts + DERBY.winBonus} points.`, 'win'));
      } else {
        api.view(p, api.wait(result.winners.length ? `${winDeer} won` : 'No winner', l.right ? `You got ${l.right} right, worth ${pts} points.` : 'None right this time.', l.right ? 'plain' : 'loss'));
      }
    });
    const paid = new Map(result.payouts.map((x) => [x.key, x]));
    const fate = result.pot ? (last ? ' The reindeer eat the carrots.' : ' The carrots roll into the next heat.') : '';
    for (const p of others()) {
      const x = paid.get(p.pid);
      const title = result.winners.length ? `${winDeer} won` : 'No winner';
      const lost = stakes.has(p.pid) ? 'loss' : 'plain'; // carrots down and nothing back
      if (x) api.view(p, api.wait(`+${plural(x.carrots, 'carrot', 'carrots')}`, `That's ${x.carrots * DERBY.carrot} points.${x.capped ? " It's the most a bet can win." : ''}`));
      else if (result.reason === 'nowin') api.view(p, api.wait(title, `Nobody got a question right.${fate}`, lost));
      else if (result.reason === 'unbacked') api.view(p, api.wait(title, `Nobody backed the winner.${fate}`, lost));
      else api.view(p, api.wait(title, stakes.has(p.pid) ? 'Your carrots were on the wrong reindeer.' : 'You had no carrots on this heat.', lost));
    }
    await api.sleep(DERBY.finishMs);
  }
  hush();

  // ----- The winners' enclosure -----
  api.show(finaleHtml());
  api.sound('fanfare');
  for (const p of api.players()) {
    const pts = earned.get(p.pid) || 0;
    api.view(p, api.wait('Derby over', pts ? `You earned ${pts} points in the derby.` : 'No points this time. The reindeer thank you for the carrots.', pts ? 'win' : 'loss'));
  }
  await api.sleep(DERBY.finaleMs);
}
