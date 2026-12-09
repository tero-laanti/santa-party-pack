// Memory Leak: a Christmas picture is loaded into memory (it shows on the TV
// for a few seconds), the garbage collector frees it, and then everyone answers
// questions about it on their phone.
//
// The pictures are SVG, drawn here from random details, so no two games are the
// same. Each scene keeps what it drew, and its questions ask about exactly that.
// Every countable thing stands well apart from the next, inside a 1400x800 frame.
'use strict';

// Everything lives in this one object, so no name clashes with the other scripts.
const MEMORY_LEAK = (() => {
  const W = 1400;
  const H = 800;
  const FONT = "Fredoka, 'Avenir Next', 'Trebuchet MS', sans-serif";
  const INK = '#0a1428';
  const SNOW = '#f6f1e7';
  const SNOW2 = '#e6dfd0';
  const NIGHT = '#0b1d3a';
  const GOLD = '#f2b632';
  const GOLD2 = '#a87a14';
  const SKIN = '#f2c9a0';
  const WOOD = '#8a5a2b';
  const WOOD2 = '#6b4428';
  const RED = '#d62839';
  // The colours a question can ask about, by their plain names, and a darker edge for each.
  const COLOURS = {
    red: '#d62839', green: '#22a35a', blue: '#4a8cf0', purple: '#a066e6', yellow: '#f7d13a',
    white: '#f6f1e7', black: '#1c1c24', orange: '#f5841f', pink: '#f68cc1', brown: '#8a5a2b',
  };
  const DARKER = {
    red: '#8f1622', green: '#136337', blue: '#2a5bb0', purple: '#6b3fa6', yellow: '#b8951a',
    white: '#b9b19f', black: '#000000', orange: '#b85a0e', pink: '#c25a8f', brown: '#5a3a1a',
  };

  const int = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const any = (list) => list[Math.floor(Math.random() * list.length)];
  const coin = (p = 0.5) => Math.random() < p;
  const mixed = (list) => {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const r1 = (n) => Math.round(n * 10) / 10;
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  // n numbers spaced `step` apart around `mid`.
  const row = (n, mid, step) => Array.from({ length: n }, (_, i) => r1(mid + (i - (n - 1) / 2) * step));

  // ---------- Drawing ----------
  // A paper-cut layer: a hard shadow under it, like the cards on the TV.
  const shadow = (body) => `<g filter="url(#mem-sh)">${body}</g>`;
  const text = (x, y, size, fill, s) =>
    `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-family="${FONT}" font-weight="700" text-anchor="middle">${s}</text>`;
  const sparkle = (x, y, r = 8) =>
    `<path d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z" fill="${GOLD}"/>`;
  function starPoints(cx, cy, R, r) {
    const pts = [];
    for (let k = 0; k < 10; k++) {
      const a = (Math.PI / 5) * k - Math.PI / 2;
      const d = k % 2 ? r : R;
      pts.push(`${r1(cx + d * Math.cos(a))},${r1(cy + d * Math.sin(a))}`);
    }
    return pts.join(' ');
  }
  // Big snowflakes: n dots in the area, apart from each other and clear of the boxes.
  // The tries are capped, so a crowded area just gets fewer.
  function flakes(n, [ax, ay, aw, ah], avoid = [], gap = 48) {
    const dots = [];
    for (let tries = 0; dots.length < n && tries < n * 80; tries++) {
      const x = ax + Math.random() * aw;
      const y = ay + Math.random() * ah;
      if (avoid.some(([bx, by, bw, bh]) => x > bx - 14 && x < bx + bw + 14 && y > by - 14 && y < by + bh + 14)) continue;
      if (dots.some((d) => (d.x - x) ** 2 + (d.y - y) ** 2 < gap * gap)) continue;
      dots.push({ x, y, r: 5 + Math.random() * 3 });
    }
    return dots.map((d) => `<circle cx="${r1(d.x)}" cy="${r1(d.y)}" r="${r1(d.r)}" fill="#ffffff"/>`).join('');
  }
  function moon(kind, cx, cy, r) {
    if (kind === 'none') return '';
    const glow = `<circle cx="${cx}" cy="${cy}" r="${r + 28}" fill="${SNOW}" opacity="0.08"/>`;
    if (kind === 'full') {
      return `${glow}<circle cx="${cx}" cy="${cy}" r="${r}" fill="${SNOW}"/><circle cx="${cx - 18}" cy="${cy - 12}" r="10" fill="${SNOW2}"/>` +
        `<circle cx="${cx + 16}" cy="${cy + 16}" r="13" fill="${SNOW2}"/><circle cx="${cx + 12}" cy="${cy - 22}" r="6" fill="${SNOW2}"/>`;
    }
    return `${glow}<path d="M${cx} ${cy - r}A${r} ${r} 0 0 1 ${cx} ${cy + r}Z" fill="${SNOW}"/><circle cx="${cx + 20}" cy="${cy + 12}" r="9" fill="${SNOW2}"/>`;
  }

  // ---------- Questions ----------
  // { id, group, type, q, options, answer (index), spot, marks, markR, stamp }
  //   spot: what the reveal lights up, { rect: [x, y, w, h] } or { circle: [cx, cy, r] }
  //   marks: numbered badges on the things a count question counted
  // A picture never gets two questions of the same group.
  function count(id, q, n, lo, hi, spot, marks = null, group = id, markR = 20) {
    // Four numbers in a row around the right one, never below lo - 1 or above hi + 2.
    const min = Math.max(0, lo - 1);
    const from = int(Math.max(min, n - 3), Math.min(n, hi + 2 - 3));
    return { id, group, type: 'count', q, options: [0, 1, 2, 3].map((k) => String(from + k)), answer: n - from, spot, marks, markR };
  }
  function colour(id, q, name, palette, spot, group = id) {
    const others = mixed(palette.filter((c) => c !== name)).slice(0, 3);
    const options = palette.filter((c) => c === name || others.includes(c));
    return { id, group, type: 'colour', q, options: options.map(cap), answer: options.indexOf(name), spot };
  }
  function thing(id, q, key, labels, spot, group = id) {
    const keys = Object.keys(labels);
    const options = mixed([key, ...mixed(keys.filter((k) => k !== key)).slice(0, 3)]);
    return { id, group, type: 'thing', q, options: options.map((k) => labels[k]), answer: options.indexOf(key), spot };
  }
  function number(id, q, value, pool, spot) {
    const options = [value, ...mixed(pool.filter((v) => v !== value)).slice(0, 3)].sort((a, b) => a - b);
    return { id, group: id, type: 'thing', q, options: options.map(String), answer: options.indexOf(value), spot };
  }
  function yesNo(id, q, yes, spot) {
    return { id, group: id, type: 'yesno', q, options: ['Yes', 'No'], answer: yes ? 0 : 1, spot };
  }
  function clockTime(hour, spot) {
    const far = (h) => Math.min(Math.abs(h - hour), 12 - Math.abs(h - hour)) >= 2;
    const hours = [hour, ...mixed([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter(far)).slice(0, 3)].sort((a, b) => a - b);
    return { id: 'clock', group: 'clock', type: 'thing', q: 'What time did the clock show?', options: hours.map((h) => `${h}:00`), answer: hours.indexOf(hour), spot };
  }
  // About something that was never there. The last picture may get one.
  const trick = (t) => ({ id: 'trick', group: 'trick', type: 'trick', q: t.q, options: ['None', '1', '2', '3'], answer: 0, spot: null, stamp: t.stamp });

  // ---------- Scene 1: a living room on Christmas Eve ----------
  const BAUBLE_SLOTS = [[655, 298], [745, 298], [700, 352], [605, 428], [700, 420], [795, 428], [700, 495], [565, 572], [655, 566], [745, 566], [835, 572]];
  function topper(kind) {
    if (kind === 'star') return `<circle cx="700" cy="126" r="76" fill="url(#mem-glow)"/>` + shadow(`<polygon points="${starPoints(700, 126, 44, 19)}" fill="${GOLD}" stroke="${GOLD2}" stroke-width="3"/>`);
    if (kind === 'angel') {
      return shadow(`<ellipse cx="679" cy="124" rx="16" ry="30" fill="${SNOW2}" transform="rotate(-25 679 124)"/>` +
        `<ellipse cx="721" cy="124" rx="16" ry="30" fill="${SNOW2}" transform="rotate(25 721 124)"/>` +
        `<path d="M700 104L724 166H676Z" fill="${SNOW}"/><circle cx="700" cy="96" r="14" fill="${SKIN}"/>`) +
        `<ellipse cx="700" cy="74" rx="17" ry="6" fill="none" stroke="${GOLD}" stroke-width="5"/>`;
    }
    if (kind === 'bow') {
      return shadow(`<path d="M694 144L676 190L690 186L700 150Z" fill="${RED}"/><path d="M706 144L724 190L710 186L700 150Z" fill="${RED}"/>` +
        `<path d="M700 140Q662 104 652 138Q650 166 700 140Z" fill="${RED}" stroke="#8f1622" stroke-width="3"/>` +
        `<path d="M700 140Q738 104 748 138Q750 166 700 140Z" fill="${RED}" stroke="#8f1622" stroke-width="3"/><circle cx="700" cy="141" r="9" fill="#8f1622"/>`);
    }
    if (kind === 'flake') {
      const arms = [0, 60, 120, 180, 240, 300].map((deg) => {
        const a = (deg * Math.PI) / 180;
        const x = (d) => r1(700 + d * Math.sin(a));
        const y = (d) => r1(120 - d * Math.cos(a));
        const side = (s) => {
          const b = a + (s * Math.PI) / 4;
          return `M${x(24)} ${y(24)}L${r1(x(24) + 13 * Math.sin(b))} ${r1(y(24) - 13 * Math.cos(b))}`;
        };
        return `M700 120L${x(40)} ${y(40)}${side(1)}${side(-1)}`;
      }).join('');
      return shadow(`<path d="${arms}" stroke="${SNOW}" stroke-width="7" stroke-linecap="round" fill="none"/>`);
    }
    return '';
  }
  const CATS = { black: ['#1c1c24', '#c9d1d9', '#c8e64a'], white: [SNOW, INK, '#6ec6ff'], orange: ['#f5841f', INK, '#c8e64a'], brown: ['#8a5a2b', INK, '#c8e64a'] };

  function livingRoom() {
    const s = {
      candles: int(2, 6), topper: any(['star', 'angel', 'bow', 'flake', 'none']),
      bauble: any(['red', 'blue', 'purple', 'yellow', 'white', 'pink', 'orange']), baubles: int(3, 7),
      presents: int(2, 6), cat: any(['black', 'white', 'orange', 'brown']), hour: int(1, 11),
      stockings: int(2, 5), snowing: coin(), word: any(['JOY', 'HOPE', 'NOEL', 'PEACE', 'MERRY', 'CHEER']),
    };
    const out = [];
    const boxes = [];
    // Wall, skirting board, wooden floor.
    out.push(`<rect width="${W}" height="${H}" fill="#1e3a5f"/>`);
    for (let x = 40; x < W; x += 80) out.push(`<rect x="${x}" width="40" height="628" fill="#21406a"/>`);
    out.push(`<rect y="628" width="${W}" height="16" fill="${SNOW2}"/><rect y="644" width="${W}" height="156" fill="#4a3020"/>` +
      `<path d="M0 700H${W}M0 752H${W}" stroke="#3a2516" stroke-width="4"/>`);

    // The window, with candles on the sill.
    out.push(shadow(`<rect x="80" y="130" width="320" height="290" rx="8" fill="${SNOW}"/>`));
    out.push(`<rect x="96" y="146" width="288" height="258" fill="${NIGHT}"/>`);
    out.push(s.snowing ? flakes(14, [104, 154, 272, 150], [], 40) : [[140, 190], [320, 176], [206, 236], [350, 228]].map(([x, y]) => sparkle(x, y, 7)).join(''));
    out.push(`<rect x="234" y="146" width="12" height="258" fill="${SNOW}"/><rect x="96" y="262" width="288" height="12" fill="${SNOW}"/>`);
    out.push(shadow(`<rect x="64" y="420" width="352" height="20" rx="4" fill="${SNOW2}"/>`));
    const candleX = row(s.candles, 240, 50);
    for (const x of candleX) {
      out.push(`<circle cx="${x}" cy="338" r="24" fill="url(#mem-glow)"/>`);
      out.push(shadow(`<rect x="${x - 11}" y="362" width="22" height="58" rx="3" fill="${RED}"/>`));
      out.push(`<rect x="${x + 3}" y="362" width="8" height="58" fill="#8f1622" opacity="0.45"/>` +
        `<path d="M${x} 322Q${x + 10} 340 ${x} 354Q${x - 10} 340 ${x} 322Z" fill="${GOLD}"/><path d="M${x} 334Q${x + 5} 344 ${x} 352Q${x - 5} 344 ${x} 334Z" fill="#fff6c2"/>`);
      boxes.push([x - 11, 322, 22, 98, 'candle']);
    }

    // A word on pennants above the window.
    const T = s.word.length * 56 + (s.word.length - 1) * 8;
    const wx = 240 - T / 2;
    out.push(`<path d="M${wx - 20} 48H${wx + T + 20}" stroke="${SNOW2}" stroke-width="3"/>`);
    [...s.word].forEach((ch, i) => {
      const x = wx + i * 64;
      const red = i % 2 === 0;
      out.push(shadow(`<path d="M${x} 48H${x + 56}V112L${x + 28} 98L${x} 112Z" fill="${red ? RED : SNOW}"/>`));
      out.push(text(x + 28, 90, 36, red ? SNOW : INK, ch));
    });

    // The clock, on the hour.
    out.push(shadow(`<circle cx="1150" cy="205" r="64" fill="${SNOW}" stroke="${GOLD2}" stroke-width="10"/>`));
    for (let k = 0; k < 12; k++) {
      const a = (k * Math.PI) / 6;
      out.push(`<line x1="${r1(1150 + 46 * Math.sin(a))}" y1="${r1(205 - 46 * Math.cos(a))}" x2="${r1(1150 + 55 * Math.sin(a))}" y2="${r1(205 - 55 * Math.cos(a))}" stroke="${INK}" stroke-width="${k % 3 ? 4 : 7}"/>`);
    }
    const ha = (s.hour * Math.PI) / 6;
    out.push(`<line x1="1150" y1="205" x2="${r1(1150 + 32 * Math.sin(ha))}" y2="${r1(205 - 32 * Math.cos(ha))}" stroke="${INK}" stroke-width="11" stroke-linecap="round"/>` +
      `<line x1="1150" y1="205" x2="1150" y2="157" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><circle cx="1150" cy="205" r="7" fill="${GOLD}"/>`);

    // The fireplace, with stockings on the mantel.
    out.push(shadow(`<rect x="952" y="344" width="396" height="290" fill="#5b6478"/>`));
    out.push(`<path d="M952 404H1348M952 464H1348M952 524H1348M952 584H1348" stroke="#4d5568" stroke-width="4"/>` +
      `<path d="M1060 634V530Q1060 470 1150 470Q1240 470 1240 530V634Z" fill="#1a1410"/>` +
      `<rect x="1092" y="606" width="116" height="16" rx="8" fill="${WOOD}"/>` +
      `<path d="M1104 610Q1094 572 1122 548Q1120 580 1140 592Q1142 556 1162 534Q1186 574 1178 610Z" fill="#f5841f"/>` +
      `<path d="M1124 610Q1120 588 1138 574Q1142 594 1154 610Z" fill="#f7d13a"/>` +
      `<rect x="944" y="628" width="412" height="18" fill="#45506a"/>`);
    out.push(shadow(`<rect x="930" y="318" width="440" height="26" rx="4" fill="${SNOW2}"/>`));
    const stockX = row(s.stockings, 1150, 80);
    const socks = mixed([[RED, SNOW], ['#22a35a', SNOW], [SNOW, RED], ['#4a8cf0', SNOW]]);
    stockX.forEach((x, i) => {
      const [body, cuff] = socks[i % socks.length];
      out.push(shadow(`<path d="M${x - 17} 362V424Q${x - 17} 446 ${x + 5} 446H${x + 24}Q${x + 38} 446 ${x + 38} 432Q${x + 38} 418 ${x + 22} 418H${x + 17}V362Z" fill="${body}"/>` +
        `<rect x="${x - 22}" y="344" width="44" height="20" rx="4" fill="${cuff}"/>`));
      boxes.push([x - 22, 344, 60, 102, 'stocking']);
    });

    // The tree: three paper layers, one colour of baubles, and maybe something on top.
    out.push(shadow(`<polygon points="500,600 900,600 700,360" fill="#17573f"/>`));
    out.push(shadow(`<polygon points="545,455 855,455 700,250" fill="#1d6b4c"/>`));
    out.push(shadow(`<polygon points="590,330 810,330 700,160" fill="#22804f"/>`));
    out.push(`<rect x="682" y="600" width="36" height="44" fill="#4a2e1a"/>`);
    out.push(topper(s.topper));
    const baubles = mixed(BAUBLE_SLOTS).slice(0, s.baubles);
    for (const [x, y] of baubles) {
      out.push(shadow(`<rect x="${x - 5}" y="${y - 23}" width="10" height="8" rx="2" fill="${GOLD}"/><circle cx="${x}" cy="${y}" r="17" fill="${COLOURS[s.bauble]}"/>`));
      out.push(`<circle cx="${x - 6}" cy="${y - 6}" r="5" fill="#ffffff" opacity="0.45"/>`);
      boxes.push([x - 17, y - 23, 34, 40, 'bauble']);
    }

    // Presents under the tree, in a row with gaps, so they are easy to count.
    const gap = 22;
    let widths = Array.from({ length: s.presents }, () => int(62, 82));
    const room = 470 - gap * (s.presents - 1);
    const sum = widths.reduce((a, b) => a + b, 0);
    if (sum > room) widths = widths.map((w) => Math.floor((w * room) / sum));
    const total = widths.reduce((a, b) => a + b, 0) + gap * (s.presents - 1);
    const giftStart = Math.round(700 - total / 2);
    const gifts = mixed([[RED, SNOW], [GOLD, RED], ['#4a8cf0', GOLD], ['#a066e6', SNOW], [SNOW, RED], ['#22a35a', GOLD]]);
    const giftX = [];
    let gx = giftStart;
    widths.forEach((w, i) => {
      const h = int(46, 62);
      const y = 668 - h;
      const [body, rib] = gifts[i];
      const mid = gx + w / 2;
      out.push(shadow(`<rect x="${gx}" y="${y}" width="${w}" height="${h}" rx="4" fill="${body}"/><rect x="${mid - 5}" y="${y}" width="10" height="${h}" fill="${rib}"/>` +
        `<ellipse cx="${mid - 9}" cy="${y - 4}" rx="10" ry="7" fill="${rib}"/><ellipse cx="${mid + 9}" cy="${y - 4}" rx="10" ry="7" fill="${rib}"/>`));
      giftX.push(mid);
      boxes.push([gx, y - 11, w, h + 11, 'present']);
      gx += w + gap;
    });

    // The cat, sitting on a green rug under the window, so any colour of cat stands out.
    const [fur, line, eye] = CATS[s.cat];
    const cx = 236;
    const cy = 712;
    out.push(`<ellipse cx="250" cy="754" rx="160" ry="38" fill="#1d6b4c" stroke="#2a8a5f" stroke-width="8"/>`);
    const tail = `M${cx + 30} ${cy + 34}Q${cx + 88} ${cy + 28} ${cx + 70} ${cy - 20}`;
    out.push(shadow(`<path d="${tail}" fill="none" stroke="${line}" stroke-width="20" stroke-linecap="round"/><path d="${tail}" fill="none" stroke="${fur}" stroke-width="14" stroke-linecap="round"/>` +
      `<ellipse cx="${cx}" cy="${cy}" rx="40" ry="48" fill="${fur}" stroke="${line}" stroke-width="3"/>` +
      `<path d="M${cx - 28} ${cy - 70}L${cx - 22} ${cy - 102}L${cx - 4} ${cy - 84}Z" fill="${fur}" stroke="${line}" stroke-width="3" stroke-linejoin="round"/>` +
      `<path d="M${cx + 28} ${cy - 70}L${cx + 22} ${cy - 102}L${cx + 4} ${cy - 84}Z" fill="${fur}" stroke="${line}" stroke-width="3" stroke-linejoin="round"/>` +
      `<circle cx="${cx}" cy="${cy - 58}" r="30" fill="${fur}" stroke="${line}" stroke-width="3"/>` +
      `<ellipse cx="${cx - 14}" cy="${cy + 44}" rx="13" ry="8" fill="${fur}" stroke="${line}" stroke-width="3"/><ellipse cx="${cx + 14}" cy="${cy + 44}" rx="13" ry="8" fill="${fur}" stroke="${line}" stroke-width="3"/>`));
    out.push(`<ellipse cx="${cx - 11}" cy="${cy - 62}" rx="5" ry="7" fill="${eye}"/><ellipse cx="${cx + 11}" cy="${cy - 62}" rx="5" ry="7" fill="${eye}"/>` +
      `<ellipse cx="${cx - 11}" cy="${cy - 62}" rx="2" ry="5" fill="${INK}"/><ellipse cx="${cx + 11}" cy="${cy - 62}" rx="2" ry="5" fill="${INK}"/>` +
      `<path d="M${cx - 5} ${cy - 50}H${cx + 5}L${cx} ${cy - 44}Z" fill="#f68cc1"/>`);
    boxes.push([cx - 42, cy - 104, 137, 156, 'cat']);

    const qs = [
      count('candles', 'How many candles stood in the window?', s.candles, 2, 6, { rect: [candleX[0] - 36, 300, (s.candles - 1) * 50 + 72, 176] }, candleX.map((x) => [x, 454])),
      thing('topper', 'What was on top of the tree?', s.topper, { star: 'A star', angel: 'An angel', bow: 'A red bow', flake: 'A snowflake', none: 'Nothing' }, { circle: [700, 122, 74] }),
      colour('baubleColour', 'What colour were the baubles on the tree?', s.bauble, ['red', 'blue', 'purple', 'yellow', 'white', 'pink', 'orange'], { rect: [490, 236, 420, 370] }, 'baubles'),
      count('baubleCount', 'How many baubles were on the tree?', s.baubles, 3, 7, { rect: [490, 236, 420, 380] }, [...baubles].sort((a, b) => Math.round(a[1] / 40) - Math.round(b[1] / 40) || a[0] - b[0]).map(([x, y]) => [x + 26, y + 20]), 'baubles', 15),
      count('presents', 'How many presents were under the tree?', s.presents, 2, 6, { rect: [giftStart - 20, 584, total + 40, 150] }, giftX.map((x) => [x, 708])),
      colour('cat', 'What colour was the cat?', s.cat, ['black', 'white', 'orange', 'brown'], { circle: [cx + 16, cy - 26, 108] }),
      clockTime(s.hour, { circle: [1150, 205, 86] }),
      count('stockings', 'How many stockings hung on the fireplace?', s.stockings, 2, 5, { rect: [stockX[0] - 36, 334, (s.stockings - 1) * 80 + 92, 164] }, stockX.map((x) => [x + 8, 476])),
      yesNo('snow', 'Was it snowing outside?', s.snowing, { rect: [68, 120, 344, 330] }),
      thing('word', 'Which word hung above the window?', s.word, { JOY: 'JOY', HOPE: 'HOPE', NOEL: 'NOEL', PEACE: 'PEACE', MERRY: 'MERRY', CHEER: 'CHEER' }, { rect: [wx - 18, 34, T + 36, 92] }),
    ];
    return { file: 'living_room.svg', body: out.join(''), qs, trick: { q: 'How many dogs were in the room?', stamp: '404: dog not found' }, boxes, s };
  }

  // ---------- Scene 2: Santa's sleigh over the rooftops ----------
  // A reindeer facing right, drawn around the middle of its body.
  const REINDEER =
    `<path d="M26 10L40 32M16 12L22 36M-26 10L-44 26M-18 13L-30 34" stroke="${WOOD2}" stroke-width="7" stroke-linecap="round"/>` +
    `<ellipse rx="44" ry="20" fill="#a0672f"/><ellipse cx="-44" cy="-8" rx="9" ry="6" fill="${SNOW}"/>` +
    `<path d="M22 -12L44 -38L58 -30L38 2Z" fill="#a0672f"/>` +
    `<path d="M50 -50L42 -80M44 -68L30 -76M58 -50L64 -78M62 -66L76 -72" stroke="#e0c08a" stroke-width="5" stroke-linecap="round"/>` +
    `<ellipse cx="56" cy="-40" rx="17" ry="12" fill="#a0672f"/><ellipse cx="70" cy="-36" rx="10" ry="8" fill="#b87d45"/>` +
    `<ellipse cx="45" cy="-50" rx="8" ry="4" fill="${WOOD}" transform="rotate(-30 45 -50)"/><circle cx="58" cy="-44" r="3" fill="${INK}"/>` +
    `<path d="M26 -14L40 4" stroke="${RED}" stroke-width="6"/>`;
  const CARGO = {
    sack: `<path d="M104 318Q92 270 128 252Q120 236 146 238Q172 236 164 252Q200 270 188 318Z" fill="#a0672f"/><path d="M130 250Q146 258 162 250" fill="none" stroke="${WOOD2}" stroke-width="5"/>`,
    tree: `<polygon points="146,256 198,318 94,318" fill="#1d8a4c"/><polygon points="146,226 188,286 104,286" fill="#22a35a"/><polygon points="146,198 178,250 114,250" fill="#2bb866"/>`,
    snowman: `<circle cx="146" cy="294" r="26" fill="#ffffff"/><circle cx="146" cy="254" r="19" fill="#ffffff"/><circle cx="140" cy="250" r="2.5" fill="${INK}"/><circle cx="152" cy="250" r="2.5" fill="${INK}"/>` +
      `<path d="M146 256L162 259L146 262Z" fill="#f5841f"/><rect x="133" y="218" width="26" height="20" fill="${INK}"/><rect x="126" y="236" width="40" height="5" rx="2" fill="${INK}"/>`,
    presents: `<rect x="98" y="280" width="50" height="38" rx="3" fill="${RED}"/><rect x="118" y="280" width="10" height="38" fill="${SNOW}"/>` +
      `<rect x="150" y="288" width="44" height="30" rx="3" fill="${GOLD}"/><rect x="167" y="288" width="10" height="30" fill="${RED}"/>` +
      `<rect x="118" y="244" width="48" height="36" rx="3" fill="#4a8cf0"/><rect x="137" y="244" width="10" height="36" fill="${GOLD}"/>`,
  };

  function sleighRide() {
    const s = {
      reindeer: int(2, 6), hat: any(['red', 'green', 'blue', 'purple']), nose: any(['red', 'blue', 'green', 'yellow']),
      sleigh: any(['red', 'green', 'blue', 'yellow', 'purple']), moon: any(['full', 'half', 'none']), snowing: coin(),
      cargo: any(['sack', 'tree', 'snowman', 'presents']), houses: int(3, 5), label: any(['EXPRESS', 'TURBO', 'SANTA 1', 'HO HO HO']), // voice-ok: painted on the sleigh in the picture
    };
    const out = [];
    const boxes = [];
    out.push(`<rect width="${W}" height="${H}" fill="${NIGHT}"/><rect y="460" width="${W}" height="340" fill="#102a4f"/>`);
    out.push(moon(s.moon, 130, 105, 56));
    out.push([[330, 64], [520, 128], [700, 56], [880, 122], [1060, 58], [1250, 112], [1352, 44]].map(([x, y]) => sparkle(x, y)).join(''));

    // The town: snowy ground and a row of houses with gaps between them.
    out.push(`<path d="M0 704Q350 680 700 704T${W} 704V${H}H0Z" fill="${SNOW2}"/>`);
    const slot = 1320 / s.houses;
    const hw = Math.min(210, Math.round(slot - 80));
    const walls = mixed(['#9e2b25', '#2f5f8a', '#c9962a', '#2e6b4f', '#6a4c93']);
    const houseX = [];
    const roofs = [];
    for (let i = 0; i < s.houses; i++) {
      const cx = Math.round(40 + (i + 0.5) * slot);
      const h = int(118, 158);
      const top = 706 - h;
      const x = cx - hw / 2;
      const chx = cx + hw / 4;
      out.push(shadow(`<rect x="${chx - 13}" y="${top - 62}" width="26" height="50" fill="#5b6478"/><rect x="${chx - 17}" y="${top - 68}" width="34" height="10" rx="4" fill="${SNOW}"/>`));
      out.push(shadow(`<rect x="${x}" y="${top}" width="${hw}" height="${h}" fill="${walls[i]}"/><polygon points="${x - 18},${top + 4} ${x + hw + 18},${top + 4} ${cx},${top - 72}" fill="${SNOW}"/>`));
      out.push(`<rect x="${r1(x + hw * 0.22 - 16)}" y="${top + 26}" width="32" height="36" fill="#f7d13a"/><rect x="${r1(x + hw * 0.78 - 16)}" y="${top + 26}" width="32" height="36" fill="#f7d13a"/>` +
        `<rect x="${cx - 17}" y="${top + h - 58}" width="34" height="58" fill="#3a2416"/>`);
      houseX.push(cx);
      roofs.push(top - 72);
      boxes.push([x - 18, top - 72, hw + 36, h + 72, 'house']);
    }

    // The sleigh: what it carries at the back, Santa, then the sleigh itself in front of them.
    out.push(shadow(CARGO[s.cargo]));
    out.push(shadow(`<path d="M196 320Q196 262 236 258Q276 262 276 320Z" fill="${RED}"/>`));
    out.push(`<path d="M262 286Q298 286 318 300" fill="none" stroke="${RED}" stroke-width="16" stroke-linecap="round"/><circle cx="321" cy="302" r="9" fill="${INK}"/>` +
      `<circle cx="236" cy="236" r="22" fill="${SKIN}"/><path d="M214 238Q214 282 236 286Q258 282 258 238Q248 252 236 252Q224 252 214 238Z" fill="${SNOW}"/>` +
      `<circle cx="244" cy="230" r="3" fill="${INK}"/><circle cx="249" cy="240" r="5" fill="#e8907a"/>`);
    out.push(shadow(`<path d="M212 222Q216 180 254 174Q278 172 292 198L264 222Z" fill="${COLOURS[s.hat]}"/><rect x="208" y="214" width="60" height="14" rx="7" fill="${SNOW}"/><circle cx="294" cy="200" r="10" fill="${SNOW}"/>`));
    out.push(shadow(`<path d="M90 318H330Q378 318 392 362L398 404H122Q90 404 90 372Z" fill="${COLOURS[s.sleigh]}" stroke="${DARKER[s.sleigh]}" stroke-width="5"/>`));
    out.push(`<path d="M108 336H352" stroke="${GOLD}" stroke-width="5"/>` + text(244, 387, 32, s.sleigh === 'yellow' ? INK : SNOW, s.label) +
      `<path d="M128 404V430M330 404V430" stroke="#c9d1d9" stroke-width="8"/><path d="M76 432H352Q402 432 406 396" fill="none" stroke="#c9d1d9" stroke-width="9" stroke-linecap="round"/>`);

    // The team, rising a little towards the front. The front one has the special nose.
    const team = Array.from({ length: s.reindeer }, (_, i) => [470 + i * 150, 330 - i * 14]);
    out.push(`<polyline points="${[[321, 302], ...team.map(([x, y]) => [x + 26, y - 8])].map((p) => p.join(',')).join(' ')}" fill="none" stroke="${GOLD}" stroke-width="3"/>`);
    const [lx, ly] = team[team.length - 1];
    const nose = [r1(lx + 68), r1(ly - 31.5)];
    team.forEach(([x, y], i) => {
      out.push(shadow(`<g transform="translate(${x} ${y}) scale(0.85)">${REINDEER}</g>`));
      out.push(i === team.length - 1
        ? `<circle cx="${nose[0]}" cy="${nose[1]}" r="22" fill="${COLOURS[s.nose]}" opacity="0.35"/><circle cx="${nose[0]}" cy="${nose[1]}" r="11" fill="${COLOURS[s.nose]}"/>`
        : `<circle cx="${r1(x + 68)}" cy="${r1(y - 31.5)}" r="5" fill="${INK}"/>`);
      boxes.push([x - 45, y - 68, 117, 99, 'reindeer']);
    });
    if (s.snowing) {
      out.push(flakes(34, [20, 20, 1360, 660], [[60, 30, 150, 150], [60, 160, 360, 290], [415, ly - 80, lx + 110 - 415, 330 + 40 - (ly - 80)],
        ...boxes.filter((b) => b[4] === 'house')], 56));
    }

    const qs = [
      count('reindeer', 'How many reindeer pulled the sleigh?', s.reindeer, 2, 6, { rect: [415, ly - 116, lx + 100 - 415, 370 - (ly - 116)] }, team.map(([x, y]) => [x + 4, y - 92])),
      colour('hat', "What colour was Santa's hat?", s.hat, ['red', 'green', 'blue', 'purple'], { circle: [252, 204, 64] }),
      colour('nose', 'What colour was the nose of the reindeer at the front?', s.nose, ['red', 'blue', 'green', 'yellow'], { circle: [nose[0], nose[1], 46] }),
      colour('sleigh', 'What colour was the sleigh?', s.sleigh, ['red', 'green', 'blue', 'yellow', 'purple'], { rect: [66, 300, 352, 146] }),
      thing('moon', 'What did the moon look like?', s.moon, { full: 'A full moon', half: 'A half moon', none: 'No moon' }, { circle: [130, 105, 80] }),
      yesNo('snow', 'Was it snowing?', s.snowing, null),
      thing('cargo', 'What was in the back of the sleigh?', s.cargo, { sack: 'A sack', tree: 'A Christmas tree', snowman: 'A snowman', presents: 'A pile of presents' }, { circle: [146, 262, 76] }),
      count('houses', 'How many houses were there?', s.houses, 3, 5, { rect: [16, 420, 1368, 300] }, houseX.map((x, i) => [x, roofs[i] - 26])),
      thing('label', 'What was written on the sleigh?', s.label, { EXPRESS: 'EXPRESS', TURBO: 'TURBO', 'SANTA 1': 'SANTA 1', 'HO HO HO': 'HO HO HO' }, { rect: [136, 348, 216, 54] }), // voice-ok: the words painted on the sleigh
    ];
    return { file: 'sleigh_ride.svg', body: out.join(''), qs, trick: { q: 'How many elves rode in the sleigh?', stamp: '404: elf not found' }, boxes, s };
  }

  // ---------- Scene 3: the elves' workshop ----------
  const TEDDY =
    `<ellipse cy="-32" rx="24" ry="26" fill="#a0672f"/><ellipse cy="-28" rx="13" ry="15" fill="#d9b48a"/>` +
    `<ellipse cx="-24" cy="-38" rx="8" ry="13" fill="#a0672f" transform="rotate(20 -24 -38)"/><ellipse cx="24" cy="-38" rx="8" ry="13" fill="#a0672f" transform="rotate(-20 24 -38)"/>` +
    `<ellipse cx="-14" cy="-7" rx="12" ry="7" fill="#d9b48a"/><ellipse cx="14" cy="-7" rx="12" ry="7" fill="#d9b48a"/>` +
    `<circle cx="-16" cy="-86" r="9" fill="#a0672f"/><circle cx="16" cy="-86" r="9" fill="#a0672f"/><circle cx="-16" cy="-86" r="4" fill="#d9b48a"/><circle cx="16" cy="-86" r="4" fill="#d9b48a"/>` +
    `<circle cy="-72" r="21" fill="#a0672f"/><ellipse cy="-65" rx="10" ry="8" fill="#d9b48a"/><ellipse cy="-68" rx="4" ry="3" fill="${INK}"/>` +
    `<circle cx="-7" cy="-78" r="3" fill="${INK}"/><circle cx="7" cy="-78" r="3" fill="${INK}"/><path d="M-9 -52L0 -56L9 -52L0 -48Z" fill="${RED}"/>`;
  // A gingerbread figure: a white icing outline first, then the biscuit on top of it.
  const gingerShape = (c, out) =>
    `<g stroke="${c}" fill="${c}" stroke-linecap="round"><path d="M-6 -22L-13 -5M6 -22L13 -5" stroke-width="${out ? 20 : 13}"/>` +
    `<path d="M-18 -42H18" stroke-width="${out ? 18 : 12}"/><rect x="-12" y="-50" width="24" height="32" rx="10" stroke-width="${out ? 6 : 0}"/>` +
    `<circle cy="-58" r="13" stroke-width="${out ? 6 : 0}"/></g>`;
  const GINGER = gingerShape(SNOW, true) + gingerShape('#c47a35', false) +
    `<circle cx="-4.5" cy="-60" r="2.2" fill="${SNOW}"/><circle cx="4.5" cy="-60" r="2.2" fill="${SNOW}"/><path d="M-5 -53Q0 -49 5 -53" stroke="${SNOW}" stroke-width="2" fill="none"/>` +
    `<circle cy="-40" r="2.5" fill="${SNOW}"/><circle cy="-31" r="2.5" fill="${SNOW}"/>`;
  // An elf, standing, drawn around the point between its feet.
  const elf = (hat) =>
    `<ellipse cx="-17" cy="-8" rx="19" ry="9" fill="${WOOD2}"/><ellipse cx="17" cy="-8" rx="19" ry="9" fill="${WOOD2}"/>` +
    `<rect x="-21" y="-62" width="14" height="54" fill="${RED}"/><rect x="7" y="-62" width="14" height="54" fill="${RED}"/>` +
    `<path d="M-21 -48H-7M-21 -32H-7M7 -48H21M7 -32H21" stroke="${SNOW}" stroke-width="7"/>` +
    `<ellipse cx="-44" cy="-120" rx="11" ry="28" fill="#1d8a4c" transform="rotate(14 -44 -120)"/><ellipse cx="44" cy="-120" rx="11" ry="28" fill="#1d8a4c" transform="rotate(-14 44 -120)"/>` +
    `<circle cx="-50" cy="-94" r="9" fill="${SKIN}"/><circle cx="50" cy="-94" r="9" fill="${SKIN}"/>` +
    `<path d="M-36 -152H36L48 -64Q0 -50 -48 -64Z" fill="#22a35a"/>` +
    `<rect x="-44" y="-100" width="88" height="12" fill="${INK}"/><rect x="-9" y="-104" width="18" height="20" rx="3" fill="none" stroke="${GOLD}" stroke-width="4"/>` +
    `<path d="M-28 -186L-52 -200L-30 -168Z" fill="${SKIN}"/><path d="M28 -186L52 -200L30 -168Z" fill="${SKIN}"/><circle cy="-180" r="32" fill="${SKIN}"/>` +
    `<circle cx="-11" cy="-184" r="4" fill="${INK}"/><circle cx="11" cy="-184" r="4" fill="${INK}"/>` +
    `<circle cx="-18" cy="-170" r="6" fill="#f68cc1" opacity="0.6"/><circle cx="18" cy="-170" r="6" fill="#f68cc1" opacity="0.6"/>` +
    `<path d="M-10 -168Q0 -160 10 -168" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>` +
    `<path d="M-34 -202Q-22 -268 24 -262Q8 -238 34 -202Z" fill="${hat}"/><rect x="-36" y="-210" width="72" height="16" rx="8" fill="${SNOW}"/><circle cx="26" cy="-262" r="10" fill="${SNOW}"/>`;

  function workshop() {
    const s = {
      elves: int(2, 5), hat: any(['red', 'blue', 'yellow', 'purple', 'orange']), teddies: int(2, 5), cookies: int(2, 6),
      days: int(2, 9), sign: any(['ELVES ONLY', 'NO PEEKING', 'TOP SECRET', 'KEEP OUT']), train: any(['red', 'blue', 'yellow', 'purple']), snowing: coin(),
    };
    const out = [];
    const boxes = [];
    out.push(`<rect width="${W}" height="${H}" fill="#0f3d2e"/>`);
    for (let x = 50; x < W; x += 100) out.push(`<rect x="${x}" width="4" height="600" fill="#0c3326"/>`);
    out.push(`<rect y="600" width="${W}" height="200" fill="${WOOD2}"/><path d="M0 660H${W}M0 730H${W}" stroke="#5a3820" stroke-width="4"/>`);

    // The window.
    out.push(shadow(`<rect x="50" y="50" width="260" height="200" rx="8" fill="${SNOW}"/>`));
    out.push(`<rect x="64" y="64" width="232" height="172" fill="${NIGHT}"/>`);
    out.push(s.snowing ? flakes(12, [72, 72, 216, 156], [], 36) : [[100, 100], [252, 116], [126, 206], [244, 204]].map(([x, y]) => sparkle(x, y, 7)).join(''));
    out.push(`<rect x="174" y="64" width="12" height="172" fill="${SNOW}"/><rect x="64" y="144" width="232" height="12" fill="${SNOW}"/>`);

    // A sign on two strings, and the countdown on a chalkboard.
    out.push(`<path d="M420 24V74M760 24V74" stroke="${SNOW2}" stroke-width="3"/><circle cx="420" cy="24" r="5" fill="${GOLD}"/><circle cx="760" cy="24" r="5" fill="${GOLD}"/>`);
    out.push(shadow(`<rect x="380" y="70" width="420" height="92" rx="10" fill="#d9b48a" stroke="${WOOD}" stroke-width="6"/>`));
    out.push(text(590, 132, 44, INK, s.sign));
    out.push(shadow(`<rect x="900" y="40" width="430" height="224" rx="8" fill="#1d2b24" stroke="${WOOD}" stroke-width="12"/>`));
    out.push(text(1030, 120, 38, SNOW, 'DAYS TO') + text(1030, 172, 38, SNOW, 'CHRISTMAS') +
      `<path d="M936 194H1124" stroke="${SNOW}" stroke-opacity="0.35" stroke-width="3"/>` + text(1236, 198, 120, GOLD, String(s.days)));

    // Teddy bears on a shelf.
    out.push(shadow(`<rect x="40" y="400" width="540" height="18" rx="3" fill="${WOOD}"/><path d="M90 418V452L120 418ZM530 418V452L500 418Z" fill="${WOOD2}"/>`));
    const teddyX = row(s.teddies, 310, 100);
    for (const x of teddyX) {
      out.push(shadow(`<g transform="translate(${x} 400)">${TEDDY}</g>`));
      boxes.push([x - 32, 305, 64, 95, 'teddy']);
    }

    // The workbench: gingerbread figures on a tray, and a toy train.
    out.push(shadow(`<rect x="620" y="440" width="740" height="22" rx="4" fill="${WOOD}"/><rect x="644" y="462" width="22" height="138" fill="${WOOD2}"/><rect x="1314" y="462" width="22" height="138" fill="${WOOD2}"/>`));
    out.push(`<rect x="640" y="428" width="440" height="12" rx="5" fill="#c9d1d9"/>`);
    const cookieX = row(s.cookies, 860, 74);
    for (const x of cookieX) {
      out.push(`<g transform="translate(${x} 428)">${GINGER}</g>`);
      boxes.push([x - 27, 354, 54, 79, 'gingerbread']);
    }
    const tc = COLOURS[s.train];
    const td = DARKER[s.train];
    out.push(shadow(`<rect x="1104" y="352" width="56" height="10" rx="3" fill="${td}"/><rect x="1110" y="360" width="44" height="44" fill="${tc}"/>` +
      `<rect x="1120" y="368" width="24" height="18" rx="3" fill="${SNOW}"/><rect x="1110" y="392" width="104" height="34" rx="6" fill="${tc}"/>` +
      `<rect x="1180" y="364" width="16" height="30" fill="${INK}"/><path d="M1214 414H1240" stroke="${INK}" stroke-width="5"/>` +
      `<rect x="1240" y="384" width="92" height="42" rx="6" fill="${tc}"/><rect x="1240" y="398" width="92" height="8" fill="${td}"/>`));
    out.push([1128, 1162, 1196, 1262, 1310].map((x) => `<circle cx="${x}" cy="430" r="10" fill="${INK}"/><circle cx="${x}" cy="430" r="4" fill="${GOLD}"/>`).join(''));

    // The elves, on the floor in front.
    const elfX = row(s.elves, 700, 240);
    for (const x of elfX) {
      out.push(shadow(`<g transform="translate(${x} 782)">${elf(COLOURS[s.hat])}</g>`));
      boxes.push([x - 52, 510, 104, 272, 'elf']);
    }

    const span = (list, step) => (list.length - 1) * step;
    const qs = [
      count('elves', 'How many elves were in the workshop?', s.elves, 2, 5, { rect: [elfX[0] - 72, 452, span(elfX, 240) + 144, 338] }, elfX.map((x) => [x, 478])),
      colour('hat', "What colour were the elves' hats?", s.hat, ['red', 'blue', 'yellow', 'purple', 'orange'], { rect: [elfX[0] - 64, 498, span(elfX, 240) + 128, 100] }),
      count('teddies', 'How many teddy bears sat on the shelf?', s.teddies, 2, 5, { rect: [32, 290, 556, 196] }, teddyX.map((x) => [x, 464])),
      count('cookies', 'How many gingerbread figures were on the tray?', s.cookies, 2, 6, { rect: [628, 298, 464, 152] }, cookieX.map((x) => [x, 328])),
      count('days', 'How many days to Christmas did the board say?', s.days, 2, 9, { rect: [888, 28, 454, 248] }),
      thing('sign', 'What did the sign say?', s.sign, { 'ELVES ONLY': 'ELVES ONLY', 'NO PEEKING': 'NO PEEKING', 'TOP SECRET': 'TOP SECRET', 'KEEP OUT': 'KEEP OUT' }, { rect: [366, 12, 448, 162] }),
      colour('train', 'What colour was the toy train?', s.train, ['red', 'blue', 'yellow', 'purple'], { rect: [1092, 338, 254, 110] }),
      yesNo('snow', 'Was it snowing outside?', s.snowing, { rect: [40, 40, 280, 220] }),
    ];
    return { file: 'workshop.svg', body: out.join(''), qs, trick: { q: 'How many reindeer were in the workshop?', stamp: '404: reindeer not found' }, boxes, s };
  }

  // ---------- Scene 4: the office Christmas party ----------
  const CITY = [[54, 212, 60, 80], [118, 182, 54, 110], [176, 226, 70, 66], [250, 196, 48, 96], [302, 220, 54, 72]];
  function office() {
    const s = {
      screens: int(2, 4), perch: any(['duck', 'cactus', 'hat', 'none']), mug: any(['red', 'green', 'yellow', 'white', 'pink', 'orange']),
      candles: int(2, 6), hats: int(2, 4), board: any(['SHIP IT', 'CODE FREEZE', 'HOTFIX', 'ROLLBACK']),
      days: any([0, 0, 0, 1, 2, 3, 4, 5, 6, 7]), snowing: coin(), cloth: any(['red', 'green', 'blue', 'white']),
    };
    const out = [];
    const boxes = [];
    out.push(`<rect width="${W}" height="${H}" fill="#24395a"/><rect y="700" width="${W}" height="12" fill="#1b2b45"/><rect y="712" width="${W}" height="88" fill="#33415c"/>`);

    // The window: the city at night.
    out.push(shadow(`<rect x="40" y="40" width="330" height="266" rx="8" fill="#c9d1d9"/>`));
    out.push(`<rect x="54" y="54" width="302" height="238" fill="${NIGHT}"/>`);
    out.push(s.snowing ? flakes(12, [62, 62, 286, 150], CITY, 40) : [[90, 96], [200, 80], [316, 112], [160, 160]].map(([x, y]) => sparkle(x, y, 7)).join(''));
    out.push(CITY.map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#14305c"/>` +
      `<rect x="${x + 10}" y="${y + 14}" width="9" height="11" fill="${GOLD}"/><rect x="${x + w - 20}" y="${y + 34}" width="9" height="11" fill="${GOLD}"/>`).join(''));

    // The whiteboard, and the days-without-incidents sign.
    out.push(shadow(`<rect x="430" y="40" width="450" height="236" rx="8" fill="#c9d1d9"/><rect x="442" y="52" width="426" height="212" rx="4" fill="${SNOW}"/>`));
    out.push(text(655, 178, 54, RED, s.board) + `<path d="M500 206Q575 196 650 206T800 206" fill="none" stroke="#4a8cf0" stroke-width="4" stroke-linecap="round"/>` +
      `<rect x="560" y="276" width="190" height="10" rx="4" fill="#9aa3b5"/>`);
    out.push(shadow(`<rect x="930" y="40" width="430" height="236" rx="10" fill="${INK}" stroke="${RED}" stroke-width="8"/>`));
    out.push(text(1145, 104, 34, SNOW, 'DAYS WITHOUT') + text(1145, 146, 34, SNOW, 'INCIDENTS') + text(1145, 252, 104, GOLD, String(s.days)));

    // The desk: screens full of code, something on top of one, and a mug.
    out.push(shadow(`<rect x="30" y="520" width="690" height="22" rx="4" fill="#c9a36b"/><rect x="48" y="542" width="18" height="166" fill="${WOOD2}"/><rect x="684" y="542" width="18" height="166" fill="${WOOD2}"/>`));
    const screenX = row(s.screens, 320, 150);
    for (const x of screenX) {
      out.push(shadow(`<rect x="${x - 8}" y="478" width="16" height="34" fill="#5b6478"/><rect x="${x - 32}" y="508" width="64" height="12" rx="4" fill="#5b6478"/>` +
        `<rect x="${x - 62}" y="394" width="124" height="88" rx="6" fill="${INK}" stroke="#c9d1d9" stroke-width="6"/>`));
      out.push(`<rect x="${x - 48}" y="410" width="56" height="7" rx="3" fill="#22a35a"/><rect x="${x - 40}" y="424" width="74" height="7" rx="3" fill="#4a8cf0"/>` +
        `<rect x="${x - 40}" y="438" width="44" height="7" rx="3" fill="#f68cc1"/><rect x="${x - 48}" y="452" width="66" height="7" rx="3" fill="${GOLD}"/><rect x="${x - 40}" y="466" width="34" height="7" rx="3" fill="#22a35a"/>`);
      boxes.push([x - 65, 391, 130, 129, 'screen']);
    }
    const px = screenX[int(0, s.screens - 1)];
    const PERCH = {
      duck: `<ellipse cx="${px}" cy="374" rx="28" ry="17" fill="#f7d13a"/><circle cx="${px + 16}" cy="352" r="14" fill="#f7d13a"/><path d="M${px + 28} 349L${px + 42} 355L${px + 28} 360Z" fill="#f5841f"/>` +
        `<circle cx="${px + 19}" cy="348" r="3" fill="${INK}"/><path d="M${px - 14} 370Q${px} 384 ${px + 12} 370" fill="none" stroke="#b8951a" stroke-width="4"/>`,
      cactus: `<rect x="${px - 9}" y="318" width="18" height="50" rx="9" fill="#22a35a"/><path d="M${px - 9} 344H${px - 20}V330M${px + 9} 338H${px + 20}V326" fill="none" stroke="#22a35a" stroke-width="9" stroke-linecap="round"/>` +
        `<rect x="${px - 16}" y="362" width="32" height="29" rx="4" fill="#c96a3a"/>`,
      hat: `<path d="M${px - 46} 392Q${px - 30} 336 ${px + 10} 338Q${px + 44} 342 ${px + 52} 380L${px + 30} 392Z" fill="${RED}"/><rect x="${px - 50}" y="384" width="100" height="14" rx="7" fill="${SNOW}"/><circle cx="${px + 52}" cy="380" r="10" fill="${SNOW}"/>`,
      none: '',
    };
    if (s.perch !== 'none') out.push(shadow(PERCH[s.perch]));
    const mc = COLOURS[s.mug];
    out.push(`<path d="M640 456Q632 444 642 432M656 456Q648 444 658 432" fill="none" stroke="${SNOW}" stroke-opacity="0.6" stroke-width="4" stroke-linecap="round"/>`);
    out.push(shadow(`<path d="M672 488Q694 488 694 500Q694 512 672 512" fill="none" stroke="${INK}" stroke-width="12"/><path d="M672 488Q694 488 694 500Q694 512 672 512" fill="none" stroke="${mc}" stroke-width="6"/>` +
      `<rect x="626" y="474" width="48" height="46" rx="6" fill="${mc}" stroke="${INK}" stroke-width="3"/>`));

    // The party table: a cake with candles, and party hats.
    out.push(shadow(`<rect x="760" y="540" width="600" height="164" rx="6" fill="${COLOURS[s.cloth]}"/>`));
    out.push(`<path d="M760 548H1360" stroke="${DARKER[s.cloth]}" stroke-width="6"/><path d="M770 690H1350" stroke="${s.cloth === 'white' ? RED : SNOW}" stroke-width="6" stroke-dasharray="18 10"/>`);
    out.push(shadow(`<rect x="784" y="534" width="272" height="8" rx="4" fill="#c9d1d9"/><rect x="800" y="470" width="240" height="66" rx="10" fill="${WOOD2}"/>` +
      `<path d="M800 482Q800 470 812 470H1028Q1040 470 1040 482V490Q1020 504 1004 490Q988 506 970 490Q952 506 934 490Q916 506 898 490Q880 506 862 490Q844 506 826 490Q812 502 800 490Z" fill="${SNOW}"/>`));
    const candleX = row(s.candles, 920, 40);
    for (const x of candleX) {
      out.push(`<circle cx="${x}" cy="418" r="18" fill="url(#mem-glow)"/><rect x="${x - 7}" y="432" width="14" height="40" rx="3" fill="${SNOW}"/>` +
        `<path d="M${x - 7} 446L${x + 7} 440M${x - 7} 460L${x + 7} 454" stroke="${RED}" stroke-width="4"/><path d="M${x} 408Q${x + 8} 422 ${x} 432Q${x - 8} 422 ${x} 408Z" fill="${GOLD}"/>`);
      boxes.push([x - 7, 408, 14, 64, 'candle']);
    }
    const hatX = row(s.hats, 1215, 72);
    const hatCols = mixed(['#f7d13a', '#4a8cf0', '#f68cc1', '#a066e6']);
    hatX.forEach((x, i) => {
      out.push(shadow(`<path d="M${x - 24} 540L${x} 474L${x + 24} 540Z" fill="${hatCols[i]}"/><path d="M${x - 13} 518L${x + 7} 502M${x - 8} 534L${x + 14} 516" stroke="${SNOW}" stroke-width="5"/><circle cx="${x}" cy="472" r="8" fill="${SNOW}"/>`));
      boxes.push([x - 24, 464, 48, 76, 'party hat']);
    });

    const qs = [
      count('screens', 'How many screens were on the desk?', s.screens, 2, 4, { rect: [screenX[0] - 82, 380, (s.screens - 1) * 150 + 164, 154] }, screenX.map((x) => [x, 438])),
      thing('perch', 'What sat on top of a screen?', s.perch, { duck: 'A rubber duck', cactus: 'A cactus', hat: 'A Santa hat', none: 'Nothing' }, { rect: [screenX[0] - 76, 312, (s.screens - 1) * 150 + 152, 96] }),
      colour('mug', 'What colour was the coffee mug?', s.mug, ['red', 'green', 'yellow', 'white', 'pink', 'orange'], { circle: [662, 480, 62] }),
      count('candles', 'How many candles were on the cake?', s.candles, 2, 6, { rect: [782, 372, 276, 178] }, candleX.map((x) => [x, 390]), 'candles', 16),
      count('hats', 'How many party hats were on the table?', s.hats, 2, 4, { rect: [1066, 410, 300, 140] }, hatX.map((x) => [x, 438])),
      thing('board', 'What was written on the whiteboard?', s.board, { 'SHIP IT': 'SHIP IT', 'CODE FREEZE': 'CODE FREEZE', HOTFIX: 'HOTFIX', ROLLBACK: 'ROLLBACK' }, { rect: [418, 28, 474, 270] }),
      count('incidents', 'How many days without incidents did the sign say?', s.days, 0, 7, { rect: [918, 28, 454, 260] }),
      yesNo('snow', 'Was it snowing outside?', s.snowing, { rect: [30, 30, 350, 286] }),
      colour('cloth', 'What colour was the tablecloth?', s.cloth, ['red', 'green', 'blue', 'white'], { rect: [748, 528, 624, 188] }),
    ];
    return { file: 'office_party.svg', body: out.join(''), qs, trick: { q: 'How many snowmen were at the party?', stamp: '404: snowman not found' }, boxes, s };
  }

  // ---------- Scene 5: a snowman in the front garden ----------
  const BIRD =
    `<path d="M-16 -20L-28 -10L-14 -8Z" fill="#45506a"/><ellipse cy="-18" rx="20" ry="15" fill="#8d96a8"/><ellipse cx="3" cy="-13" rx="14" ry="10" fill="#e0525e"/>` +
    `<ellipse cx="-5" cy="-20" rx="11" ry="7" fill="#5b6478"/><circle cx="12" cy="-32" r="11" fill="#8d96a8"/><path d="M1 -34A11 11 0 0 1 23 -34Z" fill="${INK}"/>` +
    `<path d="M22 -33L30 -31L22 -28Z" fill="${INK}"/><circle cx="15" cy="-31" r="2.5" fill="${INK}"/>`;
  function garden() {
    const s = {
      door: any(['green', 'blue', 'yellow', 'white']), holds: any(['broom', 'shovel', 'cane', 'none']),
      scarf: any(['red', 'blue', 'purple', 'yellow', 'pink', 'orange', 'green']), hat: any(['top', 'bucket', 'wool', 'none']),
      buttons: int(2, 4), birds: int(2, 4), number: any([7, 12, 13, 21, 24, 31, 42]), sledge: any(['red', 'blue', 'green', 'yellow']),
      moon: any(['full', 'half', 'none']), snowing: coin(),
    };
    const out = [];
    const boxes = [];
    out.push(`<rect width="${W}" height="${H}" fill="${NIGHT}"/>`);
    out.push(moon(s.moon, 1310, 92, 50));
    out.push([[90, 70], [250, 110], [480, 64], [760, 80], [980, 150], [1150, 60]].map(([x, y]) => sparkle(x, y)).join(''));
    out.push(`<path d="M0 560Q300 540 640 566T${W} 556V${H}H0Z" fill="#dfe7f1"/><path d="M0 700Q500 680 900 710T${W} 690V${H}H0Z" fill="#eef3f8"/>`);

    // The house: a red wooden cottage with white corners.
    out.push(shadow(`<rect x="520" y="168" width="40" height="80" fill="#5b6478"/><rect x="514" y="160" width="52" height="12" rx="5" fill="${SNOW}"/>`));
    out.push(shadow(`<rect x="100" y="300" width="560" height="300" fill="#9e2b25"/>`));
    for (let x = 128; x < 644; x += 28) out.push(`<rect x="${x}" y="306" width="3" height="294" fill="#8a241f"/>`);
    out.push(`<rect x="100" y="300" width="16" height="300" fill="${SNOW}"/><rect x="644" y="300" width="16" height="300" fill="${SNOW}"/>`);
    out.push(shadow(`<polygon points="70,306 690,306 380,140" fill="#3a3f4f"/><polyline points="76,302 380,146 684,302" fill="none" stroke="${SNOW}" stroke-width="20" stroke-linejoin="round" stroke-linecap="round"/>`));
    out.push(shadow(`<rect x="338" y="224" width="84" height="56" rx="10" fill="${SNOW}" stroke="${INK}" stroke-width="3"/>`) + text(380, 266, 40, INK, String(s.number)));
    for (const wx of [170, 510]) {
      out.push(shadow(`<rect x="${wx}" y="380" width="120" height="110" fill="${SNOW}"/>`));
      out.push(`<rect x="${wx + 10}" y="390" width="100" height="90" fill="#f7d13a"/><path d="M${wx + 60} 390V480M${wx + 10} 435H${wx + 110}" stroke="${SNOW}" stroke-width="8"/>`);
    }
    out.push(shadow(`<rect x="334" y="416" width="92" height="186" fill="#3a3f4f"/><rect x="342" y="424" width="76" height="178" fill="${COLOURS[s.door]}"/>`));
    out.push(`<rect x="352" y="436" width="56" height="70" rx="4" fill="none" stroke="${DARKER[s.door]}" stroke-width="4"/><circle cx="406" cy="520" r="6" fill="${GOLD}"/>` +
      `<rect x="318" y="598" width="124" height="14" rx="3" fill="#c9d1d9"/>`);

    // The sledge, on the snow in front.
    out.push(shadow(`<path d="M150 650H330L322 676H158Z" fill="${COLOURS[s.sledge]}"/><path d="M168 676V704M312 676V704" stroke="${DARKER[s.sledge]}" stroke-width="8"/>` +
      `<path d="M130 706H330Q356 706 360 684" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>`));
    out.push(`<path d="M360 684Q396 700 418 728" fill="none" stroke="${WOOD}" stroke-width="3"/>`);

    // The snowman: buttons, a scarf, maybe a hat, maybe something in its hand.
    const ball = (cy, r) => shadow(`<circle cx="900" cy="${cy}" r="${r}" fill="#ffffff" stroke="#b8c4d6" stroke-width="3"/>`);
    out.push(ball(650, 72), ball(540, 54), ball(452, 40));
    out.push(`<path d="M852 520L792 478M812 492L800 470M948 520L1008 482M990 494L1000 470" stroke="${WOOD}" stroke-width="7" stroke-linecap="round"/>`);
    out.push(`<circle cx="886" cy="442" r="5" fill="${INK}"/><circle cx="914" cy="442" r="5" fill="${INK}"/><path d="M900 452L944 460L900 466Z" fill="#f5841f"/>` +
      [[884, 472], [892, 477], [900, 479], [908, 477], [916, 472]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.5" fill="${INK}"/>`).join(''));
    const sc = COLOURS[s.scarf];
    out.push(`<path d="M858 486Q900 504 942 486L944 504Q900 522 856 504Z" fill="${sc}"/><path d="M916 500L930 566L950 562L938 498Z" fill="${sc}"/><path d="M930 566L950 562" stroke="${DARKER[s.scarf]}" stroke-width="6"/>`);
    const buttonY = row(s.buttons, 554, 20);
    for (const y of buttonY) {
      out.push(`<circle cx="900" cy="${y}" r="7" fill="${INK}"/>`);
      boxes.push([893, y - 7, 14, 14, 'button']);
    }
    const HATS = {
      top: `<rect x="872" y="370" width="56" height="44" rx="3" fill="${INK}"/><rect x="872" y="400" width="56" height="8" fill="${RED}"/><rect x="858" y="410" width="84" height="9" rx="4" fill="${INK}"/>`,
      bucket: `<path d="M866 420L876 368H924L934 420Z" fill="#9aa3b5"/><path d="M866 420H934" stroke="#5b6478" stroke-width="6"/><path d="M878 380H922" stroke="#5b6478" stroke-width="3"/>`,
      wool: `<path d="M862 424Q862 372 900 370Q938 372 938 424Z" fill="${sc}"/><rect x="858" y="414" width="84" height="16" rx="8" fill="${SNOW}"/><circle cx="900" cy="366" r="12" fill="${SNOW}"/>`,
      none: '',
    };
    if (s.hat !== 'none') out.push(shadow(HATS[s.hat]));
    const HOLDS = {
      broom: `<path d="M1008 400V640" stroke="${WOOD}" stroke-width="8" stroke-linecap="round"/><path d="M986 636H1030L1042 694H974Z" fill="#d9b48a"/><path d="M990 652H1026" stroke="${WOOD}" stroke-width="4"/>`,
      shovel: `<path d="M1008 410V626" stroke="${WOOD}" stroke-width="8"/><rect x="994" y="398" width="28" height="10" rx="5" fill="${INK}"/><path d="M984 622H1032L1036 686Q1008 700 980 686Z" fill="#9aa3b5" stroke="#5b6478" stroke-width="3"/>`,
      cane: `<path d="M1008 640V430A22 22 0 0 1 1052 430V444" fill="none" stroke="${SNOW}" stroke-width="13" stroke-linecap="round"/><path d="M1008 640V430A22 22 0 0 1 1052 430V444" fill="none" stroke="${RED}" stroke-width="13" stroke-dasharray="12 12"/>`,
      none: '',
    };
    if (s.holds !== 'none') out.push(shadow(HOLDS[s.holds]));

    // Birds on the fence.
    out.push(shadow(`<rect x="1050" y="536" width="350" height="12" fill="${WOOD}"/><rect x="1050" y="580" width="350" height="12" fill="${WOOD}"/>` +
      [1062, 1126, 1190, 1254, 1318, 1382].map((x) => `<rect x="${x}" y="520" width="16" height="96" rx="3" fill="${WOOD}"/>`).join('')));
    out.push(`<rect x="1050" y="530" width="350" height="7" rx="3" fill="${SNOW}"/>`);
    const birdX = row(s.birds, 1225, 84);
    for (const x of birdX) {
      out.push(shadow(`<g transform="translate(${x} 531) scale(1.2)">${BIRD}</g>`));
      boxes.push([x - 34, 479, 70, 49, 'bird']);
    }
    if (s.snowing) out.push(flakes(30, [20, 20, 1360, 500], [[60, 130, 640, 490], [1250, 32, 120, 120], [840, 350, 130, 170], [1040, 470, 360, 140], [960, 380, 100, 330]], 56));

    const qs = [
      colour('door', 'What colour was the front door?', s.door, ['green', 'blue', 'yellow', 'white'], { rect: [320, 404, 120, 214] }),
      thing('holds', 'What was the snowman holding?', s.holds, { broom: 'A broom', shovel: 'A shovel', cane: 'A candy cane', none: 'Nothing' }, { rect: [958, 384, 108, 324] }),
      colour('scarf', "What colour was the snowman's scarf?", s.scarf, ['red', 'blue', 'purple', 'yellow', 'pink', 'orange', 'green'], { circle: [904, 512, 72] }),
      thing('hat', "What was on the snowman's head?", s.hat, { top: 'A top hat', bucket: 'A bucket', wool: 'A woolly hat', none: 'Nothing' }, { circle: [900, 408, 68] }),
      count('buttons', 'How many buttons did the snowman have?', s.buttons, 2, 4, { rect: [830, 500, 140, 112] }, buttonY.map((y, j) => [j % 2 ? 942 : 858, y]), 'buttons', 14),
      count('birds', 'How many birds sat on the fence?', s.birds, 2, 4, { rect: [1040, 420, 356, 140] }, birdX.map((x) => [x, 450])),
      number('number', 'What was the house number?', s.number, [7, 12, 13, 21, 24, 31, 42], { rect: [326, 212, 108, 80] }),
      colour('sledge', 'What colour was the sledge?', s.sledge, ['red', 'blue', 'green', 'yellow'], { rect: [118, 634, 314, 108] }),
      thing('moon', 'What did the moon look like?', s.moon, { full: 'A full moon', half: 'A half moon', none: 'No moon' }, { circle: [1310, 92, 74] }),
      yesNo('snow', 'Was it snowing?', s.snowing, null),
    ];
    return { file: 'front_garden.svg', body: out.join(''), qs, trick: { q: 'How many cats were in the garden?', stamp: '404: cat not found' }, boxes, s };
  }

  const SCENES = [livingRoom, sleighRide, workshop, office, garden];

  // ---------- Putting a picture together ----------
  function badge(x, y, n, r) {
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="${GOLD}" stroke="${INK}" stroke-width="3"/>${text(x, r1(y + r * 0.42), Math.round(r * 1.25), INK, n)}`;
  }
  // The reveal: everything but the asked-about part goes dark, with a ring round it.
  function spotlight(q) {
    const parts = [];
    if (q.spot) {
      let hole;
      let ring;
      if (q.spot.rect) {
        const [x, y, w, h] = q.spot.rect;
        const r = 16;
        hole = `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}Z`;
        ring = `<rect class="mem-ring" x="${x}" y="${y}" width="${w}" height="${h}" rx="16"`;
      } else {
        const [cx, cy, r] = q.spot.circle;
        hole = `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
        ring = `<circle class="mem-ring" cx="${cx}" cy="${cy}" r="${r}"`;
      }
      parts.push(`<path d="M0 0H${W}V${H}H0Z${hole}" fill="#040a18" fill-opacity="0.62" fill-rule="evenodd"/>`,
        `${ring} fill="none" stroke="${GOLD}" stroke-width="7" stroke-dasharray="18 12"/>`);
    }
    (q.marks || []).forEach(([x, y], i) => parts.push(badge(x, y, i + 1, q.markR || 20)));
    if (q.stamp) {
      parts.push(`<path d="M0 0H${W}V${H}H0Z" fill="#040a18" fill-opacity="0.45"/><g class="mem-stamp"><g transform="rotate(-7 700 400)">` +
        `<rect x="250" y="322" width="900" height="150" rx="20" fill="${SNOW}" fill-opacity="0.95" stroke="${RED}" stroke-width="12"/>${text(700, 420, 64, RED, q.stamp)}</g></g>`);
    }
    return parts.join('');
  }
  function picture(scene, q = null, cls = '') {
    return `<svg class="mem-pic ${cls}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">` +
      `<defs><filter id="mem-sh" filterUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}">` +
      `<feDropShadow dx="0" dy="5" stdDeviation="0" flood-color="#040a18" flood-opacity="0.45"/></filter>` +
      `<radialGradient id="mem-glow"><stop offset="0" stop-color="#fff3b0" stop-opacity="0.9"/><stop offset="0.45" stop-color="#f7d13a" stop-opacity="0.35"/><stop offset="1" stop-color="#f7d13a" stop-opacity="0"/></radialGradient></defs>` +
      `${scene.body}${q ? spotlight(q) : ''}</svg>`;
  }

  // Three questions about a picture: different things, not all of one type, and
  // at most one yes-or-no question a game. The last picture may get the trick question.
  function questionsFor(scene, last, game) {
    const out = [];
    const types = {};
    for (const q of mixed(scene.qs)) {
      if (out.length === 3) break;
      if (out.some((o) => o.group === q.group)) continue;
      if ((types[q.type] || 0) >= 2) continue;
      if (q.type === 'yesno' && (game.yesNo || coin(0.6))) continue;
      out.push(q);
      types[q.type] = (types[q.type] || 0) + 1;
      if (q.type === 'yesno') game.yesNo = true;
    }
    for (const q of scene.qs) if (out.length < 3 && q.type !== 'yesno' && !out.some((o) => o.group === q.group)) out.push(q);
    if (last && coin(0.6)) out[int(1, out.length - 1)] = trick(scene.trick);
    return out;
  }

  // The garbage collector frees the picture block by block.
  function blocks() {
    return Array.from({ length: 14 * 8 }, () => `<i style="--d:${(0.15 + Math.random() * 0.8).toFixed(2)}s"></i>`).join('');
  }

  return { SCENES, picture, questionsFor, blocks, W, H };
})();

