// Merry Merge Conflict: the round on the TV. Presents with value tags sit under
// the tree, and everyone secretly grabs one on their phone. Alone, the present
// is yours (a fast-forward merge). Two or more on the same present and it rips:
// MERGE CONFLICT, and nobody gets it. Six grabs. From grab 3 a special present
// joins, one at a time, and in the last grab the presents are worth 1.5 times
// as much, up to 400.
'use strict';

(() => {
  const GRABS = 6;
  // In the final grab a present is worth FINAL_TIMES its value, but never more
  // than FINAL_CAP. Everyone gets one present at most, so that caps what the
  // final grab can give one player.
  const FINAL_TIMES = 1.5;
  const FINAL_CAP = 400;
  const FINAL_SAYS = `worth ${Math.round((FINAL_TIMES - 1) * 100)} % more, up to ${FINAL_CAP}`;
  const PLAN = [
    { shape: 'mixed', news: 'Grab a present on your phone. If anyone else grabs it too, it rips.', rule: "It's yours if nobody else grabs it, and it rips if they do." },
    { shape: 'twins', news: 'Most presents are worth the same this time. No point fighting over one.', rule: 'Most presents are worth the same this time.' },
    { shape: 'mixed', special: 'mystery' },
    { shape: 'jackpot', special: 'sack' },
    { shape: 'twins', special: 'krampus' },
    { shape: 'mixed', final: true, news: `<b>Presents are ${FINAL_SAYS}.</b> Last chance to merge.`, rule: `Every present is ${FINAL_SAYS}.` },
  ];

  // ---------- Values ----------
  // For a room of six or more (see roomScale). In a model of random grabs a
  // typical player gains 150-300 in the round, the top quarter 350-500 and the
  // best in the room about 750. (Measured when the final grab paid double. At
  // 1.5 times and 400 at most, the best in the room gains about 600 and a
  // typical player about the same as before.) The final grab's presents come
  // to 75-400.
  const MIXED = {
    2: [50, 400],
    3: [50, 150, 400],
    4: [50, 100, 250, 400],
    5: [50, 50, 150, 250, 400],
    6: [50, 50, 100, 150, 250, 400],
    7: [50, 50, 100, 150, 200, 250, 400],
    8: [50, 50, 100, 100, 150, 200, 250, 400],
    9: [50, 50, 100, 100, 150, 150, 200, 250, 400],
    10: [50, 50, 100, 100, 100, 150, 200, 250, 300, 400],
    11: [50, 50, 100, 100, 100, 150, 150, 200, 250, 300, 400],
  };
  const SMALL = [50, 100, 50, 50, 100, 50, 100, 50, 50, 100];
  const SHAPES = {
    mixed: (k) => MIXED[k],
    // Most presents worth the same, so the room tries to share them out.
    twins: (k) => {
      const t = Math.ceil(k * 0.7);
      return [...Array(t).fill(150), ...Array(k - t).fill(50)];
    },
    // Small ones and one big one.
    jackpot: (k) => [...SMALL.slice(0, k - 1), 500],
  };
  // What the ? box can hold.
  // A small room gets less (see roomScale), so a prize is named by its value.
  const BOX = [
    { name: 'coal', icon: '🪨', v: -100 },
    { name: 'socks', icon: '🧦', v: 0 },
    { icon: '⭐', v: 300 },
    { icon: '💎', v: 500 },
  ];
  const STEAL = 150; // the Krampus box, grabbed alone: taken from the leader
  const FINE = 50; // the Krampus box, two or more: each of them loses this
  const SACK = 240; // the quorum sack pays each grabber SACK / room size × grabbers (30 × in a room of 8)
  const COLOURS = 11; // .merge-c0 … .merge-c10 in merge.css

  // Presents: about 0.65 per player, so collisions stay likely and pile-ups grow with the room.
  const count = (n) => Math.max(3, Math.min(11, Math.round(n * 0.65)));
  // A small room collides less, so its presents are worth less: points per player stay about the same.
  const roomScale = (n) => (n <= 3 ? 0.5 : n === 4 ? 0.7 : n === 5 ? 0.9 : 1);
  // Round to tens below 100, to fifties above.
  const nice = (v) => {
    const a = Math.abs(v);
    if (!a) return 0;
    const r = a < 100 ? Math.max(10, Math.round(a / 10) * 10) : Math.round(a / 50) * 50;
    return v < 0 ? -r : r;
  };
  const fmt = (n) => String(Math.abs(Math.round(n))).replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f');
  const signed = (n) => (n > 0 ? `+${fmt(n)}` : n < 0 ? `−${fmt(n)}` : '0');
  const width = (k) => [230, 230, 230, 230, 220, 200, 186, 170, 156, 146, 134, 124][k] || 124;
  // The widest mark under a present ("untouched") is 160 px wide at the TV's
  // smallest text, so small presents stand further apart and two never touch.
  const gap = (k) => Math.max(26, 174 - width(k));

  const TREE = `
    <svg class="merge-tree" viewBox="0 0 600 560" aria-hidden="true">
      <path d="M300 46L438 206H384L496 346H424L548 494H52L176 346H104L216 206H162Z" fill="#17573f" stroke="#0f3d2e" stroke-width="10" stroke-linejoin="round"/>
      <path d="M212 236Q300 276 392 226M150 386Q300 440 452 376" fill="none" stroke="#f2b632" stroke-width="7" stroke-linecap="round" stroke-dasharray="1 16"/>
      <rect x="272" y="494" width="56" height="48" fill="#7b4a22"/>
      <circle cx="262" cy="170" r="13" fill="#d62839"/><circle cx="350" cy="300" r="15" fill="#6ec6ff"/>
      <circle cx="226" cy="318" r="14" fill="#f2b632"/><circle cx="398" cy="444" r="16" fill="#d62839"/>
      <circle cx="190" cy="456" r="15" fill="#6ec6ff"/><circle cx="300" cy="400" r="13" fill="#f6f1e7"/>
      <path d="M300 6L311 32H339L316 48L325 75L300 59L275 75L284 48L261 32H289Z" fill="#f2b632" class="merge-star"/>
    </svg>`;
  const GIT = '<code class="merge-git">&lt;&lt;&lt;&lt;&lt;&lt;&lt; HEAD</code>';

  ROUNDS.merge = {
    id: 'merge',
    name: 'Merry Merge Conflict',
    blurb: 'Grab the present nobody else wants.',
    intro: [
      'Every elf has been working on their own branch since November. Tonight it all gets merged into main.',
      "Grab a present on your phone. If nobody else grabs the same one, it's yours. If two of you grab it, it rips and nobody gets it.",
    ],
    mins: 3.5,
    on: true,
    kind: 'round',
    async run(api) {
      const { esc } = api;
      if (api.players().length < 2) {
        api.show('<div class="center-col"><div class="tv-sub">Merry Merge Conflict needs at least two elves. Next round.</div></div>');
        await api.sleep(3500);
        return;
      }
      const gains = new Map(); // pid -> points this round
      let lost = 0; // points lost to merge conflicts
      let pileUp = null; // the most elves on one present: { n, what, g }
      // A player who left keeps their place in the story.
      const who = (pid) => api.get(pid) || { pid, name: 'an elf', color: '#7a8399', score: 0 };
      const nameList = (pids) => api.andList(pids.map((pid) => who(pid).name));
      // On the TV: up to four names, or a count.
      const crowd = (pids) => (pids.length > 4 ? `${pids.length} elves` : esc(nameList(pids)));

      // Every wait goes through here. It returns false if the host skipped it.
      // When the host ends the game, every sleep has resolved before it starts:
      // then the round stops (over).
      let over = false;
      let instant = 0;
      const wait = async (ms) => {
        if (over) return false;
        const t0 = api.now();
        const nap = api.sleep(ms);
        let done = false;
        nap.then(() => { done = true; });
        await null;
        if (done) { over = true; return false; }
        await nap;
        const took = api.now() - t0;
        // Just in case: three near-instant waits in a row also mean the game is ending.
        instant = took < 20 ? instant + 1 : 0;
        if (instant >= 3) over = true;
        return took >= ms * 0.9 - 40;
      };

      // ---------- How a grab looks on the TV ----------
      const what = (it) => (it.k === 'gift' ? `the ${fmt(it.v)}` : it.k === 'mystery' ? 'the ? box'
        : it.k === 'sack' ? 'the quorum sack' : 'the Krampus box');
      const tag = (it, r) => (it.k === 'gift' ? fmt(it.v) : it.k === 'mystery' ? (!r ? '? box' : r.box.v > 0 ? fmt(r.box.v) : r.box.name)
        : it.k === 'sack' ? 'Quorum' : 'Krampus');
      const icon = (it, r) => (it.k === 'mystery' ? (r ? r.box.icon : '?') : it.k === 'sack' ? '🗳️' : it.k === 'krampus' ? '👹' : '');
      const gift = (it, i, st) => {
        const r = st.res ? st.res[i] : null;
        const cls = ['merge-gift', it.k === 'gift' ? `merge-c${it.c}` : `merge-${it.k}`];
        if (st.enter) cls.push('merge-in');
        if (r) cls.push(`merge-${r.look}`, r.now ? 'merge-now' : 'merge-done');
        if (st.drum === i) cls.push('merge-drum');
        const ic = icon(it, r);
        const pile = r && r.who.length ? `<div class="merge-pile">${r.who.map((pid) => api.bauble(who(pid))).join('')}</div>` : '';
        const stamp = r && r.now && r.look === 'rip' ? '<div class="merge-stamp">MERGE<br>CONFLICT</div>'
          : r && r.now && r.look === 'push' ? '<div class="merge-stamp">FORCE<br>PUSH</div>' : '';
        return `<div class="${cls.join(' ')}" style="--i:${i};--tilt:${it.tilt}deg">
          <div class="merge-box">${pile}<i class="merge-body"></i><i class="merge-lid"></i><i class="merge-bow"></i>${ic ? `<span class="merge-icon">${ic}</span>` : ''}</div>
          <div class="merge-tag">${esc(tag(it, r))}</div>
          ${r ? `<div class="merge-mark">${esc(r.mark)}</div>` : ''}${stamp}
        </div>`;
      };
      const yard = (st) => `
        <div class="merge${st.plan.final ? ' merge-final' : ''}">
          <div class="merge-head">
            <span class="merge-num">${st.plan.final ? 'Final grab' : `Grab ${st.g} of ${GRABS}`}</span>
            <span class="merge-news">${st.news}</span>
          </div>
          <div class="merge-yard">${TREE}
            <div class="merge-gifts" style="--w:${width(st.items.length)}px;--gap:${gap(st.items.length)}px">${st.items.map((it, i) => gift(it, i, st)).join('')}</div>
          </div>
          <div class="merge-foot">${st.foot}</div>
        </div>`;
      // Who has grabbed (never what).
      const crewRow = (crew, seen, text) => `
        <div class="merge-crew">${crew.map((p) => api.bauble(p, seen.has(p.pid) ? 'merge-on' : '')).join('')}</div>
        <div class="merge-count">${text}</div>`;
      const line = (html) => `<div class="merge-line card">${html}</div>`;

      // ---------- The presents of one grab ----------
      function layout(plan, n) {
        const k = count(n);
        const f = roomScale(n);
        const values = SHAPES[plan.shape](plan.special ? k - 1 : k);
        const colours = api.shuffle(Array.from({ length: COLOURS }, (_, j) => j));
        const worth = (v) => (plan.final ? Math.min(FINAL_CAP, nice(v * f) * FINAL_TIMES) : nice(v * f));
        const items = api.shuffle(values.map((v, j) => ({ k: 'gift', v: worth(v), c: colours[j % COLOURS] })));
        if (plan.special) {
          let at = Math.floor(Math.random() * (items.length + 1));
          if (plan.special === 'sack') {
            // A tempting lone big present right next to the sack.
            const big = items.reduce((b, it, j) => (it.v > items[b].v ? j : b), 0);
            at = Math.random() < 0.5 ? big : big + 1;
          }
          items.splice(at, 0, { k: plan.special, v: 0, c: 0 });
        }
        for (const it of items) it.tilt = Math.round(Math.random() * 6 - 3);
        return items;
      }
      // Smallest first; the biggest last, with a drumroll. The ? box and the
      // Krampus box come last; the quorum sack just before the big one beside it.
      function revealOrder(items) {
        const top = Math.max(0, ...items.filter((it) => it.k === 'gift').map((it) => it.v));
        const key = (it) => (it.k === 'gift' ? it.v : it.k === 'sack' ? top - 0.5 : Infinity);
        return api.shuffle(items.map((_, i) => i)).sort((a, b) => key(items[a]) - key(items[b]));
      }

      async function grab(g, plan, crew) {
        const n = crew.length;
        const online = crew.filter((p) => p.online).length || n;
        const f = roomScale(n);
        const items = layout(plan, n);
        let news = plan.news || '';
        let rule = plan.rule || '';
        const ruleFor = new Map(); // a different rule line for one player
        const peekers = new Set();
        let box = null;
        let sack = null;
        let krampus = null;
        if (plan.special === 'mystery') {
          box = { ...api.pick(BOX) };
          box.v = nice(box.v * f);
          if (!box.name) box.name = `${fmt(box.v)} points`;
          const vals = BOX.map((b) => nice(b.v * f));
          for (const p of api.shuffle(crew.filter((q) => q.online)).slice(0, n >= 7 ? 2 : 1)) peekers.add(p.pid);
          const what3 = `coal (${signed(vals[0])}), socks (0), ${fmt(vals[2])} or ${fmt(vals[3])}`;
          news = `The new <b>? box</b> holds ${what3}.${peekers.size ? ` ${peekers.size === 1 ? 'One of you has' : 'Two of you have'} peeked.` : ''}`;
          rule = `The ? box holds ${what3}.`;
        } else if (plan.special === 'sack') {
          sack = { q: Math.max(1, Math.ceil(online / 2)), u: Math.max(10, Math.round((SACK * f) / n / 10) * 10) };
          news = `The <b>quorum sack</b> never rips. If ${sack.q} or more grab it, each gets ${sack.u} for every elf on it.`;
          rule = `The quorum sack never rips. If ${sack.q} or more grab it, each gets ${sack.u} for every elf on it.`;
        } else if (plan.special === 'krampus') {
          // The leader when the grab starts, ties in random order.
          const ranked = api.shuffle(crew).sort((a, b) => b.score - a.score);
          const lead = ranked[0] && ranked[0].score > 0 ? ranked[0] : null;
          const next = ranked[1] && ranked[1].score > 0 ? ranked[1] : null;
          krampus = { steal: nice(STEAL * f), fine: nice(FINE * f), lead: lead && lead.pid, next: next && next.pid };
          const fine = `If it rips, you each lose ${krampus.fine}.`;
          news = lead ? `Grab the <b>Krampus box</b> alone to steal ${krampus.steal} from ${esc(lead.name)}, the leader. ${fine}`
            : `Nobody has points yet. The <b>Krampus box</b> has nothing to steal. ${fine}`;
          rule = lead ? `Grab the Krampus box alone to steal ${krampus.steal} from ${lead.name}. ${fine}`
            : `Nobody has points yet. The Krampus box has nothing to steal. ${fine}`;
          if (lead) {
            ruleFor.set(lead.pid, next ? `Grab the Krampus box alone to steal ${krampus.steal} from ${next.name}, since you lead. ${fine}`
              : `You're the only one with points. The Krampus box has nothing to steal. ${fine}`);
          }
        }

        // 1. The presents appear.
        if (plan.final) {
          api.show(`
            <div class="center-col merge-big">
              <div class="tv-title display">Final grab</div>
              <div class="merge-bonus">Presents are ${FINAL_SAYS}</div>
            </div>`);
          api.sound('start');
          if (!(await wait(2500)) && over) return;
        }
        const st = { g, plan, items, news };
        api.show(yard({ ...st, enter: true, foot: crewRow(crew, new Set(), 'Grabbing opens in a moment…') }));
        api.sound(plan.special ? 'knock' : 'pop');
        // The phones keep the last result on screen; only the peekers hear something new.
        for (const p of crew) {
          if (peekers.has(p.pid)) api.view(p, api.wait('Psst…', `The ? box holds ${box.name}. Keep it to yourself, or don't.`));
        }
        await wait(plan.special || plan.final ? 4500 : 3000);
        if (over) return;

        // 2. Everyone grabs; the last choice counts.
        const seconds = plan.special ? 14 : 12;
        const picks = new Map(); // pid -> index
        const seen = new Set(); // who has grabbed
        let open = true;
        const pub = items.map((it) => ({ k: it.k, v: it.k === 'gift' ? it.v : 0, c: it.c }));
        const endAt = Date.now() + seconds * 1000;
        const counter = () => `<b>${seen.size}</b> of ${crew.length} ${seen.size === 1 ? 'has' : 'have'} grabbed`;
        const draw = () => api.show(yard({ ...st, foot: crewRow(crew, seen, counter()) }));
        const ch = api.channel(crew, (p) => ({
          kind: 'grab',
          prompt: plan.final ? 'Final grab' : `Grab ${g} of ${GRABS}`,
          g, of: GRABS, final: !!plan.final,
          items: pub,
          pick: -1,
          phase: 'open',
          endAt,
          peek: peekers.has(p.pid) ? `Psst, the ? box holds ${box.name}.` : '',
          rule: ruleFor.get(p.pid) || rule,
          head: '',
          line: '',
        }), (p, v) => {
          const i = v && v.pick;
          // Phones are untrusted: a pick must be a present, while the grab is open.
          if (!open || !Number.isInteger(i) || i < 0 || i >= items.length) { ch.update(p, {}); return; }
          picks.set(p.pid, i);
          ch.update(p, { pick: i });
          if (!seen.has(p.pid)) {
            seen.add(p.pid);
            api.sound('lock');
            draw();
          }
        });
        try {
          draw();
          api.sound('go');
          api.timer(seconds);
          let full = await wait(seconds * 1000 - 3000);
          for (let s = 0; full && s < 3; s++) {
            api.sound('tick');
            full = await wait(1000);
          }
          open = false;
          api.timer(0);
          if (over) return;
          api.step(); // the reveal: a skip meant for the grab doesn't cut it
          api.sound('timeUp');
          for (const p of crew) ch.update(p, { phase: 'closed' });

          // 3. Who got what. Worked out on a copy of the scores (no total goes
          // below 0), and paid out after the reveal, so no phone shows it early.
          const score = new Map();
          const cur = (pid) => (score.has(pid) ? score.get(pid) : Number(who(pid).score) || 0);
          const delta = new Map();
          const add = (pid, d) => {
            const real = Math.max(-cur(pid), d);
            score.set(pid, cur(pid) + real);
            delta.set(pid, (delta.get(pid) || 0) + real);
            return real;
          };
          const robbed = new Map(); // pid -> what the Krampus box took from them
          let lostNow = 0;
          const grabbers = items.map(() => []);
          for (const p of crew) if (picks.has(p.pid)) grabbers[picks.get(p.pid)].push(p.pid);
          const order = revealOrder(items);
          const res = new Array(items.length).fill(null);
          for (const i of order) {
            const it = items[i];
            const pids = grabbers[i];
            const r = { who: pids, look: 'none', mark: 'untouched', tv: '', sound: null, box };
            res[i] = r;
            if (it.k === 'gift') {
              if (!pids.length) r.tv = `Nobody grabbed ${what(it)}.`;
              else if (pids.length === 1) {
                add(pids[0], it.v);
                Object.assign(r, { look: 'win', mark: `+${fmt(it.v)}`, sound: 'unfold',
                  tv: `${api.bauble(who(pids[0]))} ${crowd(pids)} gets <b class="merge-plus">${fmt(it.v)}</b> points.` });
              } else {
                lostNow += it.v;
                Object.assign(r, { look: 'rip', mark: 'conflict', sound: 'tear',
                  tv: `${crowd(pids)} grabbed ${what(it)}. Nobody gets it.` });
              }
            } else if (it.k === 'mystery') {
              r.mark = box.name;
              if (!pids.length) r.tv = `Nobody dared. The ? box held ${box.name}.`;
              else if (pids.length === 1) {
                const real = add(pids[0], box.v);
                Object.assign(r, { look: box.v > 0 ? 'win' : 'dud', mark: real ? signed(real) : box.name,
                  sound: box.v > 0 ? (box.v >= nice(BOX[3].v * f) ? 'win' : 'unfold') : 'sad',
                  tv: `${api.bauble(who(pids[0]))} ${crowd(pids)} opens the ? box and finds ${box.name}.${real ? ` <b class="${real < 0 ? 'merge-minus' : 'merge-plus'}">${signed(real)}</b>` : ''}` });
              } else {
                lostNow += Math.max(0, box.v);
                Object.assign(r, { look: 'rip', mark: 'conflict', sound: 'tear',
                  tv: `${crowd(pids)} grabbed the ? box. It held ${box.name}.` });
              }
            } else if (it.k === 'sack') {
              const k = pids.length;
              if (!k) r.tv = 'Nobody grabbed the quorum sack.';
              else if (k >= sack.q) {
                for (const pid of pids) add(pid, sack.u * k);
                Object.assign(r, { look: 'win', mark: `+${fmt(sack.u * k)} each`, sound: 'win',
                  tv: `Quorum! ${crowd(pids)} opened the sack. <b class="merge-plus">+${fmt(sack.u * k)}</b> each.` });
              } else {
                Object.assign(r, { look: 'shut', mark: 'no quorum', sound: 'sad',
                  tv: `Only ${crowd(pids)} grabbed the sack and it needed ${sack.q}, so it stays shut.` });
              }
            } else if (it.k === 'krampus') {
              if (!pids.length) r.tv = 'Nobody touched the Krampus box.';
              else if (pids.length === 1) {
                const pid = pids[0];
                const victim = krampus.lead && krampus.lead !== pid ? krampus.lead : krampus.lead === pid ? krampus.next : null;
                const amt = victim ? Math.min(krampus.steal, cur(victim)) : 0;
                if (amt > 0) {
                  add(victim, -amt);
                  add(pid, amt);
                  robbed.set(victim, amt);
                }
                Object.assign(r, { look: 'push', mark: amt ? `+${fmt(amt)}` : 'nothing', sound: 'crash', victim, amt,
                  tv: amt ? `Force push! ${api.bauble(who(pid))} ${crowd(pids)} takes <b class="merge-plus">${fmt(amt)}</b> from ${esc(who(victim).name)}.`
                    : `Force push by ${crowd(pids)}, but there was nothing to take.` });
              } else {
                let fined = 0;
                for (const pid of pids) fined -= add(pid, -krampus.fine);
                lostNow += fined;
                Object.assign(r, { look: 'rip', mark: `−${krampus.fine} each`, sound: 'tear',
                  tv: `${GIT}${crowd(pids)} grabbed the Krampus box. <b class="merge-minus">−${krampus.fine}</b> each.` });
              }
            }
            if (pids.length >= 2 && it.k !== 'sack' && (!pileUp || pids.length > pileUp.n)) pileUp = { n: pids.length, what: what(it), g };
          }

          // 4. The reveal, one present at a time.
          const shown = new Array(items.length).fill(null);
          const step = items.length >= 9 ? 1000 : 1200;
          let cut = false;
          for (let k = 0; k < order.length && !cut; k++) {
            const i = order[k];
            const r = res[i];
            const last = k === order.length - 1;
            if (last) {
              api.show(yard({ ...st, res: shown, drum: i, foot: line(`And ${what(items[i])}…`) }));
              api.sound('drumroll');
              if (!(await wait(1100))) cut = true;
            }
            if (cut) break;
            shown[i] = { ...r, now: true };
            api.show(yard({ ...st, res: shown, foot: line(`${r.tv}${last && !r.who.length ? ' It sits there sadly.' : ''}`) }));
            // The last one comes after a drum roll, and its sound ends the roll. When nobody
            // grabbed it, it sits there sadly: the low string.
            if (r.sound || last) api.sound(r.sound || 'sad');
            if (!(await wait(last ? 2000 : r.who.length ? step : 650))) cut = true;
            shown[i] = r;
          }
          if (over) return;

          // 5. The strip: who scored, and what the conflicts cost so far.
          for (const [pid, d] of delta) {
            if (!d) continue;
            api.score(pid, d);
            gains.set(pid, (gains.get(pid) || 0) + d);
          }
          for (const p of crew) if (!gains.has(p.pid)) gains.set(p.pid, 0);
          lost += lostNow;
          const others = (r, pid) => {
            const rest = r.who.filter((x) => x !== pid).map((x) => who(x).name);
            return rest.length > 3 ? `${rest.slice(0, 2).join(', ')} and ${rest.length - 2} more` : api.andList(rest);
          };
          for (const p of crew) {
            const i = picks.get(p.pid);
            const d = delta.get(p.pid) || 0;
            let text;
            if (i === undefined) text = 'You grabbed nothing.';
            else {
              const it = items[i];
              const r = res[i];
              if (it.k === 'gift') text = r.look === 'win' ? 'Nobody else grabbed it.' : `${others(r, p.pid)} grabbed it too.`;
              else if (it.k === 'mystery') text = `${r.look === 'rip' ? `${others(r, p.pid)} grabbed it too. ` : ''}The ? box held ${box.name}.`;
              else if (it.k === 'sack') {
                const k = r.who.length;
                text = r.look === 'win' ? `Quorum! ${k} of you opened the sack.`
                  : k === 1 ? `Nobody joined you on the sack, and it needed ${sack.q}.` : `Only ${k} of you grabbed the sack, and it needed ${sack.q}.`;
              } else if (r.look === 'push') text = r.amt ? `Force push! You took ${r.amt} from ${who(r.victim).name}.` : 'Force push, but there was nothing to take.';
              else text = `${others(r, p.pid)} grabbed the Krampus box too.`;
            }
            if (robbed.has(p.pid)) text += ` The Krampus box took ${robbed.get(p.pid)} from you.`;
            const head = d ? signed(d) : i === undefined ? 'No grab' : res[i].look === 'rip' ? 'Merge conflict' : 'No points';
            ch.update(p, { phase: 'result', head, line: text });
          }
          const list = [...delta].filter(([, d]) => d).sort((a, b) => b[1] - a[1]);
          // Two rows at most: ten chips, or nine and "and 5 more". Up to eight
          // chips have room for a 16-letter name in full, four to a row.
          const fit = list.length > 10 ? 9 : 10;
          const chips = list.slice(0, fit).map(([pid, d]) => `<span class="merge-chip${d < 0 ? ' merge-neg' : ''}">${api.bauble(who(pid))}<span class="merge-who">${esc(who(pid).name)}</span><b>${signed(d)}</b></span>`);
          if (list.length > fit) chips.push(`<span class="merge-chip merge-more">and ${list.length - fit} more</span>`);
          api.show(yard({
            ...st,
            res,
            news: lost ? `<b>${fmt(lost)}</b> points lost to merge conflicts so far` : 'No points lost to merge conflicts so far',
            foot: chips.length ? `<div class="merge-chips${chips.length <= 8 ? ' merge-few' : ''}">${chips.join('')}</div>` : line('Nobody scored in this grab.'),
          }));
          api.step(); // the points: a skip meant for the reveal doesn't cut them
          await wait(list.length > 4 ? 4000 : 3200);
        } finally {
          open = false;
          ch.close();
          api.timer(0);
        }
      }

      // ---------- The round ----------
      api.show(`
        <div class="center-col merge-rules">
          <div class="card rules">
            <div>Grab a present on your phone. If anyone else grabs the same one, <b class="minus">it rips</b>.</div>
            <div>Switch and bluff all you like until the bell.</div>
          </div>
          <div class="merge-demo" aria-hidden="true">
            <div class="merge-demo-one">
              <div class="merge-gift merge-c0"><div class="merge-box"><div class="merge-pile"><span class="bauble" style="--c:#1981f9"><span>A</span></span></div><i class="merge-body"></i><i class="merge-lid"></i><i class="merge-bow"></i></div></div>
              <span class="merge-demo-say"><b class="merge-plus">+300</b> alone</span>
            </div>
            <div class="merge-demo-two">
              <div class="merge-gift merge-c1"><div class="merge-box"><div class="merge-pile"><span class="bauble" style="--c:#ffc709;color:var(--ink)"><span>J</span></span><span class="bauble" style="--c:#7b30da"><span>L</span></span></div><i class="merge-body"></i><i class="merge-lid"></i><i class="merge-bow"></i></div></div>
              <span class="merge-demo-say"><b class="merge-minus">CONFLICT</b> two or more</span>
            </div>
          </div>
        </div>`);
      await wait(10000);

      for (let g = 1; g <= GRABS && !over; g++) {
        const crew = api.players();
        if (!crew.length) break;
        await grab(g, PLAN[g - 1], crew);
      }
      if (over) return;

      // The round's best merger, and what the conflicts cost.
      const best = Math.max(0, ...gains.values());
      const top = best > 0 ? [...gains].filter(([, d]) => d === best).map(([pid]) => who(pid)) : [];
      api.show(`
        <div class="center-col merge-big">
          <div class="tv-title display">${top.length > 1 ? 'Best mergers' : top.length ? 'Best merger' : 'Everything ripped'}</div>
          ${top.length ? `<div class="merge-best">${top.slice(0, 4).map((p) => `<span class="merge-chip">${api.bauble(p)}<span class="merge-who">${esc(p.name)}</span><b>+${fmt(best)}</b></span>`).join('')}</div>` : ''}
          <div class="merge-total"><b>${fmt(lost)}</b> points lost to merge conflicts</div>
          ${pileUp ? `<div class="tv-sub">The biggest pile-up was ${pileUp.n} elves on ${pileUp.what} ${pileUp.g === GRABS ? 'in the final grab' : `in grab ${pileUp.g}`}.</div>` : ''}
        </div>`);
      api.sound('win');
      const bestNames = api.andList(top.slice(0, 4).map((p) => p.name));
      for (const p of api.players()) {
        const mine = gains.get(p.pid) || 0;
        api.view(p, top.includes(p)
          ? api.wait('Best merger!', `You gained ${fmt(mine)} points in this round.`, 'win')
          : api.wait(mine ? `${signed(mine)} this round` : 'No points this round', top.length ? `${bestNames} gained the most.` : 'Look at the TV.', mine > 0 ? 'win' : 'loss'));
      }
      await wait(6500);
    },
  };

  // Test players grab a random present after 1-8 s, and sometimes switch once.
  // The quorum sack is popular with them, so it reaches its quorum now and then.
  KINDS.grab = {
    live(view) {
      const items = Array.isArray(view.items) ? view.items : [];
      if (!items.length) return [];
      const sack = items.findIndex((it) => it && it.k === 'sack');
      const choose = () => (sack >= 0 && Math.random() < 0.45 ? sack : Math.floor(Math.random() * items.length));
      const first = choose();
      const t1 = 1000 + Math.random() * 7000;
      const out = [[t1, { pick: first }]];
      if (items.length > 1 && Math.random() < 0.35) {
        let next = choose();
        if (next === first) next = (first + 1 + Math.floor(Math.random() * (items.length - 1))) % items.length;
        out.push([Math.min(t1 + 1500 + Math.random() * 3500, 11000), { pick: next }]);
      }
      return out;
    },
  };
})();
