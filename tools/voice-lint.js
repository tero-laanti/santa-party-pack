// voice-lint: flags the text the voice guide bans. Run it from the repo root:
//   node tools/voice-lint.js          errors and warnings, exit code 1 if there are errors
//   node tools/voice-lint.js --emoji  every emoji in the text instead, for the art pass
// It reads what a player or the host can see: the strings in public/*.js and
// public/rounds/*.js, the text and visible attributes in public/*.html, CSS
// content, the server's messages and README.md. Comments and regular expressions
// are code, so it skips them.
// A line with "voice-ok" in it is skipped: say why next to it, as in
// "// voice-ok: painted on the sleigh". Inside HTML, write <!-- voice-ok: why -->.
// To lint another checkout, give its folder: node tools/voice-lint.js ../other
'use strict';
const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2);
const listEmoji = args.includes('--emoji');
const repo = path.resolve(args.find((a) => !a.startsWith('-')) || path.join(__dirname, '..'));

// [level, what, regex, scope, except]. A rule tests each piece of text that has a
// letter in it. Scope 'all' tests every piece, so a dot alone in a join counts too.
// Scope 'string' tests a whole string literal at once, which is usually one
// screen, and skips words in quotation marks, such as a shout. A piece that
// matches except doesn't count.
const RULES = [
  ['error', 'middle dot or bullet as a separator', /[·•‧∙⋅]/, 'all'],
  ['error', 'em dash', /—/, 'all'],
  ['error', 'spaced en dash (write "to")', /\S\s+–\s+\S/, 'all'],
  ['error', 'chatbot cheer', /\b(oops|uh-?oh|whoops|yay|woo-?hoo|let['’]?s (go|get started|dive)|are you ready|awesome|amazing|incredible|great job|well done|you'?ve got this|cheer (them|us|everyone) on|ho ho ho)\b/i],
  ['error', 'AI or greeting-card vocabulary', /\b(delve|tapestry|testament|vibrant|seamless|elevate|unlock|leverage|embark|realm|showcase|foster|journey|festive (fun|cheer)|holiday cheer|spread the joy|magic of christmas|winter wonderland|'?tis the season|whether you'?re)\b/i],
  ['error', 'hedge or announcement', /\b(it['’]?s worth noting|note that|please note|keep in mind|just so you know|here['’]s (how|what|the)|let['’]s)\b/i],
  ['error', 'two exclamation marks in one string', /!\s*!|![^!]{1,60}!/, 'string'],
  ['error', '"pts"', /(\d|\{x\})\s*pts\b/],
  ['error', 'Finnish word with an English -s', /\b(tonttu|pipari|joulutorttu|glögi|pukki|kinkku)s\b/i],
  ['warn', 'not X but Y', /\b(not (just|only)\b|isn'?t just|rather than)|\bit'?s not [^.]{1,30}, it'?s\b/i],
  ['warn', 'emoji in front of a title or line', /^\p{Extended_Pictographic}\uFE0F?\s+[A-Z]/u],
  ['warn', 'Finnish word explained in brackets', /laatikko \(|\((pipari|carrot|swede)\)/i],
  ['warn', 'formula on screen', /\b[A-Z][a-z]+ = |√/],
  ['warn', 'colon hinge (write the sentence)', /\b[A-Z][a-z]+(?: [a-z]+){0,3}: [a-z+−\d{]/],
  // Words, not numbers, so "Release 24.12 is out." isn't two fragments.
  ['warn', 'two fragments in a row', /(?:^|[.!?] )(?:[\p{L}'’]+ )?[\p{L}'’]+\. (?:[\p{L}'’]+ )?[\p{L}'’]+[.!](?![\p{L}\d])/u],
  // Not a sentence that opens with a clause, as in "If it stops, start it again and wait."
  ['warn', 'list of three (needed, or rhythm?)', /^(?=.{0,70}$)(?:[^,.!?]{2,30}, ){2,}(?:(?:and|or) )?[^,.!?]{2,40}[.!]$|^(?=.{0,70}$)[^,.!?]{2,30}, [^,.!?]{2,30},? (?:and|or) [^,.!?]{2,40}[.!]$/i,
    '', /(?:^|, )(?:if|when|whenever|while|once|after|before|as|since|because|unless|until|so|but|which|who|where)\b/i],
  ['warn', 'narrator counted as a player', /\bof us\b/i],
  ['warn', 'guilt trip', /\b(disappointed|ashamed)\b/i],
  ['warn', 'curly quote (the source uses straight ones)', /[‘’“”]/, 'all'],
];

// A mission word counts inside a longer word too (penguins, joulusauna,
// Muumilaakso), except in these ordinary words that only contain one.
const INNOCENT = /\b(excellen\w*|excelsior|elvish\w*|sprinters?|allegor\w*|legolas|sabbat\w*|hirvit\w*)/gi;
// The server's text is what it prints and what it sends a browser, not its protocol.
const SERVER_TEXT = /^console\.\w+$|(?:^|\.)end$/;
const EMOJI = /\p{Regional_Indicator}{2}|[#*\d]\uFE0F?\u20E3|\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?)*/gu;

// ---------- Reading the text ----------
// A piece of text is { line, last, text }: one block on screen, and the lines of
// the source it starts and ends on. A string is the pieces of one literal.
const NL = '\u0001'; // a line break in the source, so each piece knows its line
const SEP = '\u0002'; // a break between two blocks of text on screen
const SPACE = /[ \t\r\n\u0001]+/g;
const INLINE = /^(a|abbr|b|cite|code|em|i|kbd|mark|q|s|small|strong|sub|sup|time|u)$/i;
const SHOWN = /\s(?:aria-label|title|placeholder|alt)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;
const ENTITY = { nbsp: '\u00A0', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", middot: '·', bull: '•', mdash: '—', ndash: '–', hellip: '…', times: '×', minus: '−', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”' };
const count = (s, ch) => s.split(ch).length - 1;
const keepLines = (s) => NL.repeat(count(s, NL));

// What a literal shows: escapes and entities decoded, tags gone, and the text cut
// into pieces where block tags (div, p, br, span...) or \n break it. Inline tags
// (b, i, small...) don't. aria-label, title, placeholder and alt are pieces too.
function visible(raw, line, cook) {
  let s = raw.replace(/\r?\n/g, NL);
  if (cook) {
    s = s.replace(/\\(u\{[\da-f]+\}|u[\da-f]{4}|x[\da-f]{2}|[^])/gi, (m, e) => {
      if (e.length > 1) return String.fromCodePoint(parseInt(e.replace(/[ux{}]/gi, ''), 16));
      return e === 'n' ? SEP : e === 't' || e === 'r' ? ' ' : e;
    });
  }
  const pieces = [];
  s = s.replace(/<!--[^]*?-->/g, keepLines);
  // A tag cut in two by a ${...} or a +, at either end of the literal.
  s = s.replace(/<[a-z][\w-]*(?:\s[^<>]*)?$/i, keepLines).replace(/^[^<>]*?\s[\w-]+="[^"]*"[^<>]*>/, keepLines);
  s = s.replace(/<[!/]?[a-z][^>]*>/gi, (tag, at, all) => {
    for (const a of tag.matchAll(SHOWN)) {
      const text = (a[1] ?? a[2]).trim();
      if (text) pieces.push({ line: line + count(all.slice(0, at + a.index), NL), text });
    }
    const name = /^<\/?([a-z][\w-]*)/i.exec(tag);
    return (name && INLINE.test(name[1]) ? '' : SEP) + keepLines(tag);
  });
  s = s.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] !== '#') return ENTITY[e.toLowerCase()] ?? m;
    return String.fromCodePoint(/x/i.test(e) ? parseInt(e.slice(2), 16) : Number(e.slice(1)));
  });
  let at = line;
  for (const part of s.split(SEP)) {
    const lead = /^[ \t\r\n\u0001]*/.exec(part)[0];
    const body = part.slice(lead.length).replace(/[ \t\r\n\u0001]+$/, '');
    if (body) pieces.push({ line: at + count(lead, NL), last: at + count(lead + body, NL), text: body.replace(SPACE, ' ') });
    at += count(part, NL);
  }
  for (const p of pieces) p.last = p.last || p.line;
  return pieces.sort((a, b) => a.line - b.line);
}

// The string and template literals in a script, with the line each starts on and
// the call they're an argument of, such as console.log. ${...} becomes {x}, and
// the strings inside it are literals of their own.
function scanJs(src, line0 = 1) {
  const found = [];
  let i = 0;
  let line = line0;
  let last = ''; // the token before, which tells a regular expression from a division
  let name = ''; // the dotted name last read, such as console.log
  const calls = []; // the name of each open bracket's call, or '' for a plain bracket
  const take = () => { if (src[i] === '\n') line++; return src[i++]; };
  const literal = (end) => {
    const start = line;
    let raw = '';
    while (i < src.length && src[i] !== end) {
      if (src[i] === '\\') raw += take() + take();
      else if (end === '`' && src[i] === '$' && src[i + 1] === '{') {
        const from = line;
        take(); take(); code(true);
        raw += `{x}${'\n'.repeat(line - from)}`; // the lines the ${...} took, so later pieces keep their line
      }
      else if (end !== '`' && src[i] === '\n') break;
      else raw += take();
    }
    take();
    found.push({ line: start, raw, call: calls[calls.length - 1] || '' });
  };
  const regex = () => {
    let inClass = false;
    take();
    while (i < src.length && src[i] !== '\n') {
      const c = take();
      if (c === '\\') take();
      else if (c === '[') inClass = true;
      else if (c === ']') inClass = false;
      else if (c === '/' && !inClass) break;
    }
    while (/[a-z]/i.test(src[i] || '')) take();
  };
  const code = (inTemplate) => {
    let depth = 0;
    while (i < src.length) {
      const c = src[i];
      const next = src[i + 1];
      if (/\s/.test(c)) take();
      else if (c === '/' && next === '/') { while (i < src.length && src[i] !== '\n') take(); }
      else if (c === '/' && next === '*') { take(); take(); while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) take(); take(); take(); }
      else if (c === '\'' || c === '"' || c === '`') { take(); literal(c); last = 'x'; }
      else if (c === '/' && (/^$|[(,=:[!&|?{};+\-*%<>~^]$/.test(last) || /^(return|typeof|case|do|else|in|of|new|delete|void|throw|instanceof|yield|await)$/.test(last))) { regex(); last = 'x'; }
      else if (/[\w$]/.test(c)) {
        let w = '';
        while (i < src.length && /[\w$]/.test(src[i])) w += take();
        name = last === '.' ? `${name}.${w}` : w;
        last = w;
      } else {
        if (c === '(') calls.push(/^[\w$]+$/.test(last) ? name : '');
        if (c === ')') calls.pop();
        if (c === '{') depth++;
        if (c === '}' && depth-- === 0 && inTemplate) { take(); return; }
        last = take();
      }
    }
  };
  code(false);
  return found;
}

const jsStrings = (src, line0 = 1, only = /^/) => scanJs(src, line0).filter((t) => only.test(t.call)).map((t) => visible(t.raw, t.line, true));

// CSS can put text on screen with content: '...'.
const cssStrings = (src, line0 = 1) => src.split('\n').flatMap((l, k) =>
  [...l.matchAll(/\bcontent\s*:\s*(?:"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)')/g)].map((m) => visible(m[1] ?? m[2], line0 + k, false)));

// A page: its text and visible attributes, and the strings of its own scripts and styles.
function htmlStrings(src) {
  const strings = [];
  const lineOf = (at) => 1 + count(src.slice(0, at), '\n');
  const page = src.replace(/(<(script|style)\b[^>]*>)([^]*?)(<\/\2>)/gi, (m, open, kind, body, close, at) => {
    const line = lineOf(at + open.length);
    strings.push(...(kind.toLowerCase() === 'script' ? jsStrings(body, line) : cssStrings(body, line)));
    return open + body.replace(/[^\n]/g, ' ') + close;
  });
  for (const piece of visible(page, 1, false)) strings.push([piece]);
  return strings;
}

// The README: each line outside code blocks, with `code` read as {x}.
function markdownStrings(src) {
  let fenced = false;
  return src.split('\n').flatMap((l, k) => {
    if (/^\s*(```|~~~)/.test(l)) { fenced = !fenced; return []; }
    if (fenced) return [];
    const text = l.replace(/`[^`]*`/g, '{x}').replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/\*\*|__/g, '').replace(/^\s*(#+|[-*+]|\d+\.|>)\s+/, '');
    return [visible(text, k + 1, false)];
  });
}

function stringsOf(file, src) {
  if (file.endsWith('.html')) return htmlStrings(src);
  if (file.endsWith('.css')) return cssStrings(src);
  if (file.endsWith('.md')) return markdownStrings(src);
  return jsStrings(src, 1, file.startsWith(`server${path.sep}`) ? SERVER_TEXT : /^/);
}

// ---------- The files ----------
const ls = (dir, re) => (fs.existsSync(path.join(repo, dir))
  ? fs.readdirSync(path.join(repo, dir)).filter((f) => re.test(f)).sort().map((f) => path.join(dir, f)) : []);
const files = [...ls('public', /\.(js|html|css)$/), ...ls('public/rounds', /\.(js|css)$/), ...ls('server', /\.js$/), ...ls('.', /^README\.md$/), ...ls('docs', /^host-guide\.md$/)];
const sources = new Map(files.map((f) => [f, fs.readFileSync(path.join(repo, f), 'utf8')]));

// The secret mission words, from MISSION_WORDS wherever it's defined. An entry
// like 'moose (or hirvi)' gives both words.
let mission = null;
for (const [file, src] of sources) {
  const m = file.endsWith('.js') && /\bMISSION_WORDS\s*=\s*\[([^\]]*)\]/.exec(src);
  if (!m) continue;
  const first = 1 + count(src.slice(0, m.index), '\n');
  const words = scanJs(m[1]).flatMap((t) => t.raw.replace(/\)$/, '').split(' (or ')).map((w) => w.trim()).filter(Boolean);
  mission = { file, first, last: first + count(m[0], '\n'), words };
}
if (!mission || !mission.words.length) {
  console.error(`voice-lint: no MISSION_WORDS list found under ${path.join(repo, 'public')}, so the mission words can't be checked.`);
  process.exit(2);
}
const inList = (file, p) => file === mission.file && p.line >= mission.first && p.line <= mission.last;

// ---------- --emoji: a to-do list for the art pass ----------
if (listEmoji) {
  const tally = new Map();
  let lineCount = 0;
  for (const [file, src] of sources) {
    const lines = src.split('\n');
    const found = new Map(); // line -> emoji on it
    for (const piece of stringsOf(file, src).flat()) {
      for (const [e] of piece.text.matchAll(EMOJI)) {
        let line = piece.line;
        for (let l = piece.line; l <= piece.last; l++) if (lines[l - 1].includes(e)) { line = l; break; }
        if (!found.has(line)) found.set(line, new Set());
        found.get(line).add(e);
      }
    }
    for (const [line, set] of [...found].sort((a, b) => a[0] - b[0])) {
      lineCount++;
      for (const e of set) tally.set(e, (tally.get(e) || 0) + 1);
      console.log(`${file}:${line}  ${[...set].join(' ')}  ${lines[line - 1].trim().slice(0, 90)}`);
    }
  }
  console.log(`\n${[...tally].sort((a, b) => b[1] - a[1]).map(([e, n]) => `${String(n).padStart(4)}  ${e}`).join('\n')}`);
  console.log(`\n${tally.size} different emoji on ${lineCount} lines. This list doesn't count as errors.`);
  process.exit(0);
}

// ---------- The rules ----------
const words = mission.words.map((w) => [`secret mission word "${w}"`, w.toLowerCase()]);
const hasLetter = (text) => /\p{L}/u.test(text.replace(/\{x\}/g, ''));
const snippet = (text, at) => (text.length <= 70 ? text : at < 40 ? `${text.slice(0, 69)}…` : `…${text.slice(at - 25, at + 44)}`);
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const hits = new Map(); // file:line:what -> [file, line, level, what, text]
for (const [file, src] of sources) {
  const lines = src.split('\n');
  // A match is on the first line of its piece that has the matched text in it,
  // or else on the line the piece starts on.
  const hit = (piece, level, what, text, at, found) => {
    const key = found.replace(/\{x\}[^]*/, '').slice(0, 12).toLowerCase();
    let line = piece.line;
    for (let l = piece.line; key && l <= piece.last; l++) if (lines[l - 1].toLowerCase().includes(key)) { line = l; break; }
    if (lines[line - 1].includes('voice-ok') || hits.has(`${file}:${line}:${what}`)) return;
    // A piece with no words in it, like the dot in a join, makes sense only on its source line.
    if (!hasLetter(text)) { text = lines[line - 1].trim(); at = Math.max(0, text.toLowerCase().indexOf(key)); }
    hits.set(`${file}:${line}:${what}`, [file, line, level, what, snippet(text, at)]);
  };
  for (const string of stringsOf(file, src)) {
    const pieces = string.filter((p) => !inList(file, p));
    for (const piece of pieces) {
      const texty = hasLetter(piece.text);
      for (const [level, what, re, scope, except] of RULES) {
        if (scope === 'string' || (scope !== 'all' && !texty)) continue;
        const m = re.exec(piece.text);
        if (m && !(except && except.test(piece.text))) hit(piece, level, what, piece.text, m.index, m[0]);
      }
      if (!texty) continue;
      const plain = piece.text.toLowerCase().replace(INNOCENT, ' ');
      for (const [what, w] of words) if (plain.includes(w)) hit(piece, 'error', what, piece.text, plain.indexOf(w), w);
    }
    // Rules for a whole string: join its pieces, blank out what's in quotation
    // marks, and find the piece a match starts in.
    let joined = '';
    const starts = pieces.map((p) => { const at = joined.length; joined += `${p.text} `; return at; });
    const unquoted = joined.replace(/"[^"]*"|“[^”]*”/g, (q) => ' '.repeat(q.length));
    for (const [level, what, re, scope] of RULES) {
      const m = scope === 'string' && re.exec(unquoted);
      if (!m) continue;
      let k = starts.length - 1;
      while (starts[k] > m.index) k--;
      hit(pieces[k], level, what, joined.trim(), m.index, pieces[k].text.slice(m.index - starts[k]));
    }
  }
}

const counts = {};
const perFile = new Map(files.map((f) => [f, { error: 0, warn: 0 }]));
let errors = 0;
for (const [file, line, level, what, text] of [...hits.values()].sort((a, b) => files.indexOf(a[0]) - files.indexOf(b[0]) || a[1] - b[1])) {
  counts[what] = (counts[what] || 0) + 1;
  perFile.get(file)[level]++;
  if (level === 'error') errors++;
  console.log(`${file}:${line}  ${level}  ${what}: ${text}`);
}
const warnings = hits.size - errors;
if (hits.size) {
  console.log(`\n${Object.entries(counts).map(([what, n]) => `${String(n).padStart(4)}  ${what}`).join('\n')}`);
  console.log('\nerrors  warnings  file');
  for (const [file, n] of perFile) if (n.error || n.warn) console.log(`${String(n.error).padStart(6)}  ${String(n.warn).padStart(8)}  ${file}`);
}
console.log(`\nChecked ${files.length} files and ${mission.words.length} secret mission words.`);
console.log(errors ? `${plural(errors, 'error')} and ${plural(warnings, 'warning')}` : `No errors, ${plural(warnings, 'warning')}`);
process.exit(errors ? 1 : 0);
