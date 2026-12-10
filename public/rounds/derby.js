// Reindeer Derby: the round on the TV.
//
// Each heat, a few players ride as reindeer through three quick questions in a
// surprise category, on their phones (view kind 'quiz'). Everyone else bets five
// carrots on the winner (view kind 'carrots') on a parimutuel tote: the winner's
// backers share the pot in proportion to their carrots. Both phone views are in
// derby-phone.js. Everyone rides exactly once.
//   Heats: four from 8 players up (16 → 4 4 4 4, 10 → 3 3 2 2), else about two
//   riders a heat (3 players: one heat, everyone rides, no bets). Never more than four.
//   A heat: paddock 6 s, bets 15 s, three legs (question 10 s, reveal 5 s), photo
//   finish 8 s. The most right answers wins; a lower total answer time breaks a
//   tie (an unanswered leg counts as the full 10 s); an exact tie is a dead heat.
//   Nobody wins without a right answer.
// Points: riders +40 per right answer and +80 for the win. The pot is every carrot
// bet in the heat plus any jackpot; the winner's backers share it, and each carrot
// won is 10 points, at most 30 carrots per bettor a heat. If the winner is the dark
// horse (the backed reindeer with the fewest carrots), its backers' winnings double,
// or go up by half in a heat of two riders (rounded up).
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
    name: 'Finnish tech', shape: 'dy-laptop', qs: [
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
      // https://en.wikipedia.org/wiki/GSM ("GSM was first implemented in Finland in December 1991")
      ['In 1991, which country launched the first GSM network?', 'Finland', 'Sweden', 'Germany'],
      // https://en.wikipedia.org/wiki/Wolt (Helsinki; "In May 2022, Wolt was acquired by the American food delivery company DoorDash")
      ['Which American company bought the Finnish delivery app Wolt?', 'DoorDash', 'Uber', 'Amazon'],
      // https://en.wikipedia.org/wiki/Cities:_Skylines (2015, developed by Colossal Order, Tampere)
      ['Which Finnish studio made Cities: Skylines?', 'Colossal Order', 'Remedy', 'Supercell'],
    ],
  },
  {
    name: 'Christmas songs', shape: 'dy-note', qs: [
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
      // https://en.wikipedia.org/wiki/Wonderful_Christmastime (Paul McCartney, first released as a single in November 1979)
      ['Who sang "Wonderful Christmastime" in 1979?', 'Paul McCartney', 'John Lennon', 'Elton John'],
      // https://en.wikipedia.org/wiki/Santa_Tell_Me (Ariana Grande, released 24 November 2014)
      ['Who sang "Santa Tell Me" in 2014?', 'Ariana Grande', 'Taylor Swift', 'Dua Lipa'],
      // https://en.wikipedia.org/wiki/Thank_God_It%27s_Christmas (Queen, released 26 November 1984)
      ['Which band released "Thank God It\'s Christmas" in 1984?', 'Queen', 'Genesis', 'Duran Duran'],
    ],
  },
  {
    name: 'Christmas films', shape: 'dy-reel', qs: [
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
      // https://en.wikipedia.org/wiki/Rare_Exports:_A_Christmas_Tale (a 2010 Finnish Christmas fantasy horror film)
      ['Rare Exports, a Christmas horror film, comes from which country?', 'Finland', 'Iceland', 'Canada'],
      // https://en.wikipedia.org/wiki/The_Polar_Express_(film) (the boy picks a bell from the sleigh as the first gift of Christmas)
      ["In The Polar Express, what's the first gift of Christmas?", 'A bell', 'A train ticket', 'A snow globe'],
      // https://en.wikipedia.org/wiki/Home_Alone_2:_Lost_in_New_York (Kevin mistakenly boards a flight to New York City)
      ['In Home Alone 2, which city does Kevin fly to?', 'New York', 'Miami', 'Chicago'],
      // https://en.wikipedia.org/wiki/Gremlins ("above all, never let it eat after midnight")
      ['In Gremlins, never feed a mogwai after what time?', 'Midnight', 'Sunset', "Ten o'clock"],
      // https://en.wikipedia.org/wiki/The_Nightmare_Before_Christmas (Jack Skellington, the "Pumpkin King" of Halloween Town)
      ['In The Nightmare Before Christmas, Jack is king of where?', 'Halloween Town', 'Christmas Town', 'Spooky Hollow'],
      // https://en.wikipedia.org/wiki/Die_Hard (NYPD Detective John McClane arrives in Los Angeles on Christmas Eve)
      ['In Die Hard, John McClane is a policeman from where?', 'New York', 'Chicago', 'Los Angeles'],
    ],
  },
  {
    name: 'Developer culture', shape: 'keyboard', qs: [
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
      // https://en.wikipedia.org/wiki/Rubber_duck_debugging (from an anecdote in The Pragmatic Programmer by Andy Hunt and Dave Thomas)
      ['Rubber duck debugging comes from which book?', 'The Pragmatic Programmer', 'Clean Code', 'Code Complete'],
      // https://en.wikipedia.org/wiki/Python_(programming_language) (the name derives from Monty Python's Flying Circus)
      ['The Python language is named after what?', 'Monty Python', 'A snake', 'A Greek myth'],
      // https://en.wikipedia.org/wiki/Kubernetes (from the Ancient Greek kubernetes, "helmsman, pilot")
      ['Kubernetes comes from the Greek word for what?', 'Helmsman', 'Harbour', 'Container'],
      // https://www.rfc-editor.org/rfc/rfc6585#section-4 (429 Too Many Requests)
      ['Which HTTP status code means "Too Many Requests"?', '429', '503', '413'],
      // https://vimhelp.org/editing.txt.html#%3Aq (:q[uit] quits the current window, and Vim when it is the last one)
      ['Which command quits the Vim editor?', ':q', 'Ctrl+Q', 'Esc Esc'],
    ],
  },
  {
    name: 'Reindeer', shape: 'reindeer', qs: [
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
      // https://en.wikipedia.org/wiki/Reindeer (they see wavelengths down to 320 nm, in the ultraviolet, below the human 400 nm)
      ['Reindeer can see which light that humans cannot?', 'Ultraviolet', 'Infrared', 'X-rays'],
      // https://en.wikipedia.org/wiki/Reindeer (old bulls drop antlers in late December, young bulls in early spring, cows in summer)
      ['Which reindeer keep their antlers longest, into summer?', 'Females', 'Old males', 'Young males'],
      // https://en.wikipedia.org/wiki/Saut%C3%A9ed_reindeer (served with mashed potatoes and lingonberries)
      ['Poronkäristys is served with mashed potato and which berry?', 'Lingonberry', 'Cloudberry', 'Blueberry'],
    ],
  },
  {
    name: 'Christmas in Europe', shape: 'candle', qs: [
      // https://en.wikipedia.org/wiki/Yule_Lads ("a group of 13 mischievous pranksters"; they come one by one over the last 13 nights before Yule)
      ['In Iceland, how many Yule Lads come before Christmas?', '13', '12', '9'],
      // https://en.wikipedia.org/wiki/Saint_Lucy%27s_Day (observed on 13 December; a big day in Sweden and the other Nordic countries)
      ["On which date is Sweden's Lucia Day?", '13 December', '6 December', '21 December'],
      // https://en.wikipedia.org/wiki/Befana (a witch-like old woman who brings Italian children gifts on Epiphany Eve, 5 January)
      ['Which old woman brings Italian children gifts at Epiphany?', 'La Befana', 'La Pasquetta', 'Nonna Natale'],
      // https://en.wikipedia.org/wiki/From_All_of_Us_to_All_of_You (in Sweden "Kalle Anka", shown on SVT1 every Christmas Eve since 1960)
      ["Which cartoon star's show do Swedes watch every Christmas Eve?", 'Donald Duck', 'Bugs Bunny', 'Popeye'],
      // https://en.wikipedia.org/wiki/Sinterklaas ("He traditionally arrives in a steamboat from Spain")
      ['Sinterklaas arrives in the Netherlands from which country?', 'Spain', 'Turkey', 'Germany'],
      // https://en.wikipedia.org/wiki/Ti%C3%B3_de_Nadal (the Christmas log; "one beats the tió with sticks")
      ['What do Catalan children beat with sticks at Christmas?', 'A log', 'A piñata', 'A drum'],
      // https://en.wikipedia.org/wiki/Trafalgar_Square_Christmas_tree (given to London by the city of Oslo each year since 1947)
      ['Which city sends London its Trafalgar Square Christmas tree?', 'Oslo', 'Stockholm', 'Copenhagen'],
    ],
  },
  {
    name: 'Famous bugs', shape: 'bug', qs: [
      // https://en.wikipedia.org/wiki/Ariane_flight_V88 (4 June 1996: an overflow made the rocket veer off "37 seconds after launch")
      ['How long after launch did the first Ariane 5 fail?', '37 seconds', '7 minutes', '2 seconds'],
      // https://en.wikipedia.org/wiki/Mars_Climate_Orbiter (1999: one program gave pound-force seconds, the other expected newton-seconds)
      ['Mars Climate Orbiter was lost in 1999 over which mix-up?', 'Imperial and metric units', 'Local and UTC time', 'Degrees and radians'],
      // https://en.wikipedia.org/wiki/Heartbleed (a bug in OpenSSL, found in 2014 by Google and the Finnish firm Codenomicon)
      ['Heartbleed, found partly by a Finnish firm, hit which library?', 'OpenSSL', 'OpenSSH', 'zlib'],
      // https://en.wikipedia.org/wiki/Log4Shell (CVE-2021-44228, in Log4j, "a popular Java logging framework")
      ['Log4Shell (2021) hit a logging library for which language?', 'Java', 'Python', 'PHP'],
      // https://en.wikipedia.org/wiki/Npm_left-pad_incident (2016; left-pad was "only 11 lines of code")
      ['How many lines of code was the npm package left-pad?', '11', '110', '1,100'],
      // https://en.wikipedia.org/wiki/2024_CrowdStrike-related_IT_outages (July 2024: "roughly 8.5 million systems crashed")
      ['The 2024 CrowdStrike outage crashed about how many Windows PCs?', '8.5 million', '850,000', '85 million'],
      // https://en.wikipedia.org/wiki/Gangnam_Style (December 2014: it passed what a 32-bit signed integer can hold, so YouTube moved to 64-bit)
      ["Which video broke YouTube's 32-bit view counter in 2014?", 'Gangnam Style', 'Despacito', 'Baby Shark'],
    ],
  },
];

