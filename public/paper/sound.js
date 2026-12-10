// Sound: every cue of the night, by name. Sound.play('fanfare') plays a recording of
// that cue from paper/sounds/ when there is one, and the beep the game has always
// made when there isn't. So the kit works with no files at all, and it gets better
// one file at a time.
//
// The calls are the ones tv.js has always made:
//   Sound.unlock()     at a click or a key press: browsers allow sound only after one
//   Sound.on           true when a cue can be heard
//   Sound.muted        true after Sound.mute(true). Only the practice page mutes
//   Sound.mute(flag)
//   Sound.play(name)   a name it doesn't know is silent
// New with the paper look:
//   Sound.say(line)    an announcer line, paper/sounds/say-<line>.mp3. The cues go
//                      quiet under it. It returns a promise that is kept when the
//                      line is over, and at once when the line was never recorded
//   Sound.bed(flag)    the quiet loop in the lobby, paper/sounds/bed-lobby.mp3. Asked
//                      for before the sound is on, it starts when the sound comes on.
//                      Its end fades into its start, so it goes round without a bump.
//                      Its file, the one big one, is fetched only once the page has
//                      loaded and the sound is on, so it never holds the TV page up
//   Sound.music()      for paper/music.js: { ctx, out } while the sound is on, else null.
//                      out is the music's own fader, silent while muted
//   Sound.onchange     set it to a function: called when the sound turns on or off
//   Sound.onplay       set it to a function (name, how, file): how is 'file', 'beep'
//                      or 'silent'. For the style guide and for tests
//   Sound.cues()       every cue and line, with its file and whether it has loaded
//   Sound.use(list, folder)   other files than the RECORDED list, for a test page
//   Sound.play(name, file)    that one take of a cue, at the cue's level: a test page
//   Sound.follow(root)        plays the paper moves that motion.js starts under root,
//                             by MOVES below. Nothing calls it yet
//
// paper/sounds/README.md says what each cue is for and how loud it plays.
// tools/sounds/prepare.mjs makes the files from the recordings in tools/sounds/src/,
// and writes the RECORDED list. index.html loads this file before tv.js.
'use strict';

