#!/usr/bin/env node
// prepare: makes the game's sound files from the recordings in tools/sounds/src/.
//
//   node tools/sounds/prepare.mjs           make every file, measure it, write the list
//   node tools/sounds/prepare.mjs --check   only measure what is in public/paper/sounds/
//
// Needs ffmpeg with the LAME encoder (FFMPEG=/path/to/ffmpeg, or ffmpeg on the PATH).
// The game itself needs none of this: it plays the MP3s this makes.
//
// For each row of SOURCES below it cuts the recording, fades its end, makes it mono
// at 44.1 kHz (the owner's music stays stereo), makes the takes, levels each take and
// writes it as a 128 kbps MP3 to public/paper/sounds/ (the lobby loop at 96 kbps).
// It writes no tags and no pictures: nothing of a source's own tags gets into the
// game. Then it measures every file there with ffmpeg's EBU R128 meter, checks the
// rules below, writes the RECORDED list of public/paper/sound.js and writes
// public/paper/sounds/levels.json for public/sound-check.html.
//
// A new recording is one new row. Times are seconds in the source file:
//   from, to   the part that is kept. Pick `from` just before the attack, so the
//              sound starts within 20 ms of the file, and `to` where its tail has
//              died away or where a fade can end it
//   fade       the fade at the end, in seconds; it ends at `to` (at least 0.03)
//   fadeIn     a fade at the start (3 ms unless said), for a cut in a running sound
//   pre        dB taken off before anything else, for a recording that clips
//   limit      dB the limiter may shave off the loudest peaks of a short, hard sound,
//              so it can be as loud as the others without going over the peak limit
//   takes      one entry a take: a speed (1.04 is 4 % faster and higher), or
//              { rate, from, to, fade } to change the cut of that take as well
// A row with `optional` waits for its recording: with no such file in src/ it is
// skipped. `from: 'auto'` and `to: 'auto'` cut the silence off by themselves.
//
// How loud: every take is levelled so its loudest moment, the highest momentary
// loudness (EBU R128, a 400 ms window), is -14 LUFS (-11 for a stereo cue, see
// STEREO). A file that lasts a second or more then comes out between -16 and -19
// LUFS integrated (paper/sounds/README.md). The drum roll (by: 'i') and the lobby
// loop go by their integrated loudness, -16 LUFS. A short hard sound (a knock, a
// snip) would go over the peak limit long before that: it stops at -1.5 dBTP, after
// at most `limit` dB of limiting. No file goes over -1 dBTP after the MP3 is made;
// the check below measures it again. How loud a cue plays against the others is set
// in sound.js ("Plays at"), not here.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.join(HERE, '..', '..');
const SRC = path.join(HERE, 'src');
const OUT = path.join(REPO, 'public', 'paper', 'sounds');
const SOUND_JS = path.join(REPO, 'public', 'paper', 'sound.js');
const LEVELS = path.join(OUT, 'levels.json');
const SR = 44100;

const TARGET = -14; // LUFS, the loudest momentary loudness of every take
// The meter counts a mono file once, but the TV plays it from both speakers, 3 dB
// louder than that. A stereo cue is measured as it plays, so it is levelled 3 dB
// higher on the meter, to sound as loud as a mono one: its loudest moment at -11.
const STEREO = 3;
const BED_TARGET = -16; // LUFS integrated, for the lobby loop, as the meter reads the file
const LONG_TARGET = -16; // LUFS integrated, for a row with by: 'i'
const CEILING = -1.5; // dBTP, before the MP3 is made
const LIMIT = -1; // dBTP, the most any finished file may have
const KBPS = 128;
const LOOP_OVERLAP = 2; // seconds: BED_CROSSFADE in sound.js, the overlap of one round of the loop with the next

