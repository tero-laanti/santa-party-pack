#!/usr/bin/env node
// paper-lint: the three rules of the paper look, checked in the files themselves.
//   emoji    no emoji in a string players see
//   corners  no border-radius and no box-shadow, anywhere but public/paper/tokens.css
//   small    no text under 34 px on the TV or under 16 px on a phone, wherever a
//            file says the size itself
// and one check that keeps the console clean on party night:
//   sounds   the RECORDED list in public/paper/sound.js and the files in
//            public/paper/sounds/ agree
//
//   node tools/paper-lint.js              the paper files and the converted rounds
//   node tools/paper-lint.js --all        every file under public/, the old look too
//   node tools/paper-lint.js --also public/rounds/census.css
//                                         this once, also these files (a * is allowed)
//   node tools/paper-lint.js --files      the files it would check, and no more
//   node tools/paper-lint.js --sizes      every size it read, and what it made of it
//   node tools/paper-lint.js --self-test  a tree that is wrong on purpose must fail
//   node tools/paper-lint.js ../other     another checkout
// Exit code: 0 nothing found, 1 something found, 2 wrong use.
//
// The old look has all three (emoji, round corners, small text), so the lint only
// reads the files of the paper look: everything under public/paper/, the style guide,
// and the CONVERTED list below. A package that converts a round adds the round's
// files to that list in the same commit.
//
// What it lets through:
//   - a line with "paper-ok: why" in a comment on it. The reason is part of it;
//   - border-radius: 0 and box-shadow: none, which switch the thing off;
//   - comments. A rule may be named in one.
// How it tells the TV from a phone, for the size rule. The first of these that says:
//   1. the selector: .phone in it is a phone, .tv in it is the TV;
//   2. the value: made of --ph- tokens is a phone, of --tv- tokens the TV;
//   3. a comment /* paper-lint: phone */ or /* paper-lint: tv */ above it. It holds
//      for the rest of the file, or until the next such comment;
//   4. the file: "phone" in its name is a phone.
// Everything else is the TV. /* paper-lint: page */ says that what follows is no
// game screen at all, such as the captions of the style guide: its sizes are not
// judged, whatever the selector says.
// Sizes are worked out where the file allows it: px, var() from the tokens, calc(),
// min(), max() and clamp(). An em, a vw or a size set by a script can't be worked
// out here. tools/fit-check.js measures those in the browser.
'use strict';
const fs = require('fs');
const path = require('path');
const os = require('os');

// ================================= CONVERTED =================================
// The files that keep the three rules, besides the paper files. A path from the
// top of the repo. A * stands for any run of letters, so 'public/rounds/census*'
// is census.js, census.css and census-phone.js.
const CONVERTED = [
  'public/phone.html',
  'public/phone.js',
  'public/rounds/lobby-phone.js',
  'public/practice.*',
  'public/tv.js',
  'public/index.html',
  'public/rounds/lobby.*',
  'public/rounds/census*',
  'public/rounds/letters*',
  'public/rounds/sweater*',
  'public/rounds/fetch*',
  'public/rounds/tonttu*',
  'public/rounds/stopwatch*',
  'public/rounds/merge*',
  'public/rounds/lem*',
  'public/rounds/rooftop*',
  'public/rounds/race*',
  'public/rounds/memory*',
  'public/rounds/casino*',
  'public/rounds/derby*',
  'public/rounds/wishes*',
  'public/rounds/chain*',
];
// =============================================================================

