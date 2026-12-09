// Ornament Hash, the lobby game: the check that closes it. tv.js runs it when
// a pack starts, before the first round.
// The room's average ornament, the hash collisions (+50 each, or the closest
// pair if there are none) and the Snowflake Server, whose answers were rarest (+100).
// The lobby itself is in tv.js, and its questions on the phone are deckView in phone.js.
'use strict';

async function ornamentCheck(api) {
  const { esc } = api;
  const done = api.players().filter((p) => Ornament.complete(p.orn));
  if (done.length < 3) return;
  const counts = Ornament.CARDS.map((_, i) => {
    const n = [0, 0];
    for (const p of done) n[p.orn[i]]++;
    return n;
  });
  // A tie on a question is a merge conflict, and that part of the ornament stays grey.
  const consensus = counts.map(([a, b]) => (a === b ? null : a > b ? 0 : 1));
  // How many others answered each question the other way, in whole numbers so
  // that players with equally rare answers tie exactly.
  const rarity = (p) => p.orn.reduce((sum, b, i) => sum + done.length - counts[i][b], 0);
  const top = Math.max(...done.map(rarity));
  const flakes = done.filter((p) => rarity(p) === top);
  const groups = Ornament.collisions(done);
  const near = groups.length ? null : Ornament.closest(done);
  const twins = groups.length ? groups.flat() : [near.a, near.b];
  for (const p of twins) api.score(p.pid, 50);
  for (const p of flakes) api.score(p.pid, 100);

  // A list of names breaks between names, not inside one.
  const names = (list) => api.andList(list.map((p) => `<span class="nm">${esc(p.name)}</span>`));
  const pair = groups.length
    ? groups.slice(0, 3).map((g) => `<div class="twins">${Ornament.svg(g[0].orn)}<span>${names(g)}<br><code>${Ornament.hash(g[0].orn)}</code></span></div>`).join('')
    : `<div class="twins">${Ornament.svg(near.a.orn)}${Ornament.svg(near.b.orn)}<span>${names([near.a, near.b])}<br>${near.d} ${near.d === 1 ? 'bit' : 'bits'} apart</span></div>`;
  api.show(`
    <div class="center-col">
      <div class="tv-title display" style="font-size:96px">Hash collision check</div>
      <div class="checks">
        <div class="card check" style="animation-delay:0.2s">
          <h3>The office ornament</h3>
          ${Ornament.svg(consensus, 'big')}
          <p>${consensus.map((b, i) => esc(b === null ? Ornament.CARDS[i].short.join(' or ') : Ornament.CARDS[i].short[b])).join(', ')}</p>
        </div>
        <div class="card check" style="animation-delay:3s">
          <h3>${groups.length ? 'Hash collisions' : 'No collisions, but these two came close'}</h3>
          ${pair}
          <p class="plus">+50 each</p>
        </div>
        <div class="card check" style="animation-delay:6s">
          <h3>Snowflake Server</h3>
          ${Ornament.svg(flakes[0].orn, 'big')}
          <p>${names(flakes)} gave the rarest answers in the room</p>
          <p class="plus">+100</p>
        </div>
      </div>
    </div>`);
  for (const p of api.players()) {
    const twin = twins.includes(p);
    const flake = flakes.includes(p);
    const hash = Ornament.complete(p.orn) ? `Your ornament is ${Ornament.hash(p.orn)}.` : 'Look at the TV.';
    // Both awards at once: the total as the title, and the two awards in words.
    if (twin && flake) {
      api.view(p, api.wait('+150', `You're in ${groups.length ? 'a hash collision' : 'the closest pair'}, and your answers were the rarest in the room. ${hash}`));
      continue;
    }
    api.view(p, api.wait(twin ? (groups.length ? 'Hash collision! +50' : 'Closest pair! +50') : flake ? 'Snowflake Server! +100' : 'Hash collision check', hash, twin || flake ? 'win' : 'plain'));
  }
  api.sound('swish');
  setTimeout(() => api.sound('swish'), 3000);
  setTimeout(() => api.sound('fanfare'), 6000);
  await api.sleep(13000);
}
