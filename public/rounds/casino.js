// Korvatunturi's Casino: an estimation round crossed with a casino.
// Every question has a number for an answer. Players guess it, pick an error
// bar and bet part of their Christmas spirit (everyone starts with 100).
// The truth inside the bar wins the bet times the bar's multiplier; outside, the
// bet is lost. A narrower bar pays more. At the end Santa publishes the room's
// calibration report, and the spirit becomes points.
// The phone view for the bets is the kind 'bet' (casino-phone.js).
//
// In paper (plan 5.1), built as Santa's Census is (census.js explains how):
// - The rules card is the round kit's, with the five bars laid along the bottom: each a
//   birch card with its cut shape (star, bauble, stocking, sack, sleigh), its name, what it
//   pays, and an error bar printed in ink that is as wide as the bar is.
// - A question lies on a torn birch strip, with a paper symbol for what it asks: a calendar
//   leaf for a year, tally marks for a count, a ruler for metres. Under it, the five cards
//   again, with the range each makes.
// - The reveal puts everyone's range on one axis, a birch strip each, with the player's hat
//   and name. The truth drops in as a straw straw, with the answer on a straw sticker over
//   it. A range the truth lands in gets a straw strip laid over it and a straw sticker with
//   the win. A range it misses is toned down, and a torn lingonberry sticker says the loss.
//   The fact comes last, as the head tonttu's note, laid over the question.
// - Santa's calibration report is a birch sheet with a stamp, the verdict is the head
//   tonttu's note, and the awards for a win are straw rosettes. An award for a loss has its
//   title on birch like the rest, and the loss on a lingonberry sticker beside it: red is for
//   losses here, and for nothing else.
// - Cashing out hangs everyone's name tag on twine, with the points on a straw sticker.
// Everything stays above y 830 while the phones answer, so the 250 px foot is clear. Every
// sound plays where it always has. The round's own shapes (cs-star, cs-chip and the rest) are
// added to the library in casino-phone.js, which the TV loads too. Numbers are written the
// game's one way (Parts.figure). The look is casino.css.
// Every class of its own starts with cs-.
'use strict';

