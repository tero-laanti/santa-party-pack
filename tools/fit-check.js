// Fit check: finds the words on a TV scene or a phone screen that are cut off, that
// run over their piece or off the screen, or that are too small to read.
//
// It runs inside a page. tools/shots.mjs puts this file into every page it drives and
// calls FitCheck.run() before each picture. To try it by hand, paste the file into the
// browser's console and type FitCheck.run(), then FitCheck.mark() to see the boxes.
// FitCheck.run({ device: 'tv' }) or 'phone' says which minimum applies. Without it
// the check looks at the body's class, and then at how wide the window is.
//
// The rule a finding carries:
//   small     smaller than the minimum: 34 px on the TV, 16 px on a phone
//   ellipsis  cut with three dots (text-overflow: ellipsis)
//   clamp     cut after a set number of lines (line-clamp)
//   cut       cut by a box that hides what doesn't fit (overflow: hidden or clip)
//   over      runs over the edge of its piece: the nearest box around the words with
//             a face of its own (a background, a border, a shadow, or a paper part
//             such as <p-tag>)
//   off       runs off the screen
//   scroll    the screen, or a box on it, has to be scrolled to show everything.
//             FitCheck.run({ page: true }) is for a plain page such as the style
//             guide: the page itself may scroll then, a box on it still may not
//
// What the check lets through:
//   - the EXCEPTIONS list below, and nothing else that is written in this file;
//   - data-fit-ok on an element or on one around it. Alone it switches every rule off
//     there, and data-fit-ok="small cut" only those rules. Say why in a comment beside it;
//   - data-fit-min="16" on an element sets the minimum size for the words inside it
//     (the phone samples on a wide style guide page);
//   - a piece in flight: an element with a short animation or transition of its place,
//     size or opacity still running, or with data-fit-flight while a script moves it.
//
// Words drawn on a canvas are invisible to a script. A part that draws words says so
// itself with data-fit-size="38" (their size in CSS px) on the canvas or on its host,
// and the size rule checks that number.
//
// Sizes are as shown on screen: font-size times every scale() around the words.
// Pieces that lie a few degrees off square are measured by the upright box around
// them, so a few pixels of overhang can go unseen there. The check never reports a
// piece only for being turned.
(() => {
  'use strict';

  const MIN = { tv: 34, phone: 16 };
  const RULES = ['small', 'ellipsis', 'clamp', 'cut', 'over', 'off', 'scroll'];

  // ================================ EXCEPTIONS ================================
  // The one list. sel: what it matches (the element that holds the words, or one
  // around it). off: the rules it switches off. why: the reason, for the next reader.
  // These are the old look's exceptions from the readability pass. A converted piece
  // should not need one: take its line out when the piece is gone.
  const EXCEPTIONS = [
    { sel: '.bauble > span', off: ['small'],
      why: 'The letters on a bauble mark a player. The name next to it is the text to read.' },
    { sel: '#keys', off: ['small'],
      why: 'The keys hint shows only with ?test or on the practice page, never on party night.' },
    { sel: '.rt-seat .rt-badge', off: ['small'],
      why: 'Rooftop Run: the badge on a seat is a mark on that bauble, and the sack on the sleigh says the number.' },
  ];
  // ============================================================================

  const TOL = 1.5; // px a box may pass an edge before it counts
  const FLIGHT_MS = 2500; // an animation that ends within this long is a piece in flight
  const ON_PIECE = 0.3; // words lie on a box when this much of them is over it
  const MOVING = /^(transform|translate|scale|rotate|opacity|offset|top|left|right|bottom|width|height|inset|margin|font-size|clip-path|max-height|max-width|zoom)/;
  const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'TEXTAREA', 'OPTION', 'TITLE', 'IFRAME']);
  const WORDS = /[\p{L}\p{N}]/u;

  const round1 = (n) => Math.round(n * 10) / 10;
  const clean = (s) => String(s || '').replace(/\s+/g, ' ').trim();

  // A short name for an element, and where it is: four levels deep.
  function nameOf(el) {
    if (!el || el.nodeType !== 1) return '';
    const cls = typeof el.className === 'string' ? el.className.trim().split(/\s+/).filter(Boolean).slice(0, 3) : [];
    return el.tagName.toLowerCase() + (el.id ? `#${el.id}` : '') + cls.map((c) => `.${c}`).join('');
  }
  function pathOf(el, depth = 4) {
    const parts = [];
    for (let n = el; n && n.nodeType === 1 && n !== document.body && parts.length < depth; n = n.parentElement) parts.unshift(nameOf(n));
    return parts.join(' > ') || 'body';
  }

  function guessDevice() {
    if (document.body.classList.contains('phone')) return 'phone';
    if (document.body.classList.contains('tv')) return 'tv';
    return innerWidth < 900 ? 'phone' : 'tv';
  }

  // The ink of a string in a font: how far its letters really reach above and below
  // the baseline (a, d), against the room the font keeps for any letter (A, D).
  let pen = null;
  const measured = new Map();
  function inkOf(font, text) {
    const key = `${font}\n${text}`;
    if (measured.has(key)) return measured.get(key);
    let out = null;
    try {
      if (!pen) pen = document.createElement('canvas').getContext('2d');
      pen.font = font;
      const m = pen.measureText(text);
      const A = m.fontBoundingBoxAscent; const D = m.fontBoundingBoxDescent;
      if (A + D > 0 && Number.isFinite(m.actualBoundingBoxAscent) && Number.isFinite(m.actualBoundingBoxDescent)) {
        out = { A, D, a: m.actualBoundingBoxAscent, d: m.actualBoundingBoxDescent };
      }
    } catch { out = null; }
    if (measured.size > 4000) measured.clear();
    measured.set(key, out);
    return out;
  }

  let last = null;

  function run(opts = {}) {
    const device = opts.device === 'tv' || opts.device === 'phone' ? opts.device : guessDevice();
    const min0 = Number(opts.min) > 0 ? Number(opts.min) : MIN[device];
    const findings = [];
    const counts = { checked: 0, hidden: 0, flight: 0, let: 0 };
    const styles = new Map();
    const css = (el) => { let s = styles.get(el); if (!s) { s = getComputedStyle(el); styles.set(el, s); } return s; };

    // ---- the screen ----
    const stage = device === 'tv' ? document.querySelector('#stage') : null;
    const view = { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
    let screen = view;
    if (stage) {
      const r = stage.getBoundingClientRect();
      if (r.width > 100 && r.height > 100) {
        screen = { left: Math.max(0, r.left), top: Math.max(0, r.top), right: Math.min(innerWidth, r.right), bottom: Math.min(innerHeight, r.bottom) };
      }
    }
    const isRoot = (el) => el === document.body || el === document.documentElement || el === stage;
    const fills = (r) => r.left <= screen.left + 2 && r.top <= screen.top + 2 && r.right >= screen.right - 2 && r.bottom >= screen.bottom - 2;
    // Can the page itself be scrolled? The window takes its overflow from <html>, or
    // from <body> when <html> says nothing. A page that hides its overflow cuts instead.
    const page = document.scrollingElement || document.documentElement;
    const windowShows = (axis) => { const h = css(document.documentElement)[axis]; return h !== 'visible' ? h : css(document.body)[axis]; };
    const pageDown = !/hidden|clip/.test(windowShows('overflowY')) && page.scrollHeight > innerHeight + 2;
    const pageSide = !/hidden|clip/.test(windowShows('overflowX')) && page.scrollWidth > innerWidth + 2;

    // ---- pieces in flight ----
    const flying = new Set();
    try {
      for (const a of document.getAnimations()) {
        const eff = a.effect;
        if (!eff || !eff.target || (a.playState !== 'running' && !a.pending)) continue;
        const t = eff.getComputedTiming();
        if (t.iterations === Infinity || !(t.endTime <= FLIGHT_MS)) continue;
        let moves = true;
        try {
          moves = eff.getKeyframes().some((k) => Object.keys(k).some((p) => MOVING.test(p.replace(/[A-Z]/g, (ch) => `-${ch.toLowerCase()}`))));
        } catch { moves = true; }
        if (moves) flying.add(eff.target);
      }
    } catch { /* a browser without getAnimations: nothing counts as in flight */ }

    // ---- what an element hands down to the words inside it ----
    const chains = new Map();
    const ROOT = { opacity: 1, flight: false, ok: null, min: min0, sx: 1, sy: 1, turned: false };
    function chain(el) {
      if (!el || el.nodeType !== 1) return ROOT;
      let c = chains.get(el);
      if (c) return c;
      const p = chain(el.parentElement);
      const cs = css(el);
      let sx = p.sx; let sy = p.sy; let turned = p.turned;
      if (cs.transform && cs.transform !== 'none') {
        try {
          const m = new DOMMatrixReadOnly(cs.transform);
          sx *= Math.hypot(m.a, m.b); sy *= Math.hypot(m.c, m.d);
          if (Math.abs(m.b) > 0.002 || Math.abs(m.c) > 0.002) turned = true;
        } catch { /* keep the scale so far */ }
      }
      if (cs.scale && cs.scale !== 'none') {
        const parts = cs.scale.split(/\s+/).map(Number);
        if (parts[0] > 0) { sx *= parts[0]; sy *= parts[1] > 0 ? parts[1] : parts[0]; }
      }
      if (cs.rotate && cs.rotate !== 'none') turned = true;
      const zoom = Number(cs.zoom);
      if (zoom > 0 && zoom !== 1) { sx *= zoom; sy *= zoom; }
      let ok = p.ok;
      if (el.hasAttribute('data-fit-ok')) {
        const list = clean(el.getAttribute('data-fit-ok')).split(' ').filter((r) => RULES.includes(r));
        ok = list.length ? new Set([...(p.ok || []), ...list]) : new Set(RULES);
      }
      for (const ex of EXCEPTIONS) {
        let hit = false;
        try { hit = el.matches(ex.sel); } catch { hit = false; }
        if (hit) ok = new Set([...(ok || []), ...ex.off]);
      }
      const ownMin = Number(el.getAttribute('data-fit-min'));
      c = {
        opacity: p.opacity * (Number(cs.opacity) || 0),
        flight: p.flight || flying.has(el) || el.hasAttribute('data-fit-flight'),
        ok, min: ownMin > 0 ? ownMin : p.min, sx, sy, turned,
      };
      chains.set(el, c);
      return c;
    }
    const lets = (c, rule) => { if (c.ok && c.ok.has(rule)) { counts.let++; return true; } return false; };

    // ---- boxes ----
    const clips = (cs) => cs.overflowX !== 'visible' || cs.overflowY !== 'visible';
    // A box that is the frame for the placed boxes inside it, whatever their own parents are.
    const frames = (cs) => (cs.transform && cs.transform !== 'none') || (cs.filter && cs.filter !== 'none')
      || (cs.perspective && cs.perspective !== 'none') || /paint|layout|strict|content/.test(cs.contain || '')
      || (cs.containerType && cs.containerType !== 'normal') || (cs.willChange || '').includes('transform');
    // The next box up that an element is laid out in, and that can cut it.
    function holder(el) {
      const pos = css(el).position;
      let p = el.parentElement;
      if (pos === 'fixed') while (p && !frames(css(p))) p = p.parentElement;
      else if (pos === 'absolute') while (p && css(p).position === 'static' && !frames(css(p))) p = p.parentElement;
      return p;
    }
    // Inside the border, in screen px. For a turned box, the upright box around it.
    function innerBox(el) {
      const r = el.getBoundingClientRect();
      const cs = css(el);
      const c = chain(el);
      const bl = (parseFloat(cs.borderLeftWidth) || 0) * c.sx; const br = (parseFloat(cs.borderRightWidth) || 0) * c.sx;
      const bt = (parseFloat(cs.borderTopWidth) || 0) * c.sy; const bb = (parseFloat(cs.borderBottomWidth) || 0) * c.sy;
      return { left: r.left + bl, top: r.top + bt, right: r.right - br, bottom: r.bottom - bb };
    }
    const alpha = (color) => {
      const m = /rgba?\(([^)]+)\)/.exec(color || '');
      if (!m) return color && color !== 'transparent' ? 1 : 0;
      const parts = m[1].split(/[,/\s]+/).filter(Boolean);
      return parts.length > 3 ? parseFloat(parts[3]) * (/%$/.test(parts[3]) ? 0.01 : 1) : 1;
    };
    const faces = new Map();
    function hasFace(el) {
      if (faces.has(el)) return faces.get(el);
      const cs = css(el);
      let yes = el.tagName.startsWith('P-') || alpha(cs.backgroundColor) > 0.05 || (cs.backgroundImage && cs.backgroundImage !== 'none')
        || (cs.boxShadow && cs.boxShadow !== 'none');
      if (!yes) {
        for (const side of ['Top', 'Right', 'Bottom', 'Left']) {
          if (parseFloat(cs[`border${side}Width`]) > 0 && cs[`border${side}Style`] !== 'none' && alpha(cs[`border${side}Color`]) > 0.05) { yes = true; break; }
        }
      }
      faces.set(el, !!yes);
      return !!yes;
    }
    // The box the lines of an element are set in.
    function blockOf(el) {
      for (let n = el; n && n !== document.body; n = n.parentElement) if (!/^(inline|contents)$/.test(css(n).display)) return n;
      return null;
    }
    const dotted = (block) => { const s = css(block); return s.textOverflow !== 'clip' && s.overflowX !== 'visible' && block.scrollWidth > block.clientWidth + 1; };
    function clamped(block) {
      const s = css(block);
      const n = s.webkitLineClamp && s.webkitLineClamp !== 'none' ? s.webkitLineClamp : s.lineClamp && s.lineClamp !== 'none' ? s.lineClamp : '';
      return n && block.scrollHeight > block.clientHeight + Math.max(4, 0.5 * parseFloat(s.fontSize)) ? String(n) : '';
    }
    const past = (r, box) => ({ x: Math.max(box.left - r.left, r.right - box.right, 0), y: Math.max(box.top - r.top, r.bottom - box.bottom, 0) });
    const cross = (r, box, x = true, y = true) => ({
      left: x ? Math.max(r.left, box.left) : r.left, right: x ? Math.min(r.right, box.right) : r.right,
      top: y ? Math.max(r.top, box.top) : r.top, bottom: y ? Math.min(r.bottom, box.bottom) : r.bottom,
    });
    const empty = (r) => r.right - r.left < 1 || r.bottom - r.top < 1;
    const area = (r) => Math.max(0, r.right - r.left) * Math.max(0, r.bottom - r.top);

    const told = new Map(); // one finding for a rule on an element
    function add(rule, el, text, box, more = {}) {
      const key = `${rule}|${more.part || ''}`;
      let set = told.get(el);
      if (!set) { set = new Set(); told.set(el, set); }
      if (set.has(key)) return;
      set.add(key);
      findings.push({
        rule, text: clean(text).slice(0, 80), where: pathOf(el),
        box: box ? [Math.round(box.left), Math.round(box.top), Math.round(box.right - box.left), Math.round(box.bottom - box.top)] : null,
        ...more,
      });
    }

    // ---- the words: every element with text of its own ----
    const items = new Map();
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (!/\S/.test(n.nodeValue)) continue;
      const el = n.parentElement;
      if (!el || SKIP_TAGS.has(el.tagName) || el.closest('#fit-check-marks')) continue;
      if (!items.has(el)) items.set(el, []);
      items.get(el).push(n);
    }
    const range = document.createRange();
    const scrollers = new Set();
    const blocksDone = new Set();

    for (const [el, nodes] of items) {
      try {
        const cs = css(el);
        const c = chain(el);
        const text = clean(nodes.map((n) => n.nodeValue).join(' '));
        const svg = el instanceof SVGElement;
        // Where the words are: the lines of the text itself, and within them the ink.
        const flat = !c.turned && !svg && /^horizontal/.test(cs.writingMode || 'horizontal-tb');
        const shown = cs.textTransform === 'uppercase' ? text.toUpperCase() : cs.textTransform === 'lowercase' ? text.toLowerCase()
          : cs.textTransform === 'capitalize' ? `${text} ${text.toUpperCase()}` : text;
        const metrics = flat ? inkOf(`${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`, shown.slice(0, 200)) : null;
        const rects = svg ? [el.getBoundingClientRect()] : nodes.flatMap((n) => { range.selectNodeContents(n); return [...range.getClientRects()]; });
        let box = null; let ink = null;
        for (const q of rects) {
          if (q.width < 0.5 || q.height < 0.5) continue;
          let top = q.top; let bottom = q.bottom;
          if (metrics) {
            const s = q.height / (metrics.A + metrics.D);
            const t = q.top + (metrics.A - metrics.a) * s; const b = q.top + (metrics.A + metrics.d) * s;
            if (b > t) { top = Math.max(q.top, t); bottom = Math.min(q.bottom, b); }
          }
          box = box ? { left: Math.min(box.left, q.left), top: Math.min(box.top, q.top), right: Math.max(box.right, q.right), bottom: Math.max(box.bottom, q.bottom) }
            : { left: q.left, top: q.top, right: q.right, bottom: q.bottom };
          ink = ink ? { left: Math.min(ink.left, q.left), top: Math.min(ink.top, top), right: Math.max(ink.right, q.right), bottom: Math.max(ink.bottom, bottom) }
            : { left: q.left, top, right: q.right, bottom };
        }
        const there = !el.checkVisibility || el.checkVisibility({ checkVisibilityCSS: true, visibilityProperty: true });
        if (!box || !there || cs.visibility !== 'visible' || c.opacity < 0.05) { counts.hidden++; continue; }
        if (c.flight) { counts.flight++; continue; }
        let scale = Math.min(c.sx, c.sy);
        if (svg) { try { const m = el.getScreenCTM(); scale = Math.hypot(m.c, m.d) || 1; } catch { scale = 1; } }
        const size = parseFloat(cs.fontSize) * scale;
        const slack = metrics ? TOL : Math.max(TOL, 0.15 * size); // without the ink, a line's box is taller than its letters

        // Up through the boxes that hold the words. The first with a face is their
        // piece, and every one that hides what doesn't fit may cut them.
        let vis = { ...ink };
        let piece = null; let gone = false; let folded = false;
        const block = blockOf(el);
        for (let a = el, first = true; a && !gone; a = holder(a), first = false) {
          const acs = css(a);
          const inlineRun = first && /^(inline|contents)$/.test(acs.display); // an inline run is as big as its words
          // A box with a face is the words' piece when the words lie on it. A label set
          // beside a thin line or a dot is not on that line: its piece is further out.
          const r = !piece && !isRoot(a) && hasFace(a) ? a.getBoundingClientRect() : null;
          if (r && (inlineRun || area(cross(vis, r)) >= ON_PIECE * area(vis))) {
            piece = a;
            if (!inlineRun && !fills(r)) {
              const o = past(vis, r);
              const ox = acs.overflowX === 'visible' ? o.x : 0; const oy = acs.overflowY === 'visible' ? o.y : 0;
              if ((ox > TOL || oy > slack) && !lets(c, 'over')) add('over', el, text, vis, { by: round1(Math.max(ox, oy)), piece: pathOf(a, 2) });
            }
          }
          if (inlineRun || !clips(acs)) continue;
          const inside = innerBox(a);
          const whole = isRoot(a) || fills(inside);
          const o = past(vis, inside);
          const cutX = acs.overflowX !== 'visible' && o.x > TOL; const cutY = acs.overflowY !== 'visible' && o.y > slack;
          if (!cutX && !cutY) continue;
          const canX = !whole && /auto|scroll/.test(acs.overflowX) && a.scrollWidth > a.clientWidth + 2;
          const canY = !whole && /auto|scroll/.test(acs.overflowY) && a.scrollHeight > a.clientHeight + 2;
          if ((cutX && canX) || (cutY && canY)) scrollers.add(a); // out of sight in a box that scrolls: one finding for the box
          const all = empty(cross(vis, inside, cutX, cutY));
          if ((cutX && !canX) || (cutY && !canY)) {
            // A box folded to nothing hides its words on purpose.
            if (all && (inside.right - inside.left <= 2 || inside.bottom - inside.top <= 2)) { folded = true; break; }
            const by = round1(Math.max(cutX && !canX ? o.x : 0, cutY && !canY ? o.y : 0));
            if (whole) { if (!lets(c, 'off')) add('off', el, text, vis, { by, ...(all ? { all: true } : {}) }); }
            else if (!(a === block && (dotted(block) || clamped(block)))) {
              if (!lets(c, 'cut')) add('cut', el, text, vis, { by, piece: pathOf(a, 2), ...(all ? { all: true } : {}) });
            }
          }
          vis = cross(vis, inside, cutX, cutY);
          if (all) gone = true;
        }
        if (folded) { counts.hidden++; continue; }
        counts.checked++;
        if (!gone) {
          const o = past(vis, screen);
          const offX = o.x > TOL && !pageSide; const offY = o.y > slack && !pageDown; // a page that scrolls gets one finding of its own below
          if ((offX || offY) && !lets(c, 'off')) add('off', el, text, vis, { by: round1(Math.max(offX ? o.x : 0, offY ? o.y : 0)), ...(empty(cross(vis, screen)) ? { all: true } : {}) });
        }
        // Cut with three dots, or after a set number of lines: asked of the box the lines are set in.
        if (block && !blocksDone.has(block)) {
          blocksDone.add(block);
          if (dotted(block) && !lets(c, 'ellipsis')) add('ellipsis', block, block.textContent, block.getBoundingClientRect(), { by: block.scrollWidth - block.clientWidth });
          const n = clamped(block);
          if (n && !lets(c, 'clamp')) add('clamp', block, block.textContent, block.getBoundingClientRect(), { by: block.scrollHeight - block.clientHeight, lines: n });
        }
        // Too small to read. A mark without a letter or a number in it is a picture.
        if (WORDS.test(text) && size < c.min - 0.05 && !lets(c, 'small')) add('small', el, text, box, { size: round1(size), min: c.min });
      } catch (err) {
        findings.push({ rule: 'error', text: String(err && err.message).slice(0, 120), where: pathOf(el), box: null });
      }
    }

    // ---- what is typed into a field, and what a field says while it is empty ----
    const sized = (el, text, part, fontSize) => {
      const c = chain(el); const cs = css(el);
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1 || cs.visibility !== 'visible' || c.opacity < 0.05 || c.flight || el.closest('#fit-check-marks')) return;
      counts.checked++;
      const size = fontSize * Math.min(c.sx, c.sy);
      if (size > 0 && size < c.min - 0.05 && !lets(c, 'small')) add('small', el, text, r, { size: round1(size), min: c.min, ...(part ? { part } : {}) });
    };
    for (const el of document.querySelectorAll('input, textarea, select')) {
      try {
        if (['hidden', 'range', 'checkbox', 'radio', 'color', 'file'].includes(el.type)) continue;
        const text = clean(el.value || el.placeholder || (el.tagName === 'SELECT' && el.selectedOptions[0] ? el.selectedOptions[0].textContent : ''));
        sized(el, text || `(an empty ${el.tagName.toLowerCase()})`, '', parseFloat(css(el).fontSize));
      } catch { /* one odd field does not stop the check */ }
    }
    // ---- words a part drew on a canvas and told us about ----
    for (const el of document.querySelectorAll('[data-fit-size]')) {
      try { sized(el, el.getAttribute('data-fit-text') || el.getAttribute('aria-label') || '(drawn words)', 'drawn', Number(el.getAttribute('data-fit-size'))); } catch { /* go on */ }
    }
    // ---- words a style sheet adds before or after an element ----
    let budget = 4000;
    for (const el of document.body.querySelectorAll('*')) {
      if (--budget < 0) break;
      for (const part of ['::before', '::after']) {
        try {
          const ps = getComputedStyle(el, part);
          const content = ps.content;
          if (!content || content[0] !== '"' || content === '""' || ps.display === 'none' || ps.visibility !== 'visible' || !(Number(ps.opacity) > 0.05)) continue;
          const text = content.replace(/^"|"$/g, '');
          if (WORDS.test(text)) sized(el, text, part, parseFloat(ps.fontSize));
        } catch { /* go on */ }
      }
    }
    // ---- boxes that scroll ----
    if ((pageDown || pageSide) && !opts.page) scrollers.add(page); // a plain page may scroll, a TV scene or a phone screen says so
    for (const s of scrollers) {
      const c = s === page ? chain(document.body) : chain(s);
      if (lets(c, 'scroll')) continue;
      const down = s === page ? (pageDown ? s.scrollHeight - innerHeight : 0) : Math.max(0, s.scrollHeight - s.clientHeight);
      const side = s === page ? (pageSide ? s.scrollWidth - innerWidth : 0) : Math.max(0, s.scrollWidth - s.clientWidth);
      add('scroll', s === page ? document.body : s, s === page ? '(the whole page)' : s.textContent, s === page ? view : s.getBoundingClientRect(),
        { by: Math.max(down, side), ...(side > 2 ? { sideways: side } : {}) });
    }

    last = { device, min: min0, size: [innerWidth, innerHeight], checked: counts.checked, hidden: counts.hidden, flight: counts.flight, let: counts.let, findings };
    return last;
  }

  // ---- drawing the findings on the page, for a picture ----
  const COLOURS = { small: '#ffd60a', ellipsis: '#ff375f', clamp: '#ff375f', cut: '#ff375f', over: '#ff2bd6', off: '#ff9f0a', scroll: '#32d6ff', error: '#ffffff' };
  function unmark() {
    const old = document.getElementById('fit-check-marks');
    if (old) old.remove();
  }
  function mark(findings = last ? last.findings : []) {
    unmark();
    const layer = document.createElement('div');
    layer.id = 'fit-check-marks';
    layer.setAttribute('data-fit-ok', '');
    layer.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none;z-index:2147483647;overflow:hidden;';
    const big = innerWidth >= 900;
    const w = big ? 3 : 2;
    for (const f of findings) {
      if (!f.box) continue;
      const colour = COLOURS[f.rule] || '#ffffff';
      const b = document.createElement('div');
      b.style.cssText = `position:absolute;left:${f.box[0] - w}px;top:${f.box[1] - w}px;width:${Math.max(4, f.box[2])}px;height:${Math.max(4, f.box[3])}px;border:${w}px ${f.rule === 'small' ? 'dashed' : 'solid'} ${colour};box-sizing:content-box;`;
      const t = document.createElement('div');
      t.textContent = f.rule === 'small' ? String(f.size) : `${f.rule}${f.by ? ` ${Math.round(f.by)}` : ''}`;
      t.style.cssText = `position:absolute;left:${-w}px;bottom:100%;font:700 ${big ? 16 : 10}px/1.15 Menlo,Consolas,monospace;color:#000;background:${colour};padding:0 3px;white-space:nowrap;`;
      b.append(t);
      layer.append(b);
    }
    document.documentElement.append(layer);
    return findings.length;
  }

  globalThis.FitCheck = { run, mark, unmark, EXCEPTIONS, MIN, RULES };
})();
