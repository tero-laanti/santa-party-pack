// Rooftop Run: the whole room rides Santa's sleigh over the roofs.
// Each roof shows two things and a question (which is bigger, older, faster...).
// Riders who are right stay aboard and share the roof's pile of presents. A
// rider who is right alone takes a third of the pile, not all of it, whether the
// others got it wrong or left the sleigh on an earlier roof.
// Riders who are wrong fall into the snowbank and lose their sack. A rider can
// jump off before the reveal and keep the sack. Fallen elves keep guessing from
// the snowbank for one present a roof. Three rides of up to five roofs; ride 3
// is Christmas Eve and pays double. Banked presents turn into points at once.
//
// In paper (plan 5.1), built as Santa's Census is (census.js explains how):
// - The rules card is the round kit's, with the sleigh and its reindeer as the prop.
// - A roof: the question on a torn birch strip, with one of six paper symbols that says
//   what is compared (a calendar leaf for when, tally marks for how many, a ruler for how
//   long or big, a running reindeer for how fast, a weight for how heavy, a thermometer for
//   how cold or how far north). Under it the two options, each a birch card with its words
//   at full size, and between them the roof's pile, a stack of paper presents with a straw
//   sticker. Low on the table, cut-paper roofs: on the left two paper reindeer pull the
//   sleigh on twine with the riders' tokens in it, and on the right the fallen lie in the
//   snowbank, on a roof stamped /dev/null.
// - The reveal is laid on the same scene. The numbers roll up on the cards, and the right
//   one gets a straw card laid over it. Riders who jumped float down to the snowbank under
//   a paper parachute, riders who dozed slide down lying on their side, and riders who were
//   wrong fall, and their hats are knocked off. The pile flies into the sleigh, and the
//   sacks get a straw sticker. The fact comes last, as the head tonttu's note.
// - The end of a ride hangs what everyone banked on tags, and the awards are rosettes.
// Everything stays above y 826 (--rt-floor) while the phones answer, so the 250 px foot is clear.
// Every sound plays where it always has. The round's own shapes are in rooftop-phone.js,
// which the TV loads too. The look is rooftop.css. Every class of its own starts with rt-.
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
  // A side: label (five words at most), n (the number), and how to show it:
  // dp (decimals), unit, pre ('about '), div (1e6 shows millions), year (no
  // thousands separator), hm (n is minutes, shown as "2 h 14 min").
  // d: 1 easy, 2 medium, 3 hard or surprising (the later roofs get the harder ones).
  // tags: pairs sharing a tag never come up in the same game.
  // from: where the numbers start rolling (years start just below the older one).
  // The symbol on the strip comes from the question (SYMBOLS below).
  const PAIRS = [
    // source: https://airandspace.si.edu/stories/editorial/tom-staffords-jingle-bells-and-wally-schirras-harmonica (16 December 1965)
    // source: https://www.nasa.gov/mission_pages/apollo/apollo11.html (20 July 1969)
    { id: 'space', d: 2, q: 'Which happened first?', hi: false, tags: ['moon'],
      a: { label: 'Jingle Bells played in space', n: 1965, year: true },
      b: { label: 'The first Moon landing', n: 1969, year: true },
      fact: 'In December 1965 the Gemini 6 crew played Jingle Bells on a tiny harmonica and a handful of sleigh bells.' },
    // source: https://en.wikipedia.org/wiki/Jarkko_Oikarinen (IRC, University of Oulu, August 1988)
    // source: https://www.w3.org/History/1989/proposal.html (March 1989)
    { id: 'irc', d: 3, q: 'Which is older?', hi: false,
      a: { label: 'IRC, written in Oulu', n: 1988, year: true },
      b: { label: 'The proposal for the web', n: 1989, year: true },
      fact: 'Jarkko Oikarinen wrote IRC at the University of Oulu in August 1988. The web was proposed at CERN in March 1989.' },
    // source: https://en.wikipedia.org/wiki/All_I_Want_for_Christmas_Is_You (released October 1994)
    // source: https://developers.redhat.com/blog/2019/07/23/the-browser-wars-and-the-birth-of-javascript (1995)
    { id: 'mariah', d: 3, q: 'Which is older?', hi: false,
      a: { label: 'Mariah Carey - All I Want for Christmas', n: 1994, year: true },
      b: { label: 'JavaScript', n: 1995, year: true },
      fact: "Mariah Carey's All I Want for Christmas Is You came out in October 1994. JavaScript first shipped in 1995." },
    // source: https://animaldiversity.org/accounts/Rangifer_tarandus/ (speeds of 80 km/h)
    // source: https://www.britannica.com/story/how-fast-is-the-worlds-fastest-human (44.72 km/h, Berlin 2009)
    { id: 'bolt', d: 1, q: 'Which is faster?', hi: true,
      a: { label: 'A reindeer at full speed', n: 80, unit: ' km/h', pre: 'up to ' },
      b: { label: 'Usain Bolt at full speed', n: 44.7, dp: 1, unit: ' km/h' },
      fact: "Reindeer can reach 80 km/h. The fastest stretch of Bolt's 2009 world record averaged 44.7 km/h." },
    // source: https://en.wikipedia.org/wiki/Speed_skiing_world_records (Simon Billy, 255.500 km/h, 2023)
    // source: https://en.wikipedia.org/wiki/VR_Class_Sm3 (220 km/h)
    { id: 'ski', d: 3, q: 'Which is faster?', hi: true,
      a: { label: 'The downhill skiing speed record', n: 255.5, dp: 1, unit: ' km/h' },
      b: { label: 'A Pendolino at top speed', n: 220, unit: ' km/h' },
      fact: "Simon Billy skied at 255.5 km/h in France in 2023. Finland's Pendolino trains top out at 220 km/h." },
    // source: https://en.ilmatieteenlaitos.fi/weather-records (-51.5 °C, Kittilä Pokka, 28 January 1999)
    // source: https://www.britannica.com/science/mercury-chemical-element (melting point -38.83 °C)
    { id: 'mercury', d: 3, q: 'Which is colder?', hi: false,
      a: { label: "Finland's record low", n: -51.5, dp: 1, unit: ' °C' },
      b: { label: 'Freezing point of mercury', n: -38.8, dp: 1, unit: ' °C' },
      fact: 'Kittilä hit −51.5 °C in January 1999, cold enough to freeze a mercury thermometer.' },
    // source: https://stat.fi/fi/tietoa-meista/ajankohtaista/joulu-tilastojen-valossa (Alko 2024: 520,000 l strong, 274,000 l mild)
    { id: 'glogi', d: 2, q: 'Which sold more at Alko in 2024?', hi: true,
      a: { label: 'Strong glögi', n: 520000, unit: ' litres' },
      b: { label: 'Mild glögi', n: 274000, unit: ' litres' },
      fact: 'Alko sold 520\u202f000 litres of strong glögi in 2024, nearly twice as much as the mild kind.' },
    // source: https://www.luke.fi/en/statistics/number-of-livestock/number-of-pigs-1-april-2025-and-number-of-sheep-and-goats-1-may-2025-provisional (971,589 pigs)
    // source: https://paliskunnat.fi/py/wp-content/uploads/2026/07/Porotalouden-tilastokatsaus-2024-2025.pdf (179,509 live reindeer, end of 2024-2025)
    { id: 'pigs', d: 2, q: 'Which are there more of in Finland?', hi: true, tags: ['reindeer'],
      a: { label: 'Pigs (April 2025)', n: 971589 },
      b: { label: 'Reindeer (spring 2025)', n: 179509 },
      fact: 'Finland had 971\u202f589 pigs in April 2025, more than five times its 179\u202f509 reindeer.' },
    // source: https://www.rfc-editor.org/rfc/rfc791 (32-bit addresses: 2^32 = 4,294,967,296)
    // source: https://news.un.org/en/story/2024/07/1151971 (nearly 8.2 billion people in mid-2024)
    { id: 'ipv4', d: 2, q: 'Which is more?', hi: true,
      a: { label: 'IPv4 addresses', n: 4294967296, div: 1e9, dp: 1, unit: ' billion' },
      b: { label: 'People on Earth', n: 8.2e9, div: 1e9, dp: 1, unit: ' billion', pre: 'about ' },
      fact: "IPv4 has 2³² addresses, about 4.3 billion. That's not even one each." },
    // source: https://www.boxofficemojo.com/title/tt0099785/ (Home Alone, $476.7 million worldwide)
    // source: https://www.boxofficemojo.com/title/tt0095016/ (Die Hard, $143.7 million worldwide)
    { id: 'homealone', d: 1, q: 'Which took more at the box office?', hi: true,
      a: { label: 'Home Alone (1990)', n: 476.7e6, div: 1e6, dp: 1, unit: ' million', pre: '$' },
      b: { label: 'Die Hard (1988)', n: 143.7e6, div: 1e6, dp: 1, unit: ' million', pre: '$' },
      fact: 'Home Alone took $476.7 million worldwide, over three times as much as Die Hard. Both are Christmas films.' },
    // source: https://en.wikipedia.org/wiki/Declaration_of_Christmas_Peace (read at noon in Turku)
    // source: https://sv.wikipedia.org/wiki/Kalle_Anka_och_hans_v%C3%A4nner_%C3%B6nskar_God_Jul (SVT every Christmas Eve since 1960, at 15.05 since 2021)
    { id: 'rauha', d: 1, q: 'Which comes first on Christmas Eve?', hi: false, from: 0,
      a: { label: 'Christmas Peace from Turku', n: 12, dp: 2 },
      b: { label: 'Donald Duck on Swedish TV', n: 15.05, dp: 2 },
      fact: 'The Christmas Peace is declared in Turku at noon. Swedes have watched Donald Duck on Christmas Eve since 1960, now at 15.05.' },
    // source: https://en.wikipedia.org/wiki/Oulu (65.0142°N)
    // source: https://en.wikipedia.org/wiki/Reykjav%C3%ADk (64.1458°N)
    { id: 'oulu', d: 3, q: 'Which is further north?', hi: true, from: 60, tags: ['north'],
      a: { label: 'Oulu', n: 65.0, dp: 1, unit: '°N' },
      b: { label: 'Reykjavík, Iceland', n: 64.1, dp: 1, unit: '°N' },
      fact: 'Oulu lies at 65.0°N, a little further north than Reykjavík at 64.1°N.' },
    // source: https://en.wikipedia.org/wiki/Korvatunturi (68.0736°N)
    // source: https://en.wikipedia.org/wiki/Troms%C3%B8 (69.6517°N)
    { id: 'tromso', d: 2, q: 'Which is further north?', hi: true, from: 60, tags: ['north', 'korva'],
      a: { label: 'Korvatunturi, home of Joulupukki', n: 68.1, dp: 1, unit: '°N' },
      b: { label: 'Tromsø, Norway', n: 69.7, dp: 1, unit: '°N' },
      fact: "Tromsø, at 69.7°N, lies further north than Joulupukki's fell, Korvatunturi, at 68.1°N." },
    // source: https://en.wikipedia.org/wiki/Utsjoki (polar night 26 November to 15 January, 51 days)
    // source: https://en.wikipedia.org/wiki/Advent_calendar (from 1 December, 24 little doors)
    { id: 'kaamos', d: 1, q: 'Which is longer?', hi: true,
      a: { label: 'Polar night in Utsjoki', n: 51, unit: ' days' },
      b: { label: 'An Advent calendar', n: 24, unit: ' days' },
      fact: 'In Utsjoki the sun stays below the horizon from 26 November to 15 January, 51 days in a row.' },
    // source: https://en.wikipedia.org/wiki/Lapland_(Finland) (100,367 km²)
    // source: https://en.wikipedia.org/wiki/Portugal (92,225 km²)
    { id: 'lapland', d: 3, q: 'Which is smaller?', hi: false,
      a: { label: 'Lapland (the region)', n: 100367, unit: ' km²' },
      b: { label: 'Portugal (the whole country)', n: 92225, unit: ' km²' },
      fact: 'Finnish Lapland covers 100 367 km², more than the whole of Portugal.' },
    // source: https://en.wikipedia.org/wiki/Korvatunturi (486 m above sea level)
    // source: https://www.toureiffel.paris/en/news/history-and-culture/300-330-meters-story-towers-height (330 m since March 2022)
    { id: 'korva', d: 2, q: 'Which is taller?', hi: true, tags: ['korva'],
      a: { label: 'Korvatunturi (above sea level)', n: 486, unit: ' m' },
      b: { label: 'The Eiffel Tower', n: 330, unit: ' m' },
      fact: "Joulupukki's fell rises 486 m above the sea. The Eiffel Tower, antenna and all, is 330 m tall." },
    // source: https://en.wikipedia.org/wiki/Nobel_Prize (ceremony on 10 December)
    // source: https://en.wikipedia.org/wiki/Saint_Lucy%27s_Day (13 December)
    { id: 'lucia', d: 2, q: 'Which comes first in December?', hi: false, from: 1,
      a: { label: 'The Nobel Prize ceremony', n: 10, unit: ' December' },
      b: { label: 'Lucia Day', n: 13, unit: ' December' },
      fact: 'The Nobel Prizes are handed out on 10 December, the day Alfred Nobel died. Lucia comes with her candle crown three days later.' },
    // source: https://www.citypopulation.de/en/finland/admin/19__lappi (176,215 at the end of 2025)
    // source: https://paliskunnat.fi/py/wp-content/uploads/2026/07/Porotalouden-tilastokatsaus-2024-2025.pdf (179,509 live reindeer, end of 2024-2025)
    { id: 'lappi', d: 3, q: 'Which are there more of?', hi: true, tags: ['reindeer'],
      a: { label: 'People in Lapland', n: 176215 },
      b: { label: 'Reindeer in Finland', n: 179509 },
      fact: 'Finland has 179 509 reindeer, a few thousand more than the 176 215 people who live in Lapland.' },
    // source: https://en.ilmatieteenlaitos.fi/weather-records (190 cm, Enontekiö Kilpisjärvi, 19.4.1997)
    // source: https://en.wikipedia.org/wiki/Lauri_Markkanen (2.16 m)
    { id: 'snowdepth', d: 2, q: 'Which is taller?', hi: true,
      a: { label: "Finland's deepest snow on record", n: 190, unit: ' cm' },
      b: { label: 'Lauri Markkanen', n: 216, unit: ' cm' },
      fact: "Kilpisjärvi had 190 cm of snow in April 1997, Finland's record. Lauri Markkanen would still see over it." },
    // source: https://en.wikipedia.org/wiki/Sodankyl%C3%A4 (January mean −12.5 °C, FMI normals 1991-2020)
    // source: https://www.ruokavirasto.fi/en/foodstuffs/food-sector/hygienic-actions/production-and-handling/freezing-quick-freezing-and-thawing/ (−18 °C or colder)
    { id: 'freezer', d: 2, q: 'Which is colder?', hi: false,
      a: { label: 'Sodankylä, an average January', n: -12.5, dp: 1, unit: ' °C' },
      b: { label: 'A freezer', n: -18, unit: ' °C' },
      fact: 'January in Sodankylä averages −12.5 °C. Frozen food has to be kept at −18 °C or colder.' },
    // source: https://finland.fi/?p=16806 (3.3 million saunas)
    // source: https://stat.fi/fi/julkaisu/cm10kulpe8nbj07w0fh2g6kbp (2,794,387 passenger cars in traffic, end of 2024)
    { id: 'sauna', d: 3, q: 'Which are there more of in Finland?', hi: true,
      a: { label: 'Saunas', n: 3.3e6, div: 1e6, dp: 1, unit: ' million', pre: 'about ' },
      b: { label: 'Cars on the road', n: 2794387, div: 1e6, dp: 1, unit: ' million' },
      fact: 'Finland has about 3.3 million saunas, more than its 2.8 million cars on the road.' },
    // source: https://stat.fi/fi/tietoa-meista/ajankohtaista/joulu-tilastojen-valossa (Lapland, December 2024: 520,000 foreign, 70,000 domestic overnight stays)
    { id: 'stays', d: 2, q: 'Which was more in Lapland, December 2024?', hi: true,
      a: { label: 'Nights stayed by Finns', n: 70000 },
      b: { label: 'Nights stayed by foreigners', n: 520000 },
      fact: 'Lapland counted 520 000 nights by foreign visitors in December 2024, more than seven times the 70 000 by Finns.' },
    // source: https://finland.fi/christmas/a-time-of-tradition (earliest Christmas tree in a Finnish home, 1829)
    // source: https://en.wikipedia.org/wiki/Kalevala (first edition 1835)
    { id: 'tree', d: 3, q: 'Which came first?', hi: false,
      a: { label: 'The first Finnish Christmas tree', n: 1829, year: true },
      b: { label: 'The Kalevala, first edition', n: 1835, year: true },
      fact: 'The earliest known Christmas tree in a Finnish home stood in Helsinki in 1829. Lönnrot published the Kalevala in 1835.' },
    // source: https://en.wikipedia.org/wiki/Giv_mig_ej_glans,_ej_guld,_ej_prakt (composed 1909)
    // source: https://en.wikipedia.org/wiki/Finnish_Declaration_of_Independence (6 December 1917)
    { id: 'sibelius', d: 2, q: 'Which came first?', hi: false,
      a: { label: 'Sibelius: En etsi valtaa loistoa', n: 1909, year: true },
      b: { label: 'Finnish independence', n: 1917, year: true },
      fact: 'Sibelius set the Christmas song En etsi valtaa loistoa to music in 1909, eight years before independence.' },
    // source: https://en.wikipedia.org/wiki/History_of_Linux (announced 25 August 1991)
    // source: https://en.wikipedia.org/wiki/Secure_Shell (Tatu Ylönen, Helsinki University of Technology, 1995)
    { id: 'ssh', d: 2, q: 'Which is older?', hi: false, tags: ['linux'],
      a: { label: 'Linux', n: 1991, year: true },
      b: { label: 'SSH', n: 1995, year: true },
      fact: 'Linus Torvalds announced Linux in August 1991. Tatu Ylönen wrote SSH at Helsinki University of Technology in 1995.' },
    // source: https://en.wikipedia.org/wiki/History_of_the_World_Wide_Web (first website published 20 December 1990)
    // source: https://en.wikipedia.org/wiki/History_of_Linux (announced 25 August 1991)
    { id: 'web', d: 2, q: 'Which came first?', hi: false, tags: ['linux'],
      a: { label: 'The first website', n: 1990, year: true },
      b: { label: 'Linux', n: 1991, year: true },
      fact: 'The first website went online at CERN on 20 December 1990, just before Christmas. Linux followed in August 1991.' },
    // source: https://en.wikipedia.org/wiki/Skype (first released 29 August 2003)
    // source: https://en.wikipedia.org/wiki/Spotify (launched 7 October 2008)
    { id: 'skype', d: 2, q: 'Which came first?', hi: false, tags: ['spotify'],
      a: { label: 'Skype', n: 2003, year: true },
      b: { label: 'Spotify', n: 2008, year: true },
      fact: 'Skype, built largely by Estonian engineers, came out in August 2003. Spotify launched in October 2008.' },
    // source: https://newsroom.spotify.com/2026-10-22/spotify-q3-2026-earnings/ (788 million monthly active users)
    // source: https://ec.europa.eu/eurostat/web/products-eurostat-news/w/ddn-20250711-1 (450.4 million on 1 January 2025)
    { id: 'spotify', d: 2, q: 'Which is more?', hi: true, tags: ['spotify'],
      a: { label: 'People using Spotify monthly', n: 788e6, div: 1e6, unit: ' million' },
      b: { label: 'People in the EU', n: 450.4e6, div: 1e6, unit: ' million' },
      fact: 'Spotify, from Stockholm, had 788 million monthly users in autumn 2026. The whole EU has about 450 million people.' },
    // source: https://en.wikipedia.org/wiki/Nokia_3310 (133 g)
    // source: https://www.apple.com/iphone-17/specs/ (177 g)
    { id: 'phone', d: 3, q: 'Which is heavier?', hi: true, tags: ['nokiaphone'],
      a: { label: 'Nokia 3310', n: 133, unit: ' g' },
      b: { label: 'iPhone 17', n: 177, unit: ' g' },
      fact: 'The famously tough Nokia 3310 weighs 133 g. An iPhone 17 weighs 177 g, a third more.' },
    // source: https://en.wikipedia.org/wiki/List_of_best-selling_mobile_phones (1100 and 1110: over 250 million)
    // source: https://en.wikipedia.org/wiki/PlayStation_2 (160 million)
    { id: 'nokia1100', d: 3, q: 'Which sold more?', hi: true, tags: ['nokiaphone'],
      a: { label: 'Nokia 1100', n: 250e6, div: 1e6, unit: ' million', pre: 'over ' },
      b: { label: 'PlayStation 2', n: 160e6, div: 1e6, unit: ' million', pre: 'about ' },
      fact: 'The plain Nokia 1100 and its twin the 1110 sold over 250 million. The PlayStation 2 sold about 160 million.' },
    // source: https://en.wikipedia.org/wiki/Nokia (12 May 1865, a pulp mill in Tampere)
    // source: https://en.wikipedia.org/wiki/Nintendo (23 September 1889)
    { id: 'nintendo', d: 3, q: 'Which is older?', hi: false, tags: ['nokia'],
      a: { label: 'Nokia', n: 1865, year: true },
      b: { label: 'Nintendo', n: 1889, year: true },
      fact: 'Nokia began as a pulp mill in Tampere in 1865. Nintendo started out making playing cards in 1889.' },
    // source: https://en.wikipedia.org/wiki/Python_(programming_language) (20 February 1991)
    // source: https://en.wikipedia.org/wiki/Java_(programming_language) (first appeared 23 May 1995)
    { id: 'python', d: 2, q: 'Which is older?', hi: false,
      a: { label: 'Python', n: 1991, year: true },
      b: { label: 'Java', n: 1995, year: true },
      fact: 'Guido van Rossum released Python in February 1991. Java first appeared in May 1995.' },
    // source: https://en.wikipedia.org/wiki/Ray_Tomlinson (first networked email with @, 1971)
    // source: https://en.wikipedia.org/wiki/Pong (announced 29 November 1972)
    { id: 'email', d: 3, q: 'Which came first?', hi: false,
      a: { label: 'Email with an @ address', n: 1971, year: true },
      b: { label: 'Pong, the arcade game', n: 1972, year: true },
      fact: 'Ray Tomlinson sent the first network email with an @ in 1971. Pong came out in November 1972.' },
    // source: https://en.wikipedia.org/wiki/Google (4 September 1998)
    // source: https://en.wikipedia.org/wiki/Wikipedia (15 January 2001)
    { id: 'google', d: 1, q: 'Which is older?', hi: false,
      a: { label: 'Google', n: 1998, year: true },
      b: { label: 'Wikipedia', n: 2001, year: true },
      fact: 'Google was founded in September 1998. Wikipedia went online in January 2001.' },
    // source: https://top500.org/lists/top500/2025/11/ (Fugaku 442.01 PFlop/s, LUMI 379.70 PFlop/s)
    { id: 'lumi', d: 3, q: 'Which is faster?', hi: true,
      a: { label: 'LUMI supercomputer, Kajaani', n: 379.7, unit: ' petaflops' },
      b: { label: 'Fugaku supercomputer, Japan', n: 442.01, unit: ' petaflops' },
      fact: "On the TOP500 list of November 2025, Japan's Fugaku ran at 442 petaflops and LUMI in Kajaani at 380." },
    // source: https://en.wikipedia.org/wiki/Apollo_Guidance_Computer (36,864 words fixed, 2,048 words erasable, 16-bit words)
    // source: https://en.wikipedia.org/wiki/Floppy_disk (3.5-inch HD: 1,474,560 bytes = 1,440 KiB)
    // (36,864 + 2,048) words × 2 bytes = 77,824 bytes = 76 KiB.
    { id: 'apollo', d: 2, q: 'Which holds more?', hi: true, tags: ['moon'],
      a: { label: "Apollo 11's computer memory", n: 76, unit: ' KB', pre: 'about ' },
      b: { label: 'A 3.5-inch floppy disk', n: 1440, unit: ' KB' },
      fact: 'The Apollo Guidance Computer had 38 912 words of memory, about 76 KB. One floppy disk held 1 440 KB.' },
    // source: https://en.wikipedia.org/wiki/Year_2038_problem (19 January 2038)
    // source: https://en.wikipedia.org/wiki/Halley%27s_Comet (next perihelion 28 July 2061)
    { id: 'y2038', d: 2, q: 'Which comes first?', hi: false, tags: ['unix'],
      a: { label: '32-bit Unix time runs out', n: 2038, year: true },
      b: { label: "Halley's Comet comes back", n: 2061, year: true },
      fact: "Signed 32-bit Unix time overflows on 19 January 2038. Halley's Comet next swings past the Sun in July 2061." },
    // source: https://en.wikipedia.org/wiki/Piano (88 keys)
    // source: https://en.wikipedia.org/wiki/Computer_keyboard (the 105-key layout is the norm outside North America)
    { id: 'keys', d: 1, q: 'Which has more keys?', hi: true,
      a: { label: 'A piano', n: 88, unit: ' keys' },
      b: { label: 'A European PC keyboard', n: 105, unit: ' keys' },
      fact: 'A piano has 88 keys. The 105-key keyboard, with the extra key by the left Shift, is the European norm.' },
    // source: https://www.rfc-editor.org/rfc/rfc2324 (418, 1 April 1998)
    // source: https://www.rfc-editor.org/rfc/rfc9110.html (404 Not Found)
    { id: 'teapot', d: 1, q: 'Which code is higher?', hi: true,
      a: { label: 'HTTP Not Found', n: 404 },
      b: { label: "HTTP I'm a teapot", n: 418 },
      fact: "418 I'm a teapot comes from an April Fools' RFC of 1998 about coffee pots on the network." },
    // source: https://en.wikipedia.org/wiki/USB (USB 1.0, 15 January 1996)
    // source: https://en.wikipedia.org/wiki/Bluetooth (1.0 in 1999, named after Harald Bluetooth)
    { id: 'usb', d: 2, q: 'Which came first?', hi: false,
      a: { label: 'USB 1.0', n: 1996, year: true },
      b: { label: 'Bluetooth 1.0', n: 1999, year: true },
      fact: 'USB 1.0 arrived in January 1996. Bluetooth followed in 1999, named after Harald Bluetooth, a Danish king of the 900s.' },
    // source: https://en.wikipedia.org/wiki/Supercell_(company) (founded 14 May 2010, started in Espoo)
    // source: https://en.wikipedia.org/wiki/Wolt (founded 6 October 2014 in Helsinki)
    { id: 'supercell', d: 2, q: 'Which is older?', hi: false,
      a: { label: 'Supercell', n: 2010, year: true },
      b: { label: 'Wolt', n: 2014, year: true },
      fact: 'Supercell started in Espoo in May 2010. Wolt was founded in Helsinki in October 2014.' },
  ];
  for (const x of PAIRS) x.win = (x.a.n > x.b.n) === x.hi ? 0 : 1;

  // What a question compares, as one of six paper symbols on its strip (and on the phone).
  // The first that matches: 'Which came first?' is a calendar leaf, 'Which sold more?' tally marks.
  const SYMBOLS = [
    [/\bolder\b|\bfirst\b/i, 'calendar'], [/faster/i, 'deer'], [/heavier/i, 'weight'], [/colder|north/i, 'thermometer'],
    [/longer|taller|shorter|smaller/i, 'ruler'], [/more/i, 'tally'],
  ];
  const symbolOf = (q) => (SYMBOLS.find(([re]) => re.test(q)) || [null, 'tally'])[1];

  // ---------- Numbers ----------
  const group = (digits) => digits.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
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

  // ---------- Paper ----------
  // The round's own shapes (rt-sleigh, rt-box, rt-box-b, rt-roof) are added to the shapes in
  // rooftop-phone.js, which both pages load; rtShape there gives a symbol's shape.

  // <rt-twine pts> The twine the reindeer pull the sleigh by: a length through the points
  // "x,y x,y ...", given in the element's own box, with a knot at each end.
  if (typeof Parts !== 'undefined' && !customElements.get('rt-twine')) {
    customElements.define('rt-twine', class extends Parts.Piece {
      paint() {
        for (const old of this.querySelectorAll(':scope > .p-twine')) { old.remove(); old.width = 0; old.height = 0; }
        const pts = (this.getAttribute('pts') || '').trim().split(/\s+/).map((p) => p.split(',').map(Number)).filter((p) => p.length === 2);
        if (pts.length < 2) return;
        const R = Paper.RNG(this._seed + 8100);
        const P = Paper.wire(pts, R, 3, 6);
        const bb = Paper.bbox([P]);
        const s = Paper.surface(bb.x0 - 18, bb.y0 - 18, bb.x1 + 18, bb.y1 + 18, Paper.env.scale);
        Paper.twine(s, P, { seed: this._seed + 8400, light: this.light(), w: 4 });
        const last = pts[pts.length - 1];
        Paper.knot(s, pts[0][0], pts[0][1], R, 0.9);
        Paper.knot(s, last[0], last[1], R, 0.9);
        s.c.className = 'p-twine';
        this.prepend(s.c);
      }
    });
  }

  const px = (v) => `${Math.round(v * 10) / 10}px`;
  const tok = (name, or) => Paper.num(name, or);

  // Where everything lies on the table, from the --rt- tokens (rooftop.css), in stage px.
  function geo() {
    const g = {
      W: tok('--tv-w', 1920), ex: tok('--tv-edge-x', 64), T: tok('--tv-token', 66),
      roofTop: tok('--rt-roof-top', 762), floor: tok('--rt-floor', 832),
      sx: tok('--rt-sleigh-x', 320), sw: tok('--rt-sleigh-w', 760), sb: tok('--rt-sleigh-bottom', 812),
      bx: tok('--rt-bank-x', 1100), slot: tok('--rt-slot', 84), brow: tok('--rt-bank-row', 70),
      seatRow: tok('--rt-seat-row', 50), note: tok('--rt-note-top', 866),
    };
    const u = g.sw / 300;                 // the sleigh's shape is 300 by 66 units
    g.st = g.sb - 66 * u;                 // its top, the high back
    g.rim = g.st + 16 * u;                // the top edge of its body: the riders sit in it
    g.seatLo = g.sx + 82 * u;             // where the seats begin, behind the prow
    g.seatHi = g.sx + 290 * u;            // and end, at the back
    g.prow = [g.sx + 22 * u, g.st + 9 * u];
    g.perRow = Math.max(1, Math.floor((g.W - g.ex - g.bx - g.slot / 2 + 2) / g.slot));
    return g;
  }

  // The seats on the sleigh: one row up to seven riders, two from eight on, the back row
  // higher and first in the page, so the front row lies over it. Returns [x, y] for each.
  function seatsOf(g, n) {
    const rows = n > 7 ? 2 : 1;
    const front = rows === 2 ? Math.floor(n / 2) : n;
    const back = n - front;
    const row = (count, r) => {
      const step = Math.min(96, (g.seatHi - g.seatLo) / Math.max(1, count));
      const mid = (g.seatLo + g.seatHi) / 2 + (r ? step / 2 : 0);
      return Array.from({ length: count }, (_, i) => [mid + (i - (count - 1) / 2) * step - g.T / 2, g.rim + 16 - g.T - r * g.seatRow]);
    };
    const backRow = row(back, 1).map((xy) => Object.assign(xy, { back: true }));
    return backRow.concat(row(front, 0));
  }
  // A place in the snowbank: rows of g.perRow on the bank's roof, the second row above and
  // half a place over, so no hat of the row in front hides the initials behind.
  const slotOf = (g, i) => {
    const row = Math.floor(i / g.perRow);
    return [g.bx + (i % g.perRow) * g.slot + (row % 2 ? g.slot / 2 : 0), g.roofTop + 8 - g.T - row * g.brow];
  };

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
      const beats = Kit.beats();
      let stopRoll = () => {};
      try {
        await play(api, esc, beats, (fn) => { stopRoll = fn; });
      } finally {
        stopRoll();
        beats.flush();
      }
    },
  };

  async function play(api, esc, beats, onRoll) {
    const { later, flush } = beats;

    // pid -> { pid, where: 'sleigh'|'bank'|'gone', how, sack, banked, best, roofs, snow, ride, news, seq }
    //   how: why a player is in the snowbank (fell, jumped, dozed, late); banked: presents
    //   banked in the round; best: the biggest sack banked in one go; roofs: roofs
    //   survived on the sleigh; snow: right guesses from the snowbank; ride: banked this ride.
    //   seq: when they came to the snowbank this ride, which keeps their place in it.
    const S = new Map();
    let seq = 0;
    const st = (p) => {
      let s = S.get(p.pid);
      if (!s) {
        s = { pid: p.pid, where: 'bank', how: 'late', sack: 0, banked: 0, best: 0, roofs: 0, snow: 0, ride: 0, seq: seq++,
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
    const bySeq = (a, b) => st(a).seq - st(b).seq;

    // ---------- Rules ----------
    api.show(rtRules());
    api.sound('slideLong');
    // While the card is up and still, the shapes of the roofs to come are traced, one a step,
    // so no roof waits for them and no move of the card does either.
    const warm = [['rt-sleigh', geo().sw], ['reindeer-run', 136], ['rt-box', 72], ['rt-box-b', 60], ['parachute', 120], ['parachute', 54],
      ...['calendar', 'tally', 'ruler', 'deer', 'weight', 'thermometer'].map((n) => [rtShape(n), symbolSize(n)])];
    warm.forEach((one, i) => later(2400 + i * 150, () => Shapes.warm([one])));
    await api.hold(12000);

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
      api.show(rtBoard({ ride, eve, label, crew }));
      api.sound('go');
      for (const p of crew) api.view(p, api.wait(label, eve ? 'All aboard. The piles are double tonight.' : 'All aboard. Your sack is empty.'));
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
          if (s.where === 'gone') Object.assign(s, { where: 'bank', how: 'late', sack: 0, seq: seq++, news: 'Welcome back. Guess from the snowbank until the next ride.' });
        }
        const riders = list.filter((p) => st(p).where === 'sleigh');
        if (!riders.length) break;
        const pile = k * list.length * mult;
        // The least a right guess can bring: everyone is right, or (with one or two aboard) only you are.
        const more = Math.ceil(pile / Math.max(riders.length, LONE_PART));
        const sack = st(riders[0]).sack;
        const pair = pickPair(k);
        const bankers = list.filter((p) => st(p).where !== 'sleigh').sort(bySeq);
        const head = { ride, k, eve, label, pile, mult, sack, riders, bankers, pair };

        // ---------- The question ----------
        const root = api.show(rtRoof(head), {
          after: (scene) => {
            Kit.fitStrip(scene.querySelector('.rt-q'), '.rt-qt');
            for (const card of scene.querySelectorAll('.rt-card')) Kit.fitStrip(card, '.rt-label', { lines: 2, least: 40, leading: 1.1 });
            Kit.fitStrip(scene.querySelector('.rt-say'), 'span', { lines: 1, least: 36, leading: 1.15 });
          },
        });
        const ahead = root ? Kit.ahead(root, rtLaterJobs(root, head)) : null;
        api.sound('pop');
        const got = await api.ask(list, (p) => {
          const s = st(p);
          const rider = s.where === 'sleigh';
          return {
            kind: 'pair',
            prompt: pair.q,
            sym: symbolOf(pair.q),
            items: [pair.a, pair.b].map((x) => ({ label: x.label })),
            role: rider ? 'rider' : 'bank',
            sack: rider ? s.sack : 0,
            riders: riders.length,
            more: rider ? more : 0,
            per: mult,
            news: s.news || '',
            ride,
            rides: RIDES,
            roof: k,
            roofs: ROOFS,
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
          Object.assign(s, { where: 'bank', how: 'jumped', sack: 0, seq: seq++,
            news: `You jumped off and banked ${plural(n, 'present')}. Keep guessing from the snowbank.` });
          notes.set(p.pid, ['Safe landing', `You banked ${plural(n, 'present')}. Now guess from the snowbank.`, 'win']);
        }
        for (const p of out.dozed) {
          const s = st(p);
          const n = s.sack;
          bank(p.pid, n, true);
          Object.assign(s, { where: 'bank', how: 'dozed', sack: 0, seq: seq++,
            news: n > 0 ? `You dozed off and slid down with ${plural(n, 'present')}, all safe. Keep guessing from the snowbank.`
              : 'You dozed off and slid off the sleigh. Keep guessing from the snowbank.' });
          notes.set(p.pid, ['Dozed off', n > 0 ? `You slid off and banked ${plural(n, 'present')}.` : 'You slid off the sleigh. Guess from the snowbank next.', n > 0 ? 'plain' : 'loss']);
        }
        for (const p of out.wrong) {
          const s = st(p);
          const n = s.sack;
          Object.assign(s, { where: 'bank', how: 'fell', sack: 0, seq: seq++,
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
            // A wrong guess from the snowbank costs nothing: a plain slip, not the torn red one of a loss.
            notes.set(p.pid, ['Not this time', 'Still in the snowbank.', 'plain']);
          }
        }
        if (last) delivered = out.right;

        // ---------- The reveal ----------
        let line;
        const lone = alone ? out.right[0].name : '';
        if (out.right.length && last) {
          const n = st(out.right[0]).sack;
          line = alone ? `${lone} delivers Christmas alone and banks ${plural(n, 'present')}.`
            : `${out.right.length} riders deliver Christmas and bank ${plural(n, 'present')} each.`;
        } else if (out.right.length) {
          line = solo ? `${lone} rides on alone and takes a third of the pile, ${plural(share, 'present')}.`
            : alone ? `${lone} alone was right and takes a third of the pile, ${plural(share, 'present')}.`
              : `${out.right.length} riders were right and take ${plural(share, 'present')} each.`;
        } else line = 'Nobody on the sleigh got it right.';
        // names while there are three at most in all, so the line stays one line
        const gone = out.wrong.length + out.jumped.length + out.dozed.length;
        const whoLeft = (list, first) => (gone <= 3 ? api.andList(list.map((p) => p.name)) : first ? `${list.length} ${list.length === 1 ? 'rider' : 'riders'}` : `${list.length}`);
        const fates = [];
        if (out.wrong.length) fates.push(`${whoLeft(out.wrong, !fates.length)} went splash`);
        if (out.jumped.length) fates.push(`${whoLeft(out.jumped, !fates.length)} jumped`);
        if (out.dozed.length) fates.push(`${whoLeft(out.dozed, !fates.length)} dozed off`);
        // what became of the rest, on a line of its own under the roofs
        const fateLine = fates.length ? `${api.andList(fates)}.` : '';

        const newSack = !out.right.length ? null
          : `${plural(st(out.right[0]).sack, 'present')} ${alone ? 'in the sack' : 'in each sack'}`;
        // Anything not cut yet is cut now, while nothing moves, and the reveal is laid out.
        if (ahead) ahead.finish();
        const shown2 = rtReveal(root, { out, lucky, line, fate: fateLine, newSack, win: pair.win });
        api.sound('drumroll');
        const stop = roll(root, pair);
        onRoll(stop);
        if (out.jumped.length) later(300, () => api.sound('whoosh'));
        later(300, () => shown2.jump());
        later(600, () => shown2.doze());
        later(ROLL_MS + 200, () => { api.sound('reveal'); shown2.answer(); });
        later(ROLL_MS + 300, () => shown2.line());
        later(ROLL_MS + 400, () => shown2.stay());
        later(ROLL_MS + 600, () => shown2.fact());
        later(ROLL_MS + 700, () => shown2.fall());
        // Everyone aboard falls off at once: the sleigh crashes. The trombone is for that alone.
        const wipeout = out.wrong.length >= 2 && out.wrong.length === riders.length;
        if (out.wrong.length) later(ROLL_MS + 800, () => api.sound(wipeout ? 'fail' : 'spill'));
        later(ROLL_MS + 1000, () => shown2.burst());
        if (out.right.length) later(ROLL_MS + 1200, () => api.sound('win'));
        later(ROLL_MS + 1400, () => shown2.sack());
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
        ? `${delivered.length <= 3 ? api.andList(delivered.map((p) => p.name)) : `${delivered.length} elves`} banked ${plural(n, 'present')}${delivered.length > 1 ? ' each' : ''}.`
        : `Nobody made it over all ${ROOFS} roofs. ${ride < RIDES ? 'Back on the sleigh for the next ride.' : 'That was the last ride.'}`;
      api.show(rtEnd({ ride, title, sub, won: delivered.length > 0, tally: tally.map((p) => ({ p, n: st(p).ride })) }));
      api.sound('start');
      for (const p of everyone) {
        const s = st(p);
        api.view(p, api.wait(title, `${s.ride ? `You banked ${plural(s.ride, 'present')} this ride.` : 'You banked nothing this ride.'}${ride < RIDES ? ' The next ride starts soon.' : ''}`, s.ride ? 'win' : 'loss'));
      }
      await api.sleep(4000);
    }

    // ---------- Awards ----------
    const people = [...S.values()].map((s) => ({ s, p: api.get(s.pid) })).filter((x) => x.p);
    // Each also goes on the final board, where a tie puts "each" after the number and its
    // word, so the snowbank one says it the other way round there (final).
    const award = (what, key, unit, final = unit) => {
      const top = Math.max(0, ...people.map((x) => x.s[key]));
      const who = top > 0 ? people.filter((x) => x.s[key] === top).map((x) => x.p) : [];
      for (const p of who) api.award?.(what, p.pid, final(top));
      return { what, n: top > 0 ? unit(top) : '', who };
    };
    api.show(rtAwards([
      award('Biggest sack', 'best', (n) => plural(n, 'present')),
      award('Last elf standing', 'roofs', (n) => `${plural(n, 'roof')} survived`),
      award('Best snowbank guesser', 'snow', (n) => plural(n, 'right guess', 'right guesses'), (n) => `${plural(n, 'snowbank')} guessed right`),
    ]));
    api.sound('win');
    for (const { s, p } of people) {
      api.view(p, api.wait('Rooftop Run', s.banked ? `You banked ${plural(s.banked, 'present')}, worth ${points(s.banked)} points.` : 'You banked nothing this round.', s.banked ? 'win' : 'loss'));
    }
    await api.sleep(8000);

    // ---------- The scenes ----------
    // Each scene is drawn here, inside play, where st() knows everyone's state.

    // Boarding: the ride in cut letters and what it is, and everyone in the sleigh with an
    // empty sack. On Christmas Eve a straw sticker says it pays double.
    function rtBoard(o) {
      const line = o.eve ? 'The last ride. Every pile is twice as big.' : `All aboard, with up to ${ROOFS} roofs to go.`;
      return `<div class="p-scene rt rt-board${o.eve ? ' rt-eve' : ''}" style="--candle-x:30%;--candle-y:40%">
        <p-word class="p-title" seed="41">Rooftop Run</p-word>
        ${Kit.corner(RIDES, o.ride - 1, o.eve ? 'The last ride' : `${RIDES} rides`)}
        <div class="rt-mid">
          <p-word class="rt-big" seed="${60 + o.ride}">${esc(o.label)}</p-word>
          <div class="rt-sub p-paint">${esc(line)}</div>
          ${o.eve ? '<p-sticker class="rt-double" seed="5630" tilt="-3">Double piles</p-sticker>' : ''}
        </div>
        ${rtGround({ riders: o.crew, bankers: [], sack: 0 })}
      </div>`;
    }

    // The end of a ride: what happened in cut letters, and what each player banked on a tag
    // with a straw sticker, the most first, in columns of eight.
    function rtEnd(o) {
      const cols = [];
      const most = o.tally.length ? o.tally[0].n : 0;   // the most banked: cut from straw
      o.tally.forEach((x, i) => {
        const c = Math.floor(i / 8);
        (cols[c] = cols[c] || []).push(`<p-tag class="small" player="${esc(x.p.pid)}"${x.n === most ? ' paper="straw"' : ''} seed="${8300 + i * 23}"><span class="name" data-fit="34">${esc(x.p.name)}</span><p-sticker seed="${8601 + i}">+${x.n}</p-sticker></p-tag>`);
      });
      return `<div class="p-scene rt rt-end" style="--candle-x:30%;--candle-y:40%">
        <p-word class="p-title" seed="41">Rooftop Run</p-word>
        ${Kit.corner(RIDES, o.ride, o.ride === RIDES ? 'Christmas Eve is over' : `Ride ${o.ride} of ${RIDES} is over`)}
        <div class="rt-mid">
          <p-word class="rt-big"${o.won ? ' paper="straw"' : ''} seed="${70 + o.ride}">${esc(o.title)}</p-word>
          <div class="rt-sub p-paint">${esc(o.sub)}</div>
          ${cols.length ? `<div class="rt-label2 p-paint">Banked this ride</div>
          <div class="rt-tally">${cols.map((c, k) => `<p-cord dir="column" seed="${8150 + k}">${c.join('')}</p-cord>`).join('')}</div>` : ''}
        </div>
      </div>`;
    }

    // The awards: a straw rosette for each, what it is for on a birch strip, how many on a
    // straw sticker, and the winners on straw tags (three at most, and how many more).
    function rtAwards(list) {
      const rows = list.map((a, i) => {
        const tags = a.who.slice(0, 3).map((p, k) => `<p-tag class="small" player="${esc(p.pid)}" paper="straw" seed="${8400 + i * 31 + k * 7}"><span class="name" data-fit="34">${esc(p.name)}</span></p-tag>`).join('');
        const more = a.who.length > 3 ? `<span class="rt-more p-paint">and ${a.who.length - 3} more</span>` : '';
        return `<div class="rt-award">
          <p-shape class="rt-rosette" name="rosette" size="92" seed="${5900 + i}"${a.who.length ? '' : ' style="visibility:hidden"'}></p-shape>
          <div class="rt-aw">
            <div class="rt-aw-head"><p-sheet class="rt-what" seed="${5910 + i}" tilt="${i % 2 ? 0.5 : -0.4}">${esc(a.what)}</p-sheet>${a.n ? `<p-sticker seed="${5920 + i}" tilt="-2">${esc(a.n)}</p-sticker>` : ''}</div>
            <div class="rt-aw-who">${a.who.length ? `<p-cord seed="${8160 + i}">${tags}</p-cord>${more}` : '<span class="rt-none p-paint">Nobody this time</span>'}</div>
          </div>
        </div>`;
      }).join('');
      return `<div class="p-scene rt rt-awards" style="--candle-x:30%;--candle-y:40%">
        <p-word class="p-title" seed="41">Rooftop Run</p-word>
        ${Kit.corner(RIDES, RIDES, 'Rooftop awards')}
        <div class="rt-list">${rows}</div>
        <div class="rt-rate p-paint">Big sacks pay a little less per present.</div>
      </div>`;
    }

    // The ground of a roof: the roofs, the reindeer on their twine, the sleigh with its
    // riders and what is in their sacks, and the snowbank with the fallen. o: { riders,
    // bankers, sack (presents in each sack), seed }.
    function rtGround(o) {
      const g = geo();
      const u = g.sw / 300;
      // The sleigh flies from roof to roof: the last roof drops away behind the left edge, the
      // reindeer are over the gap, and the sleigh is over the next roof. The roofs are spruce,
      // so the birch sleigh and the riders stand out on them, and the snowbank is snow.
      const roofs = [
        [-40, 150, g.roofTop + 50, 'spruce'], [g.sx + 70, g.bx - g.sx - 30, g.roofTop + 22, 'spruce'], [g.bx - 30, g.W - g.bx + 50, g.roofTop, 'snow'],
      ].map(([x, w, top, paper], i) => `<p-shape class="rt-roof" name="rt-roof" paper="${paper}" seed="${5200 + i * 7}" style="left:${px(x)};top:${px(top - 26)}" w="${w}" h="${g.floor - top + 26}">${i === 2
        ? '<span class="rt-bankname">Snowbank</span><p-stamp class="rt-null" tilt="-3" seed="90">/dev/null</p-stamp>' : ''}</p-shape>`).join('');
      // The wind of the ride: snow streaks trailing back from the reindeer, over the gap and in
      // the sky, each thick where it starts and thin where it ends.
      const wind = [[g.ex + 150, g.roofTop + 4, 190], [g.ex + 40, g.roofTop + 44, 150], [g.ex + 6, g.sb - 196, 250], [g.ex + 120, g.sb - 164, 170], [g.ex + 60, g.sb - 228, 120]]
        .map(([x, y, w], i) => `<p-shape class="rt-wind" name="rt-streak" seed="${5260 + i * 5}" tilt="${i % 2 ? 1.2 : -0.8}" style="left:${px(x)};top:${px(y)}" w="${w}" h="${Math.round(w / 20)}"></p-shape>`).join('');
      // two reindeer, staggered, and the twine from the prow to their shoulders
      const deer = [[g.ex, g.sb - 140], [g.ex + 78, g.sb - 108]];
      const dk = 136 / 124;
      const twine = `${px(g.prow[0])},${px(g.prow[1])} ${deer.slice().reverse().map(([x, y]) => `${px(x + 50 * dk)},${px(y + 46 * dk)}`).join(' ')}`.replace(/px/g, '');
      const herd = deer.map(([x, y], i) => `<p-shape class="rt-deer" name="reindeer-run" size="136" seed="${5300 + i * 11}" tilt="${i ? 1.5 : -2}" style="left:${px(x)};top:${px(y)}"></p-shape>`).join('');
      const sackText = o.sack > 0 ? `${plural(o.sack, 'present')} in each sack` : 'Empty sacks';
      const seats = seatsOf(g, o.riders.length);
      const riders = o.riders.map((p, i) => {
        const [x, y] = seats[i];
        return `<span class="rt-who rt-rider" data-pid="${api.esc(p.pid)}" style="left:${px(x)};top:${px(y)};z-index:${seats[i].back ? 4 : 3}"><p-token player="${api.esc(p.pid)}" on seed="${9100 + i * 13}"></p-token></span>`;
      });
      const bankers = o.bankers.map((p, i) => {
        const s = st(p);
        const [x, y] = slotOf(g, i);
        // on the next roof everyone in the snowbank has found their hat again: a hat tells who it is
        const chute = s.how === 'jumped' ? `<p-shape class="rt-chute down" name="parachute" seed="${5400 + i}"></p-shape>` : '';
        return `<span class="rt-who rt-banked rt-${s.how}" data-pid="${api.esc(p.pid)}" style="left:${px(x)};top:${px(y)};z-index:${5 - Math.floor(i / g.perRow)}">${chute}<p-token player="${api.esc(p.pid)}" on seed="${9300 + i * 13}"></p-token></span>`;
      });
      // riders' back row, then the sleigh's body, so the front row sits in it
      const back = riders.filter((_, i) => seats[i].back).join('');
      const front = riders.filter((_, i) => !seats[i].back).join('');
      return `<div class="rt-ground">
        ${roofs}
        ${wind}
        <rt-twine class="rt-twine" seed="5350" pts="${twine}"></rt-twine>
        ${herd}
        ${back}
        <p-shape class="rt-sleigh" name="rt-sleigh" tilt="-0.4" seed="5100" style="left:${px(g.sx)};top:${px(g.st)};width:${px(g.sw)}"><span class="rt-sack" style="left:${px(84 * u)};width:${px(206 * u)};top:${px(17 * u)};height:${px(22 * u)}"><span class="rt-sack-was">${sackText}</span></span></p-shape>
        ${front}
        ${bankers.join('')}
      </div>`;
    }

    // The roof's pile, a stack of paper presents, one more box for each roof, and a straw
    // sticker with how many there are to share.
    function rtPile(k, pileN) {
      const rows = [[1], [2], [2, 1], [3, 1], [3, 2]][Math.min(ROOFS, k) - 1] || [3, 2];
      let i = 0;
      const boxes = rows.map((count, r) => {
        const kinds = Array.from({ length: count }, (_, j) => ((i + j + r) % 2 ? 'box-b' : 'box'));
        const row = kinds.map((name) => `<p-shape class="rt-box ${name}" name="rt-${name}" seed="${5500 + (i++) * 7}" tilt="${((i * 37) % 7) - 3}"></p-shape>`).join('');
        return `<div class="rt-boxrow">${row}</div>`;
      }).reverse().join('');
      return `<div class="rt-pile"><div class="rt-boxes">${boxes}</div><p-sticker class="rt-share" seed="5600" tilt="-2">${pileN} to share</p-sticker></div>`;
    }

    // One roof while the phones answer (the reveal comes later, on the same scene): the
    // question on its strip with its symbol, the two cards and the pile between them, what
    // to do, and the ground.
    function rtRoof(h) {
      const sym = symbolOf(h.pair.q);
      const card = (side, i) => `<div class="rt-slot rt-slot${i}"><p-sheet class="rt-card" seed="${5700 + i}" tilt="${i ? 0.4 : -0.35}">
          <span class="rt-label">${esc(side.label)}</span><span class="rt-val">?</span></p-sheet></div>`;
      // one line, so the riders' hats have the room under it
      const say = `${h.sack > 0 ? `Pick one, or jump off with ${plural(h.sack, 'present')}.` : 'Pick one. Nobody can jump with an empty sack.'}${h.bankers.length ? ` Snowbank guesses win ${plural(h.mult, 'present')}.` : ''}`;
      return `<div class="p-scene rt rt-roof${h.eve ? ' rt-eve' : ''}" style="--candle-x:24%;--candle-y:40%">
        <p-word class="p-title" seed="41">${h.eve ? 'Christmas Eve' : 'Rooftop Run'}</p-word>
        ${Kit.corner(ROOFS, h.k, h.eve ? `Roof ${h.k} of ${ROOFS}` : `Ride ${h.ride} of ${RIDES}, roof ${h.k} of ${ROOFS}`)}
        <div class="rt-body">
          <p-sheet class="rt-q" torn tilt="-0.3" seed="${5800 + h.k}"><p-shape class="rt-sym" name="${rtShape(sym)}" size="${symbolSize(sym)}" seed="5810"></p-shape><span class="rt-qt">${esc(h.pair.q)}</span></p-sheet>
        </div>
        <div class="rt-pair">${card(h.pair.a, 0)}${rtPile(h.k, h.pile)}${card(h.pair.b, 1)}</div>
        <div class="rt-say p-paint"><span>${esc(say)}</span></div>
        ${rtGround({ riders: h.riders, bankers: h.bankers, sack: h.sack })}
        <div class="rt-later"></div>
      </div>`;
    }

    // The pieces of a roof's reveal, cut while the room answers, each out of sight where it
    // will be: the straw card of the right answer, the fact on the head tonttu's note, a
    // parachute over every rider who has a sack to jump with, and a sticker for each
    // snowbank guess that may be right.
    function rtLaterJobs(root, h) {
      const jobs = [];
      const box = root.querySelector('.rt-later');
      jobs.push(() => {
        const slot = root.querySelector(`.rt-slot${h.pair.win}`);
        const was = slot.querySelector('.rt-card');
        const side = h.pair.win ? h.pair.b : h.pair.a;
        slot.insertAdjacentHTML('beforeend', `<p-sheet class="rt-card rt-gold" paper="straw" seed="${5700 + h.pair.win}" tilt="${h.pair.win ? 0.4 : -0.35}" style="opacity:0.001;font-size:${was.style.fontSize || ''}">
          <span class="rt-label">${esc(side.label)}</span><span class="rt-val">${esc(shown(side, side.n))}</span></p-sheet>`);
      });
      jobs.push(() => {
        box.insertAdjacentHTML('beforeend', `<p-sheet class="rt-fact" paper="spruce" tilt="0.4" seed="${2230 + h.k}" style="opacity:0.001"><span class="rt-ft">${esc(h.pair.fact)}</span></p-sheet>`);
        Kit.fitStrip(box.lastElementChild, '.rt-ft', { lines: 2, least: 36 });
      });
      if (h.sack > 0) {
        for (const who of root.querySelectorAll('.rt-rider')) {
          jobs.push(() => who.insertAdjacentHTML('afterbegin', `<p-shape class="rt-chute up" name="parachute" seed="${5450 + jobs.length}" style="opacity:0.001"></p-shape>`));
        }
      }
      for (const who of root.querySelectorAll('.rt-banked')) {
        jobs.push(() => who.insertAdjacentHTML('beforeend', `<p-sticker class="rt-plus" seed="${5650 + jobs.length}" tilt="-4" style="opacity:0.001">+${h.mult}</p-sticker>`));
      }
      return jobs;
    }

    // The reveal of one roof, laid on its own scene. Returns the beats, each called at its
    // moment: jump(), doze(), answer(), line(), stay(), fact(), fall(), burst(), sack().
    function rtReveal(root, d) {
      const none = { jump() {}, doze() {}, answer() {}, line() {}, stay() {}, fact() {}, fall() {}, burst() {}, sack() {} };
      if (!root || !root.isConnected) return none;
      const here = () => root.isConnected;
      const g = geo();
      const who = new Map([...root.querySelectorAll('.rt-who')].map((el) => [el.dataset.pid, el]));
      const box = root.querySelector('.rt-later');
      // where each rider who leaves the sleigh lands: after the ones already in the snowbank
      let free = root.querySelectorAll('.rt-banked').length;
      const landing = new Map();
      for (const p of [...d.out.jumped, ...d.out.dozed, ...d.out.wrong]) landing.set(p.pid, slotOf(g, free++));
      // chutes for no one who stays aboard
      const jumpers = new Set(d.out.jumped.map((p) => p.pid));
      for (const el of root.querySelectorAll('.rt-rider')) {
        const c = el.querySelector('.rt-chute.up');
        if (c && !jumpers.has(el.dataset.pid)) c.remove();
      }
      for (const el of root.querySelectorAll('.rt-banked')) {
        const s = el.querySelector('.rt-plus');
        if (s && !d.lucky.has(el.dataset.pid)) s.remove();
      }
      // the line that said what to do gives way to what happened, set to fit its two lines
      const say = root.querySelector('.rt-say');
      box.insertAdjacentHTML('beforeend', `<div class="rt-say rt-res p-paint" style="opacity:0"><span>${esc(d.line)}</span></div>`);
      const res = box.lastElementChild;
      Kit.fitStrip(res, 'span', { lines: 1, least: 36, leading: 1.15 });
      let fate = null;
      if (d.fate) {
        box.insertAdjacentHTML('beforeend', `<div class="rt-fate p-paint" style="opacity:0"><span>${esc(d.fate)}</span></div>`);
        fate = box.lastElementChild;
        Kit.fitStrip(fate, 'span', { lines: 1, least: 34, leading: 1.15 });
      }
      // the sacks after the reveal, on a straw sticker over the old words on the sleigh
      const sackBox = root.querySelector('.rt-sack');
      let sticker = null;
      if (d.newSack) {
        sackBox.insertAdjacentHTML('beforeend', `<p-sticker class="rt-sack-new" seed="5620" tilt="-1.5" style="opacity:0.001">${esc(d.newSack)}</p-sticker>`);
        sticker = sackBox.lastElementChild;
      }
      // A rider goes from the seat to the snowbank: the place it lands is where it rests, and
      // the move shows it coming from the seat. cls: how it lies there.
      const leave = (p, cls, steps, then) => {
        const el = who.get(p.pid);
        const to = landing.get(p.pid);
        if (!el || !to) return Promise.resolve();
        const dx = parseFloat(el.style.left) - to[0];
        const dy = parseFloat(el.style.top) - to[1];
        el.classList.remove('rt-rider');
        el.classList.add('rt-banked', cls);
        el.style.left = px(to[0]);
        el.style.top = px(to[1]);
        el.style.zIndex = '6';
        return Motion.from(el, dx, dy, steps, { lift: 6 }).then(() => { if (then && here()) then(el); });
      };
      return {
        // Riders who jumped float down under their parachutes, and fold them up on landing.
        jump() {
          if (!here()) return;
          for (const p of d.out.jumped) {
            const c = who.get(p.pid) && who.get(p.pid).querySelector('.rt-chute');
            if (c) c.style.opacity = '';
            leave(p, 'rt-jumped', 14, (el) => { const ch = el.querySelector('.rt-chute'); if (ch) { ch.classList.remove('up'); ch.classList.add('down'); } });
          }
        },
        // Riders who dozed off slide down, lying on their side.
        doze() { if (here()) for (const p of d.out.dozed) leave(p, 'rt-dozed', 12); },
        // The right answer: its straw card is laid over it. The other card goes quiet.
        answer() {
          if (!here()) return;
          Motion.vanish(say);
          Kit.bring(root.querySelector('.rt-gold'), 0, 'stick');
          const other = root.querySelector(`.rt-slot${1 - d.win} .rt-card`);
          if (other) other.classList.add('rt-quiet');
        },
        line() {
          if (!here()) return;
          res.style.opacity = '';
          if (fate) { fate.style.opacity = ''; Motion.appear(fate, 3); }
        },
        // Riders who were right hop in their seats. Right guesses from the snowbank get a sticker.
        stay() {
          if (!here()) return;
          for (const p of d.out.right) { const el = who.get(p.pid); if (el) Motion.hop(el.querySelector('p-token')); }
          for (const pid of d.lucky) { const el = who.get(pid); if (el) Kit.bring(el.querySelector('.rt-plus'), 0, 'stick'); }
        },
        fact() { if (here()) Kit.bring(box.querySelector('.rt-fact'), 0); },
        // Riders who were wrong fall, and their hats are knocked off.
        fall() {
          if (!here()) return;
          for (const p of d.out.wrong) {
            const el = who.get(p.pid);
            const t = el && el.querySelector('p-token');
            leave(p, 'rt-fell', 9, () => { if (t) t.removeAttribute('on'); });
          }
        },
        // The pile goes into the sacks: each present flies to the sleigh. With nobody right it stays.
        burst() {
          if (!here() || !d.newSack) return;
          const share = root.querySelector('.rt-share');
          if (share) Motion.vanish(share, 4);
          const zoom = root.getBoundingClientRect().width / root.offsetWidth || 1;
          const sl = root.querySelector('.rt-sleigh').getBoundingClientRect();
          const tx = sl.left + sl.width * 0.55;
          const ty = sl.top + sl.height * 0.3;
          [...root.querySelectorAll('.rt-box')].forEach((b, i) => {
            const r = b.getBoundingClientRect();
            fly(b, (tx - (r.left + r.width / 2)) / zoom, (ty - (r.top + r.height / 2)) / zoom, i);
          });
        },
        // What is in each sack now, on a straw sticker. With nobody left aboard, the words say so.
        sack() {
          if (!here()) return;
          // the riders still aboard close up, on seats for as many as they are now
          const seats = seatsOf(g, d.out.right.length);
          d.out.right.forEach((p, i) => {
            const el = who.get(p.pid);
            if (!el) return;
            const [x, y] = seats[i];
            const dx = parseFloat(el.style.left) - x;
            const dy = parseFloat(el.style.top) - y;
            if (Math.abs(dx) + Math.abs(dy) < 1) return;
            el.style.left = px(x);
            el.style.top = px(y);
            el.style.zIndex = seats[i].back ? '4' : '3';
            Motion.from(el, dx, dy, 6);
          });
          const was = root.querySelector('.rt-sack-was');
          if (sticker) { if (was) Motion.vanish(was); Kit.bring(sticker, 0, 'stick'); return; }
          if (was) was.textContent = 'Nobody aboard';
        },
      };
    }

    // The two numbers roll up like counters on the cards, at the same speed, so the smaller
    // one stops first, 12 times a second. Returns a function that stops the roll and shows
    // the final numbers.
    function roll(root, pair) {
      const from = rollFrom(pair);
      const sides = [pair.a, pair.b];
      const span = Math.max(...sides.map((x) => Math.abs(x.n - from))) || 1;
      const spots = sides.map((_, i) => (root && root.isConnected ? root.querySelector(`.rt-slot${i} .rt-card:not(.rt-gold) .rt-val`) : null));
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
          const text = x >= 1 ? shown(side, side.n) : shown(side, from + (side.n - from) * eased);
          if (spot.textContent !== text) spot.textContent = text;
        });
        return done;
      };
      // A new figure every frame, so the numbers roll smoothly.
      let timer = 0;
      const frame = () => { timer = paint(false) ? 0 : requestAnimationFrame(frame); };
      timer = paint(false) ? 0 : requestAnimationFrame(frame);
      let stopped = false;
      return () => {
        if (stopped) return;
        stopped = true;
        cancelAnimationFrame(timer);
        paint(true);
      };
    }
  }

  // A piece flies to dx, dy away in a short arc and is gone: a present going into the sacks.
  function fly(el, dx, dy, lead) {
    if (!el || !el.isConnected) return;
    el.style.opacity = '0';
    if (Motion.still()) return;
    const base = el.rest ? el.rest() : '';
    const rest = base && base !== 'none' ? `${base} ` : '';
    Motion.play(el, Motion.frames(7, (p) => ({
      transform: `translate(${(dx * p).toFixed(1)}px, ${(dy * p - 90 * Math.sin(Math.PI * p)).toFixed(1)}px) ${rest}rotate(${(-25 * p).toFixed(1)}deg) scale(${(1 - 0.35 * p).toFixed(3)})`,
      opacity: p < 1 ? 1 : 0,
    }), lead, false));
  }

  // A symbol is about as tall as the strip's words, whatever its shape.
  function symbolSize(name) {
    const sh = Shapes.get(rtShape(name));
    return sh ? Math.round(Math.min(112, 84 * sh.w / sh.h)) : 84;
  }

  // ---------- Scenes that need no one's state ----------

  // The rules card (plan 3.2, Kit.rulesCard): three tags on one twine, the points on straw
  // stickers, the screen's one stamp, and the sleigh and its reindeer on the right.
  function rtRules() {
    const card = Kit.rulesCard({
      cls: 'rt rt-rules',
      title: 'Rooftop Run',
      corner: Kit.corner(RIDES, 0, `${RIDES} rides`),
      lead: "Santa is load testing the sleigh, and you're the load.",
      rules: ['Guess right to stay aboard and share the presents.', 'A wrong guess drops you in the snow, sack and all.', "Jump off while you're ahead to keep your sack."],
      stamp: 'LOAD TEST',
      stampInk: true,
      points: ['A lone survivor takes a third', 'The last ride has double piles'],
      seed: 500,
      propHtml: `<div class="rt-team">
      <p-shape class="rt-deer" name="reindeer-run" seed="5301" tilt="-2"></p-shape>
      <p-shape class="rt-deer rt-deer2" name="reindeer-run" seed="5312" tilt="1.5"></p-shape>
      <p-shape class="rt-sleigh" name="rt-sleigh" seed="5101" tilt="-0.4"></p-shape>
    </div>`,
    });
    return card;
  }

})();
