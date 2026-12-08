// Korvatunturi's Casino: an estimation round crossed with a casino.
// Every question has a number for an answer. Players guess it, pick an error
// bar and bet part of their Christmas spirit (✨, everyone starts with 100).
// The truth inside the bar wins the bet times the bar's multiplier; outside, the
// bet is lost. A narrower bar pays more. At the end Santa publishes the room's
// calibration report, and the spirit becomes points.
// The phone view for the bets is the kind 'bet' (casino-phone.js).
'use strict';

(() => {
  const START = 100; // ✨ everyone starts with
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
  const BARS = [
    { name: 'Star', icon: '⭐', mult: 10, gain: [9, 1], lo: [19, 20], hi: [21, 20], years: 1, span: '±5 %', need: '1 in 10' },
    { name: 'Bauble', icon: '', mult: 4, gain: [3, 1], lo: [3, 4], hi: [5, 4], years: 5, span: '±25 %', need: '1 in 4' },
    { name: 'Stocking', icon: '🧦', mult: 2, gain: [1, 1], lo: [1, 2], hi: [2, 1], years: 15, span: '÷2 to ×2', need: '1 in 2' },
    { name: 'Sack', icon: '💰', mult: 1.5, gain: [1, 2], lo: [1, 5], hi: [5, 1], years: 40, span: '÷5 to ×5', need: '2 in 3' },
    { name: 'Sleigh', icon: '🛷', mult: 1.2, gain: [1, 5], lo: [1, 20], hi: [20, 1], years: 100, span: '÷20 to ×20', need: '5 in 6' },
  ];
  const yearSpan = (b) => `±${b.years} ${b.years === 1 ? 'year' : 'years'}`;

  // The questions. truth is a band [lo, hi] where sources differ (a guess's
  // range wins if it overlaps any of it); say is how the TV reads the truth out.
  // Each game plays three counts and two years, never two with the same topic.
  // Every number and fact is checked against the source in the comment.
  const QUESTIONS = [
    // ---------- Years ----------
    // https://en.wikipedia.org/wiki/Christmas_card (commissioned by Henry Cole, designed by J. C. Horsley, London 1843; sold for a shilling each)
    { key: 'card', mode: 'year', icon: '💌', truth: [1843, 1843], say: '1843',
      ask: 'In what year did the first Christmas cards go on sale, in London?',
      fact: 'Henry Cole ordered the design from the artist John Callcott Horsley, and each card cost a shilling.' },
    // https://en.wikipedia.org/wiki/Jingle_Bells (published 16 September 1857 as "The One Horse Open Sleigh")
    // https://airandspace.si.edu/stories/editorial/tom-staffords-jingle-bells-and-wally-schirras-harmonica (Gemini 6, 16 December 1965)
    { key: 'jingle', mode: 'year', icon: '🔔', truth: [1857, 1857], say: '1857',
      ask: 'In what year was Jingle Bells first published?',
      fact: 'It came out as “The One Horse Open Sleigh”. In December 1965 two astronauts played it in orbit on a harmonica and sleigh bells.' },
    // https://en.wikipedia.org/wiki/Rudolph_the_Red-Nosed_Reindeer (Robert L. May, 1939, for Montgomery Ward; 2.4 million copies the first year)
    { key: 'rudolph', mode: 'year', icon: '🦌', topic: 'deer', truth: [1939, 1939], say: '1939',
      ask: 'In what year was Rudolph the Red-Nosed Reindeer created?',
      fact: 'Robert L. May wrote him for the Montgomery Ward department store, which gave away 2.4 million copies of the booklet that year.' },
    // https://en.wikipedia.org/wiki/SMS (first SMS, "Merry Christmas", 3 December 1992, Neil Papworth, from a computer to a handset)
    { key: 'sms', mode: 'year', icon: '📱', truth: [1992, 1992], say: '1992',
      ask: 'The first text message ever sent said “Merry Christmas”. In what year?',
      fact: 'Neil Papworth typed it on a computer on 3 December, and it went to a colleague’s handset.' },
    // https://en.wikipedia.org/wiki/Apollo_8 (Christmas Eve 1968 broadcast from lunar orbit; read from Genesis; most watched TV programme at the time)
    { key: 'apollo8', mode: 'year', icon: '🌕', topic: 'apollo', truth: [1968, 1968], say: '1968',
      ask: 'In what year did astronauts send a Christmas Eve message to Earth while circling the Moon?',
      fact: 'The Apollo 8 crew read from the Book of Genesis. It was the most watched TV broadcast ever at the time.' },
    // https://yle.fi/a/3-9323450 ("Joulupukin asuinpaikan eli Korvatunturin keksi vuonna 1927 Yleisradion Lastentunti-lähetyksen vetäjä Markus Rautio eli Markus-setä")
    // https://fi.wikipedia.org/wiki/Markus_Rautio
    { key: 'markus', mode: 'year', icon: '📻', topic: 'korva', truth: [1927, 1927], say: '1927',
      ask: 'In what year did Markus-setä tell Finnish radio’s children’s hour that Santa lives on Korvatunturi?',
      fact: 'Markus Rautio, known as Markus-setä, hosted Lastentunti, the children’s hour on Yleisradio.' },
    // https://en.wikipedia.org/wiki/Christmas_lights (Edward H. Johnson, December 1882, New York, 80 red, white and blue bulbs)
    { key: 'lights', mode: 'year', icon: '💡', topic: 'lights', truth: [1882, 1882], say: '1882',
      ask: 'In what year did the first Christmas tree with electric lights shine?',
      fact: 'Edward H. Johnson, who worked with Edison, wired 80 red, white and blue bulbs by hand at his home in New York.' },
    // https://en.wikipedia.org/wiki/Christmas_Tree_EXEC (December 1987; drew a tree, mailed itself to the contacts file; REXX; EARN, BITNET, VNET)
    { key: 'worm', mode: 'year', icon: '🎄', truth: [1987, 1987], say: '1987',
      ask: 'A worm drew a Christmas tree on your screen, then mailed itself to all your contacts and jammed networks worldwide. What year?',
      fact: 'Christmas Tree EXEC was written by a student in the REXX language, and spread over BITNET, EARN and IBM’s own network.' },
    // https://en.wikipedia.org/wiki/Silent_Night (first performed Christmas Eve 1818, Oberndorf; words Joseph Mohr, music Franz Xaver Gruber)
    { key: 'silent', mode: 'year', icon: '🎶', truth: [1818, 1818], say: '1818',
      ask: 'In what year was “Silent Night” first sung?',
      fact: 'Joseph Mohr wrote the words and Franz Xaver Gruber the tune. It was first heard on Christmas Eve in Oberndorf, Austria.' },
    // https://en.wikipedia.org/wiki/A_Visit_from_St._Nicholas (first published anonymously in the Troy Sentinel, 23 December 1823)
    { key: 'twas', mode: 'year', icon: '📜', truth: [1823, 1823], say: '1823',
      ask: 'In what year was the poem “’Twas the Night Before Christmas” first published?',
      fact: 'It appeared with no author’s name in the Troy Sentinel, a New York newspaper, on 23 December.' },
    // https://santaclausvillage.info/news/first-building-of-santa-claus-village-roosevelt-cottage-turns-75/ (built summer 1950 in two weeks; visit 11 June 1950; now a souvenir shop)
    { key: 'roosevelt', mode: 'year', icon: '🏠', topic: 'village', truth: [1950, 1950], say: '1950',
      ask: 'Santa Claus Village began with a cabin built at the Arctic Circle for a visit by Eleanor Roosevelt. In what year?',
      fact: 'Builders finished it in about two weeks, and she visited on 11 June. Today the cabin is a souvenir shop.' },
    // https://en.wikipedia.org/wiki/Nativity_scene ("organized by Francis of Assisi in 1223 in the Italian town of Greccio")
    { key: 'greccio', mode: 'year', icon: '🐑', truth: [1223, 1223], say: '1223',
      ask: 'In what year did Francis of Assisi put on the first nativity scene with live actors?',
      fact: 'He staged it in the small Italian town of Greccio.' },
    // https://en.wikipedia.org/wiki/Charlemagne (crowned emperor in Rome by Pope Leo III on 25 December 800)
    { key: 'charlemagne', mode: 'year', icon: '👑', topic: 'crown', truth: [800, 800], say: '800',
      ask: 'Charlemagne was crowned emperor in Rome on Christmas Day. In what year?',
      fact: 'Pope Leo III crowned him in Rome, on 25 December.' },
    // https://en.wikipedia.org/wiki/William_the_Conqueror ("crowned at Westminster Abbey on Christmas Day 1066"; Battle of Hastings "on 14 October 1066", 72 days before)
    { key: 'william', mode: 'year', icon: '👑', topic: 'crown', truth: [1066, 1066], say: '1066',
      ask: 'William the Conqueror was crowned King of England on Christmas Day. In what year?',
      fact: 'The coronation was at Westminster Abbey, a little over ten weeks after the Battle of Hastings.' },

    // ---------- Counts ----------
    // https://en.wikipedia.org/wiki/The_Twelve_Days_of_Christmas_(song) ("a total of 364 items by the twelfth day", gifts repeated in full each verse)
    { key: 'gifts', mode: 'count', icon: '🎁', unit: 'gifts', truth: [364, 364], say: '364 gifts',
      ask: 'In the song The Twelve Days of Christmas, how many gifts arrive in total, counting every gift in every verse?',
      fact: 'Day twelve alone brings 78. All twelve days add up to 364, one short of a year.' },
    // https://www.guinnessworldrecords.com/world-records/best-selling-single ("an estimated 50 million copies worldwide")
    // https://en.wikipedia.org/wiki/White_Christmas_(song) (Irving Berlin; first sung by Crosby on the radio on Christmas Day 1941)
    { key: 'white', mode: 'count', icon: '🎙️', unit: 'copies', truth: [50e6, 50e6], say: 'about 50 million',
      ask: 'Guinness World Records says Bing Crosby’s “White Christmas” is the best-selling single of all time. About how many copies?',
      fact: 'Irving Berlin wrote it, and Crosby first sang it on the radio on Christmas Day 1941.' },
    // https://fi.wikipedia.org/wiki/Suomen_järvet ("yli viiden aarin järvet ... 187 888", "yli hehtaarin ... 56 000", citing the Finnish Environment Institute)
    // https://finland.fi/?p=16769 ("187,888 Number of lakes in Finland")
    { key: 'lakes', mode: 'count', icon: '🏞️', unit: 'lakes', truth: [187888, 187888], say: '187 888 lakes',
      ask: 'How many lakes does Finland have, counting every lake larger than 500 m²?',
      fact: 'Count only the lakes larger than one hectare and you get about 56 000.' },
    // https://paliskunnat.fi/py/wp-content/uploads/2026/07/Porotalouden-tilastokatsaus-2024-2025.pdf (179 509 live reindeer at the end of 2024–2025; cap 203 700)
    // https://paliskunnat.fi/reindeer/wp-content/uploads/2020/09/Reindeer_2020.pdf ("Around 200,000 live reindeer remain ... after the round-ups")
    { key: 'reindeer', mode: 'count', icon: '🦌', topic: 'deer', unit: 'reindeer', truth: [179509, 200000], say: '180 000–200 000',
      ask: 'About how many reindeer do Finland’s herders keep through the winter, after the autumn round-ups?',
      fact: 'In spring 2025 there were exactly 179 509, under the legal cap of 203 700.' },
    // https://en.wikipedia.org/wiki/Kalevala (1849 edition: 22,795 verses in 50 poems; 1835 edition: 12,078 verses)
    { key: 'kalevala', mode: 'count', icon: '📖', unit: 'lines', truth: [22795, 22795], say: '22 795 lines',
      ask: 'How many lines of verse are in the Kalevala, Finland’s national epic, in its 1849 edition?',
      fact: 'Elias Lönnrot’s 1849 edition has 50 poems. His first edition, in 1835, had 12 078 lines.' },
    // https://en.wikipedia.org/wiki/Apollo_Guidance_Computer ("2,048 words of erasable magnetic-core memory and 36,864 words of read-only core rope memory"; 16-bit words incl. parity)
    { key: 'agc', mode: 'count', icon: '🚀', topic: 'apollo', unit: 'words', truth: [2048, 2048], say: '2 048 words',
      ask: 'The Apollo Guidance Computer flew astronauts to the Moon. How many words of erasable memory (its RAM) did it have?',
      fact: 'Its programs sat in 36 864 words of read-only core rope memory. A word was 16 bits, one of them for parity.' },
    // https://en.wikipedia.org/wiki/Korvatunturi (486 m above sea level; the name means "Ear Fell"; the ear shape lets Father Christmas hear every child)
    { key: 'korva', mode: 'count', icon: '⛰️', topic: 'korva', unit: 'metres', truth: [486, 486], say: '486 metres',
      ask: 'How high is Korvatunturi, the fell where Santa lives, in metres above sea level?',
      fact: 'The name means “Ear Fell”. The story goes that its ear shape lets Santa hear every child’s wish.' },
    // https://www.census.gov/about/history/stories/monthly/2019/december-2019.html (2.4 million copies in the 1939 holiday season)
    // https://blogs.library.duke.edu/rubenstein/2017/12/18/new-acquisition-famous-reindeer/ ("nearly 2.5 million")
    { key: 'booklet', mode: 'count', icon: '📕', topic: 'deer', unit: 'copies', truth: [2.4e6, 2.5e6], say: '2.4 to 2.5 million',
      ask: 'In 1939 a department store gave away a booklet about a new reindeer called Rudolph. How many copies that first season?',
      fact: 'Montgomery Ward handed it to its Christmas shoppers. One of its copywriters, Robert L. May, wrote the story.' },
    // https://www.posti.fi/en/latest-news-at-posti/20210917_joulupukin_paaposti_avataan_taas_en ("nearly half a million letters" each year)
    // https://www.upu.int/en/news/2011/12/letters-to-santa-claus-prove-a-big-hit ("Annually ... 700,000 letters from 198 countries")
    // https://www.posti.com/en/news-and-releases/2024-santa-claus-main-post-office-opens-up-a-view-of-childrens-wishes (more than 200 countries)
    { key: 'letters', mode: 'count', icon: '✉️', topic: 'village', unit: 'letters a year', truth: [450000, 700000], say: '450 000–700 000 a year',
      ask: 'About how many letters a year does the Santa Claus Main Post Office in Rovaniemi receive?',
      fact: 'Sources differ: Posti says nearly half a million a year, the Universal Postal Union said 700 000. They come from over 200 countries.' },
    // https://en.wikipedia.org/wiki/Christmas_lights ("hand-wired with 80 red, white and blue electric incandescent light bulbs", about the size of walnuts)
    { key: 'bulbs', mode: 'count', icon: '💡', topic: 'lights', unit: 'bulbs', truth: [80, 80], say: '80 bulbs',
      ask: 'The first Christmas tree lit by electricity shone in New York in 1882. How many bulbs did it have?',
      fact: 'Edward H. Johnson wired them by hand: red, white and blue, each about the size of a walnut.' },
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
  const SP = '\u202f'; // a narrow space between thousands, Finnish style
  const fmt = (n) => String(Math.round(Math.abs(n))).replace(/\B(?=(\d{3})+(?!\d))/g, SP);
  // "187 888" in a text keeps its digits together on one line.
  const nb = (s) => String(s).replace(/(\d) (?=\d{3}\b)/g, `$1${SP}`);
  // Axis labels: 1 000, 100 000, 2 million, 1 billion.
  function short(n) {
    for (const [u, w] of [[1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million']]) {
      if (n >= u) return `${+(n / u).toPrecision(3)} ${w}`;
    }
    return fmt(n);
  }
  const multText = (b) => `×${b.mult}`;
  const BAUBLE_ICON = '<span class="bauble cas-bb"><span></span></span>';
  const icon = (b) => (b.icon ? b.icon : BAUBLE_ICON);
  const MINUS = '\u2212';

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
  const W = 1030; // px of the reveal's axis
  const COL = { who: 360, bet: 150, out: 190, gap: 16 }; // who: room for a 16-letter name

  // Where values sit on the reveal's axis: log for counts, linear for years.
  function makeAxis(q, rows) {
    const ends = [q.truth[0], q.truth[1]];
    for (const r of rows) ends.push(r.lo, r.hi);
    const year = q.mode === 'year';
    const f = year ? (v) => v : (v) => Math.log10(Math.max(1, v));
    let lo = Math.min(...ends.map(f));
    let hi = Math.max(...ends.map(f));
    // Keep the truth in view: someone's wild guess must not squash everyone else.
    const reach = year ? 700 : 4;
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
    // Labels must not touch: 28 px text is about 16 px a character.
    const fits = (a, b) => Math.abs(x(a.v) - x(b.v)) >= Math.max(110, ((a.label.length + b.label.length) * 16) / 2 + 24);
    const ticks = [];
    if (year) {
      const step = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500].find((s) => (hi - lo) / s <= 7) || 1000;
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

  ROUNDS.casino = {
    id: 'casino',
    name: "Korvatunturi's Casino",
    blurb: 'Guess, pick your error bar, and bet your Christmas spirit.',
    intro: [
      "Korvatunturi's stock keeps falling, so the CFO has opened a casino in the basement. The board read about it in the newsletter.",
      "Guess the number and bet Christmas spirit that you're close. The closer you claim to be, the more it pays. Your spirit turns into points at the end.",
    ],
    mins: 5,
    on: false,
    kind: 'round',
    // For the tests in the scratch folder.
    math: { BARS, QUESTIONS, CHIPS, START, FLOOR, CAP, range, inside, settle, points, pickSet, makeAxis, fmt, short },
    async run(api) {
      const { esc } = api;
      const spirit = new Map(); // pid -> ✨
      const played = new Set(); // pids that placed at least one bet (a bet of 0 % counts)
      const picks = BARS.map(() => ({ n: 0, hits: 0 }));
      const events = []; // every settled bet: {pid, name, color, q, bar, bet, win, hit}
      const bailouts = new Map(); // pid -> times
      const timers = new Set();
      const later = (ms, fn) => {
        const t = setTimeout(() => { timers.delete(t); fn(); }, ms);
        timers.add(t);
      };
      const hush = () => { for (const t of timers) clearTimeout(t); timers.clear(); };
      const spiritOf = (pid) => (spirit.has(pid) ? spirit.get(pid) : START);
      const who = (p) => `${api.bauble(p)}<span class="cas-nm">${esc(p.name)}</span>`;
      const questions = pickSet(api.shuffle);

      api.show(`
        <div class="center-col cas cas-intro">
          <div class="card rules">
            <div>Everyone starts with <b>${START} ✨ Christmas spirit</b>.</div>
            <div>Guess the number, pick an <b>error bar</b>, and bet as much of your spirit as you dare.</div>
            <div>Truth inside your bar: the bet comes back <b>× the multiplier</b>. Outside: the bet is gone.</div>
            <div class="cas-eg">Bet 20 ✨ on a ×4 bar: inside, 80 come back (+60 ✨). Outside, ${MINUS}20 ✨. At the end, your spirit becomes points.</div>
          </div>
          <div class="cas-ladder small">${BARS.map((b) => `
            <div class="card cas-rung"><div class="cas-ri">${icon(b)}</div><div class="cas-rn">${b.name}</div><div class="cas-rm">${multText(b)}</div></div>`).join('')}
          </div>
        </div>`);
      api.sound('bell');
      await api.sleep(RULES_MS);

      for (let i = 0; i < questions.length; i++) {
        const q = questions[i];
        const year = q.mode === 'year';
        const [ask, say, fact] = [q.ask, q.say, q.fact].map(nb);
        const crew = api.players();
        for (const p of crew) if (!spirit.has(p.pid)) spirit.set(p.pid, START);
        const widths = [5, 16, 36, 62, 100];
        api.show(`
          <div class="cas cas-q">
            <div class="tv-sub cas-n">Question ${i + 1} of ${questions.length} · ${year ? 'a year' : 'a number'}</div>
            <div class="card cas-qcard ${q.ask.length > 100 ? 'long' : ''}">
              <div class="cas-qi">${q.icon}</div>
              <div class="cas-qt">${esc(ask)}</div>
            </div>
            <div class="cas-ladder">${BARS.map((b, k) => `
              <div class="card cas-rung">
                <div class="cas-ri">${icon(b)}</div>
                <div class="cas-rn">${b.name}</div>
                <div class="cas-rs">${year ? yearSpan(b) : b.span}</div>
                <div class="cas-rm">${multText(b)}</div>
                <i class="cas-mini" style="--w:${widths[k]}%"></i>
              </div>`).join('')}
            </div>
            <div class="cas-hint">On your phone: guess, pick a bar, place your bet.</div>
          </div>`);
        api.sound('go');
        current = { key: q.key, truth: q.truth };
        const got = await api.ask(crew, (p) => ({
          kind: 'bet',
          key: q.key,
          prompt: ask,
          icon: q.icon,
          mode: q.mode,
          unit: q.unit || '',
          min: 1,
          max: year ? YEAR_MAX : COUNT_MAX,
          n: i + 1,
          of: questions.length,
          spirit: spiritOf(p.pid),
          bars: BARS.map((b) => (year
            ? { name: b.name, icon: b.icon, mult: b.mult, gain: b.gain, years: b.years }
            : { name: b.name, icon: b.icon, mult: b.mult, gain: b.gain, lo: b.lo, hi: b.hi })),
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
          const row = { pid, name: p ? p.name : 'Elf', color: p ? p.color : '#999', guess: a.guess, bar: a.bar, pct: a.bet, lo, hi, hit, before, ...s, q: i };
          rows.push(row);
          events.push(row);
        }

        // The reveal: everyone's range on one axis, tightest first; then the truth drops in.
        const T = 1.8; // s until the truth lands
        if (rows.length) {
          rows.sort((a, b) => a.bar - b.bar || b.bet - a.bet || a.name.localeCompare(b.name, 'fi'));
          const axis = makeAxis(q, rows);
          const size = rows.length <= 8 ? 'roomy' : rows.length <= 12 ? 'mid' : 'dense';
          const t0 = clampPx(axis.x(q.truth[0]));
          const t1 = clampPx(axis.x(q.truth[1]));
          let tl = t0;
          let tw = t1 - t0;
          if (tw < 6) { tl = (t0 + t1) / 2 - 3; tw = 6; }
          const left = COL.who + COL.gap; // where the axis starts in the chart
          const full = left + W + COL.gap + COL.bet + COL.gap + COL.out;
          const pill = Math.max(300, Math.min(full - 300, left + tl + tw / 2));
          const line = rows.map((r, k) => {
            const xa = axis.x(r.lo);
            const xb = axis.x(r.hi);
            let a = clampPx(xa);
            let b = clampPx(xb);
            let cut = `${xa < 0 ? ' cut-l' : ''}${xb > W ? ' cut-r' : ''}`;
            if (xa > W) { a = W - 26; b = W; cut = ' off-r'; } // all of it off the chart: an arrow at the edge
            else if (xb < 0) { a = 0; b = 26; cut = ' off-l'; }
            else if (b - a < 14) {
              const mid = clampPx(axis.x(r.guess));
              a = Math.max(0, Math.min(W - 14, mid - 7));
              b = a + 14;
            }
            const out = r.bet === 0 ? '<span class="cas-zero">no bet</span>'
              : r.hit ? `+${fmt(r.win)} ✨` : `${MINUS}${fmt(r.bet)}`;
            const p = api.get(r.pid) || { name: r.name, color: r.color };
            // Six figures and more get a smaller size, so they stay in their column.
            const sm = (n) => (n >= 1e5 ? ' sm' : '');
            return `
              <div class="cas-row ${r.hit ? 'hit' : 'miss'}${r.bet ? '' : ' zero'}" style="--i:${k}">
                <span class="cas-who">${who(p)}</span>
                <span class="cas-track"><i class="cas-bar${cut}" style="left:${a.toFixed(1)}px;width:${(b - a).toFixed(1)}px;--c:${p.color}"><b></b></i></span>
                <span class="cas-bet${sm(r.bet)}">${icon(BARS[r.bar])} ${fmt(r.bet)}</span>
                <span class="cas-out${sm(Math.max(r.bet, r.win))}">${out}</span>
              </div>`;
          }).join('');
          const bailed = rows.filter((r) => r.bailout).map((r) => r.name);
          const bailText = bailed.length > 4 ? `${bailed.length} players are` : `${esc(api.andList(bailed))} ${bailed.length === 1 ? 'is' : 'are'}`;
          api.show(`
            <div class="cas cas-rev ${size}" style="--T:${T}s">
              <div class="cas-head"><span class="cas-hi">${q.icon}</span><span class="cas-ht">${esc(ask)}</span></div>
              <div class="cas-chart">
                <div class="cas-truth" style="left:${(left + tl).toFixed(1)}px;width:${tw.toFixed(1)}px"></div>
                <div class="cas-pill" style="left:${pill.toFixed(0)}px">Truth: <b>${esc(say)}</b></div>
                ${line}
                <div class="cas-axis">${axis.ticks.map((t) => {
                  const px = axis.x(t.v);
                  return px < 0 || px > W ? '' : `<span style="left:${(left + px).toFixed(1)}px">${t.label}</span>`;
                }).join('')}</div>
              </div>
              <div class="cas-fact">${esc(fact)}</div>
              ${bailed.length ? `<div class="cas-bail">Santa’s bailout: ${bailText} back up to ${FLOOR} ✨.</div>` : ''}
            </div>`);
          api.sound('drumroll');
          const big = rows.some((r) => r.hit && r.bet > 0 && r.bar <= 1);
          const any = rows.some((r) => r.hit && r.bet > 0);
          later(T * 1000, () => api.sound('bell'));
          later(T * 1000 + 700, () => api.sound(big ? 'fanfare' : any ? 'pop' : 'sad'));
        } else {
          api.show(`
            <div class="center-col cas cas-none">
              <div class="cas-head"><span class="cas-hi">${q.icon}</span><span class="cas-ht">${esc(ask)}</span></div>
              <div class="tv-sub">Nobody placed a bet. The croupier yawns.</div>
              <div class="cas-pill still">Truth: <b>${esc(say)}</b></div>
              <div class="cas-fact">${esc(fact)}</div>
            </div>`);
          api.sound('swish');
        }

        // Each phone gets its own result.
        const byPid = new Map(rows.map((r) => [r.pid, r]));
        for (const p of api.players()) {
          const r = byPid.get(p.pid);
          if (!r) {
            api.view(p, api.wait('No bet this time', `The truth: ${say}. You have ${fmt(spiritOf(p.pid))} ✨.`));
            continue;
          }
          const title = r.bet === 0 ? (r.hit ? 'Inside, no bet' : 'Outside, no bet')
            : r.hit ? `+${fmt(r.win)} ✨` : `${MINUS}${fmt(r.bet)} ✨`;
          api.view(p, api.wait(title, `${r.hit ? 'The truth was inside your bar' : 'The truth was outside your bar'}: ${say}. You have ${fmt(r.after)} ✨.${r.bailout ? ' Santa’s bailout topped you up.' : ''}`));
        }
        await api.sleep(rows.length ? REVEAL_MS : 6000);
        hush();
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
      else if (narrow >= Math.max(2, total * 0.25) && narrowHits < narrowNeed) verdict = 'Overconfident: tight error bars, wrong answers. A lot like the sprint estimates.';
      else if (narrow >= 2 && narrowHits >= narrowNeed) verdict = 'Well calibrated. Santa would like a word about your sprint estimates.';
      else if (wide >= total * 0.6 && wideHits >= wide * 0.85) verdict = 'Very safe. Santa suspects there is padding in your estimates too.';
      else verdict = 'Somewhere in between. Santa adds 20 % to all your estimates anyway.';

      const bets = events.filter((e) => e.bet > 0);
      const wins = bets.filter((e) => e.hit).sort((a, b) => b.win - a.win || a.bar - b.bar);
      const misses = bets.filter((e) => !e.hit).sort((a, b) => a.bar - b.bar || b.bet - a.bet);
      const awards = [];
      const award = (title, e, detail) => {
        const p = api.get(e.pid) || { name: e.name, color: e.color };
        awards.push(`<div class="card cas-award"><div class="cas-at">${title}</div><div class="cas-aw">${who(p)}</div><div class="cas-ad">${detail}</div></div>`);
      };
      const barName = (e) => `${icon(BARS[e.bar])} ${BARS[e.bar].name}`;
      if (wins.length) award('🎰 High roller', wins[0], `+${fmt(wins[0].win)} ✨ in one bet, on the ${barName(wins[0])}`);
      const eye = bets.filter((e) => e.hit && e.bar === 0 && e !== wins[0]).sort((a, b) => b.win - a.win)[0];
      if (eye) award('🎯 Bullseye', eye, `Inside a ${barName(eye)} bar: +${fmt(eye.win)} ✨`);
      if (misses.length) award('🙈 Confidently wrong', misses[0], `Lost ${fmt(misses[0].bet)} ✨ on the ${barName(misses[0])}`);
      if (awards.length < 3 && bailouts.size) {
        const [pid, times] = [...bailouts].sort((a, b) => b[1] - a[1])[0];
        const e = events.find((x) => x.pid === pid);
        if (e) award('🛟 Too big to fail', e, `Santa bailed them out ${times === 1 ? 'once' : `${times} times`}`);
      }

      if (total) {
        api.show(`
          <div class="cas cas-end">
            <div class="tv-title display cas-title">Santa’s calibration report</div>
            <div class="cas-report">
              <div class="card cas-cal">
                ${BARS.map((b, k) => {
                  const { n, hits } = picks[k];
                  const good = n > 0 && hits * (b.gain[0] + b.gain[1]) >= n * b.gain[1]; // hits / n ≥ 1 / multiplier
                  return `
                  <div class="cas-cr ${n ? (good ? 'good' : 'bad') : 'none'}" style="--i:${k}">
                    <span class="cas-ci">${icon(b)}</span><span class="cas-cn">${b.name}</span>
                    <span class="cas-cc">${n} ${n === 1 ? 'pick' : 'picks'}, ${hits} ${hits === 1 ? 'hit' : 'hits'}</span>
                    <span class="cas-ce">needs ${b.need}</span>
                    <span class="cas-ck">${n ? (good ? '✓' : '✗') : '·'}</span>
                  </div>`;
                }).join('')}
                <div class="cas-verdict">${esc(verdict)}</div>
              </div>
              <div class="cas-awards">${awards.join('') || '<div class="tv-sub">No awards: nobody risked a single ✨.</div>'}</div>
            </div>
          </div>`);
        api.sound('drumroll');
        later(1500, () => api.sound('fanfare'));
        for (const p of api.players()) api.view(p, api.wait('Calibration report', 'Look at the TV.'));
        await api.sleep(12000);
        hush();
      }

      // ---------- Cashing out: spirit becomes points ----------
      const board = [...played].map((pid) => {
        const p = api.get(pid);
        const e = events.find((x) => x.pid === pid);
        return { pid, p: p || { name: e ? e.name : 'Elf', color: e ? e.color : '#999' }, spirit: spiritOf(pid), pts: points(spiritOf(pid)) };
      }).sort((a, b) => b.spirit - a.spirit || a.p.name.localeCompare(b.p.name, 'fi'));
      for (const r of board) api.score(r.pid, r.pts);
      const shown = board.slice(0, 16);
      const cols = shown.length > 8 ? 2 : 1;
      const top = shown.length ? shown[0].spirit : 0;
      api.show(`
        <div class="cas cas-cash">
          <div class="tv-title display cas-title">Cashing out</div>
          <div class="tv-sub cas-rule">Your ✨ becomes points: rounded to 10, with a <b>house limit of ${CAP}</b>.</div>
          ${shown.length ? `<div class="cas-lb" style="--cols:${cols};--rows:${Math.ceil(shown.length / cols)}">
            ${shown.map((r, k) => `
              <div class="card cas-line ${r.spirit === top ? 'first' : ''}" style="--i:${k}">
                <span class="cas-pl">${api.ordinal(1 + board.filter((o) => o.spirit > r.spirit).length)}</span>
                ${who(r.p)}
                <span class="cas-sp">${fmt(r.spirit)} ✨</span>
                <span class="cas-pts">${r.spirit >= CAP + 5 ? '<small>limit</small>' : ''}+${r.pts}</span>
              </div>`).join('')}
          </div>` : '<div class="tv-sub">Nobody sat down at the table.</div>'}
          ${board.length > shown.length ? `<div class="cas-more">and ${board.length - shown.length} more</div>` : ''}
        </div>`);
      api.sound('fanfare');
      for (const p of api.players()) {
        const r = board.find((x) => x.pid === p.pid);
        api.view(p, r
          ? api.wait(`+${r.pts} points`, `You cashed out ${fmt(r.spirit)} ✨.${r.spirit >= CAP + 5 ? ` The house limit is ${CAP}.` : ''}`)
          : api.wait('Cashing out', 'You did not place a bet this round.'));
      }
      await api.sleep(board.length ? 10000 : 5000);
      hush();
    },
  };
})();