// ================================= SOURCES =================================
const SOURCES = [
  // Fanfare: the big reveal winner, once a night. The trumpets end at 2.5 s and ring
  // to 4.4 s: kept to 3.2 s, the last 0.6 s faded.
  { src: '456966__funwithsound__success-fanfare-trumpets.mp3', cue: 'fanfare', from: 0, to: 3.2, fade: 0.6, takes: [1] },
  // Harp glissando: every smaller winner. 6.7 s in the file, almost all of it a faint
  // ring: kept to 2 s, the last 0.6 s faded. The third take rings shorter.
  { src: '610703__oggraphics__good-answer-harp-glissando.wav', cue: 'win', from: 0, to: 2.0, fade: 0.6,
    takes: [1, 1.04, { rate: 0.97, to: 1.8, fade: 0.5 }] },
  // Whoosh: something fast that happens once. The file ends while it still sounds.
  { src: '60013__qubodup__whoosh.flac', cue: 'whoosh', from: 0.012, to: 0.426, fade: 0.12, limit: 3, takes: [1, 1.05] },
  // Paper swipe: the slides that come often. Cut before the click at 0.66 s.
  { src: '147285__frank1100__fh_paper_swipe_surface2_short_01.wav', cue: 'slide', from: 0, to: 0.62, fade: 0.17,
    takes: [1, { rate: 1.04, from: 0.03 }, 0.96] },
  // Paper slide: a long slide. It grows for 1.3 s and stops at 1.4 s.
  { src: '464302__eyesonlegs__paperslide.wav', cue: 'slideLong', from: 0.06, to: 1.5, fade: 0.14, takes: [1, 0.96] },
  // Drum roll, the roll alone: 0.07 s to 5.0 s in the file, then the reveal hit.
  // A take is 2.8 s, longer than the game ever waits for a reveal (2.6 s); the
  // reveal stops it.
  // The first stroke, at 0.07 s, is 10 dB louder than the roll and would beat the
  // reveal, so a take starts after it, when the roll is even: from 0.25 s and from
  // 1.0 s. A roll that changes little is levelled on its integrated loudness.
  { src: '424927__hobotrails__drum-roll-please.wav', cue: 'drumroll', from: 0.25, to: 3.05, fade: 0.35, pre: -6, fadeIn: 0.012,
    by: 'i', limit: 2, takes: [1, { rate: 0.97, from: 1.0, to: 3.85 }] },
  // The hit at the end of the drum roll, 5.04 s, with 1.3 s of its ring.
  { src: '424927__hobotrails__drum-roll-please.wav', cue: 'reveal', from: 5.034, to: 6.35, fade: 0.5, pre: -6, fadeIn: 0.002,
    limit: 3, takes: [1, 1.04] },
  // Sleigh bells: a small mark, a quiet pick. It clips in the file.
  { src: '369506__selector__sleigh-bells-hit.wav', cue: 'bell', from: 0, to: 0.8, fade: 0.18, pre: -6, limit: 2,
    takes: [1, 1.04, { rate: 0.965, to: 0.7, fade: 0.15 }] },
  // Referee whistle: GO.
  { src: '538422__rosa-orenes256__referee-whistle-sound.wav', cue: 'go', from: 0.022, to: 0.47, fade: 0.15, takes: [1, 1.03] },
  // Pop: something held tight opens. The pop is at 0.19 s.
  { src: '202230__deraj__pop-sound.wav', cue: 'unfold', from: 0.186, to: 0.4, fade: 0.1, limit: 3, takes: [1, 1.05] },
  // Wood knock: something heavier appears.
  { src: '742356__noisyredfox__singleknock_wood.ogg', cue: 'knock', from: 0.038, to: 0.2, fade: 0.06, limit: 5,
    takes: [1, 1.05, 0.95] },
  // Heavy paper dropped: something light appears. The paper meets the table at 0.145 s.
  { src: '406586__stubb__picture-drop_heavy-paper_near_mono.wav', cue: 'pop', from: 0.135, to: 0.3, fade: 0.08, limit: 5,
    takes: [1, 1.05, { rate: 0.95, from: 0.125 }] },
  // Scissors: each of the last five seconds. Two snips, open and shut.
  { src: '397608__swordofkings128__scissors-cutting-paper-1.wav', cue: 'tick', from: 0.01, to: 0.29, fade: 0.04, limit: 4,
    takes: [1, 1.035, 0.965] },
  // Rubber stamp: a choice is made. The first stamp only; the file has a second, softer one.
  { src: '362623__kermite607__stamp.wav', cue: 'lock', from: 0.027, to: 0.2, fade: 0.08, limit: 5, takes: [1, 1.04, 0.96] },
  // Smash: a physical thing crashes.
  { src: '536777__egomassive__smash.ogg', cue: 'crash', from: 0.034, to: 1.0, fade: 0.15, limit: 3, takes: [1] },
  // Paper tearing: the third of the five tears in the file, 2.5 s to 3.3 s, with
  // silence on both sides of it already.
  { src: '529217__nox_sound__foley_paper_tearing.wav', cue: 'tear', from: 2.515, to: 3.28, fade: 0.08, fadeIn: 0.004, limit: 3,
    takes: [1, 1.05] },
  // A box of things falls and they spread. The box tips from 0 s and lands at 0.38 s:
  // kept from just before it lands. It clips in the file.
  { src: '136887__animationisaac__box-of-stuff-falls.wav', cue: 'spill', from: 0.34, to: 1.3, fade: 0.15, pre: -6, fadeIn: 0.005,
    limit: 3, takes: [1, 0.96] },
  // Things slid off a table: a card is shown, the round's title card first of all.
  // Silent to 0.28 s, then it grows; kept from 0.36 s.
  { src: '380410__ryansitz__sliding-things-off-a-table.mp3', cue: 'start', from: 0.36, to: 1.4, fade: 0.15, fadeIn: 0.005, limit: 3,
    takes: [1, 1.04] },
  // Correct: everyone has answered.
  { src: '243701__ertfelda__correct.wav', cue: 'allIn', from: 0.006, to: 0.318, fade: 0.07, takes: [1, 1.03] },
  // Kitchen timer: time ran out. Ticking to 2.08 s, cut off; the bell at 2.10 s rings
  // for 7 s, kept for 1.2 s and faded over 0.6 s. It clips in the file.
  { src: '149506__dland__kitchen-timer-done.wav', cue: 'timeUp', from: 2.1, to: 3.9, fade: 0.6, pre: -6,
    takes: [1, { rate: 1.03, to: 3.75, fade: 0.55 }] },
  // Sad trombone: something went really wrong. Four wahs, the whole joke. One take.
  { src: '175409__kirbydx__wah-wah-sad-trombone.wav', cue: 'fail', from: 0.222, to: 4.95, fade: 0.45, takes: [1] },
  // A guitar's low E string: nobody won, a plain loss. It rings for 7 s: kept to 2 s,
  // the last 0.55 s faded.
  { src: '465490__timidity__savarez-esaite.flac', cue: 'sad', from: 0.182, to: 2.2, fade: 0.55, takes: [1, 0.965] },

  // The owner's music, made with Suno for this game. Both stay in stereo.
  // The opening jingle, "Joulun Kantele": 6.0 s. A click and 75 ms of silence before
  // the first note are cut; its own ending is kept whole, with a 30 ms fade so the
  // last sample doesn't click.
  { src: 'suno__joulun-kantele.mp3', cue: 'jingle', from: 0.103, to: 6.0, fade: 0.03, fadeIn: 0.002, stereo: true, takes: [1] },
  // The lobby loop, "Joulun Kantele - juhla", the second take: 134.8 s. At 70.67 s it
  // plays the tune it played at 9.0 s, in the same chords and on the same beat, so
  // 9.0 s to 70.67 s is a loop of 61.67 s that goes on where it began. (Found by
  // comparing the chords and the note onsets of every two moments 45 to 133 s apart:
  // no other pair came close. Lined up on the onsets to about 10 ms.) The file has
  // LOOP_OVERLAP / 2 more on each side, where sound.js crossfades one round into the
  // next. The loop leaves out the song's first 8 s and its last minute.
  { src: 'suno__joulun-kantele-juhla-2.mp3', bed: 'lobby', from: 9.0 - LOOP_OVERLAP / 2, to: 70.671 + LOOP_OVERLAP / 2,
    fade: 0.01, stereo: true, kbps: 96, takes: [1] },
  // A row with optional: true waits for its recording, and is skipped while the file
  // isn't in tools/sounds/src/. `from: 'auto'` and `to: 'auto'` cut off the silence.
];
// ===========================================================================

