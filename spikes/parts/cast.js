/* The sixteen made-up players the spikes use, in the order they joined.
   The names are long on purpose: "Anna-Kaisa M" is the plan's 12-character
   worst case, "Wilhelmiina Mäki" is 16 characters (today's limit), and four
   more have 12. Tero and Timo share a first letter, and so do three others.

   The six digits are the six lobby answers that cut each elf:
   trousers, star, buttons, beard, bobble hat, snow brim. */
const Cast = (() => {
  'use strict';
  const ROWS = [
    ['Aino', '000001'], ['Anna-Kaisa M', '010010'], ['Wilhelmiina Mäki', '001000'], ['Tero', '111100'],
    ['Timo', '100111'], ['Pirkko-Liisa', '011010'], ['Jukka-Pekka', '110011'], ['Päivi', '011001'],
    ['Riitta-Liisa', '000011'], ['Yrjö', '011001'], ['Eeva-Kaarina', '010001'], ['Marja-Terttu', '000110'],
    ['Åke', '111011'], ['Kristiina', '001010'], ['Sebastian', '101101'], ['Olli', '100000'],
  ];

  /* The two ways to tell sixteen hats apart that spike S2 compares. */
  const PALETTES = {
    // The plan, section 2.2: eight colours, plain for players 1 to 8 and striped for 9 to 16.
    plan: {
      label: "The plan's 8 colours, striped for players 9 to 16",
      colours: ['#ba3230', '#26a694', '#f4d454', '#987cde', '#ea8028', '#68b4ea', '#ea8eb4', '#70ae46'],
      names: ['lingonberry', 'aurora', 'dandelion', 'violet', 'sea buckthorn', 'ice', 'heather', 'birch leaf'],
      striped: true,
    },
    // Today's game, COLORS in public/tv.js: sixteen colours from the readability pass.
    now: {
      label: "Today's 16 colours",
      colours: ['#c33347', '#1981f9', '#ffc709', '#40ae1f', '#ff6c00', '#7b30da', '#ff79c0', '#02b9c1', '#905a01', '#8c8c8c', '#a3f379', '#94cdff', '#a62295', '#b094f6', '#d0af8b', '#047c77'],
      names: ['red', 'blue', 'yellow', 'green', 'orange', 'purple', 'pink', 'turquoise', 'brown', 'grey', 'lime', 'sky', 'magenta', 'lavender', 'tan', 'teal'],
      striped: false,
    },
    // Both cues at once: today's sixteen colours, and stripes on players 9 to 16 as well.
    both: { label: "Today's 16 colours, and stripes on players 9 to 16", striped: true },
  };
  PALETTES.both.colours = PALETTES.now.colours;
  PALETTES.both.names = PALETTES.now.names;

  /* The letters on each player's token. One letter, unless two players share it: then a name
     in two parts shows both initials (Anna-Kaisa M is AM) and a one-word name its first two
     letters (Aino is Ai). The same rule as lettersFor in public/tv.js. */
  function lettersFor(list) {
    const chars = (s) => Array.from(String(s));
    const fits = (c) => /[\p{L}\p{N}]/u.test(c);
    const initial = (name) => (chars(String(name).trim())[0] || '?').toUpperCase();
    const groups = new Map();
    for (const p of list) { const f = initial(p.name); if (!groups.has(f)) groups.set(f, []); groups.get(f).push(p); }
    const out = new Map();
    for (const [first, group] of groups) {
      if (group.length === 1) { out.set(group[0].pid, first); continue; }
      const taken = new Set();
      for (const p of group) {
        const parts = String(p.name).trim().split(/[\s-]+/).filter(Boolean);
        const last = parts.length > 1 ? chars(parts[parts.length - 1]).find(fits) : '';
        const options = [
          ...(last ? [first + last.toUpperCase()] : []),
          ...chars(parts[0] || '').slice(1).filter(fits).map((c) => first + c.toLowerCase()),
          ...[2, 3, 4, 5, 6, 7, 8, 9].map((n) => first + n),
        ];
        const mine = options.find((t) => !taken.has(t.toUpperCase())) || first;
        taken.add(mine.toUpperCase());
        out.set(p.pid, mine);
      }
    }
    return out;
  }

  const players = ROWS.map(([name, bits], i) => {
    const b = [...bits].map(Number);
    return { pid: String(i + 1), n: i + 1, name, cut: { trousers: !!b[0], star: !!b[1], buttons: !!b[2], beard: !!b[3] }, hat: { bobble: !!b[4], brim: !!b[5] }, bits };
  });
  const letters = lettersFor(players);
  for (const p of players) p.letters = letters.get(p.pid);

  /* Gives every player a hat colour from one of the palettes, and tells the parts about it. */
  let palette = 'plan';
  function use(key) {
    palette = PALETTES[key] ? key : 'plan';
    const pal = PALETTES[palette];
    players.forEach((p, i) => { p.hat.colour = pal.colours[i % pal.colours.length]; p.hat.striped = pal.striped && i >= 8; p.hat.name = pal.names[i % pal.names.length]; });
    Paper.setPlayers(players);
    return pal;
  }

  /* After round 5 of 10: each player's total, and what the round added. Eeva-Kaarina added
     nothing, and Åke lost 40: a loss is the only red sticker on the board.
     Wilhelmiina and Tero are level. Anna-Kaisa M takes the lead from Aino, and Päivi and
     Riitta-Liisa change places across the two cords. */
  const SCORES = {
    'Anna-Kaisa M': [1480, 240], Aino: [1410, 120], 'Wilhelmiina Mäki': [1290, 220], Tero: [1290, 170], Timo: [1180, 70], 'Pirkko-Liisa': [1150, 190],
    'Jukka-Pekka': [1090, 50], 'Päivi': [1020, 140], 'Riitta-Liisa': [980, 80], 'Yrjö': [930, 270], 'Eeva-Kaarina': [870, 0], 'Marja-Terttu': [820, 150],
    'Åke': [760, -40], Kristiina: [690, 120], Sebastian: [610, 50], Olli: [540, 170],
  };
  const ordinal = (n) => { const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); };
  // The board before the round or after it, best first, with shared places for ties ("=3rd").
  function board(when = 'after', count = 16) {
    const rows = players.slice(0, count).map((p) => { const [total, plus] = SCORES[p.name]; return { p, total: when === 'before' ? total - plus : total, final: total, plus }; });
    rows.sort((a, b) => b.total - a.total || a.p.n - b.p.n);
    for (const r of rows) {
      const place = rows.findIndex((o) => o.total === r.total) + 1;
      r.rank = (rows.filter((o) => o.total === r.total).length > 1 ? '=' : '') + ordinal(place);
    }
    return rows;
  }

  return { players, PALETTES, use, board, ordinal, lettersFor, get palette() { return palette; } };
})();
