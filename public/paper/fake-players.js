/* Sixteen made-up players for the style guide and for screenshots, in the
   order they joined. Nothing in the game loads this file.

   The names are long on purpose. "Anna-Kaisa M" is the 12-character name the
   plan sizes tags for. "Wilhelmiina Mäki" is 16 characters, the longest name
   the game takes. "Vilhelmiinaliisa" is 16 letters with no place to break.
   Tero and Timo share a first letter, as Aino and Anna-Kaisa M do, and
   Pirkko-Liisa and Päivi, so each of them shows two letters.

   The seven figures are what each player answered in the lobby, one a question
   (doll.js): hat pattern, brim, hat shape, front, chest, face, outfit. Between
   them they give every answer, and every pair of parts that has to fit together:
   a scarf under a beard or a moustache, glasses under a brim pulled down, a
   hoodie with buttons, a belt and a cut, and a nightcap with stripes or a patch.
   Pirkko-Liisa and Päivi gave the same answers: the hash collision in the lobby.

   FakePlayers.take(8), take(12) or take(16) gives that many players and tells
   the parts about them. take(12, 2): the last two have joined but not answered
   yet, so their tonttus are still plain. Needs: paper.js. */
const FakePlayers = (() => {
  'use strict';
  const ROWS = [
    ['Aino', '1100010'], ['Anna-Kaisa M', '0012101'], ['Wilhelmiina Mäki', '2121210'], ['Tero', '0212021'],
    ['Timo', '1001102'], ['Pirkko-Liisa', '2220212'], ['Vilhelmiinaliisa', '1122010'], ['Päivi', '2220212'],
    ['Riitta-Liisa', '2002220'], ['Yrjö', '0101002'], ['Eeva-Kaarina', '1200110'], ['Marja-Terttu', '2111022'],
    ['Åke', '1010201'], ['Kristiina', '0021110'], ['Sebastian', '1212201'], ['Olli', '2000002'],
  ];

  /* The letters on each player's token. One letter, unless two players share it: then a name
     in two parts shows both initials (Anna-Kaisa M is AM) and a one-word name its first two
     letters (Aino is Ai). This is lettersFor of public/tv.js, which the game itself uses. */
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

  // Each player as the game would hand it over: an id, a name, a seat and the answers.
  const all = ROWS.map(([name, answers], i) => ({ pid: String(i + 1), n: i + 1, seat: i, name, answers }));

  /* The first `count` players, with the letters that tell those players apart. */
  let playing = [];
  function take(count = 16, still = 0) {
    const n = Math.max(1, Math.min(16, count));
    const list = all.slice(0, n).map((p, i) => ({ ...p, answers: i >= n - still ? null : p.answers }));
    const letters = lettersFor(list);
    for (const p of list) p.letters = letters.get(p.pid);
    playing = [...Paper.setPlayers(list).values()];
    return playing;
  }

  /* After round 5 of 10: each player's total, and what the round added. Eeva-Kaarina added
     nothing, and Åke lost 40: what a round takes away is a torn slip, not a straw sticker.
     Wilhelmiina and Tero are level. Anna-Kaisa M takes the lead from Aino, and Päivi and
     Riitta-Liisa change places across the two cords. */
  const SCORES = {
    'Anna-Kaisa M': [1480, 240], Aino: [1410, 120], 'Wilhelmiina Mäki': [1290, 220], Tero: [1290, 170], Timo: [1180, 70], 'Pirkko-Liisa': [1150, 190],
    Vilhelmiinaliisa: [1090, 50], 'Päivi': [1020, 140], 'Riitta-Liisa': [980, 80], 'Yrjö': [930, 270], 'Eeva-Kaarina': [870, 0], 'Marja-Terttu': [820, 150],
    'Åke': [760, -40], Kristiina: [690, 120], Sebastian: [610, 50], Olli: [540, 170],
  };
  const ordinal = (n) => { const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); };
  // The board before the round or after it, best first, with shared places for ties ("=3rd").
  function board(when = 'after', count = playing.length || 16) {
    const rows = (playing.length ? playing : take(count)).slice(0, count).map((p) => { const [total, plus] = SCORES[p.name]; return { p, total: when === 'before' ? total - plus : total, final: total, plus }; });
    rows.sort((a, b) => b.total - a.total || a.p.n - b.p.n);
    for (const r of rows) {
      const place = rows.findIndex((o) => o.total === r.total) + 1;
      r.rank = (rows.filter((o) => o.total === r.total).length > 1 ? '=' : '') + ordinal(place);
    }
    return rows;
  }

  return { all, take, board, ordinal, lettersFor, get playing() { return playing; } };
})();
