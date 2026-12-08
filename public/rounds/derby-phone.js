// Reindeer Derby on the phone.
//   'carrots': each tap on a reindeer puts one carrot on it, five in all. Every
//     change goes to the TV at once, so the tote board moves as people tap. Lock
//     bets sends them; out of time, the carrots already down are sent anyway.
//   'quiz': a rider's question with three big answers. One tap sends it, with the
//     time it took from the question appearing (faster answers break ties).
'use strict';

const derbyPhoneColor = (c) => (/^#[0-9a-f]{3,8}$/i.test(String(c)) ? c : '#d62839');

VIEWS.carrots = (view) => {
  const max = view.max || 5;
  const riders = Array.isArray(view.riders) ? view.riders : [];
  const n = riders.length;
  const sum = (list) => list.reduce((a, b) => a + b, 0);
  const valid = (list) => Array.isArray(list) && list.length === n
    && list.every((c) => Number.isInteger(c) && c >= 0) && sum(list) <= max;
  const saved = drafts.get(view.id);
  const bets = valid(saved) ? saved.slice() : new Array(n).fill(0);
  let locked = false;
  let retry = null;
  const clock = el('div', { class: 'clock' });
  const left = el('div', { class: 'derby-m-left' });
  const status = el('p', { class: 'error' });
  const reset = el('button', { class: 'chip big derby-m-reset', text: 'Reset' });
  const lock = el('button', { class: 'btn green send', text: 'Lock bets' });
  const picks = riders.map((r, i) => {
    const color = derbyPhoneColor(r.color);
    const count = el('span', { class: 'derby-m-count' });
    const button = el('button', { class: 'btn paper derby-m-pick', style: `--c:${color}` },
      bauble({ name: r.name, color, initial: r.initial }),
      el('span', { class: 'derby-m-who' }, el('b', { text: r.name }), el('small', { text: `on ${r.deer}` })),
      count);
    button.addEventListener('click', () => add(i));
    return { button, count };
  });
  const paint = () => {
    const used = sum(bets);
    left.replaceChildren(
      ...Array.from({ length: max }, (_, k) => el('span', { class: k < max - used ? 'derby-m-c' : 'derby-m-c gone', text: '🥕' })),
      el('b', { text: `${max - used} left` }));
    picks.forEach(({ button, count }, i) => {
      count.textContent = bets[i] ? `${bets[i]} 🥕` : '';
      button.classList.toggle('on', bets[i] > 0);
      button.disabled = locked;
    });
    reset.disabled = locked || !used;
    lock.disabled = locked;
    if (!locked) lock.textContent = used ? `Lock ${used} ${used === 1 ? 'carrot' : 'carrots'}` : 'No bet this heat';
  };
  const changed = () => {
    drafts.set(view.id, bets.slice());
    live(view.id, { bets: bets.slice() });
    status.textContent = '';
    paint();
  };
  const add = (i) => {
    if (locked) return;
    if (sum(bets) >= max) { status.textContent = `All ${max} carrots are down. Reset to move them.`; return; }
    bets[i]++;
    if (navigator.vibrate) navigator.vibrate(15);
    changed();
  };
  reset.addEventListener('click', () => {
    if (locked) return;
    bets.fill(0);
    changed();
  });
  // quiet: time is up. Carrots already down are sent; with none down there is nothing to send.
  const submit = (quiet) => {
    if (locked || (quiet && !sum(bets))) return;
    locked = true;
    paint();
    lock.textContent = 'Sending…';
    live(view.id, { bets: bets.slice() });
    answer(view.id, { bets: bets.slice() });
    clearTimeout(retry);
    retry = setTimeout(() => {
      if (shownId !== view.id || !lock.isConnected) return;
      locked = false;
      paint();
      lock.textContent = 'Lock again';
    }, 4000);
  };
  lock.addEventListener('click', () => submit(false));
  // The TV sent the view again (a reconnect): it may have missed a tap, so tell it again.
  onUpdate = () => { if (!locked) live(view.id, { bets: bets.slice() }); };
  screen(
    el('div', { class: 'card prompt' }, el('span', { text: view.prompt }), clock),
    el('p', { class: 'hint strong', text: `Heat ${view.heat} of ${view.heats}` }),
    el('p', { class: 'hint' }, view.cat, view.jackpot ? el('br') : null, view.jackpot ? `${view.jackpot} ${view.jackpot === 1 ? 'carrot' : 'carrots'} rolled over into this pot.` : null),
    left,
    el('div', { class: 'stack derby-m-picks' }, ...picks.map((x) => x.button)),
    el('div', { class: 'derby-m-row' }, reset, el('span', { class: 'derby-m-tip', text: 'Odds on the TV' })),
    status,
    lock);
  paint();
  if (sum(bets)) live(view.id, { bets: bets.slice() }); // back after a reload: the TV hears the bets again
  countdown(view, (s) => { clock.textContent = `${s} s`; }, () => submit(true));
};

VIEWS.quiz = (view) => {
  const shown = performance.now();
  const clock = el('div', { class: 'clock' });
  const status = el('p', { class: 'error' });
  let retry = null;
  const options = Array.isArray(view.options) ? view.options : [];
  const buttons = options.map((text, index) => el('button', {
    class: 'btn paper option derby-m-opt',
    onclick: (e) => {
      const ms = Math.max(0, Math.round(touchTime(e) - shown));
      // Show at once that the answer is on its way, and let it be tapped again if it gets lost.
      buttons.forEach((b, i) => { b.disabled = true; b.classList.toggle('picked', i === index); });
      status.textContent = 'Sending…';
      answer(view.id, { pick: index, ms });
      clearTimeout(retry);
      retry = setTimeout(() => {
        if (shownId !== view.id) return;
        buttons.forEach((b) => { b.disabled = false; b.classList.remove('picked'); });
        status.textContent = "That didn't reach the TV. Tap again.";
        outbox = null;
        if (ws) ws.close();
      }, 3000);
    },
  }, el('span', { class: 'label', text })));
  screen(
    el('p', { class: 'hint derby-m-leg', text: `${view.deer}, leg ${view.leg} of ${view.legs}` }),
    el('div', { class: 'card prompt' }, el('span', { text: view.prompt }), clock),
    el('div', { class: 'stack' }, ...buttons),
    status);
  countdown(view, (s) => { clock.textContent = `${s} s`; }, null);
};
