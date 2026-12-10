// The lobby game's check: tv.js runs it when a pack starts, before the first round.
// The lobby game itself (paper/doll.js) is seven questions on each phone, and each
// answer cuts a part of the player's elf. Nobody scores in it. The check shows three
// cards: the office elf (what most of the room answered), the hash collisions (people
// who cut out the same elf, or the two who came closest), and the Snowflake Server,
// whose answers were the rarest.
// The lobby itself is in tv.js, and its questions on the phone in lobby-phone.js.
'use strict';

// How the room answered each question: for each, how many gave answer 0, 1 and 2.
function lobbyTally(list) {
  return Doll.QUESTIONS.map((_, i) => {
    const n = [0, 0, 0];
    for (const p of list) { const a = Doll.read(p.answers)[i]; if (a !== null) n[a]++; }
    return n;
  });
}

async function ornamentCheck(api) {
  const { esc } = api;
  const finished = (p) => !!p.answers && Doll.complete(p.answers);
  const done = api.players().filter(finished);
  if (done.length < 3) return;
  const counts = lobbyTally(done);
  // A tie at the top of a question is a merge conflict: that part of the office elf stays plain.
  const consensus = counts.map((n) => { const most = Math.max(...n); return n.filter((x) => x === most).length > 1 ? null : n.indexOf(most); });
  // How many others answered each question another way, in whole numbers so that
  // players with equally rare answers tie exactly.
  const rarity = (p) => Doll.read(p.answers).reduce((sum, a, i) => sum + done.length - counts[i][a], 0);
  const top = Math.max(...done.map(rarity));
  const flakes = done.filter((p) => rarity(p) === top);
  const groups = twinGroups(done);
  const near = groups.length ? null : closestPair(done);
  const twins = groups.length ? groups[0] : [near.a, near.b];

  // The answers most of the room gave, and the questions it was split on.
  const rows = Doll.QUESTIONS.map((q, i) => {
    const a = consensus[i];
    const most = Math.max(...counts[i]);
    const what = a === null ? q.a.filter((_, k) => counts[i][k] === most).join(' or ') : q.a[a];
    return `<div class="ck-row"><span>${esc(what)}</span><span class="soft">${most} of ${done.length}</span></div>`;
  }).join('');
  // The three cards fill the table across: as wide as fit side by side inside the edges, with
  // the rows at 38 px, and the dolls as big as leave the card on the screen. tv-frame.css has the rest
  // of their look; these sizes are the check's own, so they go on the cards.
  const cardW = Math.floor((Paper.num('--tv-w', 1920) - 2 * Paper.num('--tv-edge-x', 64) - 2 * 40) / 3);
  const card = `width:${cardW}px;min-height:780px;font-size:38px;line-height:1.1`;
  const head = 'font-size:52px';
  const elfW = (n) => (n > 2 ? 128 : n > 1 ? 160 : 170);
  const elves = (list, cls = '') => `<div class="ck-elves${list.length > 2 ? ' three' : list.length > 1 ? ' two' : ''} ${cls}">${list.slice(0, 3).map((p, i) => `<p-elf player="${esc(p.pid)}"${i % 2 ? ' turned' : ''} style="width:${elfW(Math.min(3, list.length))}px"></p-elf>`).join('')}</div>`;
  // A list of names breaks between names, not inside one.
  const names = (list) => api.andList(list.map((p) => `<span class="ck-nm">${esc(p.name)}</span>`));
  api.show(`<div class="p-scene ck" style="--candle-x:50%;--candle-y:42%">
    <p-word class="p-title" seed="41">Hash collision check</p-word>
    <div class="ck-cards">
      <p-sheet class="ck-card" seed="801" tilt="-0.8" style="${card}">
        <h3 style="${head}">The office tonttu</h3>
        <div class="soft">What most of you answered</div>
        <div class="ck-elves"><p-elf answers="${Doll.code(consensus)}" hat colour="straw" seed="5" style="width:150px"></p-elf></div>
        <div class="ck-rows">${rows}</div>
      </p-sheet>
      <p-sheet class="ck-card" seed="802" tilt="0.6" style="${card}">
        <h3 style="${head}">${groups.length ? 'Hash collision' : 'No twins, but these two came close'}</h3>
        ${elves(twins)}
        <div>${names(twins.slice(0, 4))}${twins.length > 4 ? ` and ${twins.length - 4} more` : ''}</div>
        ${groups.length ? `<div class="soft">${groups.length > 1 ? `And ${groups.length - 1} more ${groups.length === 2 ? 'collision' : 'collisions'}.` : 'Same answers to all seven.'}</div><p-stamp tilt="-3" seed="90">HASH COLLISION</p-stamp>` : `<div class="soft">${near.d} ${near.d === 1 ? 'answer' : 'answers'} apart</div>`}
      </p-sheet>
      <p-sheet class="ck-card" seed="803" tilt="-0.5" style="${card}">
        <h3 style="${head}">Snowflake Server</h3>
        ${elves(flakes)}
        <div>${names(flakes.slice(0, 3))}${flakes.length > 3 ? ` and ${flakes.length - 3} more` : ''}</div>
        <div class="soft">The rarest answers in the room.</div>
      </p-sheet>
    </div>
  </div>`, {
    // The cards come one at a time, with a sound each: now, at 3 s and at 6 s.
    skip: (scene) => [...scene.querySelectorAll('.ck-card')],
    enter: (scene, bare = 0) => {
      [...scene.querySelectorAll('.ck-card')].forEach((card, i) => {
        Motion.drop(card, bare + i * 33);
        const stamp = card.querySelector('p-stamp');
        if (stamp) Motion.stamp(stamp, bare + i * 33 + 8);
      });
    },
  });
  for (const p of api.players()) {
    const twin = twins.includes(p) && groups.length;
    const flake = flakes.includes(p);
    if (twin) api.view(p, api.wait('Hash collision', 'Your tonttu has a twin.', 'plain'));
    else if (flake) api.view(p, api.wait('Snowflake Server', 'Your answers were the rarest in the room.', 'plain'));
    else api.view(p, api.wait('Hash collision check', 'Look at the TV.', 'plain'));
  }
  api.sound('start');
  setTimeout(() => api.sound('win'), 3000);
  setTimeout(() => api.sound('win'), 6000);
  await api.sleep(13000);
}
