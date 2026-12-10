// Music: quiet background music for the TV, from the files in paper/music/. Each file
// is one song, and its name is what the TV shows, as it is written: "Christmas EDM.mp3"
// shows as "Christmas EDM". Dashes and underscores read as spaces, and a number in
// front with a dash only orders the files. Drop files in the folder and they're in:
// they are listed in paper/music/songs.json, which the server writes again at each
// start (and paper-lint checks). With no files there is simply no music.
//
//   Music.start(level)  'board' under the scores, 'quiet' (softer) while the phones
//                       answer against the clock. Nothing playing: a song at random,
//                       never the last one again. Something playing: it keeps playing,
//                       and glides to the new level
//   Music.stop()        fades out. A start within REST seconds picks the same song up
//                       where it stopped; a later one picks a new song
//   Music.genre         the name of what plays, or null
//   Music.next()        another song now, at random (the host's Next song)
//   Music.louder(steps)  turns the music up (or down, with a minus) by 3 dB a step,
//                       from -18 to +9 dB. The TV remembers it
//   Music.pause(flag)   the host's pause: the music fades out and stays out until
//                       Music.pause(false). The TV remembers it
//   Music.db, Music.paused, Music.songs()   for the host's phone
//   Music.onchange      set it to a function (name or null): called when any of that changes
//
// The music goes through Sound's own fader (Sound.music()), so it shares the game's
// compressor and goes silent when the sound is muted. Until the sound is on (the
// first click on the TV), a start waits for it.
'use strict';