ROUNDS.memory = {
  id: 'memory',
  name: 'Memory Leak',
  blurb: "How much of a picture can you remember once it's gone?",
  intro: [
    "Something at Korvatunturi is eating all the memory, and IT is sure it's one of the elves.",
    'A Christmas picture flashes on the TV for a few seconds, then you answer questions about it on your phone. Whoever remembers the most is the biggest memory leak.',
  ],
  mins: 3,
  on: true,
  kind: 'round',
  async run(api) {
    const { esc } = api;
    const M = MEMORY_LEAK;
    if (!api.players().length) return;
    const POINTS = 50;
    const PICTURES = 3;
    const SHOW = [7, 6, 6]; // seconds each picture stays in memory
    const ASK = 10; // seconds for each question
    const scenes = api.shuffle(M.SCENES).slice(0, PICTURES).map((make) => make());
    const game = { yesNo: false };
    // pid -> { name, color, marks: [] } where each question asked is 1 (right), 0 (wrong) or -1 (no answer)
    const heap = new Map();
    const track = (p) => {
      if (!heap.has(p.pid)) heap.set(p.pid, { pid: p.pid, name: p.name, color: p.color, marks: [] });
      const h = heap.get(p.pid);
      h.name = p.name;
      return h;
    };
    let asked = 0;

    api.show(`
      <div class="center-col">
        <div class="card rules llm-rules">
          <div>Study each picture, then answer three questions about it.</div>
          <div>No photos. Caching is cheating.</div>
          <div class="llm-chips"><span class="llm-chip">Each right answer <b>+${POINTS}</b></span></div>
        </div>
      </div>`);
    for (const p of api.players()) api.view(p, api.wait('Memory Leak', 'Read the rules on the TV.'));
    await api.sleep(8000);

    for (let i = 0; i < scenes.length; i++) {
      const scene = scenes[i];
      for (const p of api.players()) api.view(p, api.wait('Eyes on the TV', `Picture ${i + 1} of ${scenes.length} is coming up on the TV, and it won't stay long.`));
      for (const n of [3, 2, 1]) {
        api.show(`
          <div class="mem mem-load">
            <div class="tv-sub">Picture ${i + 1} of ${scenes.length}</div>
            <div class="mem-file"><code>$ load ${scene.file}</code></div>
            <div class="mem-num">${n}</div>
            <div class="tv-sub">Eyes on the TV</div>
          </div>`);
        api.sound('tick');
        await api.sleep(900);
      }

      // Loaded: the picture, for a few seconds.
      const secs = SHOW[i] || 6;
      api.show(`<div class="mem mem-show"><div class="mem-frame">${M.picture(scene)}</div></div>`);
      api.sound('go');
      api.timer(secs);
      await api.sleep(secs * 1000);
      api.timer(0);

      // Garbage collected.
      api.show(`
        <div class="mem mem-show mem-gc">
          <div class="mem-frame">${M.picture(scene, null, 'mem-glitch')}
            <div class="mem-blocks">${M.blocks()}</div>
            <div class="mem-freed"><b>Garbage collected</b><code>0 bytes reachable</code></div>
          </div>
        </div>`);
      api.sound('crash');
      await api.sleep(2200);

      const qs = M.questionsFor(scene, i === scenes.length - 1, game);
      for (let j = 0; j < qs.length; j++) {
        const q = qs[j];
        const crew = api.players();
        if (!crew.length) return;
        api.show(`
          <div class="mem mem-ask">
            <div class="mem-tag">Picture ${i + 1} of ${scenes.length}, question ${j + 1} of ${qs.length}</div>
            <div class="card mem-prompt">${esc(q.q)}</div>
            <div class="mem-opts" style="--n:${q.options.length}">${q.options.map((o) => `<div class="card mem-opt">${esc(o)}</div>`).join('')}</div>
            <div class="mem-hint">The picture is gone. Answer from memory, on your phone.</div>
          </div>`);
        const got = await api.ask(crew, () => ({ kind: 'choice', prompt: q.q, options: q.options }), { seconds: ASK });

        const votes = q.options.map(() => 0);
        const right = [];
        for (const [pid, a] of got) {
          if (Number.isInteger(a) && a >= 0 && a < votes.length) votes[a]++;
          if (a === q.answer) {
            right.push(pid);
            api.score(pid, POINTS);
          }
        }
        for (const p of crew) track(p).marks[asked] = !got.has(p.pid) ? -1 : got.get(p.pid) === q.answer ? 1 : 0;
        asked++;

        const answer = q.options[q.answer];
        const said = got.size;
        const line = !said ? 'Nobody answered.'
          : right.length === said ? (said === 1 ? 'The only one who answered got it right.' : `All ${said} got it right.`)
            : !right.length ? 'Nobody got it right.'
              : `<b>${right.length}</b> of ${said} got it right.`;
        api.show(`
          <div class="mem mem-rev">
            <div class="mem-frame small">${M.picture(scene, q)}</div>
            <div class="mem-side">
              <div class="mem-tag">Picture ${i + 1}, question ${j + 1} of ${qs.length}</div>
              <div class="mem-q">${esc(q.q)}</div>
              <div class="card mem-answer"><span class="tick">✓</span>${esc(answer)}</div>
              <div class="mem-tally">${q.options.map((o, k) => `<div class="mem-row ${k === q.answer ? 'right' : ''}"><span>${esc(o)}</span><b>${votes[k]}</b></div>`).join('')}</div>
              <div class="mem-got">${line}</div>
              <div class="mem-who">${right.map((pid) => api.get(pid)).filter(Boolean).map((p) => api.bauble(p)).join('')}</div>
            </div>
          </div>`);
        api.sound(!said ? 'swish' : right.length * 2 >= said ? 'bell' : right.length ? 'pop' : 'sad');
        // "A star" reads as "a star" in a sentence; "JOY" and "3:00" stay as they are.
        // "Nothing" stays a quoted label, because "You said nothing" reads as no answer.
        const inText = (o) => (o === 'Nothing' ? '"Nothing"' : /^[A-Z](?:[a-z]|\s)/.test(o) ? o[0].toLowerCase() + o.slice(1) : o);
        for (const p of crew) {
          const a = got.get(p.pid);
          api.view(p, a === undefined ? api.wait('Too slow', `The answer was ${inText(answer)}.`)
            : a === q.answer ? api.wait(`+${POINTS}`, `Right, the answer was ${inText(answer)}.`)
              : api.wait('Not quite', `The answer was ${inText(answer)}. You said ${inText(q.options[a])}.`, 'loss'));
        }
        await api.sleep(4000);
      }
    }

    // The memory dump: what each elf still holds after the garbage collector.
    for (const p of api.players()) track(p); // anyone who came in at the very end is listed too
    const list = [...heap.values()].map((h) => ({
      ...h,
      right: h.marks.filter((m) => m === 1).length,
      of: h.marks.filter((m) => m !== undefined).length,
    })).sort((a, b) => b.right - a.right || a.name.localeCompare(b.name, 'fi'));
    if (!list.length) return;
    const top = list[0].right;
    const leaks = top > 0 ? list.filter((h) => h.right === top) : [];
    const full = list.filter((h) => h.of >= 3);
    const low = full.length ? Math.min(...full.map((h) => h.right)) : top;
    const sweepers = low < top ? full.filter((h) => h.right === low) : [];
    const names = (hs) => esc(api.andList(hs.map((h) => h.name)));
    // "7 of 9", or "7 each" when they were not all asked as many.
    const outOf = (hs, n, verb = '') => (hs.every((h) => h.of === hs[0].of) ? `${n} of ${hs[0].of}${verb && ` ${verb}`}` : `${n}${verb && ` ${verb}`} each`);
    const cols = list.length > 8 ? 2 : 1;
    const CELL = { 1: 'ok', 0: 'bad', '-1': 'miss' }; // right, wrong, no answer; not asked: 'off'
    const verdict = [];
    if (!leaks.length) verdict.push('Nobody got a single one right.');
    else if (leaks.length > 3) verdict.push(`<b>${leaks.length} elves</b> remembered the most, ${outOf(leaks, top)}.`);
    else verdict.push(`<b>${names(leaks)}</b> remembered the most, ${outOf(leaks, top)}.`);
    if (sweepers.length && sweepers.length <= 3) verdict.push(`${names(sweepers)} kept ${outOf(sweepers, low)}. Very tidy.`);
    api.show(`
      <div class="mem mem-dump">
        <div class="tv-title display">Memory dump</div>
        <div class="mem-heap" style="--cols:${cols};--rows:${Math.ceil(list.length / cols)}">
          ${list.map((h, k) => {
            const p = api.get(h.pid) || h;
            const cells = Array.from({ length: asked }, (_, n) => `<i class="${CELL[h.marks[n]] || 'off'}"></i>`).join('');
            return `<div class="card mem-line ${leaks.includes(h) ? 'top' : ''}" style="animation-delay:${(k * 0.06).toFixed(2)}s">
              ${api.bauble(p)}<span class="name">${esc(h.name)}</span><span class="mem-cells">${cells}</span><b>${h.right} of ${h.of}</b></div>`;
          }).join('')}
        </div>
        <div class="mem-verdict">${verdict.join('<br>')}</div>
      </div>`);
    api.sound('fanfare');
    for (const h of list) {
      const p = api.get(h.pid);
      if (!p) continue;
      api.view(p, leaks.includes(h)
        ? api.wait('Biggest memory leak!', `You remembered ${h.right} of ${h.of}, for ${h.right * POINTS} points.`, 'win')
        : api.wait(`${h.right} of ${h.of} right`, h.right ? `You got ${h.right * POINTS} points. Look at the TV.` : 'Look at the TV.', h.right ? 'win' : 'loss'));
    }
    await api.sleep(Math.min(12000, 7000 + list.length * 300));
  },
};
