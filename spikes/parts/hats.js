/* The hats comparison of spike S2: sixteen players' hats in three versions, side by side.
   A  today's 16 colours (COLORS in public/tv.js)
   B  the plan's 8 colours, plain for players 1 to 8 and striped for 9 to 16
   C  today's 16 colours, and stripes on players 9 to 16 as well
   ?cvd=deutan, protan or tritan shows the page as that kind of colour blindness sees it. */
(async () => {
'use strict';
const Q = Paper.QUERY, cvd = ['deutan', 'protan', 'tritan'].includes(Q.get('cvd')) ? Q.get('cvd') : (Q.has('cvd') ? 'deutan' : '');
const SETS = [['now', 'A'], ['plan', 'B'], ['both', 'C']];
const main = document.getElementById('sets');
for (const a of document.querySelectorAll('.hats-bar a')) a.classList.toggle('on', a.dataset.cvd === cvd);
if (cvd) main.style.filter = `url(#cvd-${cvd})`;

/* ---- how far apart the colours are: OKLab distance times 100, the measure the readability pass used ---- */
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const rgb = (h) => Paper.hexRgb(h).map((v) => lin(v / 255));
function oklab([r, g, b]) {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
const SEE = {
  usual: null,
  protan: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deutan: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
};
const seen = (c, m) => (m ? m.map((row) => Math.min(1, Math.max(0, row[0] * c[0] + row[1] * c[1] + row[2] * c[2]))) : c);
const dist = (a, b) => 100 * Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/* The closest pair among sixteen hats. With `apart`, only pairs that stripes do not separate count. */
function closest(pal, m, sameStripes) {
  const hats = Array.from({ length: 16 }, (_, i) => ({ lab: oklab(seen(rgb(pal.colours[i % pal.colours.length]), m)), name: pal.names[i % pal.names.length], striped: pal.striped && i >= 8 }));
  let best = { d: 1e9 };
  for (let i = 0; i < 16; i++) for (let j = i + 1; j < 16; j++) {
    if (sameStripes && hats[i].striped !== hats[j].striped) continue;
    const d = dist(hats[i].lab, hats[j].lab);
    if (d < best.d) best = { d, a: hats[i].name, b: hats[j].name };
  }
  return best;
}
const say = (pal, same) => Object.entries(SEE).map(([k, m]) => { const c = closest(pal, m, same); return `${c.d.toFixed(1)} with ${k === 'usual' ? 'usual sight' : k} (${c.a} and ${c.b})`; }).join(', ');
const numbers = {};

/* ---- the strips ---- */
const all = [];
for (const [key] of SETS) {
  const pal = Cast.PALETTES[key];
  Cast.players.forEach((p, i) => all.push({ ...p, pid: key + p.pid, hat: { bobble: p.hat.bobble, brim: p.hat.brim, colour: pal.colours[i % pal.colours.length], striped: pal.striped && i >= 8 } }));
}
Paper.setPlayers(all);
Parts.define();
await Parts.start({ kind: 'tv', table: null });

const strip = (key) => `<div class="p-scene">
  <p-cord class="hat-tokens" seed="900">${Cast.players.map((p) => `<p-token player="${key}${p.pid}" on seed="${9100 + p.n * 13}"></p-token>`).join('')}</p-cord>
  <p-cord class="hat-tags" loose seed="901">${Cast.players.map((p) => `<p-tag class="small" player="${key}${p.pid}" seed="${9200 + p.n * 13}"><span class="name">${Scenes_esc(p.name)}</span></p-tag>`).join('')}</p-cord>
</div>`;
function Scenes_esc(s) { return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
async function addStrip(parent, key, scale) {
  const frame = document.createElement('div'), table = document.createElement('div');
  frame.className = 'frame';
  frame.style.width = `${1920 * scale}px`; frame.style.height = `${400 * scale}px`;
  table.className = 'p-table tv strip';
  table.style.transform = `scale(${scale})`;
  table.style.setProperty('--table-image', Paper.tableImage());
  frame.append(table); parent.append(frame);
  Paper.env.table = table;      // each strip is its own small table, so the candle stands the same way over each
  table.innerHTML = strip(key);
  await Parts.painted();
}
const fit = Math.min(1, (document.documentElement.clientWidth - 40) / 1920);
for (const [key, letter] of SETS) {
  const pal = Cast.PALETTES[key], sec = document.createElement('section');
  numbers[key] = { all: Object.fromEntries(Object.keys(SEE).map((k) => [k, closest(pal, SEE[k], false)])), same: Object.fromEntries(Object.keys(SEE).map((k) => [k, closest(pal, SEE[k], true)])) };
  const twice = pal.colours.length < 16;
  sec.innerHTML = `<h2>${letter}. ${pal.label}</h2>`
    + (twice ? `<p>Eight pairs of players wear the same colour and differ by stripes alone. Among hats with the same stripes, the closest pair of colours is ${say(pal, true)}.</p>`
      : `<p>Closest pair of colours: ${say(pal, false)}.${pal.striped ? ` Counting only pairs that stripes do not separate: ${say(pal, true)}.` : ''}</p>`);
  main.append(sec);
  await addStrip(sec, key, fit);
  const h = document.createElement('h3');
  h.textContent = 'Sofa check: the same strip with the TV picture 720 px wide';
  sec.append(h);
  await addStrip(sec, key, 720 / 1920);
}
window.Spike = { ready: true, numbers: { hats: numbers, cvd, canvases: Parts.census(document).canvases } };
})();
