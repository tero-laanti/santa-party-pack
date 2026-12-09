// Helpers that more than one round uses on the TV: the numbered vote on the
// phones (sweater, chain, wishes and letters) and a long list in pages (sweater
// and letters). The look these rounds share is in theme.css.
'use strict';

// A vote on the phone: big numbered buttons that match the numbered cards on the TV.
const vote = (prompt, items, all, text) => ({
  kind: 'choice', prompt,
  options: items.map(text),
  nums: items.map((item) => all.indexOf(item) + 1),
});

// A long list in a big room goes on pages, so its text stays large enough to
// read: as few pages as hold it at `per` a page, filled evenly (9 at 4 a page
// is 3, 3 and 3).
function inPages(list, per) {
  const n = Math.ceil(list.length / per);
  const out = [];
  for (let k = 0, at = 0; k < n; k++) {
    const size = Math.floor(list.length / n) + (k < list.length % n ? 1 : 0);
    out.push(list.slice(at, at + size));
    at += size;
  }
  return out;
}
// A dot for each page, with page k lit. One page needs none.
const pageDots = (k, n) => (n > 1 ? `<span class="pager">${Array.from({ length: n }, (_, i) => `<i class="${i === k ? 'on' : ''}"></i>`).join('')}</span>` : '');
// Shows page 0, then the next one every PAGE_MS, round and round, while the
// phones vote. Returns what stops it.
const PAGE_MS = 6000;
function turnPages(n, show) {
  let at = 0;
  show(0);
  const timer = n > 1 ? setInterval(() => { at = (at + 1) % n; show(at); }, PAGE_MS) : null;
  return () => clearInterval(timer);
}
