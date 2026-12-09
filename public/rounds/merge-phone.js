// Merry Merge Conflict: the phone view. The same presents as on the TV, in the
// same order and colours. Tap one to grab it; tap another to switch. The last
// grab before the bell counts. The TV confirms each grab; until it does, the
// phone sends it again every 1.5 s.
'use strict';

VIEWS.grab = (view) => {
  const id = view.id;
  const items = Array.isArray(view.items) ? view.items : [];
  let phase = view.phase || 'open';
  let pick = Number.isInteger(view.pick) ? view.pick : -1;
  let pending = false; // a grab sent that the TV has not confirmed yet
  let retry = null;
  let tries = 0;

  const fmt = (n) => String(Math.abs(Math.round(Number(n) || 0))).replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f');
  const label = (it) => (it.k === 'gift' ? fmt(it.v) : it.k === 'mystery' ? '? box' : it.k === 'sack' ? 'Quorum' : 'Krampus');
  const named = (it) => (it.k === 'gift' ? `the ${fmt(it.v)}` : it.k === 'mystery' ? 'the ? box'
    : it.k === 'sack' ? 'the quorum sack' : 'the Krampus box');
  const ICONS = { mystery: '?', sack: '🗳️', krampus: '👹' };
  const LOOK = { gift: '', mystery: 'merge-mystery', sack: 'merge-sack', krampus: 'merge-krampus' };

  const clock = el('div', { class: 'clock' });
  const head = el('b');
  const text = el('span');
  const result = el('div', { class: 'merge-ph-res' }, head, text);
  const status = el('p', { class: 'merge-ph-status' });

  // Sends the grab, and again every 1.5 s until the TV confirms it.
  const push = () => {
    clearTimeout(retry);
    live(id, { pick });
    retry = setTimeout(() => {
      if (shownId === id && pending && phase === 'open' && tries++ < 8) push();
    }, 1500);
  };
  const grab = (i) => {
    if (phase !== 'open') return;
    pick = i;
    pending = true;
    tries = 0;
    if (navigator.vibrate) navigator.vibrate(20);
    push();
    paint();
  };

  const tiles = items.map((it, i) => {
    const look = it.k === 'gift' ? `merge-c${Number(it.c) || 0}` : LOOK[it.k] || '';
    const icon = ICONS[it.k] ? `<span class="merge-icon">${ICONS[it.k]}</span>` : '';
    return el('button', { class: `merge-ph-tile ${look}`, type: 'button', onclick: () => grab(i) },
      art('merge-box', `<i class="merge-body"></i><i class="merge-lid"></i><i class="merge-bow"></i>${icon}`),
      el('span', { class: 'merge-ph-val', text: label(it) }));
  });
  const mine = me ? bauble(me) : null;

  function paint() {
    const open = phase === 'open';
    tiles.forEach((tile, i) => {
      tile.disabled = !open;
      tile.classList.toggle('merge-ph-mine', i === pick);
    });
    if (mine) {
      if (pick >= 0 && tiles[pick]) tiles[pick].append(mine);
      else mine.remove();
    }
    const it = items[pick];
    if (open) {
      status.textContent = pending ? 'Grabbing…'
        : it ? `You grabbed ${named(it)}. You can switch until the bell.`
          : 'Tap to grab. You can switch until the bell.';
    } else status.textContent = phase === 'closed' ? 'The bell rang. Look at the TV.' : 'Look at the TV.';
    if (!open) clock.textContent = '🔔';
    result.hidden = phase !== 'result';
    if (phase === 'result') {
      const h = String(view.head || '');
      head.textContent = h;
      // A gain is a gold card and a loss a dark card with a red edge, as on the other result screens.
      result.className = `merge-ph-res${h.startsWith('+') ? ' merge-ph-up' : h.startsWith('−') || h === 'Merge conflict' ? ' merge-ph-down' : ''}`;
      text.textContent = String(view.line || '');
    }
  }

  onUpdate = (v) => {
    const was = phase;
    view = v;
    phase = v.phase || phase;
    const theirs = Number.isInteger(v.pick) ? v.pick : -1;
    if (phase !== 'open') pending = false;
    if (!pending) pick = theirs;
    else if (theirs === pick) pending = false;
    if (was === 'open' && phase !== 'open' && navigator.vibrate) navigator.vibrate(40);
    paint();
  };

  const cols = items.length === 4 ? 2 : 3;
  screen(
    el('div', { class: 'card prompt' }, el('span', { text: view.prompt || 'Grab a present' }), clock),
    view.peek ? el('p', { class: 'merge-ph-peek', text: String(view.peek) }) : null,
    view.rule ? el('p', { class: 'merge-ph-rule', text: String(view.rule) }) : null,
    result,
    el('div', { class: 'merge-ph-grid', style: `grid-template-columns: repeat(${cols}, 1fr)` }, ...tiles),
    status);
  paint();
  countdown(view, (s) => { if (phase === 'open') clock.textContent = `${s} s`; }, null);
};