const Sound = (() => {
  // ================================ RECORDED ================================
  // The files in paper/sounds/, by name. A cue plays from its file when the file is
  // listed here, and as a beep when it isn't. tools/sounds/prepare.mjs writes this
  // list from the folder; by hand, put the file in paper/sounds/ and write its name
  // on a line here. The name says what it is for:
  //   fanfare.mp3                the cue 'fanfare'
  //   fanfare-2.mp3              one more take of it: the takes play in turn
  //   all-in.mp3, time-up.mp3    the cues 'allIn' and 'timeUp'
  //   say-scores-so-far.mp3      the announcer line 'scores-so-far'
  //   bed-lobby.mp3              the loop in the lobby
  // A file that is not listed is never asked for, so a missing recording writes
  // nothing to the console. node tools/paper-lint.js says when this list and the
  // folder don't agree.
  const RECORDED = [
    'fanfare.mp3',
    'win.mp3',
    'win-2.mp3',
    'win-3.mp3',
    'whoosh.mp3',
    'whoosh-2.mp3',
    'slide.mp3',
    'slide-2.mp3',
    'slide-3.mp3',
    'slide-long.mp3',
    'slide-long-2.mp3',
    'drumroll.mp3',
    'drumroll-2.mp3',
    'reveal.mp3',
    'reveal-2.mp3',
    'bell.mp3',
    'bell-2.mp3',
    'bell-3.mp3',
    'go.mp3',
    'go-2.mp3',
    'unfold.mp3',
    'unfold-2.mp3',
    'knock.mp3',
    'knock-2.mp3',
    'knock-3.mp3',
    'pop.mp3',
    'pop-2.mp3',
    'pop-3.mp3',
    'tick.mp3',
    'tick-2.mp3',
    'tick-3.mp3',
    'lock.mp3',
    'lock-2.mp3',
    'lock-3.mp3',
    'crash.mp3',
    'tear.mp3',
    'tear-2.mp3',
    'spill.mp3',
    'spill-2.mp3',
    'start.mp3',
    'start-2.mp3',
    'all-in.mp3',
    'all-in-2.mp3',
    'time-up.mp3',
    'time-up-2.mp3',
    'fail.mp3',
    'sad.mp3',
    'sad-2.mp3',
    'jingle.mp3',
    'bed-lobby.mp3',
  ];
  // ==========================================================================

  const AUDIO = /\.(mp3|m4a|wav|ogg)$/i;
  const here = document.currentScript && document.currentScript.src;
  let folder = here ? new URL('sounds/', here).href : 'paper/sounds/';

  let ctx = null;
  let bus = null; // { cues, lines, bed, music }: four faders into one compressor
  let muted = false; // only the practice page mutes
  const changed = () => { try { if (typeof api.onchange === 'function') api.onchange(); } catch { /* the listener's own trouble */ } };
  const played = (name, how, file) => { try { if (typeof api.onplay === 'function') api.onplay(name, how, file || ''); } catch { /* the same */ } };

  // Browsers only allow sound after someone clicks or presses a key on the page.
  function unlock() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!ctx) {
      ctx = new AC();
      // The lobby's "click to turn the sound on" goes away once the sound is on,
      // whether the context starts running at once or only after resume().
      ctx.onstatechange = () => { bed(bedWanted); changed(); };
      wire();
      for (const take of takes) decode(take);
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  }

  // One compressor sits on everything, so that a fanfare, a line and a bell at the
  // same moment don't clip. It only works above -6 dB. No beep reaches that, and no
  // recording on its own does (see RECORDED_LEVEL), so one sound at a time plays
  // untouched and the beeps sound as they always did, 6 ms later.
  function wire() {
    const all = ctx.createGain();
    bus = { cues: ctx.createGain(), lines: ctx.createGain(), bed: ctx.createGain(), music: ctx.createGain() };
    bus.bed.gain.value = 0;
    bus.music.gain.value = muted ? 0 : 1;
    for (const fader of Object.values(bus)) fader.connect(all);
    try {
      const threshold = -6; const ratio = 6;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = threshold; comp.knee.value = 0; comp.ratio.value = ratio;
      comp.attack.value = 0.003; comp.release.value = 0.2;
      // A compressor turns everything up, to make good what it takes off the top.
      // This is exactly that much, taken away again.
      const makeGood = 10 ** (0.6 * threshold * (1 - 1 / ratio) / 20);
      // A compressor also holds everything down while it starts: in Chrome a cue at
      // the click that turns the sound on came out at a third of its level, and one
      // 200 ms later at full level. So for the first second the sound goes round
      // the compressor, and through it from then on. The way round waits 6 ms, as
      // long as a compressor looks ahead, so the change from one way to the other
      // is not heard.
      const settled = 1; const change = 0.03;
      const through = ctx.createGain();
      const round = ctx.createGain();
      const wait = ctx.createDelay(0.1);
      wait.delayTime.value = 0.006;
      through.gain.setValueAtTime(0, 0);
      through.gain.setValueAtTime(0, settled);
      through.gain.linearRampToValueAtTime(makeGood, settled + change);
      round.gain.setValueAtTime(1, 0);
      round.gain.setValueAtTime(1, settled);
      round.gain.linearRampToValueAtTime(0, settled + change);
      all.connect(comp).connect(through).connect(ctx.destination);
      all.connect(wait).connect(round).connect(ctx.destination);
    } catch {
      // A browser that can't build this: everything plays as it is, as it did before.
      try { all.disconnect(); } catch { /* nothing was connected yet */ }
      all.connect(ctx.destination);
    }
  }

  // ---------- the beeps: short notes made on the spot, no files ----------
  function note(freq, at, dur, type = 'triangle', vol = 0.16) {
    const t = ctx.currentTime + at;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(amp).connect(bus.cues);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }
  // A counter of its own for everything that should vary, so the game's Math.random
  // is left alone and a replay of a game plays the same.
  let seed = 20261224;
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) | 0; return (seed >>> 0) / 4294967296; };
  // A breath of noise through a narrow filter: the nearest a beep comes to paper.
  let noise = null;
  function hiss(at, dur, vol = 0.05, freq = 3000, to = freq) {
    if (!noise) {
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = random() * 2 - 1;
    }
    const t = ctx.currentTime + at;
    const src = ctx.createBufferSource();
    const band = ctx.createBiquadFilter();
    const amp = ctx.createGain();
    src.buffer = noise;
    src.loop = true;
    band.type = 'bandpass';
    band.Q.value = 1.2;
    band.frequency.setValueAtTime(freq, t);
    if (to !== freq) band.frequency.exponentialRampToValueAtTime(to, t + dur);
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(band).connect(amp).connect(bus.cues);
    src.start(t);
    src.stop(t + dur + 0.05);
  }

  // ---------- the cues ----------
  // level   how loud the recording of a cue plays against the other recordings. Every
  //         file is levelled the same way (README), so this column is the balance.
  // beep    what plays while there is no recording.
  // as      an old name that now plays another cue: that cue's recording, at its
  //         level. With no recording, the old name keeps its own beep.
  // solo    never twice at once: a call while it still plays is not heard.
  // ends    stops a solo cue that is playing, the way a reveal ends a drum roll.
  // steady  plays at its own speed every time. Every other recording plays up to 2 %
  //         faster or slower each time (JITTER), so a cue that comes often never
  //         sounds quite the same twice.
  // paper-lint reads the names from this table: one cue to a line, its name first.
  const C5 = 523.25, D5 = 587.33, E5 = 659.25, G5 = 783.99, A5 = 880, C6 = 1046.5, B4 = 493.88;
  const CUES = {
    // The fifteen the game has always had, with the beeps it has always made.
    join: { level: 0.6, beep: () => { note(G5, 0, 0.12); note(C6, 0.08, 0.2); } },
    start: { level: 0.4, beep: () => [C5, E5, G5, C6].forEach((f, i) => note(f, i * 0.12, 0.3)) },
    tick: { level: 0.33, beep: () => note(1400, 0, 0.06, 'square', 0.05) },
    allIn: { level: 0.41, ends: true, beep: () => { note(E5, 0, 0.12, 'sine', 0.2); note(A5, 0.1, 0.3, 'sine', 0.2); } },
    timeUp: { level: 0.2, ends: true, beep: () => { note(G5, 0, 0.15); note(C5, 0.15, 0.35); } },
    swish: { as: 'slide', beep: () => note(C6, 0, 0.18, 'sine', 0.08) },
    drumroll: { level: 0.46, solo: true, beep: () => { for (let i = 0; i < 16; i++) note(110 + (i % 2) * 8, i * 0.06, 0.07, 'square', 0.04 + i * 0.004); } },
    fanfare: { level: 1, ends: true, steady: true, beep: () => [[C5, 0], [E5, 0.15], [G5, 0.3], [C6, 0.45], [G5, 0.75], [C6, 0.9]]
      .forEach(([f, t]) => note(f, t, t >= 0.9 ? 0.7 : 0.18, 'sawtooth', 0.09)) },
    // The recording is the owner's "Joulun Kantele", in stereo. The beep is the
    // opening of a well-known carol, in the public domain.
    jingle: { level: 0.6, steady: true, beep: () => [E5, E5, E5, E5, E5, E5, E5, G5, C5, D5, E5]
      .forEach((f, i) => note(f, [0, 0.2, 0.4, 0.7, 0.9, 1.1, 1.4, 1.6, 1.8, 2.0, 2.2][i], i === 10 ? 0.6 : 0.16, 'triangle', 0.12)) },
    sad: { level: 0.45, ends: true, beep: () => { note(G5, 0, 0.25); note(B4, 0.25, 0.5); } },
    pop: { level: 0.54, beep: () => note(A5, 0, 0.09, 'sine', 0.14) },
    crash: { level: 0.78, ends: true, beep: () => { note(330, 0, 0.12, 'sawtooth', 0.12); note(196, 0.1, 0.2, 'sawtooth', 0.12); note(98, 0.26, 0.5, 'square', 0.09); } },
    bell: { level: 0.22, ends: true, beep: () => { note(C6, 0, 0.9, 'sine', 0.16); note(C6 * 1.5, 0.02, 0.6, 'sine', 0.05); } },
    go: { level: 0.42, beep: () => { note(G5, 0, 0.1, 'square', 0.08); note(G5, 0.16, 0.1, 'square', 0.08); note(C6, 0.32, 0.45, 'square', 0.1); } },
    lock: { level: 0.68, beep: () => note(300, 0, 0.05, 'square', 0.05) },
    // The paper moves. The game never had a beep for these, so a move with no file
    // plays a quiet stand-in: enough to hear that a move has a sound, and when.
    snip: { as: 'tick', beep: () => { hiss(0, 0.05, 0.06, 5200); hiss(0.07, 0.04, 0.05, 6600); } },
    tear: { level: 0.56, ends: true, beep: () => hiss(0, 0.45, 0.07, 1800, 3400) },
    stamp: { as: 'lock', beep: () => { note(110, 0, 0.12, 'sine', 0.2); hiss(0, 0.04, 0.04, 900); } },
    rustle: { level: 0.4, beep: () => { hiss(0, 0.08, 0.03, 4200); hiss(0.09, 0.1, 0.035, 3600); hiss(0.2, 0.09, 0.03, 4800); } },
    knock: { level: 0.47, beep: () => { note(180, 0, 0.07, 'sine', 0.2); note(120, 0.01, 0.09, 'triangle', 0.12); } },
    slide: { level: 0.2, beep: () => hiss(0, 0.22, 0.05, 1800, 3600) },
    unfold: { level: 0.3, ends: true, beep: () => { hiss(0, 0.07, 0.04, 3000); hiss(0.12, 0.09, 0.045, 3800); } },
    pluck: { level: 0.7, beep: () => { note(196, 0, 0.5, 'triangle', 0.16); note(392, 0, 0.25, 'sine', 0.05); } },
    // New with the recordings. Their stand-ins play only when a file is missing.
    win: { level: 0.6, ends: true, beep: () => [C5, E5, G5, C6].forEach((f, i) => note(f, i * 0.06, 0.6, 'sine', 0.1)) },
    whoosh: { level: 0.38, beep: () => hiss(0, 0.3, 0.06, 700, 3500) },
    slideLong: { level: 0.41, beep: () => hiss(0, 0.9, 0.04, 1200, 3200) },
    reveal: { level: 0.48, ends: true, beep: () => { note(98, 0, 0.5, 'triangle', 0.2); hiss(0, 0.6, 0.06, 5000, 3000); } },
    spill: { level: 0.4, ends: true, beep: () => [0, 0.07, 0.15, 0.26, 0.4].forEach((t, i) => note(300 - i * 30, t, 0.08, 'triangle', 0.12)) },
    fail: { level: 0.69, ends: true, steady: true, beep: () => [392, 370, 349, 330].forEach((f, i) => note(f, i * 0.45, i === 3 ? 1.2 : 0.4, 'sawtooth', 0.07)) },
  };
  const LINE_LEVEL = 1; // the announcer
  const DUCK = 0.3; // the cues under a line
  const BED_LEVEL = 0.25; // the loop in the lobby: quiet enough to talk over
  const BED_CROSSFADE = 2; // seconds: the loop's end fades into its start. 0 loops it plainly
  const NEW_CUE_LEVEL = 0.5; // a recording of a cue this table doesn't have
  // Every recording plays at half of what is in the file, on top of its own level.
  // A file levelled as the README asks then comes out about as loud as a TV
  // programme, which is what the TV's volume is set for. The beeps are quieter still.
  // And two recordings at once have room before the compressor has to work.
  const RECORDED_LEVEL = 0.5;
  // A recording plays up to this much faster or slower each time.
  const JITTER = 0.02;
  // The same cue twice within AGAIN seconds is heard once. And each take of a cue that
  // still plays makes the next one of it quieter, by STACK each, down to STACK_FLOOR:
  // a row of slides or of stamps never adds up to a loud one.
  const AGAIN = 0.05, STACK = 0.8, STACK_FLOOR = 0.45;

  // ---------- the recordings ----------
  // 'allIn' is the file all-in: file names are in small letters, so they are the
  // same on a computer that tells A from a, and on one that doesn't.
  const fileName = (cue) => cue.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
  const cueOf = new Map(Object.keys(CUES).map((name) => [fileName(name), name]));
  let takes = []; // { kind: 'cue' | 'line' | 'bed', name, file, bytes, buffer, state }
  const turn = new Map(); // a cue's name -> which take plays next

  function list(files) {
    takes = [];
    turn.clear();
    for (const item of files) {
      const [given, file] = Array.isArray(item) ? item : [null, item]; // ['pop', 'any-name.wav'] for a test page
      const base = String(file).replace(AUDIO, '').replace(/-\d+$/, '');
      let kind = 'cue'; let name = given || cueOf.get(base) || base;
      if (!given && base.startsWith('say-')) { kind = 'line'; name = base.slice(4); }
      else if (!given && base.startsWith('bed-')) { kind = 'bed'; name = base.slice(4); }
      const take = { kind, name, file: String(file), bytes: null, buffer: null, state: 'listed' };
      takes.push(take);
      // The bytes of a cue or a line are asked for at once, and turned into sound at
      // the first click. A loop's are asked for then (see fetchBytes).
      if (kind !== 'bed') fetchBytes(take);
      if (ctx) decode(take);
    }
  }
  // A loop is the one big file, so it waits for the page to finish loading: it never
  // holds up the TV page, its pictures or its fonts.
  const loaded = new Promise((done) => {
    if (document.readyState === 'complete') done();
    else addEventListener('load', () => done(), { once: true });
  });
  function fetchBytes(take) {
    const from = folder + take.file;
    const ask = () => fetch(from).then((res) => { if (!res.ok) throw new Error(`the server said ${res.status}`); return res.arrayBuffer(); });
    take.bytes = take.kind === 'bed' ? loaded.then(ask) : ask();
    take.bytes.catch(() => {}); // told once, in decode
  }
  function decode(take) {
    if (take.state !== 'listed') return;
    if (!take.bytes) fetchBytes(take);
    take.state = 'loading';
    take.bytes
      .then((bytes) => new Promise((yes, no) => { const p = ctx.decodeAudioData(bytes, yes, no); if (p && p.catch) p.catch(no); }))
      .then((buffer) => { take.buffer = buffer; take.state = 'ready'; if (take.kind === 'bed') bed(bedWanted); })
      .catch((err) => {
        take.state = 'failed';
        const instead = take.kind === 'bed' ? 'the lobby has no loop' : take.kind === 'line' ? `the line '${take.name}' is silent` : CUES[take.name] ? `'${take.name}' keeps its beep` : `'${take.name}' is silent`;
        console.warn(`Sound: ${take.file} did not load (${err && err.message ? err.message : 'not a sound file this browser reads'}), so ${instead}.`);
      });
  }
  // The next take of a name that is ready to play. The takes go round in order.
  function next(kind, name) {
    const ready = takes.filter((t) => t.kind === kind && t.name === name && t.state === 'ready');
    if (!ready.length) return null;
    const key = `${kind} ${name}`;
    const n = turn.get(key) || 0;
    turn.set(key, n + 1);
    return ready[n % ready.length];
  }
  function start(take, level, fader, loop = false, rate = 1, when = 0) {
    const src = ctx.createBufferSource();
    const amp = ctx.createGain();
    src.buffer = take.buffer;
    src.loop = loop;
    src.playbackRate.value = rate;
    amp.gain.value = level * RECORDED_LEVEL;
    src.connect(amp).connect(fader);
    src.start(when);
    return { src, amp };
  }
  const running = () => !muted && !!ctx && ctx.state === 'running';

  // The recordings that are playing, for the drum roll and for a row of the same cue.
  let voices = []; // { name, src, amp, at, end, solo }
  function voice(name, take, cue) {
    const now = ctx.currentTime;
    voices = voices.filter((v) => v.end > now);
    const same = voices.filter((v) => v.name === name);
    if (same.some((v) => now - v.at < AGAIN) || (cue.solo && same.length)) return false;
    if (cue.ends) for (const v of voices) if (v.solo) hush(v, now);
    const rate = cue.steady ? 1 : 1 + (random() * 2 - 1) * JITTER;
    const level = (cue.level ?? NEW_CUE_LEVEL) * Math.max(STACK_FLOOR, STACK ** same.length);
    const { src, amp } = start(take, level, bus.cues, false, rate);
    voices.push({ name, src, amp, at: now, end: now + take.buffer.duration / rate, solo: !!cue.solo });
    return true;
  }
  function hush(v, now) {
    try { v.amp.gain.setTargetAtTime(0, now, 0.015); v.src.stop(now + 0.12); } catch { /* stopped already */ }
    v.end = now;
  }

  function play(name, file) {
    try {
      if (!running()) return;
      const own = CUES[name];
      const real = own && own.as && CUES[own.as] ? own.as : name; // an old name plays the cue it became
      const cue = CUES[real] || {};
      const take = file ? takes.find((t) => t.kind === 'cue' && t.file === file && t.state === 'ready') : next('cue', real);
      if (take) played(name, voice(real, take, cue) ? 'file' : 'silent', take.file);
      else if (own) { own.beep(); played(name, 'beep'); }
    } catch { /* a cue that fails is a cue that is not heard, and the game goes on */ }
  }

  let speaking = 0;
  function say(line) {
    return new Promise((done) => {
      let take = null;
      try { take = running() ? next('line', line) : null; } catch { take = null; }
      if (!take) { played(line, 'silent'); done(false); return; }
      try {
        const now = ctx.currentTime;
        speaking++;
        bus.cues.gain.cancelScheduledValues(now);
        bus.cues.gain.setTargetAtTime(DUCK, now, 0.04);
        const { src } = start(take, LINE_LEVEL, bus.lines);
        let over = false;
        const end = () => {
          if (over) return;
          over = true;
          if (--speaking === 0 && ctx) bus.cues.gain.setTargetAtTime(1, ctx.currentTime, 0.12);
          done(true);
        };
        src.onended = end;
        setTimeout(end, take.buffer.duration * 1000 + 400); // a tab in the background may never say it has ended
        played(line, 'file', take.file);
      } catch { speaking = Math.max(0, speaking - 1); done(false); }
    });
  }

  // ---------- the lobby loop ----------
  let bedLoop = null; // { sources, timer }
  let bedWanted = false;
  function bed(flag) {
    bedWanted = !!flag;
    try {
      if (!ctx || !bus) return;
      const now = ctx.currentTime;
      if (bedWanted && running() && !bedLoop) {
        const take = next('bed', 'lobby');
        if (!take) return;
        bedLoop = loopOf(take);
        bus.bed.gain.cancelScheduledValues(now);
        bus.bed.gain.setTargetAtTime(1, now, 0.6);
        played('lobby', 'file', take.file);
      } else if (!(bedWanted && running()) && bedLoop) {
        const old = bedLoop;
        bedLoop = null;
        clearTimeout(old.timer);
        bus.bed.gain.cancelScheduledValues(now);
        bus.bed.gain.setTargetAtTime(0, now, 0.25);
        setTimeout(() => { for (const src of old.sources) { try { src.stop(); } catch { /* stopped already */ } } }, 1200);
      }
    } catch { /* no bed, then */ }
  }
  // The loop plays as copies of itself that overlap by BED_CROSSFADE seconds: each
  // copy rises over its first seconds as the one before falls over its last, a sine
  // against a cosine, so the loudness holds. A loop that is not cut to the sample goes
  // round without a gap or a bump. The copies for the next loop's length are set up
  // at once, so a slow timer never leaves a gap. A loop shorter than three crossfades
  // just repeats.
  function loopOf(take) {
    const d = take.buffer.duration, x = BED_CROSSFADE;
    if (!(x > 0) || d < 3 * x) return { sources: [start(take, BED_LEVEL, bus.bed, true).src], timer: null };
    const g = BED_LEVEL * RECORDED_LEVEL;
    const rise = Float32Array.from({ length: 64 }, (_, i) => g * Math.sin((i / 63) * Math.PI / 2));
    const fall = rise.slice().reverse();
    const loop = { sources: [], timer: null, at: ctx.currentTime + 0.05, first: true };
    const ahead = () => {
      while (loop.at < ctx.currentTime + d) {
        const t = Math.max(loop.at, ctx.currentTime + 0.05);
        const { src, amp } = start(take, BED_LEVEL, bus.bed, false, 1, t);
        if (!loop.first) amp.gain.setValueCurveAtTime(rise, t, x);
        amp.gain.setValueCurveAtTime(fall, t + d - x, x);
        loop.first = false;
        loop.sources.push(src);
        src.onended = () => { loop.sources = loop.sources.filter((s) => s !== src); };
        loop.at = t + d - x;
      }
      loop.timer = setTimeout(ahead, (d - x) * 500);
    };
    ahead();
    return loop;
  }

  // ---------- the paper moves ----------
  // motion.js sends a p-move event when a piece starts to move. Sound.follow(root)
  // plays the cue of each move under root. The TV doesn't move its pieces with
  // motion.js yet. When it does, a moment that tv.js or a round already plays a cue
  // for must not be followed as well, or it is heard twice.
  const MOVES = {
    drop: 'pop', // a piece is laid on the table: light
    stick: 'pop', // a sticker
    land: 'pop', // a hat lands on its elf
    fall: 'pop', // a cut-off piece falls where it will lie
    sweep: 'start', // the scene is swept off the table for the next one
    slide: 'slide', // a piece slides to its new place; a reorder slides many at once
    stamp: 'stamp', // a rubber stamp comes down
    tear: 'tear',
    unfold: 'unfold', // a folded card, or an elf of a paper chain, opens
    lift: 'rustle', // a piece is picked up: a stand-in, no recording yet
  };
  function follow(root) {
    (root || document).addEventListener('p-move', (e) => { const name = e.detail && MOVES[e.detail.move]; if (name) play(name); });
  }

  const api = {
    unlock,
    get on() { return running(); },
    get muted() { return muted; },
    mute(flag) {
      muted = !!flag;
      if (bus) bus.music.gain.value = muted ? 0 : 1;
      if (muted) { try { speechSynthesis.cancel(); } catch { /* a browser that doesn't speak */ } }
      bed(bedWanted);
      changed();
    },
    play,
    say,
    bed,
    music: () => (running() && bus ? { ctx, out: bus.music } : null),
    follow,
    moves: Object.freeze({ ...MOVES }),
    onchange: null,
    onplay: null,
    // Every cue the kit knows and every file it was given: for the style guide, and
    // for finding out on the night why a cue beeps.
    cues() {
      const rows = Object.keys(CUES).map((name) => {
        const as = CUES[name].as || null;
        return { kind: 'cue', name, as, expects: `${fileName(as || name)}.mp3`, level: CUES[as || name].level, files: [] };
      });
      for (const t of takes) {
        let row = rows.find((r) => r.kind === t.kind && r.name === t.name);
        if (!row) { row = { kind: t.kind, name: t.name, as: null, expects: t.file, level: t.kind === 'cue' ? NEW_CUE_LEVEL : t.kind === 'bed' ? BED_LEVEL : LINE_LEVEL, files: [] }; rows.push(row); }
        row.files.push({ file: t.file, state: t.state, seconds: t.buffer ? Math.round(t.buffer.duration * 100) / 100 : null });
      }
      const ready = (r) => !!r && r.files.some((f) => f.state === 'ready');
      for (const r of rows) r.plays = ready(r) || (r.as && ready(rows.find((x) => x.name === r.as))) ? 'file' : r.kind === 'cue' && CUES[r.name] ? 'beep' : 'silent';
      return rows;
    },
    // For a test page: other files than the RECORDED list, and another folder for
    // them. An entry is a file name, or [cue, file] when the file's name doesn't say.
    use(files, from) {
      if (from) folder = new URL(from, location.href).href.replace(/\/?$/, '/');
      list(files || []);
    },
  };
  list(RECORDED);
  return api;
})();