// ---------- Maths: pure, so the scratch tests can check them ----------

// How many ride in each heat: four heats from eight players up, else about two
// to a heat. Never more than DERBY_HEATS heats: the room holds 16, so a heat has
// four riders at most, well under the reindeer names.
const DERBY_HEATS = 4;
function derbyHeatSizes(n) {
  if (!(n > 0)) return [];
  const heats = Math.min(DERBY_HEATS, n >= 8 ? 4 : Math.max(1, Math.floor(n / 2)));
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

// What the dark horse multiplies its backers' winnings by: double, but only half as
// much again in a heat of two, where the other one is simply the favourite.
const derbyDarkPays = (riders) => (riders === 2 ? 1.5 : 2);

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
  const pays = derbyDarkPays(riders.length);
  const raw = new Map();
  const up = new Set(); // won on a dark horse at 1.5×: the share rounds up
  for (const w of out.backed) {
    for (const [key, b] of bets) {
      if (b[w] > 0) raw.set(key, (raw.get(key) || 0) + slice * b[w] / totals[w] * (w === dark ? pays : 1));
      if (b[w] > 0 && w === dark && pays % 1) up.add(key);
    }
  }
  for (const [key, r] of raw) {
    const whole = Math.max(1, up.has(key) ? Math.ceil(r - 1e-9) : Math.round(r));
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

// ---------- The scenes ----------
// The round's shapes (dy-deer, dy-carrot and the rest) are added to the library in derby-phone.js.
// When index.html doesn't load that file, the round does.
const dyReady = typeof document === 'undefined' || typeof Shapes === 'undefined' || Shapes.get('dy-deer') ? Promise.resolve(true) : new Promise((resolve) => {
  const s = document.createElement('script');
  s.src = 'rounds/derby-phone.js';
  s.onload = () => resolve(true);
  s.onerror = () => resolve(false);
  document.head.append(s);
});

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
      await dyReady;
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
  const rode = new Map(); // pid -> points as a rider: right answers and the heat win
  const champions = []; // { heat, cat, lanes } for each heat with a winner
  let fastest = null; // the quickest right answer: { pid, name, color, deer, ms }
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

  // ----- The paper of the scenes -----
  // Every heat scene has the round's name top left and the heats top right (Kit.corner).
  // The track: a lane of twine for each rider, threaded through the rider's tag, a birch
  // post for each stride, and one tall birch post across every lane at the finish. Each
  // rider's reindeer stands on its twine, with the rider's hat on its back, a stride further
  // on for every right answer. While the phones answer, everything stays above TRACK.low.
  // The heads of the paddock and the legs end above TRACK.head, and nothing of the track
  // (a reindeer's antlers included) comes higher. Few riders get wide lanes and big reindeer.
  const TRACK = { left: 100, tagW: 660, finish: 1790, low: 814, head: 394, lowest: 1030, edge: 64 };
  const px = (v) => `${Math.round(v * 10) / 10}px`;
  const cut = (shape, size, seed, cls) => `<p-shape${cls ? ` class="${cls}"` : ''} name="${shape}" size="${Math.round(size)}" seed="${seed}" aria-hidden="true"></p-shape>`;
  const title = '<p-word class="p-title" seed="41">Reindeer Derby</p-word>';
  const corner = (done, line) => Kit.corner(heats.length, done, line);
  const laneSeed = (l) => 8200 + (derbyHash(l.pid) % 900);
  // A lane is as high as the room allows, up to 160 px for two riders and 130 for three, and
  // never under 46: a name on its tag stays 34 px. The top lane's reindeer stays under the head.
  const geo = (n) => {
    let pitch = Math.max(46, Math.min(n <= 2 ? 160 : n === 3 ? 130 : 120, (TRACK.low - TRACK.head + 30) / n));
    const deerOf = (p) => Math.round(Math.min(220, p * 1.6));
    while (pitch > 46 && TRACK.low - n * pitch + pitch / 2 + 6 - deerOf(pitch) * 92 / 124 * 0.64 < TRACK.head) pitch -= 1;
    const tagH = Math.round(Math.max(40, Math.min(112, pitch - 14)));
    const deerW = deerOf(pitch);
    const runFrom = TRACK.left + TRACK.tagW + 56;
    return {
      n, pitch, tagH, deerW, deerH: deerW * 92 / 124, runFrom,
      name: pitch >= 100 ? 46 : pitch >= 70 ? 40 : 34,
      stride: (TRACK.finish - runFrom) / DERBY.legs,
      top: TRACK.low - n * pitch, height: n * pitch,
    };
  };
  const postX = (g, s) => g.runFrom + s * g.stride;
  const deerX = (g, pos) => (pos <= 0 ? g.runFrom - 6 : postX(g, pos) - 14 - g.deerW);
  // A rider's tag: the hat, the name, and the reindeer they ride, under the name on a tag
  // 80 px high or more, else beside it.
  const tagOf = (l, o) => {
    const two = o.h >= 80;
    const words = two
      ? `<span class="dy-names"><span class="name dy-n" data-fit="34">${esc(l.name)}</span><span class="dy-on">on ${esc(l.deer)}</span></span>`
      : `<span class="name" data-fit="34">${esc(l.name)}</span><span class="dy-on">on ${esc(l.deer)}</span>`;
    return `<p-tag class="dy-tag${two ? ' dy-two' : ''}${o.h >= 104 ? ' dy-big' : ''}${o.cls ? ` ${o.cls}` : ''}" player="${esc(l.pid)}" seed="${laneSeed(l)}"${o.paper ? ` paper="${o.paper}"` : ''}`
      + ` style="${o.style || ''}width:${o.w || TRACK.tagW}px;height:${o.h}px;font-size:${two ? (o.h >= 120 ? 52 : o.h >= 104 ? 48 : o.h >= 84 ? 40 : 36) : o.name}px;--hat:${(Math.min(1.4, o.h / 76)).toFixed(3)}">${words}</p-tag>`;
  };
  const lane = (l, i, g) => {
    const postH = Math.round(g.tagH * 0.84);
    const postTop = (g.pitch - postH) / 2;
    const posts = Array.from({ length: DERBY.legs - 1 }, (_, s) => `<p-sheet class="dy-post" seed="${740 + i * 7 + s}" tilt="${s % 2 ? 0.8 : -0.6}" style="left:${px(postX(g, s + 1) - 7)};top:${px(postTop)};height:${postH}px"></p-sheet>`).join('');
    const hk = g.deerW / 124 * 0.5;
    return `<div class="dy-lane" style="top:${px(i * g.pitch)};height:${px(g.pitch)}">
      <p-cord class="dy-cord" seed="${8100 + i * 31}">${tagOf(l, { h: g.tagH, name: g.name, style: `left:${TRACK.left}px;top:${px((g.pitch - g.tagH) / 2)};` })}${posts}<i class="p-stop" style="left:${px(TRACK.finish)};top:${px(postTop)};height:${postH}px"></i></p-cord>
      <p-shape class="dy-deer" name="dy-deer" size="${g.deerW}" seed="${930 + (derbyHash(l.deer) % 50)}" tilt="0" style="left:${px(deerX(g, l.pos))};top:${px(g.pitch / 2 + 6 - g.deerH * 0.64)};--dy-d:${(i * 83) % 333}ms"><p-hat class="dy-rider" player="${esc(l.pid)}" seed="${960 + i * 13}" style="--hat:${hk.toFixed(3)};left:${px(g.deerW * 0.45 - 23 * hk)};top:${px(g.deerH * 0.47 - 57 * hk)}"></p-hat></p-shape>
    </div>`;
  };
  const track = (lanes, g, run) => `<div class="dy-track${run ? ' dy-run' : ''}" style="top:${px(g.top)};height:${px(g.height)}">
    ${lanes.map((l, i) => lane(l, i, g)).join('')}
    <p-sheet class="dy-goal" seed="707" tilt="0.25" style="left:${px(TRACK.finish - 13)};height:${px(g.height + 20)}"></p-sheet>
  </div>`;
  // The head of a heat scene: the category's cut-out, a line in cut letters and painted lines.
  const headOf = (cat, word, lines, seed, over) => `<div class="dy-head">
      ${cut(cat.shape, 170, seed, 'dy-head-icon')}
      <div class="dy-head-text">
        ${over ? `<div class="dy-line dy-over p-paint">${esc(over)}</div>` : ''}
        <p-word class="dy-word" seed="${seed + 1}">${esc(word)}</p-word>
        ${lines.map((t) => `<div class="dy-line p-paint">${esc(t)}</div>`).join('')}
      </div>
    </div>`;

  // The rules (Kit.rulesCard): three tags, the one stamp, the points, and a reindeer running.
  const rulesHtml = (bets) => Kit.rulesCard({
    cls: 'dy dy-rules',
    title: 'Reindeer Derby',
    corner: Kit.corner(heats.length, 0, heats.length === 1 ? 'One heat' : `${heats.length} heats`),
    lead: 'Rudolph is off sick. Santa needs a new lead reindeer.',
    rules: bets
      ? ['A few of you ride in each heat.', 'Riders answer three quick questions.', 'The rest bet carrots on the winner.']
      : ['You all ride a reindeer.', 'Answer three quick questions.', 'Most right wins. Faster breaks ties.'],
    stamp: 'TRY-OUTS',
    stampInk: true,
    points: bets ? [`Right answer +${DERBY.perRight}`, `Heat win +${DERBY.winBonus}`, `Each carrot won +${DERBY.carrot}`] : [`Right answer +${DERBY.perRight}`, `Heat win +${DERBY.winBonus}`],
    seed: 300,
  }).replace(/\s*<\/div>\s*$/, `\n    ${cut('dy-deer', 440, 911, 'kit-prop dy-prop')}\n  </div>`);

  const paddockHtml = (h, cat, lanes, bets) => {
    const g = geo(lanes.length);
    return `<div class="p-scene dy dy-paddock" style="--candle-x:30%;--candle-y:40%">
      ${title}${corner(h + 1, `Heat ${h + 1} of ${heats.length}`)}
      ${headOf(cat, cat.name, [bets ? 'Riders, the questions come to your phones. Everyone else, get your carrots ready.'
        : 'Riders, the questions come to your phones. Faster answers break ties.'], 600 + h * 10, 'The questions are about')}
      ${track(lanes, g, false)}
    </div>`;
  };

  // ----- The tote board: built once, then changed in place as the bets come in -----
  const TOTE = { top: 356, room: 400, carrots: 800, carrotsW: 440, carrot: 30, count: 1262, odds: 1352, dark: 1500 };
  const toteHtml = (h, cat, lanes) => {
    // Two or three riders get taller rows and bigger carrots, so the board fills its room.
    const n = lanes.length;
    const pitch = Math.min(n <= 3 ? 136 : 110, TOTE.room / n);
    const tagH = Math.round(Math.max(40, Math.min(112, pitch - 14)));
    const name = pitch >= 100 ? 46 : pitch >= 70 ? 40 : 34;
    const carrot = Math.round(Math.max(TOTE.carrot, Math.min(42, pitch * 0.32)));
    const rows = lanes.map((l, i) => `<div class="dy-row" style="top:${px(TOTE.top + i * pitch)};height:${px(pitch)}">
        ${tagOf(l, { h: tagH, name, w: 640, style: `left:${TRACK.left}px;top:${px((pitch - tagH) / 2)};` })}
        <div class="dy-carrots" data-carrot="${carrot}" style="left:${TOTE.carrots}px;width:${TOTE.carrotsW}px"></div>
        <span class="dy-count p-paint" style="left:${TOTE.count}px">0</span>
        <span class="dy-odds p-paint" style="left:${TOTE.odds}px">–</span>
        <p-sticker class="dy-dark" seed="${8601 + i}" tilt="-3" style="opacity:0.001;left:${TOTE.dark}px;top:${px(pitch / 2 - 30)}">Dark horse ×${derbyDarkPays(lanes.length)}</p-sticker>
      </div>`).join('');
    return `<div class="p-scene dy dy-bets" style="--candle-x:30%;--candle-y:40%">
      ${title}${corner(h + 1, `Heat ${h + 1} of ${heats.length}`)}
      <div class="dy-body">
        <p-sheet class="dy-strip" torn tilt="-0.3" seed="${511 + h}"><span class="dy-st">Carrots on each rider</span><p-stamp class="dy-closed" ink tilt="-5" seed="91" style="opacity:0.001">BETS CLOSED</p-stamp></p-sheet>
        <div class="dy-say p-paint">Up to ${DERBY.carrots} carrots each, on your phone. The odds move as you bet.</div>
      </div>
      ${rows}
      <div class="dy-pot p-paint" style="top:${px(TOTE.top + n * pitch + 10)}"></div>
      ${cut('dy-carrot', TOTE.carrot, 499, 'dy-spare')}
    </div>`;
  };
  const toteSkip = (root) => [...root.querySelectorAll('.dy-dark, .dy-closed, .dy-spare')];
  // Changes the board in place: a straw carrot for every carrot on a rider, the count, the
  // odds, the dark horse's sticker and the pot. New carrots are cut a few a frame and drop in.
  const toteBoard = (root, lanes, pot0) => {
    const size = Number((root.querySelector('.dy-carrots') || { dataset: {} }).dataset.carrot) || TOTE.carrot;
    const rows = [...root.querySelectorAll('.dy-row')].map((row) => ({
      box: row.querySelector('.dy-carrots'), count: row.querySelector('.dy-count'), odds: row.querySelector('.dy-odds'), dark: row.querySelector('.dy-dark'), list: [], shown: false,
    }));
    const potLine = root.querySelector('.dy-pot');
    const queue = [];
    let pumping = false;
    let made = 0;
    const pump = () => {
      if (!root.isConnected) { queue.length = 0; pumping = false; return; }
      const some = queue.splice(0, 3);
      for (const [box, c] of some) box.append(c);
      if (some.length) Parts.painted().then(() => { for (const [, c] of some) if (c.isConnected) Kit.bring(c, 0, 'drop', { steps: 3, height: 6, turn: 8 }); });
      if (queue.length) requestAnimationFrame(pump); else pumping = false;
    };
    const set = (lists) => {
      if (!root.isConnected) return;
      const totals = derbyTotals(lists, lanes.length);
      const pot = totals.reduce((a, b) => a + b, 0) + pot0;
      const dark = derbyDarkHorse(totals);
      rows.forEach((r, i) => {
        const want = totals[i];
        while (r.list.length > want) {
          const c = r.list.pop();
          const q = queue.findIndex(([, x]) => x === c);
          if (q >= 0) queue.splice(q, 1); else c.remove();
        }
        while (r.list.length < want) {
          const c = document.createElement('p-shape');
          c.className = 'dy-carrot';
          c.setAttribute('name', 'dy-carrot');
          c.setAttribute('size', String(size));
          c.style.top = `calc(50% - ${px(size * 110 / 70 / 2)})`;
          c.setAttribute('seed', String(1000 + made));
          c.setAttribute('tilt', String(((made * 37) % 25) - 12));
          c.style.opacity = '0.001';
          made++;
          r.list.push(c);
          queue.push([r.box, c]);
        }
        const step = Math.min(size + 4, (TOTE.carrotsW - size) / Math.max(1, want - 1));
        r.list.forEach((c, j) => { c.style.left = px(j * step); });
        r.count.textContent = String(want);
        r.odds.textContent = derbyOdds(pot, want);
        const on = i === dark;
        if (on && !r.shown) Kit.bring(r.dark, 0, 'stick');
        else if (!on && r.shown) r.dark.style.opacity = '0.001';
        r.shown = on;
      });
      potLine.textContent = `${plural(pot, 'carrot', 'carrots')} in the pot${pot0 ? `, ${pot0} rolled over` : ''}. The winner's backers share it.`;
      if (queue.length && !pumping) { pumping = true; requestAnimationFrame(pump); }
    };
    return { set };
  };

  // ----- A leg: the head while the riders answer, and the reveal cut ahead, out of sight -----
  const legHtml = (h, i, cat, lanes) => `<div class="p-scene dy dy-leg" style="--candle-x:30%;--candle-y:40%">
      ${title}${corner(h + 1, `Heat ${h + 1} of ${heats.length}`)}
      ${headOf(cat, `Leg ${i + 1} of ${DERBY.legs}`, [`Questions about ${cat.name}`, "The riders have the question on their phones. You'll see it after."], 630 + i * 10)}
      ${track(lanes, geo(lanes.length), true)}
      <div class="dy-later"></div>
    </div>`;
  // The question on its strip, the three answers on birch cards with a straw one cut for the
  // right answer, and a token for each rider. Each job cuts one piece.
  const legJobs = (root, s, lanes) => {
    const box = root.querySelector('.dy-later');
    const g = { cards: [], tokens: new Map() };
    root.dyLeg = g;
    const put = (html, into = box) => { into.insertAdjacentHTML('beforeend', html); return into.lastElementChild; };
    const jobs = [];
    jobs.push(() => {
      g.q = put(`<p-sheet class="dy-q" torn tilt="-0.3" seed="${321 + s.i}" style="opacity:0.001"><span class="dy-qt">${esc(Kit.keep(s.text))}</span></p-sheet>`);
      Kit.fitStrip(g.q, '.dy-qt');
      g.cardTop = g.q.offsetTop + g.q.offsetHeight + 24;
      g.cardW = (1920 - 2 * TRACK.edge - 2 * 28) / 3;
    });
    s.options.forEach((text, n) => jobs.push(() => {
      const opt = put(`<div class="dy-opt" style="left:${px(TRACK.edge + n * (g.cardW + 28))};top:${px(g.cardTop)};width:${px(g.cardW)}">
        <p-sheet class="dy-card" seed="${341 + n + s.i * 3}" tilt="${[-0.5, 0.4, -0.2][n]}" style="opacity:0.001"><span class="dy-ct" data-fit="34">${esc(text)}</span></p-sheet>
        <div class="dy-pickers"></div></div>`);
      Parts.fitNames(opt);
      g.cards.push(opt);
    }));
    jobs.push(() => {
      const opt = g.cards[s.right];
      const card = opt.querySelector('.dy-card');
      card.insertAdjacentHTML('afterend', `<p-sheet class="dy-card dy-hit" paper="straw" seed="${341 + s.right + s.i * 3}" tilt="${card.getAttribute('tilt')}" style="opacity:0.001"><span class="dy-ct" data-fit="34">${esc(s.options[s.right])}</span></p-sheet>`);
      g.hit = card.nextElementSibling;
      Parts.fitNames(opt);
    });
    g.hold = put('<div class="dy-hold"></div>');
    for (let j = 0; j < lanes.length; j += 2) {
      jobs.push(() => {
        for (const l of lanes.slice(j, j + 2)) g.tokens.set(l.pid, put(`<p-token class="dy-pk" player="${esc(l.pid)}" on seed="${9300 + (derbyHash(l.pid) % 500)}" style="opacity:0.001"></p-token>`, g.hold));
      });
    }
    return jobs;
  };
  // The reveal, laid out once the answers are in. now(): the question and the answers come,
  // with each rider's token on the answer they picked, and the track makes room. hit(): the
  // straw card lands on the right answer. run(): the reindeer of the right answers stride on.
  const legReveal = (root, s, lanes) => {
    const g = root.dyLeg;
    if (!g || !g.q || !root.isConnected) return null;
    const trackEl = root.querySelector('.dy-track');
    const deer = [...root.querySelectorAll('.dy-deer')];
    const times = [];
    lanes.forEach((l) => {
      const pk = l.picks[s.i];
      const tok = g.tokens.get(l.pid);
      if (!tok) return;
      if (pk.pick < 0 || !g.cards[pk.pick]) { tok.remove(); return; }
      const wrap = document.createElement('div');
      wrap.className = 'dy-picker';
      const t = document.createElement('span');
      t.className = 'dy-ptime';
      t.textContent = secs(pk.ms);
      wrap.append(tok, t);
      g.cards[pk.pick].querySelector('.dy-pickers').append(wrap);
      times.push(t);
    });
    const late = lanes.filter((l) => l.picks[s.i].pick < 0);
    let lateEl = null;
    let low = g.cards.length ? Math.max(...g.cards.map((c) => c.offsetTop + c.offsetHeight)) : g.cardTop;
    if (late.length) {
      lateEl = document.createElement('div');
      lateEl.className = 'dy-late p-paint';
      lateEl.style.top = px(low + 12);
      lateEl.textContent = `${api.andList(late.map((l) => `${l.name} on ${l.deer}`))} ran out of time.`;
      root.querySelector('.dy-later').append(lateEl);
      low = lateEl.offsetTop + lateEl.offsetHeight;
    }
    const g2 = geo(lanes.length);
    const shift = Math.max(0, Math.min(TRACK.lowest - (g2.top + g2.height), low + 22 - g2.top));
    return {
      now() {
        if (!root.isConnected) return;
        trackEl.classList.remove('dy-run');
        for (const el of root.querySelectorAll('.dy-head')) Motion.vanish(el);
        if (shift > 0) Motion.slide(trackEl, () => { trackEl.style.top = px(g2.top + shift); }, { steps: 6 });
        Kit.bring(g.q, 0);
        g.cards.forEach((c, n) => Kit.bring(c.querySelector('.dy-card'), 2 + n));
        g.cards.forEach((c, n) => [...c.querySelectorAll('.dy-pk')].forEach((tok, j) => Kit.bring(tok, 6 + n + j, 'stick')));
        times.forEach((t) => Motion.appear(t, 9));
        if (lateEl) Motion.appear(lateEl, 9);
      },
      hit() { if (root.isConnected && g.hit) Kit.bring(g.hit, 0, 'stick'); },
      run() {
        if (!root.isConnected) return;
        lanes.forEach((l, i) => {
          if (!l.picks[s.i].ok || !deer[i]) return;
          Motion.slide(deer[i], () => { deer[i].style.left = px(deerX(g2, l.pos)); }, { lift: 8 });
        });
      },
    };
  };

  // ----- The photo finish -----
  const finishHtml = (h, lanes, result, bettors, last) => {
    const wins = result.winners.map((w) => lanes[w]);
    const line = wins.length === 1
      ? `${wins[0].deer} wins! ${wins[0].name} got ${wins[0].right} right in ${secs(wins[0].ms)}.`
      : wins.length ? `Dead heat! ${api.andList(wins.map((l) => l.deer))} share the win.`
        : 'Nobody got a question right.';
    // Nothing waits in the foot now: the results take the room down to the bottom edge.
    const n = lanes.length;
    const pitch = Math.min(n <= 2 ? 170 : 150, 640 / n);
    const tagH = Math.round(Math.max(40, Math.min(n <= 2 ? 124 : 112, pitch - 20)));
    const name = pitch >= 100 ? 46 : pitch >= 70 ? 40 : 34;
    const ranked = derbyRank(lanes);
    const tags = ranked.map(({ i }) => tagOf(lanes[i], { h: tagH, name, w: 600, paper: result.winners.includes(i) ? 'straw' : '' })).join('');
    const extras = ranked.map(({ i, place }, r) => {
      const l = lanes[i];
      const win = result.winners.includes(i);
      const pts = l.right * DERBY.perRight + (win ? DERBY.winBonus : 0);
      const mk = Math.min(46, tagH * 0.5);
      return `<div class="dy-rx" style="top:${px(r * pitch)};height:${tagH}px">
        <span class="dy-place p-paint">${api.ordinal(place)}</span>
        <span class="dy-marks" aria-label="${l.right} of ${DERBY.legs} right">${l.picks.map((pk, j) => cut(pk.ok ? 'dy-dot' : 'dy-torn', mk, 1200 + r * 7 + j, 'dy-mark')).join('')}</span>
        <span class="dy-time p-paint">${secs(l.ms)}</span>
        ${pts ? `<p-sticker class="dy-pts" seed="${8640 + r}" tilt="${r % 2 ? 3 : -3}">+${pts}</p-sticker>` : ''}
      </div>`;
    }).join('');
    let pay = '';
    if (bettors || result.pot > 0) {
      const parts = [];
      const fate = last ? `The reindeer eat the ${plural(result.pot, 'carrot', 'carrots')}.`
        : `The ${result.pot} ${result.pot === 1 ? 'carrot rolls' : 'carrots roll'} into the next heat.`;
      if (result.payouts.length) {
        const slice = result.pot / result.backed.length;
        parts.push(`<div class="dy-paytop">Pot ${plural(result.pot, 'carrot', 'carrots')}. ${esc(result.backed.map((w) => `${lanes[w].deer} ${result.winners.length > 1 ? 'pays' : 'wins at'} ${derbyOdds(slice, result.totals[w])}`).join(', '))}.</div>`);
        if (result.backed.includes(result.dark)) parts.push(`<div class="dy-dh">${esc(lanes[result.dark].deer)} was the dark horse. Its backers win ${lanes.length === 2 ? 'half as much again' : 'double'}.</div><p-sticker class="dy-dhs" seed="8670" tilt="5">Dark horse ×${derbyDarkPays(lanes.length)}</p-sticker>`);
        const list = result.payouts.map((x) => ({ ...x, p: api.get(x.key) })).filter((x) => x.p);
        parts.push(`<div class="dy-backers${list.length > 8 ? ' dy-many' : ''}">${list.map((x, j) => `
          <div class="dy-backer"><p-hat player="${esc(x.p.pid)}" seed="${9600 + j}"></p-hat><span class="dy-bname" data-fit="34">${esc(x.p.name)}</span><b class="dy-bpts">+${x.carrots * DERBY.carrot}${x.capped ? ' (max)' : ''}</b></div>`).join('')}
        </div>`);
      } else if (!result.pot) {
        parts.push('<div class="dy-paytop">No carrots were bet on this heat.</div>');
      } else {
        parts.push(`<div class="dy-paytop">${result.reason === 'nowin' ? 'No winner, so nobody collects.'
          : `Nobody backed ${esc(api.andList(wins.map((l) => l.deer)))}.`}</div>`, `<div class="dy-paytop">${fate}</div>`);
      }
      pay = `<p-sheet class="dy-pay" seed="${551 + h}" tilt="0.3">${parts.join('')}</p-sheet>`;
    }
    return `<div class="p-scene dy dy-finish" style="--candle-x:30%;--candle-y:40%">
      ${title}${corner(h + 1, `Heat ${h + 1} of ${heats.length}`)}
      <div class="dy-body">
        <p-sheet class="dy-strip dy-result" torn tilt="-0.3" seed="${531 + h}"><span class="dy-st">${esc(line)}</span><p-stamp class="dy-photo" ink tilt="-4" seed="92" style="opacity:0.001">PHOTO FINISH</p-stamp></p-sheet>
      </div>
      <div class="dy-results" style="--dy-pitch:${px(pitch)};--dy-gap:${px(pitch - tagH)}">
        <p-cord class="dy-rcord" dir="column" seed="8160">${tags}</p-cord>
        ${extras}
      </div>
      ${pay}
    </div>`;
  };

  // ----- The winners' enclosure -----
  const finaleHtml = () => {
    const best = Math.max(0, ...won.values());
    const tipsters = [...won].filter(([, c]) => best > 0 && c === best).map(([pid]) => api.get(pid)).filter(Boolean);
    const award = (prop, what, people, detail, k) => `<div class="fn-award dy-award" data-i="${k}">
        ${prop}
        <p-sheet class="fn-what" paper="birch" seed="${7400 + k * 11}" tilt="-0.6"><span data-fit="34">${esc(what)}</span></p-sheet>
        <div class="fn-winners p-paint">${people.slice(0, 2).map((p) => `<p-hat player="${esc(p.pid)}"></p-hat>`).join('')}<span class="fn-names">${esc(people.length > 2 ? `${people.slice(0, 2).map((p) => p.name).join(', ')} and ${people.length - 2} more` : api.andList(people.map((p) => p.name)))}</span></div>
        <div class="fn-detail p-paint soft" data-fit="34">${esc(detail)}</div>
      </div>`;
    const awards = [];
    if (tipsters.length) awards.push(award(cut('dy-carrot', 60, 1301, 'fn-rosette dy-award-carrot'), 'Best tipster', tipsters, `${plural(best, 'carrot', 'carrots')} won${tipsters.length > 1 ? ' each' : ''}`, 0));
    if (fastest) awards.push(award('<p-shape class="fn-rosette" name="rosette" size="86" seed="7311"></p-shape>', 'Fastest reindeer', [fastest], `One right answer in ${secs(fastest.ms)}, on ${fastest.deer}`, 1));
    const rows = champions.map((c, n) => `<div class="dy-champ">
        <span class="dy-champh p-paint">Heat ${c.heat}</span>${cut(c.cat.shape, 70, 1320 + n, 'dy-champ-icon')}
        <p-cord class="dy-ccord" seed="${8170 + n}">${c.lanes.map((l) => tagOf(l, { h: 86, name: 40, w: 640, paper: 'straw' })).join('')}</p-cord>
      </div>`).join('');
    return `<div class="p-scene dy dy-finale" style="--candle-x:30%;--candle-y:40%">
      <p-word class="p-title" seed="41">Derby results</p-word>
      ${Kit.corner(heats.length, heats.length, heats.length === 1 ? 'One heat run' : `${heats.length} heats run`)}
      ${awards.length ? `<div class="dy-awards">${awards.join('')}</div>` : ''}
      ${rows ? `<div class="dy-champs"><div class="dy-vlabel p-paint">The winner of each heat</div>${rows}</div>` : '<div class="dy-none p-paint">No reindeer got a question right, so nobody won any carrots.</div>'}
      ${cut('dy-deer', 460, 917, 'dy-end-deer')}
    </div>`;
  };

  // ----- Rules -----
  api.show(rulesHtml(heats.length > 1));
  for (const p of api.players()) {
    const at = heats.findIndex((list) => list.includes(p.pid));
    api.view(p, api.wait('Reindeer Derby', heats.length === 1 ? 'Everyone rides this time. Look at the TV.'
      : at >= 0 ? `You ride in heat ${at + 1} of ${heats.length}. In the other heats you bet carrots.` : 'Look at the TV.'));
  }
  await api.hold(DERBY.rulesMs);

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
    const lanes = riders.map((p, i) => ({ pid: p.pid, name: p.name, color: p.color, deer: names[i], pos: 0, from: 0, right: 0, ms: 0, picks: [] }));
    const lanePids = new Set(lanes.map((l) => l.pid));
    const others = () => api.players().filter((p) => !lanePids.has(p.pid));
    const cat = cats[h % cats.length];
    const qs = api.shuffle(cat.qs).slice(0, DERBY.legs);
    const deerOf = lanes.map((l) => l.deer);
    const rider = (l) => api.get(l.pid);
    let bettors = lanes.length > 1 ? others() : [];

    // ----- Paddock -----
    api.show(paddockHtml(h, cat, lanes, bettors.length > 0));
    api.sound('start');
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
      const root = api.show(toteHtml(h, cat, lanes), { skip: toteSkip });
      const board = root ? toteBoard(root, lanes, jackpot) : null;
      if (board) board.set([]);
      const onLive = (p, v) => {
        const b = open ? derbyCleanBets(v, lanes.length, DERBY.carrots) : null;
        if (!b) return;
        live.set(p.pid, b);
        if (queued) return;
        queued = true;
        later(400, () => { queued = false; if (open && board) board.set([...live.values()]); });
      };
      for (const l of lanes) {
        const p = rider(l);
        if (p) api.view(p, api.wait(`You ride ${l.deer}`, 'The others are betting carrots on you. Your questions come next.'));
      }
      api.sound('pop');
      const view = {
        kind: 'carrots',
        prompt: `Bet up to ${DERBY.carrots} carrots on the winner`,
        heat: h + 1, heats: heats.length, cat: cat.name, shape: cat.shape, max: DERBY.carrots, jackpot,
        riders: lanes.map((l) => ({ pid: l.pid, name: l.name, color: l.color, deer: l.deer, initial: api.letters(l), answers: (rider(l) || {}).answers ?? null })),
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
      if (board) board.set(bets.map(([, b]) => b));
      const stamp = root && root.isConnected ? root.querySelector('.dy-closed') : null;
      if (stamp) { stamp.style.opacity = ''; Motion.stamp(stamp, 0); }
      api.sound('stamp');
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
      const s = { i, text, options, right };
      // After the first leg the track is simply there: only the head drops in.
      const root = api.show(legHtml(h, i, cat, lanes), {
        skip: (scene) => [scene.querySelector('.dy-later'), ...(i > 0 ? [scene.querySelector('.dy-track')] : [])],
      });
      const ahead = root ? Kit.ahead(root, legJobs(root, s, lanes)) : null;
      api.sound('go');
      for (const p of others()) api.view(p, api.wait(stakeTitle(p), `Leg ${i + 1} of ${DERBY.legs}. The riders are answering.`));
      derbyKey = { prompt: text, answer: right };
      const ask = api.players().filter((p) => lanePids.has(p.pid));
      const got = await api.ask(ask, (p) => ({
        kind: 'quiz', prompt: text, options, leg: i + 1, legs: DERBY.legs, cat: cat.name, shape: cat.shape,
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
          if (!fastest || ms < fastest.ms) fastest = { pid: l.pid, name: l.name, color: l.color, deer: l.deer, ms };
        }
      }
      // Anything not cut yet is cut now, while nothing moves, and the reveal is laid out.
      if (ahead) ahead.finish();
      const shown = root ? legReveal(root, s, lanes) : null;
      if (shown) shown.now();
      api.sound('slide');
      const anyRight = lanes.some((l) => l.picks[i].ok);
      later(1200, () => {
        api.sound(anyRight ? 'bell' : 'sad');
        if (shown) shown.hit();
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
      if (anyRight) later(2000, () => { api.sound('slide'); if (shown) shown.run(); });
      await api.sleep(DERBY.revealMs);
    }
    hush();

    // ----- Photo finish -----
    const result = derbySettle(lanes, bets, jackpot, last);
    for (const w of result.winners) give(lanes[w].pid, DERBY.winBonus);
    lanes.forEach((l, i) => rode.set(l.pid, (rode.get(l.pid) || 0) + l.right * DERBY.perRight + (result.winners.includes(i) ? DERBY.winBonus : 0)));
    for (const x of result.payouts) {
      give(x.key, x.carrots * DERBY.carrot);
      won.set(x.key, (won.get(x.key) || 0) + x.carrots);
    }
    jackpot = result.rolled;
    if (result.winners.length) champions.push({ heat: h + 1, cat, lanes: result.winners.map((w) => lanes[w]) });
    const froot = api.show(finishHtml(h, lanes, result, bettors.length > 0, last), {
      // The line takes one line if it can. What comes under it starts under it.
      after: (scene) => {
        const strip = scene.querySelector('.dy-result');
        Kit.fitStrip(strip, '.dy-st', { lines: 1, least: 44 });
        const top = Math.max(300, strip.parentElement.offsetTop + strip.offsetTop + strip.offsetHeight + 34);
        for (const el of scene.querySelectorAll('.dy-results, .dy-pay')) el.style.top = px(top);
        // a backer's name too long for its line even at 34 px (sixteen W's beside "+300 (max)") takes two
        Parts.twoLines(scene, '.dy-bname[data-fit]');
      },
      skip: (scene) => [scene.querySelector('.dy-photo')],
    });
    api.sound('drumroll');
    later(1100, () => {
      api.sound(result.winners.length ? 'win' : 'sad');
      const stamp = froot && froot.isConnected ? froot.querySelector('.dy-photo') : null;
      if (stamp) { stamp.style.opacity = ''; Motion.stamp(stamp, 0); }
    });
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
  // The derby's awards for the final board too, and the best rider: the most points
  // from riding.
  const most = Math.max(0, ...won.values());
  for (const [pid, c] of won) if (most > 0 && c === most) api.award?.('Best tipster', pid, `${plural(c, 'carrot', 'carrots')} won`);
  const top = Math.max(0, ...rode.values());
  for (const [pid, pts] of rode) if (top > 0 && pts === top) api.award?.('Best rider', pid, `${pts} points as a rider`);
  if (fastest) api.award?.('Fastest reindeer', fastest.pid, `${secs(fastest.ms)} on ${fastest.deer}`);
  api.show(finaleHtml());
  api.sound('win');
  for (const p of api.players()) {
    const pts = earned.get(p.pid) || 0;
    api.view(p, api.wait('Derby over', pts ? `You earned ${pts} points in the derby.` : 'No points this time. The reindeer thank you for the carrots.', pts ? 'win' : 'loss'));
  }
  await api.sleep(DERBY.finaleMs);
}
