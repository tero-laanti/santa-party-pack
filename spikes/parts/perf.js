/* The small readout in the corner of every spike page. It shows what this
   device measured, so a screenshot of the page carries its own numbers.
   Tap it to fold it away. */
const Perf = (() => {
'use strict';
const box = document.createElement('div');
box.className = 'perf';
const rows = document.createElement('div'), keys = document.createElement('div');
box.append(rows, keys);
const lines = new Map();
function set(key, text, bad) {
  lines.set(key, { text: String(text), bad: !!bad });
  rows.textContent = '';
  for (const [k, v] of lines) {
    const row = document.createElement('div'), b = document.createElement('b');
    b.textContent = k + '  ';
    row.append(b, v.text);
    if (v.bad) row.className = 'bad';
    rows.append(row);
  }
}
function button(label, run) {
  const b = document.createElement('button');
  b.type = 'button'; b.textContent = label;
  b.addEventListener('click', (e) => { e.stopPropagation(); run(); });
  keys.append(b);
  return b;
}
function mount(top) {
  if (top) box.classList.add('top');
  rows.addEventListener('click', () => box.classList.toggle('tucked'));
  document.body.append(box);
}
/* The longest gap between two frames while something moves. */
function watch() {
  let last = 0, max = 0, n = 0, slow = 0, on = true;
  const tick = (t) => {
    if (!on) return;
    if (last) { const d = t - last; n++; if (d > max) max = d; if (d > 50) slow++; }
    last = t;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  return { stop() { on = false; return { max: Math.round(max * 10) / 10, frames: n, over50: slow }; } };
}
// Chrome says how much memory scripts hold. Safari and Firefox do not.
const heap = () => (performance.memory ? Math.round(performance.memory.usedJSHeapSize / 104857.6) / 10 : null);
/* Which fonts the page really got: the ones on this device, or the shipped files.
   The shipped faces are loaded for the comparison, so this runs after the scene has been timed. */
async function fonts() {
  const style = getComputedStyle(document.documentElement);
  const text = style.getPropertyValue('--font-text').trim(), cut = style.getPropertyValue('--font-cut').trim();
  try { await Promise.all([document.fonts.load("700 40px 'Paper Text Shipped'", '1 Marja'), document.fonts.load("900 40px 'Paper Cut Shipped'", 'Scores 1')]); } catch (e) { return 'could not be checked'; }
  const same = (a, b, weight, s) => Math.abs(Paper.textWidth(s, 100, a, weight) - Paper.textWidth(s, 100, b, weight)) < 0.5;
  return `${same(text, "'Paper Text Shipped'", 700, '1111 Marja') ? 'D-DIN Bold (shipped file)' : 'DIN Alternate Bold (from this device)'}, `
    + `${same(cut, "'Paper Cut Shipped'", 900, 'Scores 11') ? 'Besley 900 (shipped file)' : 'Superclarendon (from this device)'}`;
}
return { box, set, button, mount, watch, heap, fonts };
})();