const which = (name) => spawnSync('/bin/sh', ['-c', `command -v ${name}`]).stdout.toString().trim();
const FF = process.env.FFMPEG || (fs.existsSync('/opt/homebrew/bin/ffmpeg') ? '/opt/homebrew/bin/ffmpeg' : which('ffmpeg'));
const FFPROBE = FF ? path.join(path.dirname(FF), 'ffprobe') : '';
const AUDIO = /\.(mp3|m4a|wav|ogg)$/i;
const SOURCE_AUDIO = /\.(mp3|m4a|wav|ogg|flac|aif|aiff)$/i;
const fileName = (cue) => cue.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
const round = (x, n = 1) => (Number.isFinite(x) ? Math.round(x * 10 ** n) / 10 ** n : null);

function run(args, what) {
  const r = spawnSync(FF, ['-hide_banner', '-nostdin', ...args], { maxBuffer: 1 << 30 });
  if (r.status !== 0) throw new Error(`ffmpeg failed on ${what}:\n${r.stderr.toString().slice(-1500)}`);
  return r;
}
function channels(file) {
  const r = spawnSync(FFPROBE, ['-v', 'error', '-select_streams', 'a:0', '-show_entries', 'stream=channels', '-of', 'csv=p=0', file]);
  return Number(r.stdout.toString().trim()) || 1;
}
// The samples of a file, mono, as floats.
function samples(file) {
  const r = run(['-v', 'error', '-i', file, '-vn', '-af', 'aresample=44100', '-ac', '1', '-f', 'f32le', '-'], file);
  return new Float32Array(r.stdout.buffer, r.stdout.byteOffset, r.stdout.length / 4);
}
const db = (x) => (x > 0 ? 20 * Math.log10(x) : -Infinity);

