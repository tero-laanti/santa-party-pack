// Drawings, shared by the TV and the phones. A drawing is small data, not a
// picture, so it travels fast and stays sharp on a big TV:
//   { tpl: 'sweater' | 'blank',   what is drawn on: a sweater or a sheet of paper
//     base: <wool colour index>,
//     ops: [ {t:'s', c:<colour index>, w:<size index>, p:[x,y,x,y,…]}     a stroke
//          | {t:'i', id:<stamp id>, x, y, s:<size index>, r:<degrees>} ] }  a stamp
// Coordinates run 0–1000 on both axes. Needs stamps.js loaded first. The phone's easel
// may show only part of the 1000 by 1000 (the sweater's own box), bigger: the units stay.
'use strict';

const Draw = (() => {
  const COLORS = ['#f6f1e7', '#0a1428', '#d62839', '#1f9d55', '#f2b632', '#3a86ff', '#ff8fab', '#7b4a22'];
  const WOOL = ['#b3202e', '#17643a', '#1d3a6e', '#e9dfc8'];
  const SIZES = [12, 30];
  const STAMP_SIZES = [150, 240, 340];
  const MAX_OPS = 300;
  const MAX_STROKE = 1200; // numbers in one stroke
  const MAX_TOTAL = 16000; // numbers in all strokes

  const images = new Map();
  const waiting = new Set(); // repaint callbacks for canvases drawn before a stamp loaded
  let loading = STAMPS.length;
  for (const stamp of STAMPS) {
    const img = new Image();
    const done = () => {
      for (const repaint of waiting) repaint();
      // Once every picture is in, nothing needs repainting later, so let the canvases go.
      if (--loading <= 0) waiting.clear();
    };
    img.onload = done;
    img.onerror = done;
    images.set(stamp.id, img);
    // A drawn stamp has no picture where its shape can't be had: it is still a stamp
    // (clean keeps it), and the paper look cuts it from its shape.
    if (stamp.src) img.src = stamp.src;
    else done();
  }

  const int = (n, lo, hi) => Math.max(lo, Math.min(hi, Math.round(Number(n) || 0)));

  function sweaterPath(ctx) {
    ctx.beginPath();
    ctx.moveTo(380, 140);
    ctx.quadraticCurveTo(500, 215, 620, 140);
    ctx.lineTo(730, 165);
    ctx.lineTo(965, 560);
    ctx.lineTo(865, 625);
    ctx.lineTo(735, 400);
    ctx.lineTo(735, 880);
    ctx.lineTo(265, 880);
    ctx.lineTo(265, 400);
    ctx.lineTo(135, 625);
    ctx.lineTo(35, 560);
    ctx.lineTo(270, 165);
    ctx.closePath();
  }

  function paperPath(ctx) {
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(20, 20, 960, 960, 50);
    else ctx.rect(20, 20, 960, 960);
  }

  function paintOps(ctx, drawing) {
    for (const op of drawing.ops) {
      if (op.t === 's') {
        ctx.strokeStyle = COLORS[op.c];
        ctx.lineWidth = SIZES[op.w];
        ctx.beginPath();
        ctx.moveTo(op.p[0], op.p[1]);
        if (op.p.length === 2) ctx.lineTo(op.p[0] + 0.1, op.p[1]);
        for (let i = 2; i < op.p.length; i += 2) ctx.lineTo(op.p[i], op.p[i + 1]);
        ctx.stroke();
      } else {
        const img = images.get(op.id);
        if (!img || !img.naturalWidth) continue;
        const w = STAMP_SIZES[op.s];
        const h = w * img.naturalHeight / img.naturalWidth;
        ctx.save();
        ctx.translate(op.x, op.y);
        ctx.rotate(op.r * Math.PI / 180);
        ctx.drawImage(img, -w / 2, -h / 2, w, h);
        ctx.restore();
      }
    }
  }

  function paint(canvas, drawing) {
    const css = canvas.clientWidth || canvas.width;
    const px = Math.round(css * Math.min(window.devicePixelRatio || 1, 2));
    if (canvas.width !== px || canvas.height !== px) { canvas.width = px; canvas.height = px; }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(px / 1000, 0, 0, px / 1000, 0, 0);
    ctx.clearRect(0, 0, 1000, 1000);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    if (drawing.tpl === 'blank') {
      paperPath(ctx);
      ctx.fillStyle = '#f6f1e7';
      ctx.fill();
      ctx.save();
      paperPath(ctx);
      ctx.clip();
      paintOps(ctx, drawing);
      ctx.restore();
      return;
    }

    const wool = WOOL[drawing.base] || WOOL[0];
    sweaterPath(ctx);
    ctx.fillStyle = wool;
    ctx.fill();
    ctx.strokeStyle = wool;
    ctx.lineWidth = 24;
    ctx.stroke();

    ctx.save();
    sweaterPath(ctx);
    ctx.clip();
    paintOps(ctx, drawing);
    // Knitted ribbing on the hem and cuffs.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.fillRect(250, 832, 500, 60);
    for (const cuff of [[965, 560, 865, 625, 842, 586, 942, 521], [35, 560, 135, 625, 158, 586, 58, 521]]) {
      ctx.beginPath();
      ctx.moveTo(cuff[0], cuff[1]);
      for (let i = 2; i < 8; i += 2) ctx.lineTo(cuff[i], cuff[i + 1]);
      ctx.fill();
    }
    ctx.restore();
    // Collar.
    for (const [style, width] of [[wool, 34], ['rgba(0, 0, 0, 0.22)', 34]]) {
      ctx.strokeStyle = style;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(380, 140);
      ctx.quadraticCurveTo(500, 215, 620, 140);
      ctx.stroke();
    }
  }

  // Paints now, and again when a stamp picture that was still loading arrives.
  function render(canvas, drawing) {
    const repaint = () => {
      if (!canvas.isConnected) { waiting.delete(repaint); return; }
      paint(canvas, drawing);
    };
    paint(canvas, drawing);
    if (loading > 0) waiting.add(repaint);
    return repaint;
  }

  // Makes a drawing from a phone safe to use: known colours and stamps, bounded size.
  function clean(value) {
    if (!value || !Array.isArray(value.ops)) return null;
    const out = { tpl: value.tpl === 'blank' ? 'blank' : 'sweater', base: int(value.base, 0, WOOL.length - 1), ops: [] };
    let total = 0;
    for (const op of value.ops.slice(0, MAX_OPS)) {
      if (op && op.t === 's' && Array.isArray(op.p)) {
        const p = op.p.slice(0, MAX_STROKE).map((n) => int(n, 0, 1000));
        if (p.length < 2 || p.length % 2) continue;
        total += p.length;
        if (total > MAX_TOTAL) break;
        out.ops.push({ t: 's', c: int(op.c, 0, COLORS.length - 1), w: int(op.w, 0, SIZES.length - 1), p });
      } else if (op && op.t === 'i' && images.has(op.id)) {
        out.ops.push({ t: 'i', id: op.id, x: int(op.x, 0, 1000), y: int(op.y, 0, 1000), s: int(op.s, 0, STAMP_SIZES.length - 1), r: int(op.r, -180, 180) });
      }
    }
    return out.ops.length ? out : null;
  }

  // A random drawing for test players.
  function doodle(tpl) {
    const rnd = (lo, hi) => lo + Math.random() * (hi - lo);
    const ops = [];
    for (let n = 0; n < 3; n++) {
      const y = 330 + n * 150;
      const p = [];
      for (let x = 280; x <= 720; x += 55) p.push(x, Math.round(y + (p.length % 4 ? -45 : 45)));
      ops.push({ t: 's', c: tpl === 'blank' ? int(rnd(1, 7), 1, 7) : int(rnd(0, 7), 0, 7), w: n % 2, p });
    }
    for (let n = 0; n < 3; n++) {
      const stamp = STAMPS[Math.floor(Math.random() * STAMPS.length)];
      ops.push({ t: 'i', id: stamp.id, x: int(rnd(330, 670), 0, 1000), y: int(rnd(320, 760), 0, 1000), s: int(rnd(0, 2), 0, 2), r: int(rnd(-15, 15), -180, 180) });
    }
    return { tpl: tpl === 'blank' ? 'blank' : 'sweater', base: int(rnd(0, 3), 0, 3), ops };
  }

  // Numbers a drawing uses, counted the way clean() counts them.
  const size = (drawing) => drawing.ops.reduce((n, op) => n + (op.t === 's' ? op.p.length : 0), 0);

  return { COLORS, WOOL, MAX_OPS, MAX_STROKE, MAX_TOTAL, render, clean, doodle, size };
})();