(() => {
  const START = 100; // the Christmas spirit everyone starts with
  const FLOOR = 10; // Santa's bailout tops anyone below this back up to it
  const CAP = 800; // the house limit on the points the spirit turns into
  const ASK_S = 40;
  const RULES_MS = 12000;
  const REVEAL_MS = 15000;
  const CHIPS = [0, 10, 25, 50, 75, 100]; // the bets a phone offers, in % of your spirit
  const COUNT_MAX = 999999999999; // twelve digits on the phone's keypad
  const YEAR_MAX = 2099;
  const PER_GAME = { count: 3, year: 2 };

  // The error bars, narrowest first. A count bar is a factor around the guess,
  // kept as fractions so the ends come out exact; a year bar is ± whole years.
  // gain = multiplier − 1, what a winning bet adds.
  // need: the share of picks that must land inside for the bar to break even.
  // shape: its paper cut-out (added to the library in casino-phone.js).
  const BARS = [
    { name: 'Star', shape: 'cs-star', mult: 10, gain: [9, 1], lo: [19, 20], hi: [21, 20], years: 1, span: '±5 %', need: '1 in 10' },
    { name: 'Bauble', shape: 'cs-bauble', mult: 4, gain: [3, 1], lo: [3, 4], hi: [5, 4], years: 5, span: '±25 %', need: '1 in 4' },
    { name: 'Stocking', shape: 'cs-stocking', mult: 2, gain: [1, 1], lo: [1, 2], hi: [2, 1], years: 15, span: '÷2 to ×2', need: '1 in 2' },
    { name: 'Sack', shape: 'cs-sack', mult: 1.5, gain: [1, 2], lo: [1, 5], hi: [5, 1], years: 40, span: '÷5 to ×5', need: '2 in 3' },
    { name: 'Sleigh', shape: 'cs-sleigh', mult: 1.2, gain: [1, 5], lo: [1, 20], hi: [20, 1], years: 100, span: '÷20 to ×20', need: '5 in 6' },
  ];
  const yearSpan = (b) => `±${b.years} ${b.years === 1 ? 'year' : 'years'}`;

  // The questions. truth is a band [lo, hi] where sources differ (a guess's
  // range wins if it overlaps any of it); say is how the TV reads the truth out.
  // Each game plays three counts and two years, never two with the same topic.
  // Every number and fact is checked against the source in the comment.
  const QUESTIONS = [
    // ---------- Years ----------
    // https://en.wikipedia.org/wiki/Christmas_card (commissioned by Henry Cole, designed by J. C. Horsley, London 1843; sold for a shilling each)
    { key: 'card', mode: 'year', truth: [1843, 1843], say: '1843',
      ask: 'In what year did the first Christmas cards go on sale, in London?',
      fact: 'Henry Cole ordered the design from the artist John Callcott Horsley, and each card cost a shilling.' },
    // https://en.wikipedia.org/wiki/Jingle_Bells (published 16 September 1857 as "The One Horse Open Sleigh")
    // https://airandspace.si.edu/stories/editorial/tom-staffords-jingle-bells-and-wally-schirras-harmonica (Gemini 6, 16 December 1965)
    { key: 'jingle', mode: 'year', truth: [1857, 1857], say: '1857',
      ask: 'In what year was "Jingle Bells" first published?',
      fact: 'Its first title was "The One Horse Open Sleigh". In December 1965 two astronauts played it in orbit on a harmonica and sleigh bells.' },
    // https://en.wikipedia.org/wiki/Rudolph_the_Red-Nosed_Reindeer (Robert L. May, 1939, for Montgomery Ward; 2.4 million copies the first year)
    { key: 'rudolph', mode: 'year', topic: 'deer', truth: [1939, 1939], say: '1939',
      ask: 'In what year was Rudolph the Red-Nosed Reindeer created?',
      fact: 'Robert L. May wrote him for the Montgomery Ward department store, which gave away 2.4 million copies of the booklet that year.' },
    // https://en.wikipedia.org/wiki/SMS (first SMS, "Merry Christmas", 3 December 1992, Neil Papworth, from a computer to a handset)
    { key: 'sms', mode: 'year', truth: [1992, 1992], say: '1992',
      ask: 'The first text message ever sent said "Merry Christmas". In what year?',
      fact: "Neil Papworth typed it on a computer on 3 December, and it went to a colleague's handset." },
    // https://en.wikipedia.org/wiki/Apollo_8 (Christmas Eve 1968 broadcast from lunar orbit; read from Genesis; most watched TV programme at the time)
    { key: 'apollo8', mode: 'year', topic: 'apollo', truth: [1968, 1968], say: '1968',
      ask: 'In what year did astronauts send a Christmas Eve message to Earth while circling the Moon?',
      fact: 'The Apollo 8 crew read from the Book of Genesis. It was the most watched TV broadcast ever at the time.' },
    // https://yle.fi/a/3-9323450 ("Joulupukin asuinpaikan eli Korvatunturin keksi vuonna 1927 Yleisradion Lastentunti-lähetyksen vetäjä Markus Rautio eli Markus-setä")
    // https://fi.wikipedia.org/wiki/Markus_Rautio
    { key: 'markus', mode: 'year', topic: 'korva', truth: [1927, 1927], say: '1927',
      ask: 'In what year did Markus-setä tell children on Finnish radio that Santa lives on Korvatunturi?',
      fact: "Markus Rautio, known as Markus-setä, hosted the children's hour on Yleisradio." },
    // https://en.wikipedia.org/wiki/Christmas_lights (Edward H. Johnson, December 1882, New York, 80 red, white and blue bulbs)
    { key: 'lights', mode: 'year', topic: 'lights', truth: [1882, 1882], say: '1882',
      ask: 'In what year did the first Christmas tree with electric lights shine?',
      fact: 'Edward H. Johnson, who worked with Edison, wired 80 red, white and blue bulbs by hand at his home in New York.' },
    // https://en.wikipedia.org/wiki/Christmas_Tree_EXEC (December 1987; drew a tree, mailed itself to the contacts file; REXX; EARN, BITNET, VNET)
    { key: 'worm', mode: 'year', truth: [1987, 1987], say: '1987',
      ask: 'A worm drew a Christmas tree on your screen, then mailed itself to all your contacts and jammed networks worldwide. In what year?',
      fact: "A student wrote Christmas Tree EXEC in REXX. It spread over BITNET, EARN and IBM's network." },
    // https://en.wikipedia.org/wiki/Silent_Night (first performed Christmas Eve 1818, Oberndorf; words Joseph Mohr, music Franz Xaver Gruber)
    { key: 'silent', mode: 'year', truth: [1818, 1818], say: '1818',
      ask: 'In what year was "Silent Night" first sung?',
      fact: 'Joseph Mohr wrote the words and Franz Xaver Gruber the tune. It was first heard on Christmas Eve in Oberndorf, Austria.' },
    // https://en.wikipedia.org/wiki/A_Visit_from_St._Nicholas (first published anonymously in the Troy Sentinel, 23 December 1823)
    { key: 'twas', mode: 'year', truth: [1823, 1823], say: '1823',
      ask: 'In what year was the poem "The Night Before Christmas" first published?',
      fact: "It appeared with no author's name in the Troy Sentinel, a New York newspaper, on 23 December." },
    // https://santaclausvillage.info/news/first-building-of-santa-claus-village-roosevelt-cottage-turns-75/ (built summer 1950 in two weeks; visit 11 June 1950; now a souvenir shop)
    { key: 'roosevelt', mode: 'year', topic: 'village', truth: [1950, 1950], say: '1950',
      ask: 'Santa Claus Village began with a cabin built at the Arctic Circle for a visit by Eleanor Roosevelt. In what year?',
      fact: 'Builders finished it in about two weeks, and she visited on 11 June. Today the cabin is a souvenir shop.' },
    // https://en.wikipedia.org/wiki/Nativity_scene ("organized by Francis of Assisi in 1223 in the Italian town of Greccio")
    { key: 'greccio', mode: 'year', truth: [1223, 1223], say: '1223',
      ask: 'In what year did Francis of Assisi put on the first nativity scene with live actors?',
      fact: 'He staged it in the small Italian town of Greccio.' },
    // https://en.wikipedia.org/wiki/Charlemagne (crowned emperor in Rome by Pope Leo III on 25 December 800)
    { key: 'charlemagne', mode: 'year', topic: 'crown', truth: [800, 800], say: '800',
      ask: 'Charlemagne was crowned emperor in Rome on Christmas Day. In what year?',
      fact: 'Pope Leo III crowned him in Rome, on 25 December.' },
    // https://en.wikipedia.org/wiki/William_the_Conqueror ("crowned at Westminster Abbey on Christmas Day 1066"; Battle of Hastings "on 14 October 1066", 72 days before)
    { key: 'william', mode: 'year', topic: 'crown', truth: [1066, 1066], say: '1066',
      ask: 'William the Conqueror was crowned King of England on Christmas Day. In what year?',
      fact: 'The coronation was at Westminster Abbey, a little over ten weeks after the Battle of Hastings.' },

    // ---------- Counts ----------
    // https://en.wikipedia.org/wiki/The_Twelve_Days_of_Christmas_(song) ("a total of 364 items by the twelfth day", gifts repeated in full each verse)
    { key: 'gifts', mode: 'count', unit: 'gifts', truth: [364, 364], say: '364 gifts',
      ask: 'In the song The Twelve Days of Christmas, how many gifts arrive in total, counting every gift in every verse?',
      fact: 'Day twelve alone brings 78. All twelve days add up to 364, one short of a year.' },
    // https://www.guinnessworldrecords.com/world-records/best-selling-single ("an estimated 50 million copies worldwide")
    // https://en.wikipedia.org/wiki/White_Christmas_(song) (Irving Berlin; first sung by Crosby on the radio on Christmas Day 1941)
    { key: 'white', mode: 'count', unit: 'copies', truth: [50e6, 50e6], say: 'about 50 million',
      ask: "Guinness World Records says Bing Crosby's \"White Christmas\" is the best-selling single of all time. About how many copies?",
      fact: 'Irving Berlin wrote it, and Crosby first sang it on the radio on Christmas Day 1941.' },
    // https://fi.wikipedia.org/wiki/Suomen_järvet ("yli viiden aarin järvet ... 187 888", "yli hehtaarin ... 56 000", citing the Finnish Environment Institute)
    // https://finland.fi/?p=16769 ("187,888 Number of lakes in Finland")
    { key: 'lakes', mode: 'count', unit: 'lakes', truth: [187888, 187888], say: '187 888 lakes',
      ask: 'How many lakes does Finland have, counting every lake larger than 500 m²?',
      fact: 'Count only the lakes larger than one hectare and you get about 56 000.' },
    // https://paliskunnat.fi/py/wp-content/uploads/2026/07/Porotalouden-tilastokatsaus-2024-2025.pdf (179 509 live reindeer at the end of 2024–2025; cap 203 700)
    // https://paliskunnat.fi/reindeer/wp-content/uploads/2020/09/Reindeer_2020.pdf ("Around 200,000 live reindeer remain ... after the round-ups")
    { key: 'reindeer', mode: 'count', topic: 'deer', unit: 'reindeer', truth: [179509, 200000], say: '180 000 to 200 000',
      ask: "About how many reindeer do Finland's herders keep through the winter, after the autumn round-ups?",
      fact: 'In spring 2025 there were exactly 179 509, under the legal cap of 203 700.' },
    // https://en.wikipedia.org/wiki/Kalevala (1849 edition: 22,795 verses in 50 poems; 1835 edition: 12,078 verses)
    { key: 'kalevala', mode: 'count', unit: 'lines', truth: [22795, 22795], say: '22 795 lines',
      ask: "How many lines of verse are in the Kalevala, Finland's national epic, in its 1849 edition?",
      fact: "Elias Lönnrot's 1849 edition has 50 poems. His first edition, in 1835, had 12 078 lines." },
    // https://en.wikipedia.org/wiki/Apollo_Guidance_Computer ("2,048 words of erasable magnetic-core memory and 36,864 words of read-only core rope memory"; 16-bit words incl. parity)
    { key: 'agc', mode: 'count', topic: 'apollo', unit: 'words', truth: [2048, 2048], say: '2 048 words',
      ask: 'The Apollo Guidance Computer flew astronauts to the Moon. How many words of erasable memory (its RAM) did it have?',
      fact: 'Its programs sat in 36 864 words of read-only core rope memory. A word was 16 bits, one of them for parity.' },
    // https://en.wikipedia.org/wiki/Korvatunturi (486 m above sea level; the name means "Ear Fell"; the ear shape lets Father Christmas hear every child)
    { key: 'korva', mode: 'count', topic: 'korva', unit: 'metres', truth: [486, 486], say: '486 metres',
      ask: 'How high is Korvatunturi, the fell where Santa lives, in metres above sea level?',
      fact: `The name means "Ear Fell". The story goes that its ear shape lets Santa hear every child's wish.` },
    // https://www.census.gov/about/history/stories/monthly/2019/december-2019.html (2.4 million copies in the 1939 holiday season)
    // https://blogs.library.duke.edu/rubenstein/2017/12/18/new-acquisition-famous-reindeer/ ("nearly 2.5 million")
    { key: 'booklet', mode: 'count', topic: 'deer', unit: 'copies', truth: [2.4e6, 2.5e6], say: '2.4 to 2.5 million',
      ask: 'In 1939 a department store gave away a booklet about a new reindeer called Rudolph. How many copies that first season?',
      fact: 'Montgomery Ward handed it to its Christmas shoppers. One of its copywriters, Robert L. May, wrote the story.' },
    // https://www.posti.fi/en/latest-news-at-posti/20210917_joulupukin_paaposti_avataan_taas_en ("nearly half a million letters" each year)
    // https://www.upu.int/en/news/2011/12/letters-to-santa-claus-prove-a-big-hit ("Annually ... 700,000 letters from 198 countries")
    // https://www.posti.com/en/news-and-releases/2024-santa-claus-main-post-office-opens-up-a-view-of-childrens-wishes (more than 200 countries)
    { key: 'letters', mode: 'count', topic: 'village', unit: 'letters a year', truth: [450000, 700000], say: '450 000 to 700 000 a year',
      ask: 'About how many letters a year does the Santa Claus Main Post Office in Rovaniemi receive?',
      fact: 'Posti says nearly half a million a year, while the Universal Postal Union put it at 700 000. They come from over 200 countries.' },
    // https://en.wikipedia.org/wiki/Christmas_lights ("hand-wired with 80 red, white and blue electric incandescent light bulbs", about the size of walnuts)
    { key: 'bulbs', mode: 'count', topic: 'lights', unit: 'bulbs', truth: [80, 80], say: '80 bulbs',
      ask: 'The first Christmas tree lit by electricity shone in New York in 1882. How many bulbs did it have?',
      fact: 'Edward H. Johnson wired them by hand in red, white and blue, each about the size of a walnut.' },
  ];

  // ---------- The maths (also used by the tests) ----------
  // The range a guess makes with bar k, in whole numbers, both ends included.
  // For a whole-number guess the exact ends are never closer than 1/20 to a
  // whole number unless they are one, so ceil and floor are safe.
  function range(mode, guess, k) {
    const b = BARS[k];
    if (mode === 'year') return [guess - b.years, guess + b.years];
    return [Math.ceil((guess * b.lo[0]) / b.lo[1]), Math.floor((guess * b.hi[0]) / b.hi[1])];
  }
  // Inside means any overlap with the truth's band.
  const inside = (lo, hi, truth) => lo <= truth[1] && hi >= truth[0];
  // pct % of your spirit on bar k. Inside wins bet × (multiplier − 1), outside loses
  // the bet, and Santa's bailout tops anyone below FLOOR back up to it.
  function settle(spirit, pct, k, hit) {
    const bet = Math.round((spirit * pct) / 100);
    const [n, d] = BARS[k].gain;
    const win = hit && bet > 0 ? Math.max(1, Math.round((bet * n) / d)) : 0;
    let after = hit ? spirit + win : spirit - bet;
    const bailout = after < FLOOR;
    if (bailout) after = FLOOR;
    return { bet, win, after, bailout };
  }
  // The spirit as points: rounded to 10, up to the house limit.
  const points = (spirit) => Math.min(CAP, Math.round(spirit / 10) * 10);

  // Three counts and two years, no topic twice, in the order count, year, count, year, count.
  function pickSet(shuffle) {
    const used = new Set();
    const take = (mode) => {
      const out = [];
      for (const q of shuffle(QUESTIONS.filter((x) => x.mode === mode))) {
        if (out.length >= PER_GAME[mode]) break;
        if (q.topic && used.has(q.topic)) continue;
        if (q.topic) used.add(q.topic);
        out.push(q);
      }
      return out;
    };
    const counts = take('count');
    const years = take('year');
    const order = [];
    while (counts.length || years.length) {
      if (counts.length) order.push(counts.shift());
      if (years.length) order.push(years.shift());
    }
    return order;
  }

  // ---------- Formatting ----------
  // A number the one way the game writes them (Parts.figure): 4 350, with a narrow no-break
  // space. fmt leaves the sign out; sign(n) writes +1 200 or −40. (The sim loads this file
  // without the paper parts, and gets the same digits.)
  const SP = '\u202f';
  const fmt = (n) => (typeof Parts !== 'undefined' ? Parts.figure(Math.abs(n)) : String(Math.round(Math.abs(n))).replace(/\B(?=(\d{3})+(?!\d))/g, SP));
  const sign = (n) => (typeof Parts !== 'undefined' ? Parts.figure(n, true) : `${n < 0 ? '\u2212' : '+'}${fmt(n)}`);
  // The ink the bars are printed in on the cards: a shape's paper set to the ink's colour.
  const csInk = () => Paper.token('--ink');
  // "187 888" in a text keeps its digits together on one line.
  const nb = (s) => String(s).replace(/(\d) (?=\d{3}\b)/g, `$1${SP}`);
  // Axis labels: 1 000, 100 000, 2 million, 1 billion.
  function short(n) {
    for (const [u, w] of [[1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million']]) {
      if (n >= u) return `${+(n / u).toPrecision(3)} ${w}`;
    }
    return fmt(n);
  }

  // ---------- Test players ----------
  // The question in play, so test players on the TV can guess believably.
  // (The sim loads this file on its own, where it stays null.)
  let current = null;
  const normal = () => (Math.random() + Math.random() + Math.random() + Math.random() - 2) / 0.5774;

  // A number, or a string of one; anything else (null, true, []) is not a number here.
  const toNum = (v) => (typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN);

  KINDS.bet = {
    clean(value, view) {
      if (!value || typeof value !== 'object') return undefined;
      const guess = Math.round(toNum(value.guess));
      const bar = toNum(value.bar);
      const bet = toNum(value.bet);
      if (!Number.isFinite(guess) || guess < view.min || guess > view.max) return undefined;
      if (!Number.isInteger(bar) || bar < 0 || bar >= BARS.length) return undefined;
      if (!Number.isInteger(bet) || bet < 0 || bet > 100) return undefined;
      return { guess, bar, bet };
    },
    bot(view) {
      let guess;
      if (current && current.key === view.key) {
        const mid = (current.truth[0] + current.truth[1]) / 2;
        guess = view.mode === 'year' ? mid + normal() * 30 : mid * Math.exp(normal() * 1.1);
      } else if (view.mode === 'year') {
        guess = view.min + Math.random() * (view.max - view.min);
      } else {
        const a = Math.log(view.min);
        guess = Math.exp(a + Math.random() * (Math.log(view.max) - a));
      }
      guess = Math.max(view.min, Math.min(view.max, Math.round(guess)));
      const chips = view.chips || CHIPS;
      return { guess, bar: Math.floor(Math.random() * BARS.length), bet: chips[Math.floor(Math.random() * chips.length)] };
    },
  };

  // ---------- The TV ----------
  const W = 854; // px of the reveal's axis
  // The reveal's columns, left to right: who (the hat and a 16-letter name), the axis, the
  // bet ("1 234 on ×10" at 34 px) and what came of it (a sticker).
  const COL = { left: 64, who: 500, bet: 200, out: 190, gap: 16 };
  const AXIS = COL.left + COL.who + COL.gap; // where the axis starts on the table

  // Where values sit on the reveal's axis: log for counts, linear for years.
  function makeAxis(q, rows) {
    const ends = [q.truth[0], q.truth[1]];
    for (const r of rows) ends.push(r.lo, r.hi);
    const year = q.mode === 'year';
    const f = year ? (v) => v : (v) => Math.log10(Math.max(1, v));
    let lo = Math.min(...ends.map(f));
    let hi = Math.max(...ends.map(f));
    // Keep the truth in view: someone's wild guess must not squash everyone else. The chart
    // reaches four times as far from the truth as the middle guess is, and that guess's range
    // and anyone further out run off it, with a torn end or an arrow.
    const mid = f(q.truth[0]) / 2 + f(q.truth[1]) / 2;
    const far = rows.map((r) => Math.abs(f(r.guess) - mid)).sort((a, b) => a - b);
    const typical = far.length ? far[Math.floor(far.length / 2)] : 0;
    const reach = Math.max(year ? 40 : 1, Math.min(year ? 700 : 4, typical * 4));
    lo = Math.max(lo, f(q.truth[0]) - reach);
    hi = Math.min(hi, f(q.truth[1]) + reach);
    const least = year ? 40 : 1;
    if (hi - lo < least) {
      const mid = (lo + hi) / 2;
      lo = mid - least / 2;
      hi = mid + least / 2;
    }
    const pad = (hi - lo) * 0.05;
    lo -= pad;
    hi += pad;
    const x = (v) => ((f(v) - lo) / (hi - lo)) * W;
    // Labels must not touch: 34 px text is about 17 px a character.
    const fits = (a, b) => Math.abs(x(a.v) - x(b.v)) >= Math.max(120, ((a.label.length + b.label.length) * 17) / 2 + 30);
    const ticks = [];
    if (year) {
      const step = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500].find((s) => (hi - lo) / s <= 6) || 1000;
      for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) if (v >= 1) ticks.push({ v, label: String(v) });
    } else {
      // Every decade, or every second or third one if the labels would touch…
      const decades = (k) => {
        const out = [];
        for (let e = Math.ceil(lo); e <= hi; e++) if (e >= 0 && e % k === 0) out.push({ v: 10 ** e, label: short(10 ** e) });
        return out;
      };
      let k = 1;
      while (k < 4 && decades(k).some((t, i, all) => i > 0 && !fits(all[i - 1], t))) k++;
      ticks.push(...decades(k));
      // …and 2× and 5× in between when there are few.
      if (ticks.length < 3) {
        for (let e = Math.floor(lo); e <= Math.ceil(hi); e++) {
          for (const m of [5, 2]) {
            const t = { v: m * 10 ** e, label: short(m * 10 ** e) };
            if (t.v >= 1 && f(t.v) >= lo && f(t.v) <= hi && ticks.every((o) => fits(o, t))) ticks.push(t);
          }
        }
      }
    }
    ticks.sort((a, b) => a.v - b.v);
    return { x, ticks };
  }

  const clampPx = (v) => Math.max(0, Math.min(W, v));
  const px = (v) => `${Math.round(v * 10) / 10}px`;
  // What a question asks for, as a paper symbol on its strip.
  const symOf = (q) => (q.mode === 'year' ? 'calendar' : q.unit === 'metres' ? 'ruler' : 'tally');
  // How wide each bar's printed error bar is on its card, narrowest first.
  const WIDE = [5, 16, 36, 62, 100];
  const TILTS = [-0.6, 0.4, -0.3, 0.5, -0.4];

  // The round's own shapes are added in casino-phone.js, which the phone loads. When index.html
  // doesn't load it, the TV loads it here, once, when the round first runs.
  let csReady = null;
  function loadShapes() {
    if (!csReady) {
      csReady = Shapes.get('cs-chip') ? Promise.resolve(true) : new Promise((resolve) => {
        const s = document.createElement('script');
        s.src = 'rounds/casino-phone.js';
        s.onload = () => resolve(true);
        s.onerror = () => resolve(false);
        document.head.append(s);
      });
    }
    return csReady;
  }

  // ---------- The scenes ----------
  // One bar as a birch card: its cut shape, its name, what it pays, the range it makes
  // (span, while the phones answer) and an error bar printed in ink, as wide as the bar is.
  function csCard(b, k, span) {
    return `<p-sheet class="cs-card" seed="${740 + k}" tilt="${TILTS[k]}">
      <p-shape class="cs-ci" name="${b.shape}" paper="${csInk()}" seed="${760 + k}" tilt="${-TILTS[k] * 2}"></p-shape>
      <span class="cs-cn">${b.name}</span><span class="cs-cm">×${b.mult}</span>
      ${span ? `<span class="cs-cs">${span}</span>` : ''}
      <i class="cs-err" style="--w:${WIDE[k]}%"></i>
    </p-sheet>`;
  }

  // The rules card (plan 3.2, Kit.rulesCard): three tags on one twine, the stamp on the
  // first, the points as straw stickers, and the five bars along the bottom.
  function csRules(count) {
    const card = Kit.rulesCard({
      cls: 'cs cs-rules',
      title: "Korvatunturi's Casino",
      corner: Kit.corner(count, 0, `${count} questions`),
      lead: 'Your spirit turns into points at the end.',
      rules: ['Guess the number on your phone.', 'Pick a bar. Narrow bars pay more.', 'Bet spirit. Inside the bar, it comes back multiplied.'],
      stamp: 'NO REFUNDS',
      stampInk: true,
      points: [`Start with ${START}`, '20 on ×4 wins 60'],
      seed: 300,
    });
    return card.replace(/<\/div>\s*$/, `<div class="cs-ladder">${BARS.map((b, k) => csCard(b, k, '')).join('')}</div>\n  </div>`);
  }

  // The question on its torn strip, with its symbol at the start.
  const csStrip = (q, i, cls, esc) => `<p-sheet class="${cls}" torn tilt="-0.3" seed="${331 + i}"><p-shape class="cs-sym" name="${symOf(q)}" seed="${351 + i}" tilt="-3"></p-shape><span class="cs-qt">${esc(Kit.keep(nb(q.ask)))}</span></p-sheet>`;

  // One question while the phones answer: the strip, what to do, and the five bars with the
  // ranges they make.
  function csAsk(q, i, of, esc) {
    const year = q.mode === 'year';
    return `<div class="p-scene cs cs-ask" style="--candle-x:24%;--candle-y:40%">
      <p-word class="p-title" seed="341">Korvatunturi's Casino</p-word>
      ${Kit.corner(of, i + 1, `Question ${i + 1} of ${of}`)}
      <div class="cs-body">
        ${csStrip(q, i, 'cs-q', esc)}
        <div class="cs-say p-paint">Guess on your phone, then pick a bar and how much to bet.</div><!-- voice-ok: the three real steps on the phone, in order -->
        <div class="cs-ladder">${BARS.map((b, k) => csCard(b, k, year ? yearSpan(b) : b.span)).join('')}</div>
      </div>
    </div>`;
  }

  // The reveal: everyone's range on one axis, narrowest bar first; then the truth drops in.
  // The pieces that come later (the truth, its sticker, the straw over each range it lands
  // in, the stickers of what came of each bet, and the note) are in .cs-later, out of
  // sight, and the beats bring them in. Returns the markup and how to place the sticker.
  function csReveal(q, rows, d, api) {
    const { esc } = api;
    const n = rows.length;
    const size = n <= 8 ? 'roomy' : n <= 12 ? 'mid' : 'dense';
    const S = {
      roomy: { h: 74, gap: 10, strip: 36, sticker: 58, hat: 84 },
      mid: { h: 54, gap: 2, strip: 28, sticker: 48, hat: 68 },
      dense: { h: 42, gap: 0, strip: 26, sticker: 42, hat: 58 },
    }[size];
    const top = Paper.num('--cs-rows-top', 292);
    const axis = makeAxis(q, rows);
    const t0 = clampPx(axis.x(q.truth[0]));
    const t1 = clampPx(axis.x(q.truth[1]));
    let tl = t0;
    let tw = t1 - t0;
    if (tw < 12) { tl = (t0 + t1) / 2 - 6; tw = 12; }
    const rowsBottom = top + n * S.h + (n - 1) * S.gap;
    const rulerTop = rowsBottom + 12;
    const rulerH = Paper.num('--kit-ruler-h', 56);
    const pad = 34;
    const later = [];
    const line = rows.map((r, k) => {
      const y = top + k * (S.h + S.gap);
      const mid = y + S.h / 2;
      const xa = axis.x(r.lo);
      const xb = axis.x(r.hi);
      let a = clampPx(xa);
      let b = clampPx(xb);
      let piece;
      const sy = mid - S.strip / 2;
      if (xa > W || xb < 0) {
        // all of it off the chart: an arrow at the edge, pointing to where it is
        const right = xa > W;
        const aw = S.strip * 2.2;
        // and the words for it, on the chart's side of the arrow
        const say = `<span class="cs-far p-paint" data-r="${k}" style="${right ? `right:${px(1920 - (AXIS + W - aw - 10))}` : `left:${px(AXIS + aw + 10)}`};top:${px(y)};height:${S.h}px">off the chart</span>`;
        piece = `<p-shape class="cs-arrow" data-r="${k}" name="${right ? 'cs-arrow-r' : 'cs-arrow-l'}" seed="${4300 + k}" tilt="0" style="left:${px(AXIS + (right ? W - aw : 0))};top:${px(mid - aw * 0.3)};width:${px(aw)}"></p-shape>${say}`;
        r.box = null;
      } else {
        if (b - a < 14) {
          const m = clampPx(axis.x(r.guess));
          a = Math.max(0, Math.min(W - 14, m - 7));
          b = a + 14;
        }
        // A range that runs on past the chart has a torn end there.
        const torn = xb > W ? ' torn' : xa < 0 ? ' torn="left"' : '';
        r.box = { x: AXIS + a, y: sy, w: b - a, torn };
        piece = `<p-sheet class="cs-range" data-r="${k}" seed="${4100 + k}" tilt="0" lift="1.6"${torn}${r.bet ? '' : ' dull'} style="left:${px(r.box.x)};top:${px(sy)};width:${px(r.box.w)};height:${px(S.strip)}"></p-sheet>`;
      }
      const p = api.get(r.pid);
      const hat = p ? `<p-hat class="cs-hat" player="${esc(r.pid)}" seed="${4000 + k}" style="left:${px(COL.left)};top:${px(mid - S.h * 0.42)}"></p-hat>` : '';
      const betX = AXIS + W + COL.gap;
      const outX = betX + COL.bet + COL.gap;
      // what came of it, brought in once the truth is down
      if (r.bet === 0) later.push(`<span class="cs-out cs-zero p-paint" data-k="${k}" style="opacity:0.001;left:${px(outX)};top:${px(y)};width:${COL.out}px;height:${S.h}px">no bet</span>`);
      else later.push(`<p-sticker class="cs-out"${r.hit ? '' : ' tone="loss"'} data-k="${k}" seed="${4500 + k}" style="opacity:0.001;left:${px(outX)};top:${px(mid - S.sticker / 2)};height:${S.sticker}px">${r.hit ? sign(r.win) : sign(-r.bet)}</p-sticker>`);
      if (r.hit && r.bet && r.box) later.push(`<p-sheet class="cs-hit" paper="straw" seed="${4200 + k}" tilt="0" lift="1.8"${r.box.torn} data-k="${k}" style="opacity:0.001;left:${px(r.box.x)};top:${px(r.box.y)};width:${px(r.box.w)};height:${px(S.strip)}"></p-sheet>`);
      return `${hat}
        <span class="cs-who p-paint" style="left:${px(COL.left + S.hat)};top:${px(y)};width:${COL.who - S.hat}px;height:${S.h}px"><span class="name" data-fit="34">${esc(r.name)}</span></span>
        ${piece}
        <span class="cs-stake p-paint" data-k="${k}" style="left:${px(betX)};top:${px(y)};width:${COL.bet}px;height:${S.h}px">${fmt(r.bet)} on ×${BARS[r.bar].mult}</span>`;
    }).join('');
    const ticks = axis.ticks.map((t) => {
      const x = axis.x(t.v);
      // a label must stay on the ruler: 34 px digits are about 19 px wide
      const half = (t.label.length * 19) / 2;
      return pad + x - half < 6 || pad + x + half > W + 2 * pad - 6 ? '' : `<span class="kit-tick" style="left:${px(pad + x)}"><span>${t.label}</span></span>`;
    }).join('');
    const ruler = `<p-sheet class="kit-ruler cs-ruler" seed="611" tilt="0.1" lift="1.6" style="left:${px(AXIS - pad)};top:${px(rulerTop)};width:${px(W + 2 * pad)}">${ticks}</p-sheet>`;
    const truthTop = top - 14;
    const truth = `<p-sheet class="cs-truth" paper="straw" seed="619" tilt="0" lift="2.4" style="opacity:0.001;left:${px(AXIS + tl)};top:${px(truthTop)};width:${px(tw)};height:${px(rulerTop + 6 - truthTop)}"></p-sheet>`;
    const answer = `<p-sticker class="cs-answer" seed="620" tilt="-2" style="opacity:0.001;top:${px(top - 64)}" data-x="${(AXIS + tl + tw / 2).toFixed(1)}">It's ${esc(d.say)}</p-sticker>`;
    const note = `<p-sheet class="cs-note" paper="spruce" seed="2230" tilt="0.3" style="opacity:0.001"><span class="cs-fact">${esc(d.fact)}</span>${d.bail ? `<span class="cs-bail">${esc(d.bail)}</span>` : ''}</p-sheet>`;
    return `<div class="p-scene cs cs-rev cs-${size}" style="--candle-x:34%;--candle-y:36%">
      <p-word class="p-title" seed="341">Korvatunturi's Casino</p-word>
      ${Kit.corner(d.of, d.i + 1, `Question ${d.i + 1} of ${d.of}`)}
      ${csStrip(q, d.i, 'cs-head', esc)}
      <div class="cs-chart">${line}${ruler}</div>
      <div class="cs-later">${truth}${later.join('')}${note}${answer}</div>
    </div>`;
  }

  // Nobody bet: the question, the croupier, the answer and the fact.
  function csNone(q, i, of, d, esc) {
    return `<div class="p-scene cs cs-none" style="--candle-x:24%;--candle-y:40%">
      <p-word class="p-title" seed="341">Korvatunturi's Casino</p-word>
      ${Kit.corner(of, i + 1, `Question ${i + 1} of ${of}`)}
      <div class="cs-body">
        ${csStrip(q, i, 'cs-q', esc)}
        <div class="cs-say p-paint">Nobody placed a bet. The croupier yawns.</div>
        <p-sticker class="cs-answer" seed="620" tilt="-2">It's ${esc(d.say)}</p-sticker>
        <p-sheet class="cs-note" paper="spruce" seed="2230" tilt="0.3"><span class="cs-fact">${esc(d.fact)}</span></p-sheet>
      </div>
    </div>`;
  }

  // Santa's calibration report: a birch sheet with a line for each bar and the screen's
  // stamp, the verdict as the head tonttu's note, and the awards on the right.
  function csReport(o, api) {
    const { esc } = api;
    const lines = BARS.map((b, k) => {
      const { n, hits } = o.picks[k];
      const good = n > 0 && hits * (b.gain[0] + b.gain[1]) >= n * b.gain[1]; // hits / n ≥ 1 / multiplier
      const mark = !n ? '<span class="cs-ck"></span>'
        : good ? `<span class="cs-ck"><p-sticker seed="${5100 + k}" tilt="-2.5">Paid off</p-sticker></span>`
          : `<span class="cs-ck"><p-sticker tone="loss" seed="${5110 + k}" tilt="2">Didn't pay</p-sticker></span>`;
      return `<div class="cs-cr${n ? '' : ' none'}">
        <p-shape class="cs-ci" name="${b.shape}" paper="${csInk()}" seed="${5120 + k}" tilt="${TILTS[k] * 2}"></p-shape>
        <b class="cs-cn">${b.name}</b>
        <span class="cs-cc">${n ? `${hits} of ${n} hit` : 'Nobody picked it'}</span>
        <span class="cs-ce">needs ${b.need}</span>
        ${mark}
      </div>`;
    }).join('');
    const awards = o.awards.map((a, k) => {
      const tag = `<p-tag player="${esc(a.pid)}"${a.win ? ' paper="straw"' : ''} seed="${5200 + k * 7}"><span class="name" data-fit="40">${esc(a.name)}</span></p-tag>`;
      return `<div class="cs-award${a.win ? ' win' : ' loss'}">
        ${a.win ? `<p-shape class="cs-rosette" name="rosette" seed="${5230 + k}" tilt="${k % 2 ? 3 : -3}"></p-shape>` : '<i class="cs-rosette"></i>'}
        <div class="cs-aw">
          <div class="cs-atl"><p-sheet class="cs-at" seed="${5240 + k}" tilt="${k % 2 ? 0.5 : -0.5}">${esc(a.title)}</p-sheet>${a.lost ? `<p-sticker class="cs-al" tone="loss" seed="${5250 + k}" tilt="2">${sign(-a.lost)}</p-sticker>` : ''}</div>
          ${tag}
          <div class="cs-ad p-paint">${esc(a.detail)}</div>
        </div>
      </div>`;
    }).join('');
    return `<div class="p-scene cs cs-report" style="--candle-x:30%;--candle-y:40%">
      <p-word class="p-title" seed="345">Santa's calibration report</p-word>
      <div class="cs-left">
        <p-sheet class="cs-cal" seed="5300" tilt="-0.3">${lines}<p-stamp class="cs-audit" ink tilt="-6" seed="91">AUDITED</p-stamp></p-sheet>
        <p-sheet class="cs-verdict" paper="spruce" seed="2231" tilt="0.4">${esc(o.verdict)}</p-sheet>
      </div>
      <div class="cs-awards">${awards || '<div class="cs-noaw p-paint">Nobody bet any Christmas spirit, and there are no awards.</div>'}</div>
    </div>`;
  }

  // Cashing out: everyone's name tag on twine, their spirit printed on it, and the points it
  // turns into on a straw sticker. The leader's tag is straw.
  function csCash(board, api) {
    const { esc } = api;
    const shown = board.slice(0, 16);
    const top = shown.length ? shown[0].spirit : 0;
    const cols = shown.length > 8 ? [shown.slice(0, Math.ceil(shown.length / 2)), shown.slice(Math.ceil(shown.length / 2))] : [shown];
    const place = (r) => `${board.filter((o) => o.spirit === r.spirit).length > 1 ? '=' : ''}${api.ordinal(1 + board.filter((o) => o.spirit > r.spirit).length)}`;
    const col = (list, c) => `<div class="cs-col">
      <div class="cs-ranks">${list.map((r) => `<div class="p-paint">${place(r)}</div>`).join('')}</div>
      <p-cord dir="column" seed="${8150 + c}">${list.map((r, k) => `<p-tag player="${esc(r.pid)}"${r.spirit === top ? ' paper="straw"' : ''} seed="${8300 + c * 40 + k * 3}"><span class="name" data-fit="34">${esc(r.p.name)}</span>${r.spirit >= CAP + 5 ? '<span class="cs-lim">limit</span>' : ''}<b class="total">${fmt(r.spirit)}</b><p-sticker seed="${8600 + c * 40 + k}">+${r.pts}</p-sticker></p-tag>`).join('')}</p-cord>
    </div>`;
    return `<div class="p-scene cs cs-cash" style="--candle-x:30%;--candle-y:40%">
      <p-word class="p-title" seed="346">Cashing out</p-word>
      <div class="cs-rule p-paint">Your spirit turns into points, rounded to 10, up to a house limit of ${CAP}.</div>
      ${shown.length ? `<div class="cs-board${cols.length > 1 ? ' two' : ''}">${cols.map(col).join('')}</div>` : '<div class="cs-noaw p-paint">Nobody sat down at the table.</div>'}
      ${board.length > shown.length ? `<div class="cs-more p-paint">and ${board.length - shown.length} more</div>` : ''}
    </div>`;
  }

  ROUNDS.casino = {
    id: 'casino',
    name: "Korvatunturi's Casino",
    blurb: 'Bet your Christmas spirit on how sure you are.',
    intro: [
      "Korvatunturi's stock keeps falling, so the CFO has opened a casino in the basement. The board read about it in the newsletter.",
      "Guess the number and bet Christmas spirit that you're close. The closer you claim to be, the more it pays. Your spirit turns into points at the end.",
    ],
    mins: 5,
    on: true,
    kind: 'round',
    // For the tests in the scratch folder.
    math: { BARS, QUESTIONS, CHIPS, START, FLOOR, CAP, range, inside, settle, points, pickSet, makeAxis, fmt, short },
    async run(api) {
      const { esc } = api;
      await loadShapes();
      const spirit = new Map(); // pid -> Christmas spirit
      const played = new Set(); // pids that placed at least one bet (a bet of 0 % counts)
      const picks = BARS.map(() => ({ n: 0, hits: 0 }));
      const events = []; // every settled bet: {pid, name, color, q, bar, bet, win, hit}
      const bailouts = new Map(); // pid -> times
      // The reveal's sounds and moves and the phones' results wait for the truth on the
      // TV. Each question clears its timers, so a reveal the host skips can't play into
      // the next question or cover its view on a phone.
      const { later, flush } = Kit.beats();
      const spiritOf = (pid) => (spirit.has(pid) ? spirit.get(pid) : START);
      const questions = pickSet(api.shuffle);

      api.show(csRules(questions.length));
      api.sound('slideLong');
      // The shapes of the questions are traced while the rules are read.
      const warm = [['calendar', 96], ['tally', 96], ['ruler', 96], ['rosette', 92], ['cs-arrow-r', 48], ['cs-arrow-l', 48]];
      warm.forEach((one, k) => later(3000 + k * 200, () => Shapes.warm([one])));
      await api.sleep(RULES_MS);
      flush();

      for (let i = 0; i < questions.length; i++) {
        const q = questions[i];
        const year = q.mode === 'year';
        const [ask, say, fact] = [q.ask, q.say, q.fact].map(nb);
        const crew = api.players();
        for (const p of crew) if (!spirit.has(p.pid)) spirit.set(p.pid, START);
        api.show(csAsk(q, i, questions.length, esc), {
          after: (scene) => Kit.fitStrip(scene.querySelector('.cs-q'), '.cs-qt'),
        });
        api.sound('go');
        current = { key: q.key, truth: q.truth };
        const got = await api.ask(crew, (p) => ({
          kind: 'bet',
          key: q.key,
          prompt: ask,
          mode: q.mode,
          unit: q.unit || '',
          min: 1,
          max: year ? YEAR_MAX : COUNT_MAX,
          n: i + 1,
          of: questions.length,
          spirit: spiritOf(p.pid),
          bars: BARS.map((b) => (year
            ? { name: b.name, shape: b.shape, mult: b.mult, gain: b.gain, years: b.years }
            : { name: b.name, shape: b.shape, mult: b.mult, gain: b.gain, lo: b.lo, hi: b.hi })),
          chips: CHIPS,
        }), { seconds: ASK_S });
        current = null;

        // Settle every bet against the TV's own record of the spirit.
        const rows = [];
        for (const [pid, a] of got) {
          const p = api.get(pid);
          const before = spiritOf(pid);
          const [lo, hi] = range(q.mode, a.guess, a.bar);
          const hit = inside(lo, hi, q.truth);
          const s = settle(before, a.bet, a.bar, hit);
          spirit.set(pid, s.after);
          played.add(pid);
          picks[a.bar].n++;
          if (hit) picks[a.bar].hits++;
          if (s.bailout) bailouts.set(pid, (bailouts.get(pid) || 0) + 1);
          const row = { pid, name: p ? p.name : 'Elf', guess: a.guess, bar: a.bar, pct: a.bet, lo, hi, hit, before, ...s, q: i };
          rows.push(row);
          events.push(row);
        }

        // Each phone gets its own result, as the truth lands on the TV, so a phone can't tell
        // it first. At once if the host skips ahead, and never after the next question has started.
        const byPid = new Map(rows.map((r) => [r.pid, r]));
        const notes = api.players().map((p) => {
          const r = byPid.get(p.pid);
          if (!r) return [p.pid, 'No bet this time', `It was ${say}. You have ${fmt(spiritOf(p.pid))} Christmas spirit.`];
          const title = r.bet === 0 ? (r.hit ? 'Inside, no bet' : 'Outside, no bet')
            : r.hit ? sign(r.win) : sign(-r.bet);
          return [p.pid, title, `It was ${say}, ${r.hit ? 'inside' : 'outside'} your bar. You have ${fmt(r.after)} Christmas spirit.${r.bailout ? " Santa's bailout topped you up." : ''}`];
        });
        let told = false;
        const tell = () => {
          if (told) return;
          told = true;
          for (const [pid, title, text] of notes) { const p = api.get(pid); if (p) api.view(p, api.wait(title, text)); }
        };

        // The reveal: everyone's range on one axis, tightest first; then the truth drops in.
        const T = 1.8; // s until the truth lands
        if (rows.length) {
          rows.sort((a, b) => a.bar - b.bar || b.bet - a.bet || a.name.localeCompare(b.name, 'fi'));
          const bailed = rows.filter((r) => r.bailout).map((r) => r.name);
          const bail = !bailed.length ? ''
            : bailed.length > 2 ? `Santa's bailout topped ${bailed.length} elves back up to ${FLOOR}.`
              : `Santa's bailout topped ${api.andList(bailed)} back up to ${FLOOR}.`;
          // What comes in once the scene is down, and when, in ms from the show. The moves are
          // set going as the scene drops in, each waiting out of sight until its moment, so the
          // pieces land where the sounds are. Without motion, the timers below bring them.
          const t0 = performance.now();
          const all = (scene, sel) => [...scene.querySelectorAll(sel)];
          const comes = [
            [T * 1000, (sc) => [[sc.querySelector('.cs-truth'), 0, 'drop'], [sc.querySelector('.cs-answer'), 2, 'stick']]],
            // the ranges it lands in get straw
            [T * 1000 + 500, (sc) => all(sc, '.cs-hit').map((el) => [el, 0, 'stick'])],
            // what came of each bet
            [T * 1000 + 800, (sc) => all(sc, '.cs-out').map((el, k) => [el, Math.min(6, Math.floor(k / 3)), el.localName === 'p-sticker' ? 'stick' : 'appear'])],
            [T * 1000 + 1400, (sc) => [[sc.querySelector('.cs-note'), 0, 'drop']]],
          ];
          const put = (el, lead, move) => {
            if (!el) return;
            if (move !== 'appear') { Kit.bring(el, lead, move); return; }
            el.style.opacity = '';
            Motion.appear(el, lead);
          };
          let staged = false;
          const root = api.show(csReveal(q, rows, { i, of: questions.length, say, fact, bail }, api), {
            max: 1200,
            skip: (scene) => [scene.querySelector('.cs-later')],
            after: (scene) => {
              const head = scene.querySelector('.cs-head');
              Kit.fitStrip(head, '.cs-qt', { least: 30 });
              // the head tonttu's note covers the whole question when it lands on it, and its
              // words keep above the answer's sticker
              const note = scene.querySelector('.cs-note');
              const st = scene.querySelector('.cs-answer');
              note.style.minHeight = px(head.offsetHeight + 8);
              let size = parseFloat(getComputedStyle(note).fontSize);
              const over = () => note.offsetTop + note.offsetHeight > st.offsetTop - 2;
              while (over() && size > 34) {
                size -= 2;
                note.style.fontSize = px(size);
              }
              if (over()) note.style.lineHeight = '1.05';
              // the answer's sticker over the truth, kept inside the chart
              const w = st.offsetWidth;
              const x = Number(st.dataset.x);
              st.style.left = px(Math.max(AXIS - 30, Math.min(1856 - w, x - w / 2)));
            },
            enter: (scene) => {
              staged = true;
              for (const [ms, list] of comes) {
                const lead = Math.max(0, Math.round((t0 + ms - performance.now()) / Motion.STEP));
                for (const [el, more, move] of list(scene)) put(el, lead + more, move);
              }
            },
          });
          api.sound('drumroll');
          const big = rows.some((r) => r.hit && r.bet > 0 && r.bar <= 1);
          const any = rows.some((r) => r.hit && r.bet > 0);
          const here = () => root && root.isConnected;
          for (const [ms, list] of comes) later(ms, () => { if (!staged && here()) for (const [el, more, move] of list(root)) put(el, more, move); });
          later(T * 1000, () => { api.sound('reveal'); tell(); });
          // the ranges the truth missed are toned down
          later(T * 1000 + 500, () => {
            if (here()) rows.forEach((r, k) => { if (!r.hit && r.bet) for (const el of all(root, `.cs-chart [data-r="${k}"]`)) el.classList.add('cs-off'); });
          });
          later(T * 1000 + 700, () => api.sound(big ? 'win' : any ? 'bell' : 'sad'));
        } else {
          api.show(csNone(q, i, questions.length, { say, fact }, esc), {
            after: (scene) => Kit.fitStrip(scene.querySelector('.cs-q'), '.cs-qt'),
          });
          api.sound('slide');
          tell();
        }

        await api.sleep(rows.length ? REVEAL_MS : 6000);
        tell();
        flush();
      }

      // ---------- Santa's calibration report ----------
      const total = picks.reduce((s, x) => s + x.n, 0);
      const narrow = picks[0].n + picks[1].n;
      const narrowHits = picks[0].hits + picks[1].hits;
      const narrowNeed = picks[0].n / BARS[0].mult + picks[1].n / BARS[1].mult; // hits that would break even
      const wide = picks[3].n + picks[4].n;
      const wideHits = picks[3].hits + picks[4].hits;
      let verdict;
      if (!total) verdict = 'No bets at all. Santa has seen braver stand-ups.';
      else if (narrow >= Math.max(2, total * 0.25) && narrowHits < narrowNeed) verdict = 'The bars were narrow and the answers were wrong. Confident, though.';
      else if (narrow >= 2 && narrowHits >= narrowNeed) verdict = 'Well calibrated. The croupier is getting nervous.';
      else if (wide >= total * 0.6 && wideHits >= wide * 0.85) verdict = 'Wide bars all round. The croupier went to get a glögi.';
      else verdict = 'Somewhere in between. Santa adds 20 % to all your estimates anyway.';

      const bets = events.filter((e) => e.bet > 0);
      const wins = bets.filter((e) => e.hit).sort((a, b) => b.win - a.win || a.bar - b.bar);
      const misses = bets.filter((e) => !e.hit).sort((a, b) => a.bar - b.bar || b.bet - a.bet);
      const awards = [];
      const award = (title, e, detail, win, lost = 0) => {
        const p = api.get(e.pid);
        awards.push({ title, pid: e.pid, name: p ? p.name : e.name, detail, win, lost });
      };
      const barName = (e) => BARS[e.bar].name;
      if (wins.length) award('High roller', wins[0], `${sign(wins[0].win)} in one bet, on the ${barName(wins[0])}`, true);
      const eye = bets.filter((e) => e.hit && e.bar === 0 && e !== wins[0]).sort((a, b) => b.win - a.win)[0];
      if (eye) award('Bullseye', eye, `${sign(eye.win)} inside a ${barName(eye)} bar`, true);
      if (misses.length) award('Confidently wrong', misses[0], `Lost ${fmt(misses[0].bet)} on the ${barName(misses[0])}`, false, misses[0].bet);
      if (awards.length < 3 && bailouts.size) {
        const [pid, times] = [...bailouts].sort((a, b) => b[1] - a[1])[0];
        const e = events.find((x) => x.pid === pid);
        if (e) award('Too big to fail', e, `Santa bailed them out ${times === 1 ? 'once' : `${times} times`}`, false);
      }

      if (total) {
        api.show(csReport({ picks, verdict, awards }, api), { after: (scene) => Parts.twoLines(scene) });
        api.sound('drumroll');
        later(1500, () => api.sound('win'));
        for (const p of api.players()) api.view(p, api.wait('Calibration report', 'Look at the TV.'));
        await api.sleep(12000);
        flush();
      }

      // ---------- Cashing out: spirit becomes points ----------
      const board = [...played].map((pid) => {
        const p = api.get(pid);
        const e = events.find((x) => x.pid === pid);
        return { pid, p: p || { name: e ? e.name : 'Elf' }, spirit: spiritOf(pid), pts: points(spiritOf(pid)) };
      }).sort((a, b) => b.spirit - a.spirit || a.p.name.localeCompare(b.p.name, 'fi'));
      for (const r of board) api.score(r.pid, r.pts);
      api.show(csCash(board, api), { after: (scene) => Parts.twoLines(scene) });
      api.sound('win');
      for (const p of api.players()) {
        const r = board.find((x) => x.pid === p.pid);
        api.view(p, r
          ? api.wait(`+${r.pts} points`, `You cashed out ${fmt(r.spirit)} Christmas spirit.${r.spirit >= CAP + 5 ? ` The house limit is ${CAP}.` : ''}`)
          : api.wait('Cashing out', "You didn't place a bet this round."));
      }
      await api.sleep(board.length ? 10000 : 5000);
      flush();
    },
  };
})();