// EBU R128 with ffmpeg, with silence on both sides, so a sound shorter than the 400 ms
// window is measured whole, and one shorter than 3 s gets a short-term loudness too.
function loudness(file) {
  const r = run(['-v', 'verbose', '-i', file, '-vn', '-af', 'adelay=500:all=1,apad=pad_dur=3,ebur128=peak=true:framelog=verbose', '-f', 'null', '-'], file);
  const log = r.stderr.toString();
  let mMax = -Infinity, sMax = -Infinity;
  for (const m of log.matchAll(/ M:\s*(-?[\d.]+|-?inf|nan)\s+S:\s*(-?[\d.]+|-?inf|nan)/g)) {
    mMax = Math.max(mMax, Number(m[1]) || -Infinity);
    sMax = Math.max(sMax, Number(m[2]) || -Infinity);
  }
  const summary = log.slice(log.lastIndexOf('Summary:'));
  const num = (re) => { const m = re.exec(summary); return m ? Number(m[1]) : null; };
  return { i: num(/I:\s*(-?[\d.]+) LUFS/), lra: num(/LRA:\s*(-?[\d.]+) LU/), tp: num(/Peak:\s*(-?[\d.]+|-inf) dBFS/) ?? -Infinity, mMax, sMax };
}
// Where the sound starts and stops: the first and last millisecond within 40 dB of
// the loudest one.
function edges(x) {
  const n = Math.round(SR / 1000);
  const ms = [];
  for (let i = 0; i < x.length; i += n) { let p = 0; for (let k = i; k < Math.min(x.length, i + n); k++) p = Math.max(p, Math.abs(x[k])); ms.push(p); }
  const top = Math.max(...ms);
  const on = ms.findIndex((p) => db(p) > db(top) - 40);
  let off = ms.length - 1;
  while (off > 0 && db(ms[off]) <= db(top) - 40) off--;
  const tailDb = db(Math.max(...ms.slice(-5))) - db(top); // the last 5 ms against the loudest
  return { onsetMs: on, endMs: off + 1, seconds: x.length / SR, tailDb };
}
// The loudest `ms` milliseconds, K-weighted as LUFS are (ITU-R BS.1770, for 44.1 kHz),
// in steps of 10 ms. With 100 ms it says how loud a short hard sound is heard: the ear
// adds up about that long, and the 400 ms of a momentary loudness hide a knock.
function loudest(x, ms) {
  const biquad = (y, b0, b1, b2, a1, a2) => {
    const o = new Float64Array(y.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < y.length; i++) { const v = b0 * y[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = y[i]; y2 = y1; y1 = v; o[i] = v; }
    return o;
  };
  let K = Math.tan(Math.PI * 1681.974450955533 / SR), Q = 0.7071752369554196;
  const Vh = 10 ** (3.999843853973347 / 20), Vb = Vh ** 0.4996667741545416, a0 = 1 + K / Q + K * K;
  const shelf = biquad(x, (Vh + Vb * K / Q + K * K) / a0, 2 * (K * K - Vh) / a0, (Vh - Vb * K / Q + K * K) / a0, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0);
  K = Math.tan(Math.PI * 38.13547087602444 / SR); Q = 0.5003270373238773;
  const d = 1 + K / Q + K * K;
  const k = biquad(shelf, 1, -2, 1, 2 * (K * K - 1) / d, (1 - K / Q + K * K) / d);
  const n = Math.round(SR * ms / 1000), step = Math.round(SR / 100);
  const pad = new Float64Array(k.length + 2 * n); pad.set(k, n);
  const sq = new Float64Array(pad.length + 1);
  for (let i = 0; i < pad.length; i++) sq[i + 1] = sq[i] + pad[i] * pad[i];
  let best = 0;
  for (let i = 0; i + n <= pad.length; i += step) best = Math.max(best, (sq[i + n] - sq[i]) / n);
  return best > 0 ? -0.691 + 10 * Math.log10(best) : -Infinity;
}
// 'auto' cuts: the silence before and after, 50 dB under the loudest sample.
function autoCut(file) {
  const x = samples(file);
  let top = 0; for (const v of x) top = Math.max(top, Math.abs(v));
  const floor = top * 10 ** (-50 / 20);
  let a = 0; while (a < x.length && Math.abs(x[a]) < floor) a++;
  let b = x.length - 1; while (b > a && Math.abs(x[b]) < floor) b--;
  return { from: Math.max(0, a / SR - 0.005), to: Math.min(x.length / SR, b / SR + 0.05) };
}

function findSource(row) {
  if (!row.src.includes('*')) return fs.existsSync(path.join(SRC, row.src)) ? path.join(SRC, row.src) : null;
  const stem = row.src.replace(/\.\*$/, '');
  const hit = fs.existsSync(SRC) && fs.readdirSync(SRC).find((f) => SOURCE_AUDIO.test(f) && f.replace(SOURCE_AUDIO, '') === stem);
  return hit ? path.join(SRC, hit) : null;
}

// One take: cut, faded, mono (or stereo), sped up or slowed, as a float WAV.
function cut(row, take, file, tmp) {
  const t = typeof take === 'number' ? { rate: take } : take;
  const rate = t.rate || 1;
  let from = t.from ?? row.from, to = t.to ?? row.to;
  if (from === 'auto' || to === 'auto') { const a = autoCut(file); if (from === 'auto') from = a.from; if (to === 'auto') to = a.to; }
  const fade = Math.max(row.bed ? 0 : 0.03, t.fade ?? row.fade);
  const fadeIn = t.fadeIn ?? row.fadeIn ?? 0.003;
  const stereo = row.stereo && channels(file) >= 2;
  const chain = [];
  if (!stereo && channels(file) >= 2) chain.push('pan=mono|c0=0.5*c0+0.5*c1');
  chain.push(`aresample=${SR}`);
  if (row.pre) chain.push(`volume=${row.pre}dB`);
  chain.push(`atrim=start=${from}:end=${to}`, 'asetpts=PTS-STARTPTS', `afade=t=in:st=0:d=${fadeIn}`);
  if (fade > 0) chain.push(`afade=t=out:st=${Math.max(0, to - from - fade).toFixed(4)}:d=${fade}:curve=hsin`);
  if (rate !== 1) chain.push(`asetrate=${Math.round(SR * rate)}`, `aresample=${SR}`);
  const wav = path.join(tmp, `take-${process.hrtime.bigint()}.wav`);
  run(['-v', 'error', '-y', '-i', file, '-vn', '-af', chain.join(','), '-ac', stereo ? '2' : '1', '-c:a', 'pcm_f32le', wav], file);
  return { wav, rate, from, to, fade, stereo };
}

// The MP3, at `gain` dB, with at most `shave` dB of limiting on the peaks, and `trim` dB
// after the limiter: what the MP3 itself adds to the peaks is taken off there.
function encode(wav, out, gain, shave, trim, stereo, kbps = KBPS) {
  const chain = [`volume=${gain.toFixed(2)}dB`];
  if (shave > 0.05) chain.push(`alimiter=limit=${(10 ** ((CEILING - 0.5) / 20)).toFixed(4)}:attack=1:release=30:level=false:latency=true`);
  if (trim) chain.push(`volume=${trim.toFixed(2)}dB`);
  run(['-v', 'error', '-y', '-i', wav, '-af', chain.join(','), '-ac', stereo ? '2' : '1', '-ar', String(SR),
    '-c:a', 'libmp3lame', '-b:a', `${kbps}k`, '-map_metadata', '-1', '-id3v2_version', '0', out], out);
}

function make(row, tmp, made) {
  const file = findSource(row);
  if (!file) {
    if (!row.optional) throw new Error(`tools/sounds/src/${row.src} is missing`);
    console.log(`  waiting  ${row.src.padEnd(58)} no recording yet`);
    return;
  }
  const base = row.bed ? `bed-${row.bed}` : fileName(row.cue);
  row.takes.forEach((take, k) => {
    const out = `${base}${k ? `-${k + 1}` : ''}.mp3`;
    const c = cut(row, take, file, tmp);
    const before = loudness(c.wav);
    // Long sounds that change little, and the loop, go by their integrated loudness.
    const goal = row.bed ? ['i', BED_TARGET] : row.by === 'i' ? ['i', LONG_TARGET] : ['mMax', TARGET + (c.stereo ? STEREO : 0)];
    let gain = goal[1] - before[goal[0]];
    const over = before.tp + gain - CEILING;
    const shave = over > 0 ? Math.min(over, row.limit || 0) : 0;
    if (over > 0) gain -= over - shave;
    const free = over <= 0; // the loudness decides, not the peak
    // Made, measured, and made again until the MP3 itself is right: on the loudness when
    // the loudness decides, and always under the peak limit.
    let after, trim = 0;
    for (let tries = 0; ; tries++) {
      encode(c.wav, path.join(OUT, out), gain, shave, trim, c.stereo, row.kbps);
      after = loudness(path.join(OUT, out));
      const hot = after.tp > LIMIT - 0.1;
      let fix = free ? goal[1] - after[goal[0]] : 0;
      if (after.tp + fix > LIMIT - 0.1) fix = LIMIT - 0.2 - after.tp;
      if ((!hot && Math.abs(fix) < 0.15) || tries === 4) break;
      if (shave > 0.05) trim += fix; else gain += fix;
    }
    gain += trim;
    made.push({ file: out, cue: row.cue || null, bed: row.bed || null, by: row.bed || row.by === 'i' ? 'i' : 'mMax', capped: !free, stereo: c.stereo, take: k + 1, source: path.basename(file),
      from: round(c.from, 3), to: round(c.to, 3), fade: c.fade, rate: c.rate, pre: row.pre || 0, gain: round(gain, 2), limited: round(shave, 2) });
  });
}

// ---------- measuring what is in the folder, and the rules it must keep ----------
function measure(made) {
  const rows = [];
  const files = fs.readdirSync(OUT).filter((f) => AUDIO.test(f)).sort();
  for (const f of files) {
    const p = path.join(OUT, f);
    const l = loudness(p);
    const x = samples(p);
    const e = edges(x);
    const m = made.find((x) => x.file === f) || { file: f, cue: null, take: null, source: '(not made by prepare.mjs)' };
    const problems = [];
    if (l.tp > LIMIT) problems.push(`true peak ${round(l.tp)} dBTP, over ${LIMIT}`);
    if (e.onsetMs > 20) problems.push(`starts after ${e.onsetMs} ms of silence`);
    if (!m.bed && e.tailDb > -30) problems.push(`ends ${round(e.tailDb)} dB under its loudest, with no fade`);
    const goal = m.bed ? BED_TARGET : m.by === 'i' ? LONG_TARGET : TARGET + (m.stereo ? STEREO : 0);
    const got = m.by === 'i' ? l.i : l.mMax;
    if (m.by && !m.capped && Math.abs(got - goal) > 1) problems.push(`${m.by === 'i' ? 'integrated loudness' : 'loudest moment'} ${round(got)} LUFS, not ${goal}`);
    rows.push({ ...m, seconds: round(e.seconds, 3), onsetMs: e.onsetMs, lufs: round(l.i), lra: round(l.lra), mMax: round(l.mMax), sMax: round(l.sMax), l100: round(loudest(x, 100)),
      truePeak: round(l.tp), bytes: fs.statSync(p).size, problems });
  }
  return rows;
}

// The RECORDED list of sound.js: every sound file in the folder, cue by cue.
function writeList(rows) {
  const src = fs.readFileSync(SOUND_JS, 'utf8');
  const order = (r) => { const i = SOURCES.findIndex((s) => (s.cue && s.cue === r.cue) || (s.bed && s.bed === r.bed)); return i < 0 ? 999 : i; };
  const take = (r) => r.take || Number((/-(\d+)\.\w+$/.exec(r.file) || [0, 1])[1]);
  const sorted = [...rows].sort((a, b) => order(a) - order(b) || take(a) - take(b) || a.file.localeCompare(b.file));
  const lines = sorted.map((r) => `    '${r.file}',`).join('\n');
  const next = src.replace(/(const RECORDED = \[)[^]*?(\n\s*\];)/, (all, a, b) => `${a}${lines ? `\n${lines}` : ''}${b}`);
  if (next === src) return false;
  fs.writeFileSync(SOUND_JS, next);
  return true;
}

function main() {
  const check = process.argv.includes('--check');
  if (!FF || !fs.existsSync(FF)) { console.error('prepare: ffmpeg not found. Install it, or say where it is: FFMPEG=/path/to/ffmpeg'); process.exit(2); }
  fs.mkdirSync(OUT, { recursive: true });
  const old = fs.existsSync(LEVELS) ? JSON.parse(fs.readFileSync(LEVELS, 'utf8')) : { files: [] };
  let made = old.files.filter((f) => f.cue || f.bed);
  if (!check) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'party-sounds-'));
    try {
      made = [];
      console.log('Making the files:');
      for (const row of SOURCES) { make(row, tmp, made); if (findSource(row)) console.log(`  made     ${(row.cue || `bed ${row.bed}`).padEnd(10)} ${row.takes.length} take${row.takes.length > 1 ? 's' : ' '}  from ${row.src}`); }
      // A file this made before, and doesn't make now, goes. Anything else in the folder stays.
      for (const f of old.files) if (!made.some((m) => m.file === f.file) && fs.existsSync(path.join(OUT, f.file)) && f.source !== '(not made by prepare.mjs)') fs.rmSync(path.join(OUT, f.file));
    } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  }
  const rows = measure(made);
  fs.writeFileSync(LEVELS, `${JSON.stringify({ made: new Date().toISOString().slice(0, 10), target: TARGET, ceiling: LIMIT, kbps: KBPS, files: rows }, null, 1)}\n`);
  const listed = writeList(rows);

  console.log('\nfile                     s     LUFS   M max  S max  100ms  dBTP   gain  limit  start');
  for (const r of rows) {
    console.log(`${r.file.padEnd(22)} ${String(r.seconds.toFixed(2)).padStart(5)}  ${String(r.lufs).padStart(6)}  ${String(r.mMax).padStart(5)}  ${String(r.sMax).padStart(5)}  ${String(r.l100).padStart(5)}  ${String(r.truePeak).padStart(5)}  ${String(r.gain ?? '').padStart(5)}  ${String(r.limited ?? '').padStart(5)}  ${String(r.onsetMs).padStart(3)} ms${r.problems.length ? `   ${r.problems.join('; ')}` : ''}`);
  }
  const kb = rows.reduce((s, r) => s + r.bytes, 0) / 1024;
  console.log(`\n${rows.length} files, ${kb.toFixed(0)} KB.${listed ? ' The RECORDED list in public/paper/sound.js is written anew.' : ''}`);
  const bad = rows.filter((r) => r.problems.length);
  if (bad.length) { console.log(`${bad.length} file${bad.length > 1 ? 's break' : ' breaks'} a rule, see above.`); process.exit(1); }
}
main();
