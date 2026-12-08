// Practice against NPCs: the TV and your phone side by side in one window, with
// test players (NPCs) that answer by themselves. The TV runs in test mode
// (index.html?practice), and this page drives it through the TV page's
// Practice object (end of tv.js). Both frames are on this page's origin.
'use strict';

(() => {
  const $ = (sel) => document.querySelector(sel);
  const store = {
    get(key) { try { return localStorage.getItem(key); } catch { return null; } },
    set(key, value) { try { localStorage.setItem(key, value); } catch {} },
  };
  const MAX_PLAYERS = 16; // as on the TV
  const MIN_NPCS = 2; // the rounds are made for three players or more
  const tvFrame = $('#tv');
  const phoneFrame = $('#phone');

  let npcs = Math.min(MAX_PLAYERS - 1, Math.max(MIN_NPCS, Number(store.get('practice-npcs')) || 7));
  let muted = store.get('practice-muted') === '1';
  // Your phone keeps one player id, so reloading this page rejoins as the same player.
  const pid = store.get('practice-pid') || (() => {
    const made = `practice-${Math.random().toString(36).slice(2, 10)}`;
    store.set('practice-pid', made);
    return made;
  })();
  let name = 'Elf';
  let phoneRoom = null; // the room your phone was sent to
  let listed = false;
  let loadedAt = Date.now(); // when the TV frame last started loading
  let last = null; // the TV's latest state
  let games = []; // the rounds, as the TV lists them

  const tv = () => { try { return tvFrame.contentWindow.Practice || null; } catch { return null; } };
  const joinAnd = (items) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);

  // The name your phone joined with before in this browser, or the one Slopfest knows.
  async function myName() {
    const saved = (store.get('name') || '').trim();
    if (saved) return saved;
    try {
      const res = await fetch('/.slopfest/me');
      if (res.ok) {
        const n = String((await res.json()).name || '').trim();
        if (n) return n;
      }
    } catch {}
    return 'Elf';
  }

  // A round's minutes with its story: the TV shows the story for 4 seconds plus
  // 2.5 words a second, from 8 to 25 seconds (showIntro in tv.js).
  function roundMins(g) {
    const story = g.intro || [];
    const words = story.join(' ').split(/\s+/).length;
    return g.mins + (story.length ? Math.min(25, Math.max(8, 4 + words / 2.5)) / 60 : 0);
  }

  function listGames(list) {
    games = list;
    const select = $('#round');
    const mins = games.filter((g) => g.on).reduce((sum, g) => sum + roundMins(g), 0);
    select.replaceChildren(
      new Option(`The default pack (${Math.round(mins)} min)`, ''),
      ...games.map((g) => new Option(`${g.name} (${Math.round(roundMins(g) * 2) / 2} min)`, g.id)));
    const saved = store.get('practice-round');
    if (saved && games.some((g) => g.id === saved)) select.value = saved;
    listed = true;
  }

  // (i): the picked round's story, as the TV tells it before the round, or its
  // blurb. For the default pack, the rounds in it.
  function showAbout() {
    const box = $('#about');
    const g = games.find((x) => x.id === $('#round').value);
    const on = games.filter((x) => x.on).map((x) => x.name);
    const text = g ? (g.intro && g.intro.length ? g.intro : [g.blurb])
      : [`The default pack plays ${joinAnd(on)}.`];
    box.replaceChildren(...[g ? g.name : 'The default pack', ...text].map((t, i) => {
      const line = document.createElement(i ? 'p' : 'b');
      line.textContent = t;
      return line;
    }));
  }
  function toggleAbout(open) {
    $('#about').hidden = !open;
    $('#about-btn').setAttribute('aria-expanded', String(open));
    if (open) showAbout();
  }
  $('#about-btn').addEventListener('click', () => toggleAbout($('#about').hidden));
  $('#round').addEventListener('change', () => { if (!$('#about').hidden) showAbout(); });

  function render(s) {
    const lobby = s.phase === 'lobby';
    $('#npc-count').textContent = s.bots;
    $('#npc-less').disabled = !lobby || npcs <= MIN_NPCS;
    $('#npc-more').disabled = !lobby || npcs >= MAX_PLAYERS - 1 || s.bots + s.people >= MAX_PLAYERS;
    $('#pick').hidden = !lobby;
    if (!lobby && !$('#about').hidden) toggleAbout(false);
    $('#playing').hidden = lobby;
    // After the last round: the mission debrief (still in play), then the final board.
    // During a break the host asked for, Skip carries on, as on the host's phone.
    $('#now').textContent = s.paused ? 'Break' : s.round || (s.phase === 'final' ? 'Final scores' : 'Mission debrief');
    $('#skip').textContent = s.paused ? 'Carry on' : 'Skip';
    // The final board stays until Back to lobby, as on the host's phone.
    $('#skip').hidden = s.phase === 'final';
    $('#end').hidden = s.phase === 'final';
    // Back to lobby once the winners and the awards are up, and clickable a second later.
    const back = s.phase === 'final' && !!s.done;
    if (back && $('#back').hidden) {
      $('#back').disabled = true;
      setTimeout(() => { $('#back').disabled = false; }, 1000);
    }
    $('#back').hidden = !back;
    $('#sound').textContent = muted ? 'Sound off' : 'Sound on';
  }

  function tick() {
    const api = tv();
    let s = null;
    try { s = api && api.state(); } catch {}
    if (!s) {
      if (Date.now() - loadedAt > 10000) {
        $('#note').textContent = "The TV didn't start in this window. Open the TV page with ?test instead, press B to add test players, and join with your phone.";
      }
      return;
    }
    last = s;
    if (s.room !== phoneRoom) {
      phoneRoom = s.room;
      phoneFrame.src = `phone.html?${new URLSearchParams({ room: s.room, pid, name })}`;
    }
    if (s.muted !== muted) api.mute(muted);
    // Bring the NPCs to the number picked, between games and within the room's 16.
    // A break that came back after a reload has lost its NPCs, so it gets them too.
    if ((s.phase === 'lobby' || s.paused) && (s.bots > npcs || (s.bots < npcs && s.bots + s.people < MAX_PLAYERS))) {
      api.setBots(npcs);
      s = api.state();
      last = s;
    }
    if (!listed) listGames(s.games);
    render(s);
  }

  function changeNpcs(by) {
    npcs = Math.min(MAX_PLAYERS - 1, Math.max(MIN_NPCS, npcs + by));
    store.set('practice-npcs', String(npcs));
    tick();
  }
  $('#npc-less').addEventListener('click', () => changeNpcs(-1));
  $('#npc-more').addEventListener('click', () => changeNpcs(1));

  $('#play').addEventListener('click', () => {
    const api = tv();
    if (!api) return;
    const id = $('#round').value;
    store.set('practice-round', id);
    if (!muted) api.unlock();
    api.play(id ? [id] : null);
    tick();
  });
  $('#skip').addEventListener('click', () => { const api = tv(); if (api) api.skip(); });
  $('#end').addEventListener('click', () => { const api = tv(); if (api) api.end(); });
  $('#back').addEventListener('click', () => { const api = tv(); if (api && api.back) api.back(); tick(); });

  $('#sound').addEventListener('click', () => {
    muted = !muted;
    store.set('practice-muted', muted ? '1' : '0');
    const api = tv();
    if (api) {
      api.mute(muted);
      if (!muted) api.unlock();
    }
    if (last) render(last);
  });

  // The TV keeps its room in this tab's session storage, under the practice
  // keys (see STORE in tv.js); without them, it opens a new one.
  $('#fresh').addEventListener('click', () => {
    for (const key of ['room', 'tvkey', 'pack']) { try { sessionStorage.removeItem(`practice-${key}`); } catch {} }
    phoneRoom = null;
    phoneFrame.src = 'about:blank';
    loadedAt = Date.now();
    tvFrame.contentWindow.location.reload();
  });

  myName().then((n) => {
    name = n.slice(0, 16);
    tick();
    setInterval(tick, 400);
  });
})();
