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
    // https://en.wikipedia.org/wiki/History_of_Linux ("On 25 August 1991, he (at age 21) announced this system in another posting to the comp.os.minix newsgroup"; student at the University of Helsinki)
    { key: 'linux', mode: 'year', topic: 'linus', truth: [1991, 1991], say: '1991',
      ask: 'In what year did Linus Torvalds, a student in Helsinki, first post about the operating system that became Linux?',
      fact: 'He posted it to a newsgroup on 25 August. He called it "just a hobby, won\'t be big and professional".' },
    // https://en.wikipedia.org/wiki/Nokia ("Nokia's history dates from 1865, when mining engineer Fredrik Idestam established a pulp mill"; second mill near the town of Nokia in 1868)
    { key: 'nokia', mode: 'year', topic: 'nokia', truth: [1865, 1865], say: '1865',
      ask: 'In what year was Nokia founded?',
      fact: 'Fredrik Idestam started it as a pulp mill in Tampere. Three years later he built a second mill by the town of Nokia, which gave it its name.' },
    // https://en.wikipedia.org/wiki/Nokia_3310 (announced 1 September 2000, released in the fourth quarter of 2000; 126 million sold)
    { key: 'n3310', mode: 'year', topic: 'nokia', truth: [2000, 2000], say: '2000',
      ask: 'In what year did the Nokia 3310 come out?',
      fact: 'Nokia announced it on 1 September, and it sold 126 million.' },
    // https://en.wikipedia.org/wiki/MySQL ("The first version of MySQL appeared on 23 May 1995"; Finn Michael "Monty" Widenius; named after his daughter My)
    { key: 'mysql', mode: 'year', truth: [1995, 1995], say: '1995',
      ask: 'In what year did the first version of MySQL come out?',
      fact: 'One of its makers is the Finn Michael "Monty" Widenius, and it is named after his daughter My.' },
    // https://www.python.org/doc/essays/foreword/ ("in December 1989, I was looking for a 'hobby' programming project ... during the week around Christmas")
    // https://en.wikipedia.org/wiki/History_of_Python (first posted in February 1991)
    { key: 'python', mode: 'year', truth: [1989, 1989], say: '1989',
      ask: 'Guido van Rossum started writing Python as a hobby, to keep busy over Christmas week. In what year?',
      fact: 'His office in Amsterdam was closed over Christmas. He put out the first version in February 1991.' },
    // https://en.wikipedia.org/wiki/Unix_time ("One second after 2038-01-19T03:14:07Z this representation will overflow")
    { key: 'y2038', mode: 'year', topic: 'unixtime', truth: [2038, 2038], say: '2038',
      ask: 'Unix time kept in a signed 32-bit number runs out of room one day in January. In what year?',
      fact: 'It overflows one second after 03:14:07 UTC on 19 January, and the clock jumps back to 1901.' },
    // https://en.wikipedia.org/wiki/Advent_of_Code ("The event was initially launched on December 1, 2015"; founded by Eric Wastl; 12 puzzles from 2025)
    { key: 'aoc', mode: 'year', truth: [2015, 2015], say: '2015',
      ask: 'In what year did Advent of Code, the Christmas calendar of programming puzzles, start?',
      fact: 'Eric Wastl started it on 1 December. Since 2025 it has had 12 puzzles a year, down from 25.' },
    // https://en.wikipedia.org/wiki/Tallinn_Christmas_Market ("The first Christmas tree at Tallinn's Town Hall Square was erected in 1441 by the Brotherhood of Blackheads")
    // https://fi.wikipedia.org/wiki/Joulukuusi (Riga: "Mustapäiden veljeskunta toi sen vuonna 1510")
    { key: 'tallinn', mode: 'year', topic: 'tree', truth: [1441, 1441], say: '1441',
      ask: "Tallinn says it put up Europe's first public Christmas tree, on its Town Hall Square. In what year?",
      fact: 'Riga claims the first tree too, from 1510. Both were put up by the Brotherhood of Blackheads, a guild of unmarried merchants.' },
    // https://fi.wikipedia.org/wiki/Joulukuusi ("Ensimmäinen tieto joulukuusesta Suomessa on vuodelta 1829"; "paroni von Klinckowströmin joulujuhlassa oli peräti kahdeksan kuusta")
    // https://finland.fi/christmas/a-time-of-tradition (Helsinki, Baron Klinckowström, eight trees)
    { key: 'fintree', mode: 'year', topic: 'tree', truth: [1829, 1829], say: '1829',
      ask: 'The first known Christmas tree in Finland stood in Helsinki. In what year?',
      fact: 'Baron Klinckowström had eight of them at his Christmas party.' },
    // https://en.wikipedia.org/wiki/Declaration_of_Christmas_Peace (on the radio since 1935, national TV since 1983; read from the Brinkkala balcony since 1886)
    // https://www.verkkouutiset.fi/a/joulurauha-on-julistettu-jo-700-vuotta-vuonna-1917-se-jai-valista/ ("radioitu vuodesta 1935 lähtien")
    { key: 'joulurauha', mode: 'year', topic: 'turku', truth: [1935, 1935], say: '1935',
      ask: 'Turku declares Christmas peace at noon on Christmas Eve. In what year was it first on the radio?',
      fact: 'It has been read from the balcony of the Brinkkala house since 1886, and on TV since 1983.' },
    // https://en.wikipedia.org/wiki/Last_Christmas ("It was released on 3 December 1984 via CBS Records internationally")
    { key: 'lastxmas', mode: 'year', truth: [1984, 1984], say: '1984',
      ask: 'In what year did Wham! release "Last Christmas"?',
      fact: 'It came out on 3 December.' },
    // https://en.wikipedia.org/wiki/Haddon_Sundblom ("starting in 1931"; "For the next 33 years, Sundblom painted portraits of Santa")
    { key: 'sundblom', mode: 'year', truth: [1931, 1931], say: '1931',
      ask: 'In what year did Haddon Sundblom paint his first Santa for Coca-Cola adverts?',
      fact: 'He painted Santa for them for the next 33 years.' },
    // https://en.wikipedia.org/wiki/Karl_Fazer_Milk_Chocolate ("The chocolate was brought to market in 1922"; "often ranked as the best-selling confectionery in Finland")
    { key: 'fazer', mode: 'year', truth: [1922, 1922], say: '1922',
      ask: 'In what year did Fazer Blue, the milk chocolate in the blue wrapper, go on sale?',
      fact: 'Karl Fazer brought it out, and it is often called the best-selling sweet in Finland.' },

    // ---------- Counts ----------
    // https://en.wikipedia.org/wiki/Nokia_3310 ("126 million units sold worldwide")
    // https://en.wikipedia.org/wiki/Nokia_3310_(2017) (HMD's remake, 2017)
    { key: 'n3310sold', mode: 'count', topic: 'nokia', unit: 'phones', truth: [126e6, 126e6], say: '126 million',
      ask: 'How many Nokia 3310 phones were sold?',
      fact: 'Nokia announced it on 1 September 2000. It came back as a remake in 2017.' },
    // https://www.pcgameshardware.de/Linux-Software-26761/News/35-Jahre-Linux-0-01-Erster-Kernel-1991-1554204/ ("88 Dateien mit zusammen insgesamt 10.239 Zeilen")
    // https://en.wikipedia.org/wiki/History_of_Linux ("only about 10,000 lines of code"; 0.01 released 17 September 1991)
    { key: 'linux001', mode: 'count', topic: 'linus', unit: 'lines', truth: [10239, 10239], say: '10 239 lines',
      ask: 'The very first Linux kernel, version 0.01, came out in 1991. How many lines of code did it have?',
      fact: 'It was 88 files, and Linus put it out on 17 September 1991.' },
    // https://en.wikipedia.org/wiki/ASCII ("ASCII encodes each code-point as a value from 0 to 127"; first edition published 1963)
    { key: 'ascii', mode: 'count', topic: 'charset', unit: 'characters', truth: [128, 128], say: '128 characters',
      ask: 'How many characters are there in ASCII?',
      fact: 'It fits in 7 bits. The first edition came out in 1963, with no room for Ä or Ö.' },
    // https://en.wikipedia.org/wiki/Bitcoin ("until ₿21 million have been issued in total"; exact cap 20 999 999.9769)
    { key: 'bitcoin', mode: 'count', unit: 'bitcoins', truth: [20999999, 21000000], say: '21 million',
      ask: 'How many bitcoins can there ever be?',
      fact: 'The last ones are due around the year 2140.' },
    // https://en.wikipedia.org/wiki/Finnish_sauna ("there are more than 3m saunas in Finland")
    // https://finland.fi/?p=16806 ("3.3 million Amount of saunas in Finland")
    { key: 'saunas', mode: 'count', unit: 'saunas', truth: [3e6, 3.3e6], say: '3 to 3.3 million',
      ask: 'About how many saunas are there in Finland?',
      fact: 'That is more than one for every two Finns.' },
    // https://en.wikipedia.org/wiki/Halti (summit of Ráisduottarháldi 1 365 m, in Norway; "The highest point of the fell on the Finnish side is at 1,324 m (4,344 ft) above sea level")
    { key: 'halti', mode: 'count', topic: 'korva', unit: 'metres', truth: [1324, 1324], say: '1 324 metres',
      ask: "How high is Finland's highest point, on the fell Halti, in metres above sea level?",
      fact: 'The top of Halti itself is over the border in Norway. The highest point on the Finnish side is on its slope.' },
    // https://fi.wikipedia.org/wiki/Kaamos ("Suomen pohjoisimmassa pisteessä kaamos kestää noin 51 vuorokautta"; Utsjoki 26 Nov to 16 Jan)
    // https://yle.fi/a/74-20258842 (kaamos starts 25 November; the sun rises in Utsjoki again on 17 January)
    { key: 'kaamos', mode: 'count', unit: 'days', truth: [51, 53], say: '51 to 53 days',
      ask: 'In the far north of Finland the sun does not rise at all in midwinter. For how many days in a row?',
      fact: 'In Utsjoki the sun sets in late November and comes back around 17 January.' },
    // https://stat.fi/fi/uutinen/14-miljoonaa-aitoa-kuusta-ja-yli-viisi-miljoonaa-kinkkua-tutustu-joulun-lukuihin ("Joulukinkun menekki on yli 5 miljoonaa kiloa")
    // https://yle.fi/a/3-9354169 ("kinkkuja myydäänkin hurjat 6-7 miljoonaa kiloa vuosittain")
    { key: 'ham', mode: 'count', topic: 'joulustat', unit: 'kilos', truth: [5e6, 7e6], say: '5 to 7 million kilos',
      ask: 'How many kilos of Christmas ham do Finns buy each Christmas?',
      fact: 'Statistics Finland says over 5 million kilos now. A few years ago it was 6 to 7 million.' },
    // https://stat.fi/fi/uutinen/14-miljoonaa-aitoa-kuusta-ja-yli-viisi-miljoonaa-kinkkua-tutustu-joulun-lukuihin ("Suomalaiset hankkivat jouluksi noin 1,4 miljoonaa aitoa joulukuusta")
    { key: 'spruces', mode: 'count', topic: 'joulustat', unit: 'trees', truth: [1.4e6, 1.5e6], say: 'about 1.4 million',
      ask: 'How many real Christmas trees do Finns bring home each Christmas?',
      fact: 'That is the Christmas tree society\'s estimate. Older counts said 1.5 million.' },
    // https://fi.wikipedia.org/wiki/Rovaniemi (total area 8 016,62 km², of which 7 581,53 km² land; "pinta-alaltaan Suomen suurin" town)
    { key: 'rovaniemi', mode: 'count', topic: 'village', unit: 'km²', truth: [8016, 8017], say: '8 017 km²',
      ask: 'Rovaniemi is the largest town in Finland by area. How many square kilometres?',
      fact: 'About 66 000 people live in it, and Santa Claus Village sits on its Arctic Circle.' },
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
      await api.hold(RULES_MS);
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
        // and the same award on the final board
        api.award?.(title, e.pid, detail);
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
      // The most spirit at the end, if anyone ended with more than they started with.
      const most = board.length ? board[0].spirit : 0;
      for (const r of board) if (most > START && r.spirit === most) api.award?.('Most Christmas spirit', r.pid, `${Math.round(most)} spirit at the end`);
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