const Music = (() => {
  const LEVEL = { board: 0.22, quiet: 0.09 }; // of full scale; the lobby's loop plays at 0.25
  const FADE_IN = 1.5; // seconds
  const FADE_OUT = 1.5;
  const GLIDE = 1;
  const REST = 90; // seconds a stopped song waits to be picked up again
  const STEP_DB = 3; // the host's Louder and Quieter
  const LEAST_DB = -18;
  const MOST_DB = 9;
  const kept = (() => { try { return JSON.parse(localStorage.getItem('music') || '{}') || {}; } catch { return {}; } })();
  let db = Math.max(LEAST_DB, Math.min(MOST_DB, Number(kept.db) || 0));
  let paused = !!kept.paused;
  const keep = () => { try { localStorage.setItem('music', JSON.stringify({ db, paused })); } catch { /* a browser that keeps nothing */ } };

  let songs = null; // [{ file, name }], once songs.json has answered
  let last = null; // the file that played last, so the next start picks another
  let now = null; // { audio, gain, name, file }
  let parked = null; // the song stop() faded out, paused, and when: { song, at }
  let wanted = null; // the level asked for, or null for none
  let waiting = null; // the timer that waits for the sound to come on

  const named = (file) => {
    const base = decodeURIComponent(file.replace(/^.*\//, '').replace(/\.[^.]+$/, ''))
      .replace(/^\d+[-_ ]+/, '') // a leading number only orders the files
      .replace(/[-_]+/g, ' ').trim();
    return base ? base[0].toUpperCase() + base.slice(1) : 'Music';
  };
  fetch('/paper/music/songs.json', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : [])).catch(() => [])
    .then((list) => {
      songs = (Array.isArray(list) ? list : []).filter((f) => typeof f === 'string').map((file) => ({ file, name: named(file) }));
      if (wanted) start(wanted);
    });

  const told = () => { try { if (typeof api.onchange === 'function') api.onchange(now ? now.name : null); } catch { /* the listener's own trouble */ } };

  function pick() {
    const choice = songs.length > 1 ? songs.filter((s) => s.file !== last) : songs;
    return choice[Math.floor(Math.random() * choice.length)];
  }

  function begin(sound) {
    const song = pick();
    if (!song) return;
    last = song.file;
    const audio = new Audio(song.file);
    audio.preload = 'auto';
    const gain = sound.ctx.createGain();
    gain.gain.value = 0;
    try { sound.ctx.createMediaElementSource(audio).connect(gain); } catch { return; }
    gain.connect(sound.out);
    const mine = { audio, gain, name: song.name, file: song.file };
    now = mine;
    // When a song ends, another one starts in its place, at the same level.
    audio.addEventListener('ended', () => { if (now === mine) { drop(mine, 0.05); now = null; told(); if (wanted) start(wanted); } });
    audio.play().catch(() => {});
    level(wanted, FADE_IN);
    told();
  }

  function level(which, seconds) {
    if (!now) return;
    const sound = Sound.music();
    const t = sound ? sound.ctx.currentTime : 0;
    const g = now.gain.gain;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime((LEVEL[which] ?? LEVEL.board) * 10 ** (db / 20), t + seconds);
  }

  function drop(song, seconds) {
    const sound = Sound.music();
    if (sound) {
      const g = song.gain.gain;
      const t = sound.ctx.currentTime;
      g.cancelScheduledValues(t);
      g.setValueAtTime(g.value, t);
      g.linearRampToValueAtTime(0, t + seconds);
    }
    setTimeout(() => { song.audio.pause(); song.audio.removeAttribute('src'); try { song.gain.disconnect(); } catch { /* gone */ } }, seconds * 1000 + 100);
  }

  function start(which) {
    wanted = LEVEL[which] != null ? which : 'board';
    if (!songs || !songs.length || paused) return;
    const sound = typeof Sound !== 'undefined' && Sound.music ? Sound.music() : null;
    if (!sound) {
      if (!waiting) waiting = setInterval(() => { if (Sound.music()) { clearInterval(waiting); waiting = null; if (wanted) start(wanted); } }, 1000);
      return;
    }
    if (now) level(wanted, GLIDE);
    else if (parked && Date.now() - parked.at < REST * 1000) {
      // the song that stopped a moment ago goes on where it was
      const song = parked.song;
      parked = null;
      clearTimeout(song.park);
      now = song;
      song.audio.play().catch(() => {});
      level(wanted, FADE_IN);
      told();
    } else {
      unpark();
      begin(sound);
    }
  }
  // Lets go of the song stop() kept.
  function unpark() {
    if (!parked) return;
    const { song } = parked;
    parked = null;
    clearTimeout(song.park);
    song.audio.pause();
    song.audio.removeAttribute('src');
    try { song.gain.disconnect(); } catch { /* gone */ }
  }

  // Fades out what plays. wanted stays as it is: stop() clears it, the others don't.
  function hush(seconds) {
    if (!now) return;
    const old = now;
    now = null;
    drop(old, seconds);
    told();
  }
  function stop() {
    wanted = null;
    if (waiting) { clearInterval(waiting); waiting = null; }
    if (!now) return;
    // Faded out and paused, not dropped: a start soon after picks it up again.
    const old = now;
    now = null;
    unpark();
    parked = { song: old, at: Date.now() };
    const sound = Sound.music();
    if (sound) {
      const g = old.gain.gain;
      const t = sound.ctx.currentTime;
      g.cancelScheduledValues(t);
      g.setValueAtTime(g.value, t);
      g.linearRampToValueAtTime(0, t + FADE_OUT);
    }
    old.park = setTimeout(() => { if (parked && parked.song === old) old.audio.pause(); }, FADE_OUT * 1000 + 100);
    told();
  }
  function next() {
    unpark();
    hush(0.4);
    if (wanted) setTimeout(() => { if (wanted && !now) start(wanted); }, 450);
  }
  function louder(steps = 1) {
    db = Math.max(LEAST_DB, Math.min(MOST_DB, db + STEP_DB * Math.round(Number(steps) || 0)));
    keep();
    if (now) level(wanted || 'board', 0.3);
    told();
  }
  function pause(flag) {
    paused = !!flag;
    keep();
    if (paused) { unpark(); hush(FADE_OUT); }
    else if (wanted) start(wanted);
    told();
  }

  const api = {
    start,
    stop,
    next,
    louder,
    pause,
    get genre() { return now ? now.name : null; },
    get db() { return db; },
    get paused() { return paused; },
    songs: () => (songs || []).slice(),
    onchange: null,
  };
  return api;
})();
