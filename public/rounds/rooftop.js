// Rooftop Run: the whole room rides Santa's sleigh over the roofs.
// Each roof shows two things and a question (which is bigger, older, faster...).
// Riders who are right stay aboard and share the roof's pile of presents. A
// rider who is right alone takes a third of the pile, not all of it, whether the
// others got it wrong or left the sleigh on an earlier roof.
// Riders who are wrong fall into the snowbank and lose their sack. A rider can
// jump off before the reveal and keep the sack. Fallen elves keep guessing from
// the snowbank for one present a roof. Three rides of up to five roofs; ride 3
// is Christmas Eve and pays double. Banked presents turn into points at once.
'use strict';
(() => {
  const RIDES = 3;
  const ROOFS = 5;
  const LONE_PART = 3; // a rider who is right alone takes a third of the roof's pile
  const ASK_S = 10; // seconds to answer a roof
  const ROLL_MS = 2400; // the two numbers roll up for this long
  const REVEAL_MS = 7000; // the whole reveal, fact included

  // ---------- The pairs ----------
  // q: the question. hi: true when the bigger number wins (bigger, faster, more),
  // false when the smaller one does (older, came first, smaller, colder).
  // A side: icon, label (five words at most), n (the number), and how to show it:
  // dp (decimals), unit, pre ('about '), div (1e6 shows millions), year (no
  // thousands separator), hm (n is minutes, shown as "2 h 14 min").
  // d: 1 easy, 2 medium, 3 hard or surprising (the later roofs get the harder ones).
  // tags: pairs sharing a tag never come up in the same game.
  // from: where the numbers start rolling (years start just below the older one).
  const PAIRS = [
    // source: https://en.wikipedia.org/wiki/The_Twelve_Days_of_Christmas_(song) (364 items by the twelfth day)
    { id: 'twelve', d: 2, q: 'Which is more?', hi: true, from: 300,
      a: { icon: '🎁', label: 'Twelve Days of Christmas gifts', n: 364, unit: ' gifts' },
      b: { icon: '📅', label: 'Days in 2026', n: 365, unit: ' days' },
      fact: 'Every gift in the song, repeats and all, adds up to 364, one short of a year.' },
    // source: https://en.wikipedia.org/wiki/Silent_Night (first performed 24 December 1818, Oberndorf)
    // source: https://en.wikipedia.org/wiki/Jingle_Bells (published 16 September 1857)
    { id: 'silent', d: 1, q: 'Which is older?', hi: false,
      a: { icon: '🕯️', label: 'Silent Night (first sung)', n: 1818, year: true },
      b: { icon: '🔔', label: 'Jingle Bells (first published)', n: 1857, year: true },
      fact: 'Silent Night was first sung on Christmas Eve 1818 in Oberndorf, Austria. Jingle Bells was published in 1857.' },
    // source: https://www.britannica.com/topic/A-Visit-from-St-Nicholas (Troy Sentinel, 23 December 1823)
    // source: https://www.history.com/this-day-in-history/december-19/a-christmas-carol-is-published (19 December 1843)
    { id: 'visit', d: 2, q: 'Which came first?', hi: false,
      a: { icon: '📜', label: "'Twas the Night Before Christmas", n: 1823, year: true },
      b: { icon: '👻', label: "Dickens' A Christmas Carol", n: 1843, year: true },
      fact: 'The poem, A Visit from St. Nicholas, first appeared in a New York newspaper in 1823, 20 years before Scrooge.' },
    // source: https://www.vam.ac.uk/articles/the-first-christmas-card (Henry Cole, 1843)
    // source: https://en.wikipedia.org/wiki/Penny_Black (issued 1 May 1840)
    { id: 'card', d: 3, q: 'Which came first?', hi: false,
      a: { icon: '💌', label: 'The first Christmas card', n: 1843, year: true },
      b: { icon: '✉️', label: 'The first postage stamp', n: 1840, year: true },
      fact: "The Penny Black stamp came out in May 1840. Henry Cole's first Christmas cards followed in 1843." },
    // source: https://www.guinnessworldrecords.com/world-records/720033-first-electric-christmas-tree-lights (22 December 1882)
    // source: https://group.mercedes-benz.com/company/tradition/company-history/1885-1886.html (patent filed 29 January 1886)
    { id: 'lights', d: 3, q: 'Which came first?', hi: false,
      a: { icon: '💡', label: 'Electric Christmas tree lights', n: 1882, year: true },
      b: { icon: '🚗', label: "Benz's motor car patent", n: 1886, year: true },
      fact: 'Edward H. Johnson, a colleague of Edison, lit his tree with 80 electric bulbs in 1882. Benz filed his patent in 1886.' },
    // source: https://www.npr.org/2014/12/19/371647099/norads-santa-tracker-began-with-a-typo-and-a-good-sport (1955)
    // source: https://www.nasa.gov/history/sputnik/index.html (4 October 1957)
    { id: 'norad', d: 2, q: 'Which started first?', hi: false,
      a: { icon: '🎅', label: 'Air defence tracking Santa', n: 1955, year: true },
      b: { icon: '🛰️', label: 'Sputnik, the first satellite', n: 1957, year: true },
      fact: 'In 1955 children trying to phone Santa reached a US air defence hotline instead. The colonel on duty played along.' },
    // source: https://airandspace.si.edu/stories/editorial/tom-staffords-jingle-bells-and-wally-schirras-harmonica (16 December 1965)
    // source: https://www.nasa.gov/mission_pages/apollo/apollo11.html (20 July 1969)
    { id: 'space', d: 2, q: 'Which happened first?', hi: false, tags: ['moon'],
      a: { icon: '🎶', label: 'Jingle Bells played in space', n: 1965, year: true },
      b: { icon: '🌕', label: 'The first Moon landing', n: 1969, year: true },
      fact: 'In December 1965 the Gemini 6 crew played Jingle Bells on a tiny harmonica and a handful of sleigh bells.' },
    // source: https://www.nasa.gov/mission_pages/apollo/apollo11.html (20 July 1969, 20:17 UTC)
    // source: https://en.wikipedia.org/wiki/Unix_time (seconds since 1 January 1970 00:00 UTC)
    // 1969-07-20T20:17:40Z is Unix time -14,182,940.
    { id: 'unix', d: 2, q: 'Which came first?', hi: false, tags: ['moon'],
      a: { icon: '🌕', label: 'The first Moon landing', n: 1969, year: true },
      b: { icon: '⏱️', label: 'Unix time zero', n: 1970, year: true },
      fact: "Unix time starts on 1 January 1970. The Moon landing's timestamp is about −14.2 million." },
    // source: https://yle.fi/a/3-9045772 (first GSM call, 1 July 1991)
    // source: https://www.history.com/this-day-in-history/december-3/first-sms-text-message-sent (3 December 1992)
    { id: 'gsm', d: 2, q: 'Which came first?', hi: false,
      a: { icon: '📞', label: 'First GSM call (Finland)', n: 1991, year: true },
      b: { icon: '💬', label: 'The first text message', n: 1992, year: true },
      fact: 'The first GSM call was made in Finland in July 1991. The first text message, in December 1992, said Merry Christmas.' },
    // source: https://en.wikipedia.org/wiki/Jarkko_Oikarinen (IRC, University of Oulu, August 1988)
    // source: https://www.w3.org/History/1989/proposal.html (March 1989)
    { id: 'irc', d: 3, q: 'Which is older?', hi: false,
      a: { icon: '💻', label: 'IRC, written in Oulu', n: 1988, year: true },
      b: { icon: '🌐', label: 'The proposal for the web', n: 1989, year: true },
      fact: 'Jarkko Oikarinen wrote IRC at the University of Oulu in August 1988. The web was proposed at CERN in March 1989.' },
    // source: https://en.wikipedia.org/wiki/All_I_Want_for_Christmas_Is_You (released October 1994)
    // source: https://developers.redhat.com/blog/2019/07/23/the-browser-wars-and-the-birth-of-javascript (1995)
    { id: 'mariah', d: 3, q: 'Which is older?', hi: false,
      a: { icon: '🎤', label: 'All I Want for Christmas', n: 1994, year: true },
      b: { icon: '⌨️', label: 'JavaScript', n: 1995, year: true },
      fact: "Mariah Carey's All I Want for Christmas Is You came out in October 1994. JavaScript first shipped in 1995." },
    // source: https://en.wikipedia.org/wiki/Love_Actually (2003)
    // source: https://github.blog/open-source/git/git-turns-20-a-qa-with-linus-torvalds/ (first commit 7 April 2005)
    { id: 'git', d: 2, q: 'Which is older?', hi: false, tags: ['love'],
      a: { icon: '💘', label: 'Love Actually (the film)', n: 2003, year: true },
      b: { icon: '🌿', label: "Git's first commit", n: 2005, year: true },
      fact: "Love Actually came out in 2003. Git's very first commit is dated 7 April 2005." },
    // source: https://en.wikipedia.org/wiki/Rovaniemi (8,016.75 km²)
    // source: https://luxembourg.public.lu/en/society-and-culture/territoire-et-climat/territoire.html (2,586 km²)
    { id: 'luxembourg', d: 2, q: 'Which is smaller?', hi: false, tags: ['rovaniemi'],
      a: { icon: '🦌', label: 'Rovaniemi (the municipality)', n: 8017, unit: ' km²' },
      b: { icon: '🏰', label: 'Luxembourg (the whole country)', n: 2586, unit: ' km²' },
      fact: 'Rovaniemi covers about 8\u202f017 km², more than three times the area of Luxembourg.' },
    // source: https://en.wikipedia.org/wiki/Rovaniemi (66°30′N)
    // source: https://en.wikipedia.org/wiki/Nuuk (64°10′53″N)
    { id: 'nuuk', d: 3, q: 'Which is further north?', hi: true, from: 60, tags: ['rovaniemi'],
      a: { icon: '🎅', label: 'Rovaniemi', n: 66.5, dp: 1, unit: '°N' },
      b: { icon: '🧊', label: 'Nuuk, capital of Greenland', n: 64.2, dp: 1, unit: '°N' },
      fact: 'Rovaniemi, right by the Arctic Circle, is about 250 km further north than Nuuk.' },
    // source: https://en.wikipedia.org/wiki/Kemijoki (550 km)
    // source: https://www.britannica.com/place/River-Thames (346 km)
    { id: 'kemijoki', d: 2, q: 'Which is longer?', hi: true,
      a: { icon: '🏞️', label: 'Kemijoki, through Rovaniemi', n: 550, unit: ' km' },
      b: { icon: '🌉', label: 'River Thames, through London', n: 346, unit: ' km' },
      fact: "The Kemijoki, Finland's longest river, runs 550 km to the sea at Kemi. The Thames manages 346 km." },
    // source: https://animaldiversity.org/accounts/Rangifer_tarandus/ (speeds of 80 km/h)
    // source: https://www.britannica.com/story/how-fast-is-the-worlds-fastest-human (44.72 km/h, Berlin 2009)
    { id: 'bolt', d: 1, q: 'Which is faster?', hi: true,
      a: { icon: '🦌', label: 'A reindeer at full speed', n: 80, unit: ' km/h', pre: 'up to ' },
      b: { icon: '🏃', label: 'Usain Bolt at full speed', n: 44.7, dp: 1, unit: ' km/h' },
      fact: "Reindeer can reach 80 km/h. The fastest stretch of Bolt's 2009 world record averaged 44.7 km/h." },
    // source: https://en.wikipedia.org/wiki/Speed_skiing_world_records (Simon Billy, 255.500 km/h, 2023)
    // source: https://en.wikipedia.org/wiki/VR_Class_Sm3 (220 km/h)
    { id: 'ski', d: 3, q: 'Which is faster?', hi: true,
      a: { icon: '⛷️', label: 'The skiing speed record', n: 255.5, dp: 1, unit: ' km/h' },
      b: { icon: '🚄', label: 'A Pendolino at top speed', n: 220, unit: ' km/h' },
      fact: "Simon Billy skied at 255.5 km/h in France in 2023. Finland's Pendolino trains top out at 220 km/h." },
    // source: https://www.guinnessworldrecords.com/world-records/tallest-snowman/ (37.21 m, Bethel, Maine, 2008)
    // source: https://en.wikipedia.org/wiki/Helsinki_Olympic_Stadium (tower 72.71 m)
    { id: 'snow', d: 2, q: 'Which is taller?', hi: true,
      a: { icon: '⛄', label: 'The tallest snowwoman ever', n: 37.21, dp: 2, unit: ' m' },
      b: { icon: '🏟️', label: 'Helsinki Olympic Stadium tower', n: 72.71, dp: 2, unit: ' m' },
      fact: 'Olympia the snowwoman, built in Maine in 2008, stood 37.21 m tall, about half as high as the stadium tower.' },
    // source: https://www.guinnessworldrecords.com/world-records/largest-gingerbread-man (651 kg, Oslo, 2009)
    // source: https://www.guinnessworldrecords.com/world-records/68427-largest-christmas-pudding (3.28 tonnes, Aughton, 1992)
    { id: 'pudding', d: 2, q: 'Which is heavier?', hi: true,
      a: { icon: '🍪', label: 'Biggest gingerbread man ever', n: 651, unit: ' kg' },
      b: { icon: '🍮', label: 'Biggest Christmas pudding ever', n: 3280, unit: ' kg' },
      fact: 'The record pudding, made in Aughton, England, in 1992, weighed 3.28 tonnes. The gingerbread man weighed 651 kg.' },
    // source: https://www.guinnessworldrecords.com/world-records/best-selling-single (50 million; Candle in the Wind 1997: 33 million)
    { id: 'crosby', d: 3, q: 'Which sold more?', hi: true,
      a: { icon: '🎙️', label: 'White Christmas (Bing Crosby)', n: 50e6, div: 1e6, unit: ' million', pre: 'about ' },
      b: { icon: '🌹', label: 'Candle in the Wind 1997', n: 33e6, div: 1e6, unit: ' million', pre: 'about ' },
      fact: 'Guinness lists White Christmas as the best-selling single of all time, at an estimated 50 million copies.' },
    // source: https://en.ilmatieteenlaitos.fi/weather-records (-51.5 °C, Kittilä Pokka, 28 January 1999)
    // source: https://www.britannica.com/science/mercury-chemical-element (melting point -38.83 °C)
    { id: 'mercury', d: 3, q: 'Which is colder?', hi: false,
      a: { icon: '🥶', label: "Finland's record low", n: -51.5, dp: 1, unit: ' °C' },
      b: { icon: '🌡️', label: 'Freezing point of mercury', n: -38.8, dp: 1, unit: ' °C' },
      fact: 'Kittilä hit −51.5 °C in January 1999, cold enough to freeze a mercury thermometer.' },
    // source: https://stat.fi/fi/tietoa-meista/ajankohtaista/joulu-tilastojen-valossa (Alko 2024: 520,000 l strong, 274,000 l mild)
    { id: 'glogi', d: 2, q: 'Which sold more at Alko in 2024?', hi: true,
      a: { icon: '🔥', label: 'Strong glögi', n: 520000, unit: ' litres' },
      b: { icon: '🍷', label: 'Mild glögi', n: 274000, unit: ' litres' },
      fact: 'Alko sold 520\u202f000 litres of strong glögi in 2024, nearly twice as much as the mild kind.' },
    // source: https://stat.fi/fi/tietoa-meista/ajankohtaista/joulu-tilastojen-valossa (Posti: 7 million parcels before Christmas 2024; about 10 million cards)
    { id: 'post', d: 3, q: 'Which is more?', hi: true,
      a: { icon: '📦', label: 'Parcels Posti delivers before Christmas', n: 7e6, div: 1e6, unit: ' million' },
      b: { icon: '💌', label: 'Christmas cards Finns send', n: 10e6, div: 1e6, unit: ' million', pre: 'about ' },
      fact: 'Finns still send about 10 million Christmas cards. Posti delivered 7 million parcels in the weeks before Christmas.' },
    // source: https://en.wikipedia.org/wiki/List_of_lakes_of_Finland (187,888 lakes over 500 m², SYKE)
    // source: https://stat.fi/fi/tietoa-meista/ajankohtaista/joulu-tilastojen-valossa (about 1.4 million real trees a year)
    { id: 'lakes', d: 2, q: 'Which is more?', hi: true,
      a: { icon: '💧', label: 'Finnish lakes over 500 m²', n: 187888 },
      b: { icon: '🎄', label: 'Real Christmas trees, each year', n: 1.4e6, div: 1e6, dp: 1, unit: ' million', pre: 'about ' },
      fact: 'Finland has 187\u202f888 lakes bigger than 500 m². Finns set up about 1.4 million real Christmas trees every year.' },
    // source: https://www.luke.fi/en/statistics/number-of-livestock/number-of-pigs-1-april-2025-and-number-of-sheep-and-goats-1-may-2025-provisional (971,589 pigs)
    // source: https://paliskunnat.fi/py/wp-content/uploads/2026/07/Porotalouden-tilastokatsaus-2024-2025.pdf (179,509 live reindeer, end of 2024-2025)
    { id: 'pigs', d: 2, q: 'Which are there more of in Finland?', hi: true,
      a: { icon: '🐷', label: 'Pigs (April 2025)', n: 971589 },
      b: { icon: '🦌', label: 'Reindeer (spring 2025)', n: 179509 },
      fact: 'Finland had 971\u202f589 pigs in April 2025, more than five times its 179\u202f509 reindeer.' },
    // source: https://stat.fi/fi/tietoa-meista/ajankohtaista/joulu-tilastojen-valossa (Tapani: 132,649)
    // source: https://citypopulation.de/en/finland/admin/lappi/698__rovaniemi/ (Statistics Finland, end of 2024: 65,722)
    { id: 'tapani', d: 3, q: 'Which is more?', hi: true, tags: ['rovaniemi'],
      a: { icon: '🙋', label: 'People named Tapani', n: 132649 },
      b: { icon: '🏘️', label: 'People in Rovaniemi (2024)', n: 65722 },
      fact: 'There are 132\u202f649 Finns called Tapani, about twice the population of Rovaniemi. Their name day is 26 December.' },
    // source: https://stat.fi/fi/tietoa-meista/ajankohtaista/joulu-tilastojen-valossa (Luke: nearly 2.5 million hyacinths, 1.2 million poinsettias)
    { id: 'flowers', d: 2, q: 'Which did Finland grow more of?', hi: true,
      a: { icon: '🌸', label: 'Christmas hyacinths', n: 2.5e6, div: 1e6, dp: 1, unit: ' million', pre: 'nearly ' },
      b: { icon: '🌺', label: 'Poinsettias', n: 1.2e6, div: 1e6, dp: 1, unit: ' million' },
      fact: 'Finnish growers raised nearly 2.5 million hyacinths for Christmas, about twice as many as poinsettias.' },
    // source: https://www.rfc-editor.org/rfc/rfc791 (32-bit addresses: 2^32 = 4,294,967,296)
    // source: https://news.un.org/en/story/2024/07/1151971 (nearly 8.2 billion people in mid-2024)
    { id: 'ipv4', d: 2, q: 'Which is more?', hi: true,
      a: { icon: '🌐', label: 'IPv4 addresses', n: 4294967296, div: 1e9, dp: 1, unit: ' billion' },
      b: { icon: '🌍', label: 'People on Earth', n: 8.2e9, div: 1e9, dp: 1, unit: ' billion', pre: 'about ' },
      fact: "IPv4 has 2³² addresses, about 4.3 billion. That's not even one each." },
    // source: https://www.boxofficemojo.com/title/tt0099785/ (Home Alone, $476.7 million worldwide)
    // source: https://www.boxofficemojo.com/title/tt0095016/ (Die Hard, $143.7 million worldwide)
    { id: 'homealone', d: 1, q: 'Which took more at the box office?', hi: true,
      a: { icon: '🏠', label: 'Home Alone (1990)', n: 476.7e6, div: 1e6, dp: 1, unit: ' million', pre: '$' },
      b: { icon: '💥', label: 'Die Hard (1988)', n: 143.7e6, div: 1e6, dp: 1, unit: ' million', pre: '$' },
      fact: 'Home Alone took $476.7 million worldwide, over three times as much as Die Hard. Both are Christmas films.' },
    // source: https://en.wikipedia.org/wiki/Love_Actually (Box Office Mojo and AllMovie: 2 h 15 min)
    // source: https://en.wikipedia.org/wiki/Elf_(film) (AllMovie and Box Office Mojo: 1 h 37 min)
    { id: 'elf', d: 1, q: 'Which is longer?', hi: true, tags: ['love', 'elf'],
      a: { icon: '💘', label: 'Love Actually (the film)', n: 135, hm: true },
      b: { icon: '🧝', label: 'Elf (the film)', n: 97, hm: true },
      fact: 'Love Actually runs 2 h 15 min. Elf wraps up almost 40 minutes sooner.' },
    // source: https://www.timeanddate.com/sun/finland/rovaniemi?month=12&year=2026 (21 Dec 2026: day length 2:14:36)
    // source: https://en.wikipedia.org/wiki/Elf_(film) (1 h 37 min)
    { id: 'daylight', d: 3, q: 'Which is shorter?', hi: false, tags: ['elf', 'rovaniemi'],
      a: { icon: '☀️', label: 'Daylight in Rovaniemi, 21 December', n: 134, hm: true },
      b: { icon: '🧝', label: 'Elf (the film)', n: 97, hm: true },
      fact: 'On 21 December the sun is up in Rovaniemi for 2 h 14 min: time enough for Elf and a coffee.' },
  ];
  for (const x of PAIRS) x.win = (x.a.n > x.b.n) === x.hi ? 0 : 1;

  // ---------- Numbers ----------
  const group = (digits) => digits.replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f');
  function num(x, dp, year) {
    const [whole, part] = Math.abs(x).toFixed(dp).split('.');
    const sign = x < 0 && Number(Math.abs(x).toFixed(dp)) !== 0 ? '−' : '';
    return `${sign}${year ? whole : group(whole)}${part ? `.${part}` : ''}`;
  }
  // How a side shows a number, while rolling (v) and at the end (v = side.n).
  function shown(side, v) {
    if (side.hm) {
      const m = Math.max(0, Math.round(v));
      return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`;
    }
    return `${side.pre || ''}${num(v / (side.div || 1), side.dp || 0, side.year)}${side.unit || ''}`;
  }
  // Years roll up from just below the older one, everything else from zero.
  const rollFrom = (pair) => (pair.from !== undefined ? pair.from
    : pair.a.year ? Math.floor(Math.min(pair.a.n, pair.b.n) / 10) * 10 - 10 : 0);

  const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

  // Points for all the presents a player banked in the round: 40 × √presents, rounded
  // to 10 (1 → 40, 9 → 120, 25 → 200, 100 → 400). A rider who delivers Christmas
  // alone can bank 150+ presents in a big room; at 10 points a present that one ride
  // would decide the whole party. Monte Carlo on this file (3000 games a room size,
  // players who are right 55–80 % of the time and jump like the test players): the
  // round's best gains about 330 with 8 players, 420 with 12 and 480 with 16, nine
  // times in ten under 600, and the middle player about 150. A rider who is right
  // alone takes a third of the pile on every roof. While the last rider aboard still
  // took whole piles, the best gained about 60 more (400, 470 and 530) and the middle
  // player the same. Points are paid as presents are banked, so each payment is
  // points(total after) − points(total before).
  const points = (presents) => 10 * Math.round(4 * Math.sqrt(Math.max(0, presents)));

  // ---------- Pictures ----------
  const SLEIGH = `
    <svg class="rt-sleigh-art" viewBox="0 0 600 150" aria-hidden="true">
      <path class="rt-runner" d="M12 134H500Q560 134 574 100"/>
      <path class="rt-strut" d="M112 112V134M456 112V134"/>
      <path class="rt-body" d="M24 14H96V50H452Q512 50 532 84L548 112H70Q24 112 24 76Z"/>
      <path class="rt-trim" d="M104 64H500"/>
    </svg>`;

  // ---------- The phone view: two things to pick from, and for riders a way off ----------
  // A phone sends { pick: 0|1 }, or { jump: true } (riders with presents in the sack only).
  KINDS.pair = {
    clean(value, view) {
      if (!value || typeof value !== 'object') return undefined;
      if (value.jump === true) return view.role === 'rider' && view.sack > 0 ? { jump: true } : undefined;
      return value.pick === 0 || value.pick === 1 ? { pick: value.pick } : undefined;
    },
    // Test players pick at random, and sometimes jump: more often once the sack
    // holds at least as much as the next roof could add.
    bot(view) {
      const sack = Number(view.sack) || 0;
      const more = Number(view.more) || 0;
      if (view.role === 'rider' && sack > 0 && Math.random() < (sack >= more ? 0.35 : 0.08)) return { jump: true };
      return { pick: Math.random() < 0.5 ? 0 : 1 };
    },
  };

  ROUNDS.rooftop = {
    id: 'rooftop',
    name: 'Rooftop Run',
    blurb: "One wrong guess and you're off Santa's sleigh, sack and all.",
    intro: [
      'Santa is load testing the sleigh before Christmas Eve, and the whole team is the load.',
      "Answer each roof's question right and you ride on and share the presents. Get one wrong and you fall off and lose your sack, so jump off while you're ahead.",
    ],
    mins: 4.5,
    on: true,
    kind: 'round',
    pairs: PAIRS,
    async run(api) {
      const { esc } = api;
      const timers = new Set();
      let stopRoll = () => {};
      try {
        await play(api, esc, timers, (fn) => { stopRoll = fn; });
      } finally {
        stopRoll();
        for (const t of timers) clearTimeout(t);
        timers.clear();
      }
    },
  };

  async function play(api, esc, timers, onRoll) {
    const later = (ms, fn) => {
      const t = setTimeout(() => { timers.delete(t); fn(); }, ms);
      timers.add(t);
    };
    const flush = () => { for (const t of timers) clearTimeout(t); timers.clear(); };

    // pid -> { pid, where: 'sleigh'|'bank'|'gone', how, sack, banked, best, roofs, snow, ride, news }
    //   how: why a player is in the snowbank (fell, jumped, dozed, late); banked: presents
    //   banked in the round; best: the biggest sack banked in one go; roofs: roofs
    //   survived on the sleigh; snow: right guesses from the snowbank; ride: banked this ride.
    const S = new Map();
    const st = (p) => {
      let s = S.get(p.pid);
      if (!s) {
        s = { pid: p.pid, where: 'bank', how: 'late', sack: 0, banked: 0, best: 0, roofs: 0, snow: 0, ride: 0,
          news: "You'll join the next ride. Until then, guess from the snowbank." };
        S.set(p.pid, s);
      }
      return s;
    };
    // Presents to points, at once.
    const bank = (pid, n, sack) => {
      if (!(n > 0)) return;
      const s = S.get(pid);
      const before = points(s.banked);
      s.banked += n;
      s.ride += n;
      if (sack) s.best = Math.max(s.best, n);
      const gain = points(s.banked) - before;
      if (gain > 0) api.score(pid, gain);
    };
    const names = (list) => (list.length <= 3 ? esc(api.andList(list.map((p) => p.name))) : `${list.length} riders`);

    // ---------- Rules ----------
    api.show(`
      <div class="center-col rt-rules">
        <div class="card rules llm-rules">
          <div>Guess right to stay aboard and share the presents.</div>
          <div>A wrong guess loses your sack, unless you <b>jump off</b> first.</div>
          <div class="llm-chips"><span class="llm-chip">Only one right <b>takes a third</b></span><span class="llm-chip">Last ride <b>pays double</b></span></div>
        </div>
      </div>`);
    api.sound('slideLong');
    await api.sleep(12000);

    // A new pair for each roof: easy ones first, harder ones as the pile grows.
    const deck = api.shuffle(PAIRS);
    const used = new Set();
    const tags = new Set();
    const pickPair = (k) => {
      const want = [[1, 2], [1, 2], [2], [2, 3], [3]][k - 1] || [1, 2, 3];
      const free = deck.filter((x) => !used.has(x) && !(x.tags || []).some((t) => tags.has(t)));
      const pair = free.find((x) => want.includes(x.d)) || free[0] || deck.find((x) => !used.has(x)) || deck[0];
      used.add(pair);
      for (const t of pair.tags || []) tags.add(t);
      return pair;
    };

    for (let ride = 1; ride <= RIDES; ride++) {
      const eve = ride === RIDES;
      const mult = eve ? 2 : 1;
      const label = eve ? 'Christmas Eve' : `Ride ${ride} of ${RIDES}`;

      // ---------- Boarding: everyone, with an empty sack ----------
      const crew = api.players();
      const here = new Set(crew.map((p) => p.pid));
      for (const s of S.values()) if (!here.has(s.pid)) { s.where = 'gone'; s.sack = 0; }
      for (const p of crew) Object.assign(st(p), { where: 'sleigh', how: null, sack: 0, ride: 0, news: '' });
      api.show(`
        <div class="rt rt-board ${eve ? 'rt-eve' : ''}">
          <div class="rt-mid">
            <div class="tv-title display">${label}</div>
            <div class="tv-sub">${eve ? 'The last ride. Every present counts double.' : `All aboard, with up to ${ROOFS} roofs to go.`}</div>
          </div>
          ${ground(api, crew.map((p, i) => ({ p, cls: 'rt-go-board', d: 0.15 + i * 0.08 })), '🎁 empty sacks', [])}
        </div>`);
      api.sound('go');
      for (const p of crew) api.view(p, api.wait(label, eve ? 'All aboard. Presents count double tonight.' : 'All aboard. Your sack is empty.'));
      await api.sleep(3000);

      let delivered = [];
      for (let k = 1; k <= ROOFS; k++) {
        const list = api.players();
        const now = new Set(list.map((p) => p.pid));
        // A rider whose phone is gone for good slides off with the sack safe.
        for (const s of S.values()) {
          if (now.has(s.pid) || s.where === 'gone') continue;
          if (s.where === 'sleigh') bank(s.pid, s.sack, true);
          s.where = 'gone';
          s.sack = 0;
        }
        // Newcomers, and anyone back after a long drop, wait in the snowbank until the next ride.
        for (const p of list) {
          const s = st(p);
          if (s.where === 'gone') Object.assign(s, { where: 'bank', how: 'late', sack: 0, news: 'Welcome back. Guess from the snowbank until the next ride.' });
        }
        const riders = list.filter((p) => st(p).where === 'sleigh');
        if (!riders.length) break;
        const pile = k * list.length * mult;
        // The least a right guess can bring: everyone is right, or (with one or two aboard) only you are.
        const more = Math.ceil(pile / Math.max(riders.length, LONE_PART));
        const sack = st(riders[0]).sack;
        const pair = pickPair(k);
        const bankers = list.filter((p) => st(p).where !== 'sleigh');
        const head = { ride, k, eve, label, pile, riders: riders.length };

        // ---------- The question ----------
        api.show(roofScene(api, esc, pair, head, 'rt-ask', `
            <div class="rt-line">${sack > 0
              ? `Pick one, or <b>jump off</b> with ${plural(sack, 'present')}.`
              : 'Pick one. Nobody can jump with an empty sack.'}</div>
            <div class="rt-line">In the snowbank, a right guess is worth ${plural(mult, 'present')}.</div>`,
          ground(api, riders.map((p) => ({ p })), sack > 0 ? `🎁 ${sack} each` : '🎁 empty sacks',
            bankers.map((p) => ({ p, cls: bankClass(st(p)), badge: badgeOf(st(p)) })))));
        api.sound('pop');
        const got = await api.ask(list, (p) => {
          const s = st(p);
          const rider = s.where === 'sleigh';
          return {
            kind: 'pair',
            prompt: pair.q,
            items: [pair.a, pair.b].map((x) => ({ icon: x.icon, label: x.label })),
            role: rider ? 'rider' : 'bank',
            sack: rider ? s.sack : 0,
            riders: riders.length,
            more: rider ? more : 0,
            per: mult,
            news: s.news || '',
            ride,
            roof: k,
            eve,
          };
        }, { seconds: ASK_S });

        // ---------- Who stays, who falls ----------
        const last = k === ROOFS;
        const out = { right: [], wrong: [], jumped: [], dozed: [] };
        for (const p of riders) {
          const a = got.get(p.pid);
          if (!a) out.dozed.push(p);
          else if (a.jump) out.jumped.push(p);
          else if (a.pick === pair.win) out.right.push(p);
          else out.wrong.push(p);
        }
        // The riders who are right share the pile. A rider who is right alone takes
        // a third of it, rounded up: the whole pile for one lucky guess was worth
        // too much. That holds on every roof, so the last rider aboard can't take
        // whole piles either. solo: that rider had the sleigh to themselves already.
        const alone = out.right.length === 1;
        const solo = alone && riders.length === 1;
        const share = out.right.length ? Math.ceil(pile / (alone ? LONE_PART : out.right.length)) : 0;
        const notes = new Map(); // pid -> [title, text] for the phone after the reveal
        for (const p of out.jumped) {
          const s = st(p);
          const n = s.sack;
          bank(p.pid, n, true);
          Object.assign(s, { where: 'bank', how: 'jumped', sack: 0,
            news: `You jumped off and banked ${plural(n, 'present')}. Keep guessing from the snowbank.` });
          notes.set(p.pid, ['Safe landing', `You banked ${plural(n, 'present')}. Now guess from the snowbank.`, 'win']);
        }
        for (const p of out.dozed) {
          const s = st(p);
          const n = s.sack;
          bank(p.pid, n, true);
          Object.assign(s, { where: 'bank', how: 'dozed', sack: 0,
            news: n > 0 ? `You dozed off and slid down with ${plural(n, 'present')}, all safe. Keep guessing from the snowbank.`
              : 'You dozed off and slid off the sleigh. Keep guessing from the snowbank.' });
          notes.set(p.pid, ['Dozed off', n > 0 ? `You slid off and banked ${plural(n, 'present')}.` : 'You slid off the sleigh. Guess from the snowbank next.', n > 0 ? 'plain' : 'loss']);
        }
        for (const p of out.wrong) {
          const s = st(p);
          const n = s.sack;
          Object.assign(s, { where: 'bank', how: 'fell', sack: 0,
            news: 'Splash. Keep guessing from the snowbank.' });
          notes.set(p.pid, ['Splash', n > 0 ? `Wrong. Your ${plural(n, 'present')} vanished into the snowbank.` : 'Wrong. Into the snowbank you go.', 'loss']);
        }
        for (const p of out.right) {
          const s = st(p);
          s.sack += share;
          s.roofs++;
          s.news = 'Right, and still aboard.';
          if (last) {
            bank(p.pid, s.sack, true);
            notes.set(p.pid, ['Christmas delivered', solo ? `Alone on the sleigh, you took a third of the pile. You banked ${plural(s.sack, 'present')}.`
              : alone ? `Only you were right, and with a third of the pile you banked ${plural(s.sack, 'present')}.`
                : `Right again. You banked ${plural(s.sack, 'present')}.`, 'win']);
          } else {
            notes.set(p.pid, ['Right', solo ? `Alone on the sleigh, you take a third of the pile. Your sack holds ${plural(s.sack, 'present')} now.`
              : alone ? `Only you were right, so you take a third of the pile. Your sack holds ${plural(s.sack, 'present')} now.`
                : `Your sack holds ${plural(s.sack, 'present')} now. Stay on, or jump off at the next roof.`, 'win']);
          }
        }
        const lucky = new Set(); // right guesses from the snowbank
        for (const p of bankers) {
          const s = st(p);
          const a = got.get(p.pid);
          if (!a) { notes.set(p.pid, ['Too slow', 'Still in the snowbank.']); s.news = ''; continue; }
          if (a.pick === pair.win) {
            lucky.add(p.pid);
            s.snow++;
            bank(p.pid, mult, false);
            s.news = `You banked ${plural(mult, 'present')} with your last guess.`;
            notes.set(p.pid, [`+${plural(mult, 'present')}`, 'Right guess from the snowbank.']);
          } else {
            s.news = '';
            notes.set(p.pid, ['Not this time', 'Still in the snowbank.', 'loss']);
          }
        }
        if (last) delivered = out.right;

        // ---------- The reveal ----------
        let line;
        const lone = alone ? esc(out.right[0].name) : '';
        if (out.right.length && last) {
          const n = st(out.right[0]).sack;
          line = alone ? `${lone} delivers Christmas alone with a third of the pile and banks <b>${plural(n, 'present')}</b>.`
            : `${out.right.length} riders deliver Christmas and bank <b>${plural(n, 'present')} each</b>.`;
        } else if (out.right.length) {
          line = solo ? `${lone} rides on alone and takes a third of the pile, <b>${plural(share, 'present')}</b>.`
            : alone ? `${lone} alone was right and takes a third of the pile, <b>${plural(share, 'present')}</b>.`
              : `${out.right.length} riders were right and take <b>${plural(share, 'present')} each</b>.`;
        } else line = 'Nobody on the sleigh got it right.';
        const fates = [];
        if (out.wrong.length) fates.push(`${names(out.wrong)} went splash`);
        if (out.jumped.length) fates.push(`${names(out.jumped)} jumped`);
        if (out.dozed.length) fates.push(`${names(out.dozed)} dozed off`);
        if (fates.length) line += ` ${api.andList(fates)}.`;

        // The riders keep their seats from the question; each one goes its own way.
        const fallAt = ROLL_MS / 1000 + 0.7;
        const way = new Map([
          ...out.right.map((p) => [p.pid, { cls: 'rt-go-stay' }]),
          ...out.wrong.map((p) => [p.pid, { cls: 'rt-go-fall' }]),
          ...out.jumped.map((p) => [p.pid, { cls: 'rt-go-jump', badge: '🪂' }]),
          ...out.dozed.map((p) => [p.pid, { cls: 'rt-go-doze', badge: '💤' }]),
        ]);
        const seats = riders.map((p) => ({ p, ...way.get(p.pid) }));
        const stayers = bankers.map((p) => (lucky.has(p.pid)
          ? { p, cls: `${bankClass(st(p))} rt-got`, badge: `+${mult}` }
          : { p, cls: bankClass(st(p)), badge: badgeOf(st(p)) }));
        const arrivals = [
          ...out.jumped.map((p) => ({ p, cls: 'rt-arrive', badge: '🪂', d: 1.5 })),
          ...out.dozed.map((p) => ({ p, cls: 'rt-arrive', badge: '💤', d: 1.7 })),
          ...out.wrong.map((p) => ({ p, cls: 'rt-arrive rt-down', d: fallAt + 0.9 })),
        ];
        const newSack = !out.right.length ? 'nobody aboard'
          : last ? `🎁 ${st(out.right[0]).sack} each, delivered` : `🎁 ${st(out.right[0]).sack} each`;
        api.show(roofScene(api, esc, pair, { ...head, burst: out.right.length > 0 }, 'rt-show', `
            <div class="rt-line rt-result">${line}</div>
            <div class="rt-fact">${esc(pair.fact)}</div>`,
          ground(api, seats, sack > 0 ? `🎁 ${sack} each` : '🎁 empty sacks', [...stayers, ...arrivals], newSack)));
        api.sound('drumroll');
        const stop = roll(api, pair);
        onRoll(stop);
        if (out.jumped.length) later(300, () => api.sound('whoosh'));
        later(ROLL_MS + 200, () => api.sound('reveal'));
        // Everyone aboard falls off at once: the sleigh crashes. The trombone is for that alone.
        const wipeout = out.wrong.length >= 2 && out.wrong.length === riders.length;
        if (out.wrong.length) later(ROLL_MS + 800, () => api.sound(wipeout ? 'fail' : 'spill'));
        if (out.right.length) later(ROLL_MS + 1200, () => api.sound('win'));
        let told = false;
        const tell = () => {
          if (told) return;
          told = true;
          for (const p of list) {
            const note = notes.get(p.pid);
            if (note) api.view(p, api.wait(note[0], note[1], note[2]));
          }
        };
        later(ROLL_MS + 400, tell);
        await api.sleep(REVEAL_MS);
        stop();
        tell();
        flush();
        if (!list.some((p) => st(p).where === 'sleigh')) break;
      }

      // ---------- The end of the ride ----------
      const everyone = api.players();
      const tally = everyone.filter((p) => st(p).ride > 0).sort((a, b) => st(b).ride - st(a).ride).slice(0, 16);
      const n = delivered.length ? st(delivered[0]).sack : 0;
      const title = delivered.length ? 'Christmas delivered' : 'Empty sleigh';
      const sub = delivered.length
        ? `${delivered.length <= 3 ? esc(api.andList(delivered.map((p) => p.name))) : `${delivered.length} elves`} banked ${plural(n, 'present')}${delivered.length > 1 ? ' each' : ''}.`
        : `Everyone is in the snowbank. ${ride < RIDES ? 'Back on the sleigh for the next ride.' : 'That was the last ride.'}`;
      api.show(`
        <div class="rt rt-end">
          <div class="rt-mid">
            <div class="tv-title display">${title}</div>
            <div class="tv-sub">${sub}</div>
            ${tally.length ? `<div class="rt-tally ${tally.length > 10 ? 'rt-many' : ''}"><span class="rt-tally-h">Banked this ride</span>${tally.map((p) => `
              <span class="rt-chip">${api.bauble(p)}<span class="rt-chip-name">${esc(p.name)}</span><b>+${st(p).ride}</b></span>`).join('')}</div>` : ''}
          </div>
        </div>`);
      api.sound('start');
      for (const p of everyone) {
        const s = st(p);
        api.view(p, api.wait(title, `${s.ride ? `You banked ${plural(s.ride, 'present')} this ride.` : 'You banked nothing this ride.'}${ride < RIDES ? ' The next ride starts soon.' : ''}`, s.ride ? 'win' : 'loss'));
      }
      await api.sleep(4000);
    }

    // ---------- Awards ----------
    const people = [...S.values()].map((s) => ({ s, p: api.get(s.pid) })).filter((x) => x.p);
    const award = (what, key, unit) => {
      const top = Math.max(0, ...people.map((x) => x.s[key]));
      const who = top > 0 ? people.filter((x) => x.s[key] === top) : [];
      // The tally goes under the title, so tied names have the width to show
      // in full, two to a line.
      return `
        <div class="card rt-award">
          <span class="rt-aw-what">${what}${top > 0 ? `<span class="rt-aw-n">${unit(top)}</span>` : ''}</span>
          <span class="rt-aw-who">${who.length
            ? who.slice(0, 3).map((x) => `<span class="rt-aw-one">${api.bauble(x.p)}<span class="rt-aw-name">${esc(x.p.name)}</span></span>`).join('')
              + (who.length > 3 ? `<span class="rt-aw-more">+${who.length - 3}</span>` : '')
            : '<span class="rt-aw-none">Nobody</span>'}</span>
        </div>`;
    };
    api.show(`
      <div class="center-col rt-final">
        <div class="tv-title display">Rooftop awards</div>
        <div class="rt-awards">
          ${award('Biggest sack', 'best', (n) => plural(n, 'present'))}
          ${award('Last elf standing', 'roofs', (n) => `${plural(n, 'roof')} survived`)}
          ${award('Best snowbank guesser', 'snow', (n) => plural(n, 'right guess', 'right guesses'))}
        </div>
        <div class="tv-sub rt-rate">The more presents you bank, the less each extra one is worth.</div>
      </div>`);
    api.sound('win');
    for (const { s, p } of people) {
      api.view(p, api.wait('Rooftop Run', s.banked ? `You banked ${plural(s.banked, 'present')}, worth ${points(s.banked)} points.` : 'You banked nothing this round.', s.banked ? 'win' : 'loss'));
    }
    await api.sleep(8000);
  }

  // ---------- Scenes ----------
  function bankClass(s) { return s.how === 'fell' ? 'rt-down' : s.how === 'late' ? 'rt-late' : ''; }
  function badgeOf(s) { return s.how === 'jumped' ? '🪂' : s.how === 'dozed' ? '💤' : ''; }

  // A baubled player on the sleigh or in the snowbank. --d: when its animation starts.
  function seat(api, x) {
    return `<span class="rt-seat ${x.cls || ''}" style="--d:${(x.d || 0).toFixed(2)}s">${api.bauble(x.p)}${x.badge ? `<span class="rt-badge">${x.badge}</span>` : ''}</span>`;
  }

  // The sleigh (riders, with the sack written on its side) and the snowbank.
  // newSack: what the sack says after the reveal.
  function ground(api, riders, sackText, fallen, newSack) {
    const n = riders.length;
    const size = n <= 6 ? 'rt-n1' : n <= 8 ? 'rt-n2' : 'rt-n3';
    const sack = newSack === undefined
      ? `<span>${api.esc(sackText)}</span>`
      : `<span class="rt-sack-old">${api.esc(sackText)}</span><span class="rt-sack-new">${api.esc(newSack)}</span>`;
    return `
      <div class="rt-ground">
        <div class="rt-sleigh ${size}">
          ${SLEIGH}
          <div class="rt-riders">${riders.map((x) => seat(api, x)).join('')}</div>
          <div class="rt-sack">${sack}</div>
          <div class="rt-deer">🦌</div>
        </div>
        <div class="rt-bank ${fallen.length > 14 ? 'rt-full' : ''}">
          <div class="rt-hill"></div>
          <div class="rt-dev">/dev/null</div>
          <div class="rt-fallen">${fallen.map((x) => seat(api, x)).join('')}</div>
        </div>
      </div>`;
  }

  // A roof: where we are, the pile, the question, the two cards, a line or two, the sleigh.
  // phase: 'rt-ask' (numbers hidden) or 'rt-show' (numbers roll, the winner glows).
  function roofScene(api, esc, pair, head, phase, say, groundHtml) {
    const reveal = phase === 'rt-show';
    const card = (side, i) => `
        <div class="card rt-item ${reveal ? (i === pair.win ? 'rt-win' : 'rt-lose') : ''}">
          <div class="rt-icon">${side.icon}</div>
          <div class="rt-label">${esc(side.label)}</div>
          <div class="rt-val" ${reveal ? `id="rt-n${i}"` : ''}>${reveal ? esc(shown(side, rollFrom(pair))) : '?'}</div>
        </div>`;
    const flyers = reveal && head.burst
      ? `<div class="rt-flyers">${Array.from({ length: 6 }, (_, i) => `<span style="--i:${i};--fx:${-1230 + i * 26}px;--fy:${700 + (i % 3) * 22}px">🎁</span>`).join('')}</div>`
      : '';
    return `
      <div class="rt rt-roof ${phase} ${head.eve ? 'rt-eve' : ''}" style="--roll:${ROLL_MS / 1000}s">
        <div class="rt-head">
          <div class="rt-where">${head.label}, roof ${head.k} of ${ROOFS}<span class="rt-aboard">${plural(head.riders, 'rider')} aboard</span></div>
          <div class="rt-pile ${reveal ? (head.burst ? 'rt-burst' : 'rt-flat') : ''}">🎁 <b>${head.pile}</b> ${head.pile === 1 ? 'present' : 'presents'} to share, a third if only one is right</div>
        </div>
        <div class="rt-q display">${esc(pair.q)}</div>
        <div class="rt-pair">
          ${card(pair.a, 0)}
          <div class="rt-or">or</div>
          ${card(pair.b, 1)}
        </div>
        <div class="rt-say">${say}</div>
        ${groundHtml}
        ${flyers}
      </div>`;
  }

  // The two numbers roll up like counters, at the same speed, so the smaller one
  // stops first. Returns a function that stops the roll and shows the final numbers.
  function roll(api, pair) {
    const from = rollFrom(pair);
    const sides = [pair.a, pair.b];
    const span = Math.max(...sides.map((x) => Math.abs(x.n - from))) || 1;
    const spots = sides.map((_, i) => document.querySelector(`#rt-n${i}`));
    const start = api.now();
    // Returns true once both numbers have arrived.
    const paint = (end) => {
      const t = api.now() - start;
      let done = true;
      sides.forEach((side, i) => {
        const spot = spots[i];
        if (!spot) return;
        const own = Math.max(1, (ROLL_MS * Math.abs(side.n - from)) / span);
        const x = end ? 1 : Math.min(1, t / own);
        if (x < 1) done = false;
        const eased = 1 - (1 - x) ** 3;
        spot.textContent = x >= 1 ? shown(side, side.n) : shown(side, from + (side.n - from) * eased);
      });
      return done;
    };
    const timer = setInterval(() => { if (paint(false)) clearInterval(timer); }, 50);
    paint(false);
    let stopped = false;
    return () => {
      if (stopped) return;
      stopped = true;
      clearInterval(timer);
      paint(true);
    };
  }
})();