const PAPER = ['public/paper/', 'public/styleguide.html']; // always checked
const NOT_OURS = ['public/vendor/', 'public/paper/fonts/', 'public/paper/tiles/']; // never checked
const CORNERS_HOME = 'public/paper/tokens.css'; // the one file that may round a corner or cast a box-shadow
const SOUND_JS = 'public/paper/sound.js';
const SOUND_DIR = 'public/paper/sounds';
const MIN = { tv: 34, phone: 16 };
const KINDS = /\.(js|mjs|css|html|svg)$/;
const AUDIO = /\.(mp3|m4a|wav|ogg)$/i;
// The same emoji as tools/voice-lint.js counts.
const EMOJI = /\p{Regional_Indicator}{2}|[#*\d]\uFE0F?\u20E3|\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?)*/gu;
const CORNER = /(?:-webkit-|-moz-)?\bborder-(?:(?:top|bottom|start|end)-(?:left|right|start|end)-)?radius\b|(?:-webkit-|-moz-)?\bbox-shadow\b|\bborder(?:(?:Top|Bottom|Start|End)(?:Left|Right|Start|End))?Radius\b|\bboxShadow\b/g;
const OFF = /^\s*[:=]\s*['"`]?\s*(?:0(?:px|%|em|rem)?(?:\s+0(?:px|%|em|rem)?)*|none)\s*(?:!important)?\s*['"`]?\s*(?:[;,}\n)]|$)/;

const count = (s, ch) => s.split(ch).length - 1;
const posix = (p) => p.split(path.sep).join('/');
const round2 = (n) => Math.round(n * 100) / 100;

// ---------- reading a script: its strings, and its code without the comments ----------
// The same reader as voice-lint.js. A ${...} in a template is code of its own, and
// the strings inside it are strings of their own.
function scanJs(src, line0 = 1) {
  const strings = [];
  const comments = [];
  let i = 0;
  let line = line0;
  let last = '';
  const take = () => { if (src[i] === '\n') line++; return src[i++]; };
  const literal = (end) => {
    const start = line;
    let raw = '';
    while (i < src.length && src[i] !== end) {
      if (src[i] === '\\') raw += take() + take();
      else if (end === '`' && src[i] === '$' && src[i + 1] === '{') { const from = line; take(); take(); code(true); raw += `{x}${'\n'.repeat(line - from)}`; } // the lines the ${...} took, so each line of the string keeps its number
      else if (end !== '`' && src[i] === '\n') break;
      else raw += take();
    }
    take();
    strings.push({ line: start, last: line, raw });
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
  function code(inTemplate) {
    let depth = 0;
    while (i < src.length) {
      const c = src[i];
      const next = src[i + 1];
      if (/\s/.test(c)) take();
      else if (c === '/' && next === '/') { const from = i; while (i < src.length && src[i] !== '\n') take(); comments.push([from, i]); }
      else if (c === '/' && next === '*') { const from = i; take(); take(); while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) take(); take(); take(); comments.push([from, i]); }
      else if (c === '\'' || c === '"' || c === '`') { take(); literal(c); last = 'x'; }
      else if (c === '/' && (/^$|[(,=:[!&|?{};+\-*%<>~^]$/.test(last) || /^(return|typeof|case|do|else|in|of|new|delete|void|throw|instanceof|yield|await)$/.test(last))) { regex(); last = 'x'; }
      else if (/[\w$]/.test(c)) { let w = ''; while (i < src.length && /[\w$]/.test(src[i])) w += take(); last = w; }
      else {
        if (c === '{') depth++;
        if (c === '}' && depth-- === 0 && inTemplate) { take(); return; }
        last = take();
      }
    }
  }
  code(false);
  const chars = src.split('');
  for (const [from, to] of comments) for (let k = from; k < to && k < chars.length; k++) if (chars[k] !== '\n') chars[k] = ' ';
  return { strings, code: chars.join('') };
}
// What a string shows once its escapes are read: '\u{1F384}' is a tree too.
const cooked = (raw) => raw.replace(/\\(u\{[\da-f]+\}|u[\da-f]{4}|x[\da-f]{2}|[^])/gi, (m, e) => {
  if (/^u\{/i.test(e)) return String.fromCodePoint(parseInt(e.slice(2, -1), 16));
  if (/^[ux]/i.test(e) && e.length > 1) return String.fromCharCode(parseInt(e.slice(1), 16));
  return e === 'n' || e === 't' || e === 'r' ? ' ' : e;
});
const entities = (s) => s.replace(/&#(x[\da-f]+|\d+);/gi, (m, e) => {
  const n = /^x/i.test(e) ? parseInt(e.slice(1), 16) : Number(e);
  try { return String.fromCodePoint(n); } catch { return m; }
});

// ---------- reading a style sheet: every declaration, with the selectors around it ----------
function scanCss(src, line0 = 1) {
  const decls = [];
  const open = []; // the selectors, or the at-rules, of the blocks we are inside
  let buf = ''; let bufLine = line0; let line = line0; let depth = 0;
  const flush = () => {
    const text = buf.trim();
    buf = '';
    if (!text || !open.length) return;
    const m = /^([-\w]+)\s*:\s*([^]+)$/.exec(text);
    if (m) decls.push({ prop: m[1].toLowerCase(), value: m[2].trim(), line: bufLine, selectors: open.join(' { ') });
  };
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (c === '/' && src[i + 1] === '*') {
      const end = src.indexOf('*/', i + 2);
      const stop = end < 0 ? src.length : end + 2;
      line += count(src.slice(i, stop), '\n');
      i = stop - 1;
      continue;
    }
    if (c === '"' || c === '\'') {
      let j = i + 1;
      while (j < src.length && src[j] !== c) { if (src[j] === '\\') j++; j++; }
      if (!buf.trim()) bufLine = line;
      buf += src.slice(i, j + 1);
      line += count(src.slice(i, j + 1), '\n');
      i = j;
      continue;
    }
    if (c === '\n') line++;
    if (c === '(') depth++;
    else if (c === ')') depth = Math.max(0, depth - 1);
    if (depth === 0 && c === '{') { open.push(buf.trim().replace(/\s+/g, ' ')); buf = ''; continue; }
    if (depth === 0 && c === '}') { flush(); open.pop(); continue; }
    if (depth === 0 && c === ';') { flush(); continue; }
    if (!buf.trim() && /\S/.test(c)) bufLine = line;
    buf += c;
  }
  return decls;
}
const deviceOfSelector = (sel) => (/\.phone(?![\w-])/.test(sel) ? 'phone' : /\.tv(?![\w-])/.test(sel) ? 'tv' : '');

// ---------- working out a size ----------
// A value is { lo, hi, px }: the least and the most it can be, in px or as a plain
// number. null means the file alone doesn't settle it.
function valueOf(text, env) {
  const tokens = [];
  const re = /\s*(?:(\d*\.?\d+(?:e[-+]?\d+)?)([a-z%]*)|(--[\w-]+)|([a-z][\w-]*)|([-+*/(),]))/giy;
  let at = 0;
  const src = text.replace(/!important\s*$/i, '').trim();
  while (at < src.length) {
    re.lastIndex = at;
    const m = re.exec(src);
    if (!m) return null; // a ${...}, a quote: not a plain value
    at = re.lastIndex;
    if (m[1] !== undefined) tokens.push({ t: 'num', n: Number(m[1]), unit: (m[2] || '').toLowerCase() });
    else if (m[3]) tokens.push({ t: 'var', name: m[3] });
    else if (m[4]) tokens.push({ t: 'word', name: m[4].toLowerCase() });
    else tokens.push({ t: m[5] });
  }
  let p = 0;
  const peek = () => tokens[p] || { t: 'end' };
  const num = (lo, hi, px) => ({ lo, hi, px });
  const add = (a, b, sign) => (!a || !b || a.px !== b.px ? null : sign > 0 ? num(a.lo + b.lo, a.hi + b.hi, a.px) : num(a.lo - b.hi, a.hi - b.lo, a.px));
  const mul = (a, b) => {
    if (!a || !b || (a.px && b.px)) return null;
    const all = [a.lo * b.lo, a.lo * b.hi, a.hi * b.lo, a.hi * b.hi];
    return num(Math.min(...all), Math.max(...all), a.px || b.px);
  };
  const div = (a, b) => (!a || !b || b.px || b.lo <= 0 ? null : num(a.lo / b.hi, a.hi / b.lo, a.px));
  const most = (list) => { // max(): at least the biggest of what is known
    const known = list.filter(Boolean);
    if (!known.length) return null;
    return num(Math.max(...known.map((v) => v.lo)), known.length === list.length ? Math.max(...known.map((v) => v.hi)) : Infinity, known[0].px);
  };
  const least = (list) => (list.some((v) => !v) ? null : num(Math.min(...list.map((v) => v.lo)), Math.min(...list.map((v) => v.hi)), list[0].px));
  function args() { // after a "(": every argument up to its ")"
    const list = [];
    if (peek().t === ')') { p++; return list; }
    for (;;) {
      list.push(sum());
      const t = peek().t;
      p++;
      if (t === ')' || t === 'end') return list;
      if (t !== ',') { skipToClose(); return [null]; }
    }
  }
  function skipToClose() { let d = 1; while (p < tokens.length && d > 0) { if (tokens[p].t === '(') d++; if (tokens[p].t === ')') d--; p++; } }
  function atom() {
    const t = peek();
    if (t.t === 'num') { p++; return t.unit === 'px' ? num(t.n, t.n, true) : t.unit === '' ? num(t.n, t.n, false) : null; }
    if (t.t === '-' || t.t === '+') { p++; const v = atom(); return v && t.t === '-' ? num(-v.hi, -v.lo, v.px) : v; }
    if (t.t === '(') { p++; const v = sum(); if (peek().t === ')') p++; return v; }
    if (t.t === 'word' && tokens[p + 1] && tokens[p + 1].t === '(') {
      p += 2;
      if (t.name === 'var') {
        const name = peek().t === 'var' ? peek().name : '';
        p++;
        let fallback;
        if (peek().t === ',') { p++; fallback = sum(); }
        skipToClose();
        return name ? lookUp(name, fallback, env) : null;
      }
      const list = args();
      if (t.name === 'calc') return list.length === 1 ? list[0] : null;
      if (t.name === 'max') return most(list);
      if (t.name === 'min') return least(list);
      if (t.name === 'clamp' && list.length === 3) return most([list[0], least([list[1], list[2]])]);
      return null;
    }
    p++;
    return null; // a word such as inherit or smaller
  }
  function product() {
    let v = atom();
    while (peek().t === '*' || peek().t === '/') { const op = tokens[p++].t; const w = atom(); v = op === '*' ? mul(v, w) : div(v, w); }
    return v;
  }
  function sum() {
    let v = product();
    while (peek().t === '+' || peek().t === '-') { const op = tokens[p++].t; v = add(v, product(), op === '+' ? 1 : -1); }
    return v;
  }
  const v = sum();
  return p >= tokens.length ? v : null;
}
// A token can be set in several places: the answer is the least and the most of them
// all. A setting under .phone doesn't count on the TV, and the other way round.
function lookUp(name, fallback, env) {
  const defs = (env.vars.get(name) || []).filter((d) => !d.device || !env.device || d.device === env.device);
  if (!defs.length || env.open.has(name)) return fallback === undefined ? null : fallback;
  env.open.add(name);
  let out = null; let first = true;
  for (const d of defs) {
    const v = valueOf(d.value, env);
    if (!v || (!first && out && v.px !== out.px)) { out = null; first = false; break; }
    out = first ? v : { lo: Math.min(out.lo, v.lo), hi: Math.max(out.hi, v.hi), px: v.px };
    first = false;
  }
  env.open.delete(name);
  return out;
}
// The size in a font shorthand: "700 var(--tv-note)/1.2 var(--font-text)".
function sizeInFont(value, env) {
  const parts = [];
  let depth = 0; let cur = '';
  for (const c of value) {
    if (c === '(') depth++;
    if (c === ')') depth--;
    if (depth === 0 && (/\s/.test(c) || c === '/')) { if (cur) parts.push(cur); cur = ''; if (c === '/') parts.push('/'); } else cur += c;
  }
  if (cur) parts.push(cur);
  const slash = parts.indexOf('/');
  if (slash > 0) return parts[slash - 1];
  for (const part of parts) {
    if (/^(normal|italic|oblique|bold|bolder|lighter|small-caps|condensed|expanded|\d{1,4})$/i.test(part)) continue; // style, weight, stretch
    if (/^var\(/.test(part)) { const v = valueOf(part, env); if (v && !v.px) continue; } // a weight from a token
    return /^[\d.]|^(var|calc|min|max|clamp)\(/i.test(part) ? part : null;
  }
  return null;
}

// ---------- the files ----------
function walk(repo, dir) {
  const out = [];
  const full = path.join(repo, dir);
  if (!fs.existsSync(full)) return out;
  for (const e of fs.readdirSync(full, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const rel = posix(path.join(dir, e.name));
    if (e.isDirectory()) { if (!NOT_OURS.includes(`${rel}/`)) out.push(...walk(repo, rel)); } else if (KINDS.test(e.name)) out.push(rel);
  }
  return out;
}
const matches = (pattern, file) => new RegExp(`^${pattern.split('*').map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('[^/]*')}$`).test(file);

function lint(repo, opts = {}) {
  const findings = [];
  const sizes = []; // every size read, for --sizes
  const stats = { ok: 0, unknown: 0, sizes: 0 };
  const add = (file, line, rule, what, text) => findings.push({ file, line, rule, what, text: String(text || '').trim().replace(/\s+/g, ' ').slice(0, 110) });
  const everything = walk(repo, 'public');
  const converted = opts.converted || CONVERTED;
  const listed = [...converted, ...(opts.also || [])];
  for (const pattern of listed) {
    if (!everything.some((f) => matches(pattern, f))) add(pattern, 0, 'list', converted.includes(pattern) ? 'is on the CONVERTED list of tools/paper-lint.js, and no file has that name' : 'no file has that name');
  }
  const inScope = (f) => opts.all || PAPER.some((p) => (p.endsWith('/') ? f.startsWith(p) : f === p)) || listed.some((pattern) => matches(pattern, f));
  const files = everything.filter(inScope);
  const sources = new Map(files.map((f) => [f, fs.readFileSync(path.join(repo, f), 'utf8')]));
  const deviceOfFile = (f) => (/phone/i.test(path.basename(f)) ? 'phone' : 'tv');

  // The tokens first: every --name any of the files sets, and the tokens file always.
  const vars = new Map();
  const collect = (css, line0) => {
    for (const d of scanCss(css, line0)) {
      if (!d.prop.startsWith('--')) continue;
      if (!vars.has(d.prop)) vars.set(d.prop, []);
      vars.get(d.prop).push({ value: d.value, device: deviceOfSelector(d.selectors) });
    }
  };
  const styleBlocks = (src) => [...src.matchAll(/(<style\b[^>]*>)([^]*?)<\/style>/gi)].map((m) => ({ body: m[2], line: 1 + count(src.slice(0, m.index + m[1].length), '\n') }));
  const tokenFiles = new Map(sources);
  if (!tokenFiles.has(CORNERS_HOME) && fs.existsSync(path.join(repo, CORNERS_HOME))) tokenFiles.set(CORNERS_HOME, fs.readFileSync(path.join(repo, CORNERS_HOME), 'utf8'));
  for (const [f, src] of tokenFiles) {
    if (f.endsWith('.css')) collect(src, 1);
    else if (/\.(html|svg)$/.test(f)) for (const b of styleBlocks(src)) collect(b.body, b.line);
  }

  for (const [file, src] of sources) {
    const lines = src.split('\n');
    const okOn = (n) => /paper-ok:\s*\S/.test(lines[n - 1] || '');
    const find = (line, rule, what, text) => { if (okOn(line)) stats.ok++; else add(file, line, rule, what, text === undefined ? lines[line - 1] : text); };
    // The marker comments: which one holds on each line.
    const sections = [];
    lines.reduce((now, l, k) => { const m = /paper-lint:\s*(tv|phone|page)\b/.exec(l); sections[k + 1] = m ? m[1] : now; return sections[k + 1]; }, '');
    const sectionAt = (n) => sections[n] || '';

    const emoji = new Map(); // line -> the emoji on it: one finding for a line, however many strings it has
    const emojiOn = (line, text) => {
      for (const [e] of entities(text).matchAll(EMOJI)) { if (!emoji.has(line)) emoji.set(line, new Set()); emoji.get(line).add(e); }
    };
    const judge = (line, size, device, text) => {
      stats.sizes++;
      sizes.push({ file, line, device, size, text: String(text === undefined ? lines[line - 1] : text).trim().replace(/\s+/g, ' ').slice(0, 110) });
      if (!size) { stats.unknown++; return; }
      if (!size.px || size.lo <= 0) return; // a plain number is no size, and nothing is read at 0
      if (size.lo < MIN[device] - 0.01) {
        const says = size.hi - size.lo < 0.01 ? `${round2(size.lo)} px` : `as small as ${round2(size.lo)} px`;
        find(line, 'small', `${says} on ${device === 'tv' ? 'the TV, and the least is 34' : 'a phone, and the least is 16'}`, text);
      }
    };
    const cornersIn = (code, line0) => {
      code.split('\n').forEach((l, k) => {
        for (const m of l.matchAll(CORNER)) {
          if (OFF.test(l.slice(m.index + m[0].length))) continue;
          find(line0 + k, 'corners', `${m[0]} outside ${CORNERS_HOME}`);
        }
      });
    };
    // Sizes written into a script or a tag: only a plain px number can be judged there.
    const sizesIn = (code, line0, fileDevice) => {
      code.split('\n').forEach((l, k) => {
        const n = line0 + k;
        const found = [];
        for (const m of l.matchAll(/\bfont-size\s*[:=]\s*['"]?\s*([\d.]+)px/gi)) found.push(Number(m[1]));
        for (const m of l.matchAll(/\bfontSize\s*[:=]\s*['"`]\s*([\d.]+)px/g)) found.push(Number(m[1]));
        for (const m of l.matchAll(/\bfont\s*[:=]\s*['"`]?([^;'"`<>]*?[\s'"`:])([\d.]+)px/g)) if (!/font-size/i.test(m[0])) found.push(Number(m[2]));
        if (!found.length) return;
        const section = sectionAt(n);
        if (section === 'page') return;
        for (const px of found) judge(n, { lo: px, hi: px, px: true }, section || fileDevice);
      });
    };
    const css = (text, line0, fileDevice) => {
      for (const d of scanCss(text, line0)) {
        if (/^(-webkit-|-moz-)?(border(-(top|bottom|start|end)-(left|right|start|end))?-radius|box-shadow)$/.test(d.prop)) {
          if (file !== CORNERS_HOME && !/^(0(px|%|em|rem)?(\s+0(px|%|em|rem)?)*|none)(\s*!important)?$/i.test(d.value)) find(d.line, 'corners', `${d.prop} outside ${CORNERS_HOME}`, `${d.selectors} { ${d.prop}: ${d.value} }`);
        }
        if (d.prop === 'content') emojiOn(d.line, cooked(d.value));
        if (d.prop !== 'font-size' && d.prop !== 'font') continue;
        const section = sectionAt(d.line);
        if (section === 'page') continue;
        const device = deviceOfSelector(d.selectors) || (/var\(\s*--ph-/.test(d.value) ? 'phone' : /var\(\s*--tv-/.test(d.value) ? 'tv' : '') || section || fileDevice;
        const env = { vars, device, open: new Set() };
        const size = d.prop === 'font' ? sizeInFont(d.value, env) : d.value;
        if (d.prop === 'font' && !size) continue; // font: inherit, or a system font
        judge(d.line, valueOf(size, env), device, `${d.selectors} { ${d.prop}: ${d.value} }`);
      }
    };
    const js = (text, line0, fileDevice) => {
      const scan = scanJs(text, line0);
      for (const s of scan.strings) s.raw.split('\n').forEach((part, k) => emojiOn(s.line + k, cooked(part)));
      cornersIn(scan.code, line0);
      sizesIn(scan.code, line0, fileDevice);
    };

    const fileDevice = deviceOfFile(file);
    if (file.endsWith('.css')) css(src, 1, fileDevice);
    else if (/\.m?js$/.test(file)) js(src, 1, fileDevice);
    else {
      // A page: its scripts and styles are read as such, and the rest is tags and text.
      const blank = (s) => s.replace(/[^\n]/g, ' ');
      let page = src.replace(/<!--[^]*?-->/g, blank);
      page = page.replace(/(<(script|style)\b[^>]*>)([^]*?)(<\/\2>)/gi, (m, open, kind, body, close, at) => {
        const line = 1 + count(page.slice(0, at + open.length), '\n');
        if (kind.toLowerCase() === 'script') js(body, line, fileDevice); else css(body, line, fileDevice);
        return open + blank(body) + close;
      });
      page.split('\n').forEach((l, k) => { if (l.trim()) emojiOn(k + 1, l); });
      cornersIn(page, 1);
      sizesIn(page, 1, fileDevice);
    }
    for (const [line, set] of emoji) find(line, 'emoji', `${[...set].join(' ')} in a string players see`);
  }

  // The sounds: what sound.js lists, and what is in the folder.
  const soundJs = path.join(repo, SOUND_JS);
  if (fs.existsSync(soundJs)) {
    const src = fs.readFileSync(soundJs, 'utf8');
    const lineOf = (at) => 1 + count(src.slice(0, at), '\n');
    const list = /const RECORDED = \[([^]*?)\n\s*\];/.exec(src);
    const table = /const CUES = \{([^]*?)\n {2}\};/.exec(src);
    if (!list || !table) add(SOUND_JS, 1, 'sounds', 'the lint can\'t find the RECORDED list or the CUES table, so it can\'t check the sounds');
    else {
      const cues = [...table[1].matchAll(/^\s{4}(\w+):\s*\{/gm)].map((m) => m[1].replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`));
      const recorded = scanJs(list[1], lineOf(list.index)).strings.map((s) => ({ name: s.raw, line: s.line }));
      const dir = path.join(repo, SOUND_DIR);
      const there = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => AUDIO.test(f)) : [];
      for (const r of recorded) {
        const base = r.name.replace(AUDIO, '').replace(/-\d+$/, '');
        if (!AUDIO.test(r.name)) add(SOUND_JS, r.line, 'sounds', `${r.name} on the RECORDED list is no sound file: mp3, m4a, wav or ogg`);
        else if (!there.includes(r.name)) add(SOUND_JS, r.line, 'sounds', `${r.name} is on the RECORDED list and not in ${SOUND_DIR}/: the browser would write a 404 to the console`);
        if (AUDIO.test(r.name) && !cues.includes(base) && !/^(say|bed)-[a-z\d-]+$/.test(base)) add(SOUND_JS, r.line, 'sounds', `${r.name} is not named after a cue, a line (say-) or a loop (bed-). ${SOUND_DIR}/README.md has the names`);
      }
      for (const f of there) {
        if (!recorded.some((r) => r.name === f)) add(`${SOUND_DIR}/${f}`, 0, 'sounds', `is in the folder and not on the RECORDED list of ${SOUND_JS}, so it is never played`);
        if (f !== f.toLowerCase() || /\s/.test(f)) add(`${SOUND_DIR}/${f}`, 0, 'sounds', 'file names are in small letters with dashes, so they are the same on every computer');
      }
      stats.cues = cues.length; stats.recorded = recorded.length;
    }
  }
  // The song list: paper/music.js plays what songs.json lists, and Slopfest has no
  // server to list the folder, so the file must match it (the server rewrites it at start).
  const musicDir = path.join(repo, 'public/paper/music');
  if (fs.existsSync(musicDir)) {
    const songs = fs.readdirSync(musicDir).filter((n) => /\.(mp3|m4a|ogg|opus|wav|webm)$/i.test(n) && !n.startsWith('.')).sort()
      .map((n) => `paper/music/${encodeURIComponent(n)}`);
    const listFile = path.join(musicDir, 'songs.json');
    let listed = null;
    try { listed = JSON.parse(fs.readFileSync(listFile, 'utf8')); } catch { /* missing or broken */ }
    if (JSON.stringify(listed) !== JSON.stringify(songs)) add('public/paper/music/songs.json', 1, 'music', 'does not list the songs in its folder: start the server once (node server/server.js) and it writes the list again');
  }
  // Round scripts share one page, so two of them can't declare the same name at
  // the top level: the second file would fail to load. The TV page loads tv.js and
  // the rounds' TV files; the phone page loads phone.js and the *-phone.js files.
  const roundsDir = path.join(repo, 'public/rounds');
  if (fs.existsSync(roundsDir)) {
    const TOP = /^(?:const|let|var|class|(?:async\s+)?function\*?)\s+([A-Za-z_$][\w$]*)/gm;
    for (const [page, host, pick] of [['TV', 'public/tv.js', (f) => !f.endsWith('-phone.js')], ['phone', 'public/phone.js', (f) => f.endsWith('-phone.js')]]) {
      const seen = new Map();
      const scripts = [host, ...fs.readdirSync(roundsDir).filter((f) => f.endsWith('.js') && pick(f)).sort().map((f) => `public/rounds/${f}`)];
      for (const rel of scripts) {
        const abs = path.join(repo, rel);
        if (!fs.existsSync(abs)) continue;
        const src = fs.readFileSync(abs, 'utf8');
        for (const m of src.matchAll(TOP)) {
          const first = seen.get(m[1]);
          if (first && first !== rel) add(rel, 1 + count(src.slice(0, m.index), '\n'), 'globals', `${m[1]} is already declared at the top of ${first}, on the same ${page} page: give one of them its round's own prefix`);
          else if (!first) seen.set(m[1], rel);
        }
      }
    }
  }
  const inOrder = (a, b) => a.file.localeCompare(b.file) || a.line - b.line;
  findings.sort(inOrder);
  sizes.sort(inOrder);
  return { files, findings, stats, sizes };
}

// ---------- the report ----------
function report(result, opts) {
  const { files, findings, stats } = result;
  for (const f of findings) console.log(`${f.file}${f.line ? `:${f.line}` : ''}  ${f.rule}  ${f.what}${f.text ? `  | ${f.text}` : ''}`);
  const by = (rule) => findings.filter((f) => f.rule === rule).length;
  const scope = opts.all ? 'every file under public/' : `public/paper/, the style guide and the CONVERTED list${opts.also && opts.also.length ? ', and what --also named' : ''}`;
  console.log(`${findings.length ? '\n' : ''}paper-lint read ${files.length} file${files.length === 1 ? '' : 's'}: ${scope}.`);
  console.log(`  emoji    ${String(by('emoji')).padStart(4)}   lines with an emoji in a string players see`);
  console.log(`  corners  ${String(by('corners')).padStart(4)}   border-radius or box-shadow outside ${CORNERS_HOME}`);
  console.log(`  small    ${String(by('small')).padStart(4)}   sizes under 34 px on the TV (${findings.filter((f) => f.rule === 'small' && /the TV/.test(f.what)).length}) or 16 px on a phone (${findings.filter((f) => f.rule === 'small' && /a phone/.test(f.what)).length}), of ${stats.sizes} sizes read`);
  console.log(`  sounds   ${String(by('sounds')).padStart(4)}   ${stats.cues === undefined ? `no ${SOUND_JS} here` : `${stats.cues} cues, ${stats.recorded} recordings listed`}`);
  if (by('list')) console.log(`  list     ${String(by('list')).padStart(4)}   names that match no file`);
  if (stats.unknown) console.log(`  ${stats.unknown} sizes are not settled by the file (an em, a vw, a token set by a script). fit-check measures those in the browser.`);
  if (stats.ok) console.log(`  ${stats.ok} lines were let through with paper-ok.`);
  if (opts.all && findings.length) {
    const perFile = new Map();
    for (const f of findings) { const row = perFile.get(f.file) || {}; row[f.rule] = (row[f.rule] || 0) + 1; perFile.set(f.file, row); }
    console.log('by file:');
    for (const [file, row] of [...perFile].sort((a, b) => Object.values(b[1]).reduce((x, y) => x + y, 0) - Object.values(a[1]).reduce((x, y) => x + y, 0))) {
      console.log(`  ${file.padEnd(38)} ${Object.entries(row).map(([r, n]) => `${r} ${n}`).join(', ')}`);
    }
  }
  console.log(findings.length ? `${findings.length} to fix.` : 'Nothing to fix.');
}

// ---------- the self-test: a small tree that is wrong on purpose ----------
function selfTest() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'paper-lint-self-test-'));
  const put = (rel, text) => { fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true }); fs.writeFileSync(path.join(dir, rel), text); };
  const tree = String.fromCodePoint(0x1F384);
  put('public/paper/tokens.css', ':root { --tv-label: 34px; --tv-small: 30px; --ph-floor: 16px; --ph-body: 17.5px; --u: 1; --u-smallest: 0.86; --w: 700; --lift: 0 2px 0 rgba(0,0,0,0.3); }\n.p-table.phone.smallest { --u: var(--u-smallest); }\n.p-table.tv { --body: 40px; }\n.p-table.phone { --body: var(--ph-body); }\n.p-lifted { box-shadow: var(--lift); border-radius: 2px; }\n');
  put('public/paper/good.css', [
    '/* a comment may say border-radius and box-shadow, and show a ' + tree + ' */',
    'p-tag { font: var(--w) var(--tv-label)/1 serif; border-radius: 0; box-shadow: none; }',
    '.p-table.tv p-note { font-size: var(--body); }',
    '.p-table.phone p-note { font-size: var(--body); }',
    '.p-table.phone p-key { font-size: max(var(--ph-floor), calc(var(--ph-body) * var(--u))); }',
    'p-clock { font-size: clamp(34px, 4vw, 60px); }',
    'p-em { font-size: 1.2em; }',
    'p-old { border-radius: 3px; /* paper-ok: the photo has this corner itself */ }',
    '/* paper-lint: phone */',
    'p-slip { font-size: 16px; }',
    '/* paper-lint: tv */',
    'p-second { font-size: var(--ph-body); } /* a phone token says phone, whatever the comment above says */',
    '/* paper-lint: page */',
    '.caption { font-size: 14px; }',
    '.phone .caption { font-size: 12px; }',
  ].join('\n'));
  // A comment holds for the rest of the file: here from the style into the script.
  put('public/paper/good-page.html', '<!doctype html><title>x</title>\n<style>\n/* paper-lint: phone */\n.a { font-size: 16px; }\n</style>\n<p style="font-size:17px">Seventeen is fine on a phone</p>\n<script>\nel.style.fontSize = \'18px\';\n// paper-lint: tv\nctx.font = \'700 40px serif\';\n</script>\n');
  put('public/paper/good.js', "// a comment with a " + tree + " and a box-shadow\nconst a = 'Well done'; const b = `<b style=\"font-size:40px\">${a}</b>`; el.style.borderRadius = '0';\n");
  put('public/paper/bad-emoji.js', "const a = 'Well done " + tree + "';\nconst b = 'Hyv\\u00e4\\u00e4 joulua \\u{1F384}';\nconst c = `<p>\n  ${a} \\uD83C\\uDF84\n</p>`;\n");
  put('public/paper/bad-corners.css', 'p-card { border-radius: 12px; }\np-card.b { box-shadow: 0 2px 4px #000; border-top-left-radius: var(--r); }\n');
  put('public/paper/bad-corners.js', "el.style.borderRadius = '8px';\nconst html = `<div style=\"box-shadow:0 0 4px red\">x</div>`;\n");
  put('public/paper/bad-small.css', [
    'p-a { font-size: 20px; }',
    '.p-table.phone p-b { font-size: 14px; }',
    'p-c { font: 700 var(--tv-small)/1 serif; }',
    '.p-table.phone p-d { font-size: calc(var(--ph-body) * var(--u)); }',
    'p-e { font-size: clamp(20px, 4vw, 60px); }',
    '/* paper-lint: phone */',
    'p-f { font-size: 15px; }',
    'p-g { font-size: 20px; }',
  ].join('\n'));
  put('public/paper/bad-small.js', "const a = `<b style=\"font-size:18px\">x</b>`;\nctx.font = '700 20px serif';\nel.style.fontSize = '12px';\n");
  put('public/paper/bad-phone.js', "const a = `<b style=\"font-size:15px\">x</b><i style=\"font-size:20px\">fine on a phone</i>`;\n");
  put('public/paper/bad-page.html', '<!doctype html><title>x</title>\n<!-- a comment with a ' + tree + ' -->\n<style>\n.x { border-radius: 9px; font-size: 22px; }\n</style>\n<p style="font-size:12px;box-shadow:0 0 2px #000">Hello &#x1F384;</p>\n<script>\nconst s = "' + tree + '";\n</script>\n');
  put('public/styleguide.html', '<!doctype html><title>x</title><p style="font-size:40px">Fine</p>\n');
  put('public/rounds/old.css', '.card { border-radius: 20px; font-size: 12px; }\n');
  put('public/rounds/old.js', "const santa = '" + String.fromCodePoint(0x1F385) + "';\n");
  put('public/rounds/done.css', '.done { border-radius: 20px; }\n.phone .done { font-size: 12px; }\n');
  put('public/vendor/lib.js', "const x = '" + tree + "'; el.style.boxShadow = '1px';\n");
  put('public/paper/sound.js', "const Sound = (() => {\n  const RECORDED = [\n    'pop.mp3',\n    'fanfare.mp3',\n    'fanfair.mp3',\n    // 'bell.mp3',\n    'say-go.mp3',\n  ];\n  const CUES = {\n    pop: { level: 1 },\n    fanfare: { level: 1 },\n    allIn: { level: 1 },\n  };\n})();\n");
  put('public/paper/sounds/pop.mp3', 'x');
  put('public/paper/sounds/fanfair.mp3', 'x');
  put('public/paper/sounds/say-go.mp3', 'x');
  put('public/paper/sounds/all-in.mp3', 'x');
  put('public/paper/sounds/README.md', 'x');

  let bad = 0; let n = 0;
  const say = (ok, name, detail) => { n++; if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`); };
  const tally = (result) => { const t = {}; for (const f of result.findings) { const k = `${f.file} ${f.rule}`; t[k] = (t[k] || 0) + 1; } return t; };
  const expect = (name, got, want) => {
    const keys = [...new Set([...Object.keys(got), ...Object.keys(want)])].sort();
    const wrong = keys.filter((k) => (got[k] || 0) !== (want[k] || 0));
    say(!wrong.length, name, wrong.length ? wrong.map((k) => `${k}: ${got[k] || 0}, and it should be ${want[k] || 0}`).join('; ') : `${Object.values(want).reduce((a, b) => a + b, 0)} findings, each where it belongs`);
  };
  const PAPER_WANT = {
    'public/paper/bad-emoji.js emoji': 3,
    'public/paper/bad-corners.css corners': 3,
    'public/paper/bad-corners.js corners': 2,
    'public/paper/bad-small.css small': 6,
    'public/paper/bad-small.js small': 3,
    'public/paper/bad-phone.js small': 1,
    'public/paper/bad-page.html corners': 2,
    'public/paper/bad-page.html small': 2,
    'public/paper/bad-page.html emoji': 2,
    'public/paper/sound.js sounds': 2,
    'public/paper/sounds/all-in.mp3 sounds': 1,
  };
  const scoped = lint(dir, { converted: [] });
  expect('the paper files: every mistake is found, and nothing in good.css, good.js, tokens.css, the old rounds or vendor/', tally(scoped), PAPER_WANT);
  say(scoped.stats.ok === 1, 'a line with paper-ok is let through and counted', `${scoped.stats.ok} let through`);
  say(scoped.stats.unknown >= 1, 'an em is counted as not settled, not as a finding', `${scoped.stats.unknown} not settled`);
  const listed = lint(dir, { converted: ['public/rounds/done*'] });
  expect('a round on the CONVERTED list is held to the rules, and a phone rule in it to 16 px', tally(listed), { ...PAPER_WANT, 'public/rounds/done.css corners': 1, 'public/rounds/done.css small': 1 });
  const all = lint(dir, { converted: [], all: true });
  expect('--all reads the old rounds too, and never vendor/', tally(all), { ...PAPER_WANT, 'public/rounds/done.css corners': 1, 'public/rounds/done.css small': 1, 'public/rounds/old.css corners': 1, 'public/rounds/old.css small': 1, 'public/rounds/old.js emoji': 1 });
  const typo = lint(dir, { converted: ['public/rounds/nothing-here.css'] });
  say(typo.findings.some((f) => f.rule === 'list'), 'a name on the CONVERTED list that matches no file is a finding');
  // A clean tree passes.
  say(scoped.sizes.filter((z) => z.file === 'public/paper/good-page.html').map((z) => z.device).join(' ') === 'phone phone phone tv', 'a comment that names the screen holds for the rest of the file, the script after the style too');
  for (const f of walk(dir, 'public')) if (/\/bad-|\/rounds\//.test(f)) fs.rmSync(path.join(dir, f));
  fs.rmSync(path.join(dir, 'public/paper/sounds/all-in.mp3'));
  put('public/paper/sound.js', "const Sound = (() => {\n  const RECORDED = [\n    'pop.mp3',\n    'say-go.mp3',\n    'fanfair.mp3',\n  ];\n  const CUES = {\n    pop: { level: 1 },\n    fanfair: { level: 1 },\n  };\n})();\n");
  const clean = lint(dir, { converted: [] });
  expect('a clean tree has nothing to fix', tally(clean), {});
  // The real sound kit can be read.
  const real = path.join(__dirname, '..');
  if (fs.existsSync(path.join(real, SOUND_JS))) {
    const r = lint(real, {});
    say(r.stats.cues >= 23, 'the lint reads the cues of the real public/paper/sound.js', `${r.stats.cues} cues`);
  }
  fs.rmSync(dir, { recursive: true, force: true });
  console.log(`\n${n - bad} of ${n} checks passed. ${bad ? 'FAIL' : 'PASS'}`);
  return bad ? 1 : 0;
}

// ---------- the start ----------
if (require.main === module) {
  const args = process.argv.slice(2);
  const opts = { all: false, also: [], files: false, sizes: false };
  let repo = path.join(__dirname, '..');
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--all') opts.all = true;
    else if (a === '--files') opts.files = true;
    else if (a === '--sizes') opts.sizes = true;
    else if (a === '--self-test') process.exit(selfTest());
    else if (a === '--also') { while (args[i + 1] && !args[i + 1].startsWith('--')) opts.also.push(posix(args[++i])); if (!opts.also.length) { console.error('paper-lint: --also needs a file'); process.exit(2); } }
    else if (a === '--help' || a === '-h') { console.log(fs.readFileSync(__filename, 'utf8').split('\n').slice(1, 21).map((l) => l.replace(/^\/\/ ?/, '')).join('\n')); process.exit(0); }
    else if (a.startsWith('--')) { console.error(`paper-lint: unknown option ${a}. node tools/paper-lint.js --help shows the options`); process.exit(2); }
    else repo = path.resolve(a);
  }
  if (!fs.existsSync(path.join(repo, 'public'))) { console.error(`paper-lint: ${repo} has no public/ folder`); process.exit(2); }
  const result = lint(repo, opts);
  if (opts.files) { console.log(result.files.join('\n')); process.exit(0); }
  if (opts.sizes) {
    for (const z of result.sizes) {
      const v = z.size;
      const says = !v ? 'not settled' : !v.px ? 'a plain number' : v.hi - v.lo < 0.01 ? `${round2(v.lo)} px` : `${round2(v.lo)} to ${v.hi === Infinity ? 'any' : round2(v.hi)} px`;
      console.log(`${z.file}:${z.line}  ${z.device.padEnd(5)}  ${says.padEnd(16)}  | ${z.text}`);
    }
    process.exit(0);
  }
  report(result, opts);
  process.exit(result.findings.length ? 1 : 0);
}

module.exports = { lint, scanJs, scanCss, valueOf };
