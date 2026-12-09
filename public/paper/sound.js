// Sound: every cue of the night, by name. Sound.play('fanfare') plays the recording
// of that cue when there is one in paper/sounds/, and the beep the game has always
// made when there isn't. So the kit works today with no files at all, and it gets
// better one file at a time.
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
//                      for before the sound is on, it starts when the sound comes on
//   Sound.onchange     set it to a function: called when the sound turns on or off
//   Sound.onplay       set it to a function (name, how, file): how is 'file', 'beep'
//                      or 'silent'. For the style guide and for tests
//   Sound.cues()       every cue and line, with its file and whether it has loaded
//   Sound.use(list, folder)   other files than the RECORDED list, for a test page
//
// paper/sounds/README.md says what to record: the file names, how long, how loud.
// This file has no part in the pages yet: the TV frame package takes the Sound block
// out of tv.js and loads this file before it.
'use strict';

const Sound = (() => {
  // ================================ RECORDED ================================
  // The files in paper/sounds/, by name. A cue plays from its file when the file is
  // listed here, and as a beep when it isn't. To add a recording, put the file in
  // paper/sounds/ and write its name on a line here. The name says what it is for:
  //   fanfare.mp3                the cue 'fanfare'
  //   fanfare-2.mp3              one more take of it: the takes play in turn
  //   all-in.mp3, time-up.mp3    the cues 'allIn' and 'timeUp'
  //   say-scores-so-far.mp3      the announcer line 'scores-so-far'
  //   bed-lobby.mp3              the loop in the lobby
  // A file that is not listed is never asked for, so a missing recording writes
  // nothing to the console. node tools/paper-lint.js says when this list and the
  // folder don't agree.
  const RECORDED = [
  ];
  // ==========================================================================

  const AUDIO = /\.(mp3|m4a|wav|ogg)$/i;
  const here = document.currentScript && document.currentScript.src;
  let folder = here ? new URL('sounds/', here).href : 'paper/sounds/';

  let ctx = null;
  let bus = null; // { cues, lines, bed }: three faders into one compressor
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
    bus = { cues: ctx.createGain(), lines: ctx.createGain(), bed: ctx.createGain() };
    bus.bed.gain.value = 0;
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
  // A breath of noise through a narrow filter: the nearest a beep comes to paper.
  // The noise comes from a counter of its own, so the game's Math.random is left alone.
  let noise = null;
  function hiss(at, dur, vol = 0.05, freq = 3000, to = freq) {
    if (!noise) {
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = noise.getChannelData(0);
      let s = 20261224;
      for (let i = 0; i < data.length; i++) { s = (Math.imul(s, 1664525) + 1013904223) | 0; data[i] = s / 2147483648; }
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
  // level: how loud the recording of a cue plays against the other recordings.
  // beep: what plays while there is no recording.
  // paper-lint reads the names from this table: one cue to a line, its name first.
  const C5 = 523.25, D5 = 587.33, E5 = 659.25, G5 = 783.99, A5 = 880, C6 = 1046.5, B4 = 493.88;
  const CUES = {
    // The fifteen the game has always had, with the beeps it has always made.
    join: { level: 0.6, beep: () => { note(G5, 0, 0.12); note(C6, 0.08, 0.2); } },
    start: { level: 0.8, beep: () => [C5, E5, G5, C6].forEach((f, i) => note(f, i * 0.12, 0.3)) },
    tick: { level: 0.5, beep: () => note(1400, 0, 0.06, 'square', 0.05) },
    allIn: { level: 0.7, beep: () => { note(E5, 0, 0.12, 'sine', 0.2); note(A5, 0.1, 0.3, 'sine', 0.2); } },
    timeUp: { level: 0.8, beep: () => { note(G5, 0, 0.15); note(C5, 0.15, 0.35); } },
    swish: { level: 0.6, beep: () => note(C6, 0, 0.18, 'sine', 0.08) },
    drumroll: { level: 0.8, beep: () => { for (let i = 0; i < 16; i++) note(110 + (i % 2) * 8, i * 0.06, 0.07, 'square', 0.04 + i * 0.004); } },
    fanfare: { level: 1, beep: () => [[C5, 0], [E5, 0.15], [G5, 0.3], [C6, 0.45], [G5, 0.75], [C6, 0.9]]
      .forEach(([f, t]) => note(f, t, t >= 0.9 ? 0.7 : 0.18, 'sawtooth', 0.09)) },
    // The opening of a well-known carol, in the public domain.
    jingle: { level: 0.9, beep: () => [E5, E5, E5, E5, E5, E5, E5, G5, C5, D5, E5]
      .forEach((f, i) => note(f, [0, 0.2, 0.4, 0.7, 0.9, 1.1, 1.4, 1.6, 1.8, 2.0, 2.2][i], i === 10 ? 0.6 : 0.16, 'triangle', 0.12)) },
    sad: { level: 0.8, beep: () => { note(G5, 0, 0.25); note(B4, 0.25, 0.5); } },
    pop: { level: 0.6, beep: () => note(A5, 0, 0.09, 'sine', 0.14) },
    crash: { level: 0.9, beep: () => { note(330, 0, 0.12, 'sawtooth', 0.12); note(196, 0.1, 0.2, 'sawtooth', 0.12); note(98, 0.26, 0.5, 'square', 0.09); } },
    bell: { level: 0.8, beep: () => { note(C6, 0, 0.9, 'sine', 0.16); note(C6 * 1.5, 0.02, 0.6, 'sine', 0.05); } },
    go: { level: 0.9, beep: () => { note(G5, 0, 0.1, 'square', 0.08); note(G5, 0.16, 0.1, 'square', 0.08); note(C6, 0.32, 0.45, 'square', 0.1); } },
    lock: { level: 0.6, beep: () => note(300, 0, 0.05, 'square', 0.05) },
    // The eight paper moves. The game never had a beep for these, so each one is a
    // quiet stand-in: enough to hear that a move has a sound, and when it comes.
    snip: { level: 0.5, beep: () => { hiss(0, 0.05, 0.06, 5200); hiss(0.07, 0.04, 0.05, 6600); } },
    tear: { level: 0.7, beep: () => hiss(0, 0.45, 0.07, 1800, 3400) },
    stamp: { level: 0.7, beep: () => { note(110, 0, 0.12, 'sine', 0.2); hiss(0, 0.04, 0.04, 900); } },
    rustle: { level: 0.4, beep: () => { hiss(0, 0.08, 0.03, 4200); hiss(0.09, 0.1, 0.035, 3600); hiss(0.2, 0.09, 0.03, 4800); } },
    knock: { level: 0.7, beep: () => { note(180, 0, 0.07, 'sine', 0.2); note(120, 0.01, 0.09, 'triangle', 0.12); } },
    slide: { level: 0.5, beep: () => hiss(0, 0.22, 0.05, 1800, 3600) },
    unfold: { level: 0.5, beep: () => { hiss(0, 0.07, 0.04, 3000); hiss(0.12, 0.09, 0.045, 3800); } },
    pluck: { level: 0.7, beep: () => { note(196, 0, 0.5, 'triangle', 0.16); note(392, 0, 0.25, 'sine', 0.05); } },
  };
  const LINE_LEVEL = 1; // the announcer
  const DUCK = 0.3; // the cues under a line
  const BED_LEVEL = 0.25; // the loop in the lobby: quiet enough to talk over
  const NEW_CUE_LEVEL = 0.7; // a recording of a cue this table doesn't have
  // Every recording plays at half of what is in the file, on top of its own level.
  // A file levelled as the README asks then comes out about as loud as a TV
  // programme, which is what the TV's volume is set for. The beeps are quieter still.
  // And two recordings at once have room before the compressor has to work.
  const RECORDED_LEVEL = 0.5;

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
      // The bytes are asked for at once, and turned into sound at the first click.
      take.bytes = fetch(folder + take.file).then((res) => { if (!res.ok) throw new Error(`the server said ${res.status}`); return res.arrayBuffer(); });
      take.bytes.catch(() => {}); // told once, in decode
      if (ctx) decode(take);
    }
  }
  function decode(take) {
    if (take.state !== 'listed') return;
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
  function start(take, level, fader, loop = false) {
    const src = ctx.createBufferSource();
    const amp = ctx.createGain();
    src.buffer = take.buffer;
    src.loop = loop;
    amp.gain.value = level * RECORDED_LEVEL;
    src.connect(amp).connect(fader);
    src.start();
    return src;
  }
  const running = () => !muted && !!ctx && ctx.state === 'running';

  function play(name) {
    try {
      if (!running()) return;
      const cue = CUES[name];
      const take = next('cue', name);
      if (take) { start(take, cue ? cue.level : NEW_CUE_LEVEL, bus.cues); played(name, 'file', take.file); }
      else if (cue) { cue.beep(); played(name, 'beep'); }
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
        const src = start(take, LINE_LEVEL, bus.lines);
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

  let bedSource = null;
  let bedWanted = false;
  function bed(flag) {
    bedWanted = !!flag;
    try {
      if (!ctx || !bus) return;
      const now = ctx.currentTime;
      if (bedWanted && running() && !bedSource) {
        const take = next('bed', 'lobby');
        if (!take) return;
        bedSource = start(take, BED_LEVEL, bus.bed, true);
        bus.bed.gain.cancelScheduledValues(now);
        bus.bed.gain.setTargetAtTime(1, now, 0.6);
        played('lobby', 'file', take.file);
      } else if (!(bedWanted && running()) && bedSource) {
        const old = bedSource;
        bedSource = null;
        bus.bed.gain.cancelScheduledValues(now);
        bus.bed.gain.setTargetAtTime(0, now, 0.25);
        setTimeout(() => { try { old.stop(); } catch { /* stopped already */ } }, 1200);
      }
    } catch { /* no bed, then */ }
  }

  const api = {
    unlock,
    get on() { return running(); },
    get muted() { return muted; },
    mute(flag) {
      muted = !!flag;
      if (muted) { try { speechSynthesis.cancel(); } catch { /* a browser that doesn't speak */ } }
      bed(bedWanted);
      changed();
    },
    play,
    say,
    bed,
    onchange: null,
    onplay: null,
    // Every cue the kit knows and every file it was given: for the style guide, and
    // for finding out on the night why a cue beeps.
    cues() {
      const rows = Object.keys(CUES).map((name) => ({ kind: 'cue', name, expects: `${fileName(name)}.mp3`, level: CUES[name].level, files: [] }));
      for (const t of takes) {
        let row = rows.find((r) => r.kind === t.kind && r.name === t.name);
        if (!row) { row = { kind: t.kind, name: t.name, expects: t.file, level: t.kind === 'cue' ? NEW_CUE_LEVEL : t.kind === 'bed' ? BED_LEVEL : LINE_LEVEL, files: [] }; rows.push(row); }
        row.files.push({ file: t.file, state: t.state, seconds: t.buffer ? Math.round(t.buffer.duration * 100) / 100 : null });
      }
      for (const r of rows) r.plays = r.files.some((f) => f.state === 'ready') ? 'file' : r.kind === 'cue' && CUES[r.name] ? 'beep' : 'silent';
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
