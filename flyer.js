/* Herald Flyers: the drawing engine. Plain JavaScript, no build step.
   HF.draw(canvas, spec) paints one flyer. Everything is drawn on a design grid
   (for example 1080 x 1350) and scaled up for the saved file. */
(function (root) {
  'use strict';

  var PALE = '#BFD3F5', HINT = '#B8C3DA', INK = '#0F1B33', MUTE = '#4A5B7C';
  var F_SANS = 'Poppins, Arial, sans-serif';
  var F_TITLE = 'Anton, Impact, "Arial Narrow", Arial, sans-serif';
  var F_SERIF = '"Crimson Text", Georgia, serif';

  /* ---------- Shapes: design grid size and the size of the saved file ---------- */
  var SHAPES = {
    p: { name: 'Portrait (4:5)', W: 1080, H: 1350, ex: 1, kind: 'tall' },
    s: { name: 'Square', W: 1080, H: 1080, ex: 1, kind: 'square' },
    l: { name: 'Landscape (16:9)', W: 1600, H: 900, ex: 1.2, kind: 'wide' },
    a4p: { name: 'A4 portrait (print)', W: 1080, H: 1527.6, ex: 2480 / 1080, kind: 'tall' },
    a4l: { name: 'A4 landscape (print)', W: 1600, H: 1131.1, ex: 3508 / 1600, kind: 'wide' }
  };
  var SHAPE_ORDER = ['p', 's', 'l', 'a4p', 'a4l'];

  /* ---------- Small helpers ---------- */
  function font(w, s, it, fam) { return (it ? 'italic ' : '') + w + ' ' + Math.round(s * 10) / 10 + 'px ' + (fam || F_SANS); }
  function setLS(c, px) { if ('letterSpacing' in c) { c.letterSpacing = px ? px + 'px' : '0px'; } }
  function trim(s) { return String(s === null || s === undefined ? '' : s).replace(/^\s+|\s+$/g, ''); }
  function shade(hex, f) {
    var n = parseInt(hex.substr(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255, t = f < 0 ? 0 : 255, p = Math.abs(f);
    return 'rgb(' + Math.round((t - r) * p + r) + ',' + Math.round((t - g) * p + g) + ',' + Math.round((t - b) * p + b) + ')';
  }
  function txt(c, s, x, y, color, f, align, mw) {
    c.font = f; c.fillStyle = color; c.textAlign = align || 'center'; c.textBaseline = 'middle';
    if (mw) { c.fillText(s, x, y, mw); } else { c.fillText(s, x, y); }
  }
  function fit(c, text, w, maxW, max, min, it) {
    var s;
    for (s = max; s >= min; s -= 2) {
      c.font = font(w, s, it);
      if (c.measureText(text).width <= maxW) { return { size: s, fits: true }; }
    }
    return { size: min, fits: false };
  }
  function wrap(c, text, maxW) {
    var words = text.replace(/\s+/g, ' ').split(' '), lines = [], line = '', i, test, prev, moved;
    for (i = 0; i < words.length; i++) {
      test = line ? line + ' ' + words[i] : words[i];
      if (line && c.measureText(test).width > maxW) { lines.push(line); line = words[i]; } else { line = test; }
    }
    if (line) { lines.push(line); }
    /* Do not leave a short word such as "PM" alone on the last line */
    if (lines.length > 1 && lines[lines.length - 1].length <= 4 && lines[lines.length - 1].indexOf(' ') < 0) {
      prev = lines[lines.length - 2].split(' ');
      if (prev.length > 2) {
        moved = prev.pop() + ' ' + lines[lines.length - 1];
        if (c.measureText(moved).width <= maxW) { lines[lines.length - 2] = prev.join(' '); lines[lines.length - 1] = moved; }
      }
    }
    return lines;
  }
  function fitLines(c, text, w, maxW, max, min, maxLines) {
    var s, lines = [], i, ok;
    for (s = max; s >= min; s -= 2) {
      c.font = font(w, s);
      lines = wrap(c, text, maxW);
      ok = lines.length <= maxLines;
      for (i = 0; ok && i < lines.length; i++) { if (c.measureText(lines[i]).width > maxW) { ok = false; } }
      if (ok) { return { size: s, lines: lines, fits: true }; }
    }
    return { size: min, lines: lines, fits: false };
  }
  function rr(c, x, y, w, h, r, fill) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
  }

  /* ---------- Contact lines for the footer ---------- */
  function fmtPhone(s) {
    var m = /^\+233\s?(\d{2})\s?(\d{3})\s?(\d{4})$/.exec(s);
    return m ? '+233 ' + m[1] + ' ' + m[2] + ' ' + m[3] : s;
  }
  function contactLines(ch) {
    var k = ch.contact || {}, a = [];
    if (trim(k.fb)) { a.push('Facebook: ' + trim(k.fb)); }
    if (trim(k.phone)) { a.push(fmtPhone(trim(k.phone))); }
    if (trim(k.email)) { a.push(trim(k.email)); }
    if (trim(k.web)) { a.push(trim(k.web)); }
    return a;
  }
  /* Join short items on one line when they fit, so the footer stays small */
  function packLines(c, items, maxW, size) {
    var lines = [], line = '', i, test;
    c.font = font(400, size);
    for (i = 0; i < items.length; i++) {
      test = line ? line + '   \u00B7   ' + items[i] : items[i];
      if (line && c.measureText(test).width > maxW) { lines.push(line); line = items[i]; } else { line = test; }
    }
    if (line) { lines.push(line); }
    return lines;
  }

  /* ---------- Parts shared by every layout ---------- */
  function background(X, g, p) {
    var c = X.c, t = X.t, cl = t.colors, lg = X.lg, gr, r, x, y, row, w, h;
    if (t.bg === 'solid') {
      c.fillStyle = cl.main;
    } else {
      gr = c.createLinearGradient(0, 0, 0, g.H);
      gr.addColorStop(0, cl.main);
      gr.addColorStop(1, cl.dark);
      c.fillStyle = gr;
    }
    c.fillRect(0, 0, g.W, g.H);
    c.save();
    c.globalAlpha = 0.1;
    c.strokeStyle = '#FFFFFF';
    c.fillStyle = '#FFFFFF';
    c.lineWidth = 4;
    if (t.bg === 'rings' || (t.bg === 'logo' && !lg.ok)) {
      for (r = 300; r <= 460; r += 80) { c.beginPath(); c.arc(p.ringX, p.ringY, r, 0, Math.PI * 2); c.stroke(); }
    } else if (t.bg === 'dots') {
      row = 0;
      for (y = 40; y < g.H; y += 60) {
        for (x = (row % 2 ? 70 : 40); x < g.W; x += 60) { c.beginPath(); c.arc(x, y, 4, 0, Math.PI * 2); c.fill(); }
        row++;
      }
    } else if (t.bg === 'logo') {
      r = Math.min(p.wm / lg.img.width, p.wm / lg.img.height);
      w = lg.img.width * r; h = lg.img.height * r;
      c.globalAlpha = 0.08;
      c.drawImage(lg.img, p.wmCx - w / 2, p.wmCy - h / 2, w, h);
    }
    c.restore();
  }

  function strips(X, g, h) {
    var c = X.c, w = g.W / 3, i;
    for (i = 0; i < 3; i++) { c.fillStyle = X.ch.bars[i]; c.fillRect(i * w, 0, w, h); }
  }

  /* The church logo (on a white circle if the church wants that) or a ring with the first letter */
  function logoMark(X, x, y, b) {
    var c = X.c, lg = X.lg, ch = X.ch, inner, r, w, h;
    if (lg.ok) {
      inner = ch.badge ? b * 0.68 : b;
      if (ch.badge) { c.beginPath(); c.arc(x, y, b / 2, 0, Math.PI * 2); c.fillStyle = '#FFFFFF'; c.fill(); }
      r = Math.min(inner / lg.img.width, inner / lg.img.height);
      w = lg.img.width * r; h = lg.img.height * r;
      c.drawImage(lg.img, x - w / 2, y - h / 2, w, h);
    } else {
      c.strokeStyle = '#FFFFFF';
      c.lineWidth = Math.max(4, b * 0.033);
      c.beginPath(); c.arc(x, y, b * 0.44, 0, Math.PI * 2); c.stroke();
      txt(c, ch.name.charAt(0).toUpperCase(), x, y + b * 0.035, '#FFFFFF', font(700, Math.round(b * 0.5)));
      if (!ch.logo) { X.res.infos.push('No logo added for this church. Add one in Churches.'); }
      else if (lg.ok === false) { X.res.infos.push('The logo could not be loaded. Add it again in Churches.'); }
    }
  }

  /* Date, time and venue in a row of three blocks */
  function infoBar(X, x, y, w, h, val) {
    var c = X.c, t = X.t, cl = t.colors, d = X.d, ch = X.ch, ws = [w * 0.3241, w * 0.2685, w * 0.4074], bx = x, i, j, b, fs, lh, lab = Math.max(16, Math.round(h * 0.18)), names = ['date', 'time', 'venue'];
    var blocks = [
      { l: d.weekday || 'Date', v: d.dateText || 'Pick a date', bg: cl.accent },
      { l: 'Time', v: d.time || ch.time, bg: cl.main },
      { l: 'Venue', v: d.venue || ch.venue, bg: cl.dark }
    ];
    for (i = 0; i < 3; i++) {
      b = blocks[i];
      c.fillStyle = t.bar === 'single' ? cl.dark : b.bg;
      c.fillRect(bx, y, ws[i], h);
      if (t.bar === 'single' && i > 0) { c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(bx, y + h * 0.15, 3, h * 0.7); }
      txt(c, b.l, bx + 28, y + h * 0.26, '#EAF0FC', font(400, lab), 'left');
      fs = fit(c, b.v, 500, ws[i] - 52, val, Math.round(val * 0.64));
      if (fs.fits) {
        txt(c, b.v, bx + 28, y + h * 0.66, '#FFFFFF', font(500, fs.size), 'left', ws[i] - 52);
      } else {
        fs = fitLines(c, b.v, 500, ws[i] - 52, Math.round(val * 0.74), Math.round(val * 0.5), 2);
        lh = fs.size * 1.15;
        for (j = 0; j < fs.lines.length; j++) {
          txt(c, fs.lines[j], bx + 28, y + h * 0.68 - (fs.lines.length - 1) * lh / 2 + j * lh, '#FFFFFF', font(500, fs.size), 'left', ws[i] - 52);
        }
        if (!fs.fits) { X.res.notes.push('The ' + names[i] + ' text is too long to fit.'); }
      }
      bx += ws[i];
    }
  }

  /* The footer band with contact lines; fh is its height */
  function footer(X, g, f, lines, footY, fh) {
    var c = X.c, w = g.W / 3, i, fs, y0, n = lines.length;
    c.fillStyle = X.t.colors.dark;
    c.fillRect(0, footY, g.W, fh);
    for (i = 0; i < 3; i++) { c.fillStyle = X.ch.bars[i]; c.fillRect(i * w, g.H - f.strip, w, f.strip); }
    if (!n) { X.res.infos.push('No contact lines added for this church.'); return; }
    y0 = footY + f.pad + f.lh / 2;
    for (i = 0; i < n; i++) {
      fs = fit(c, lines[i], 400, g.W - 80, f.size, 16);
      txt(c, lines[i], g.W / 2, y0 + i * f.lh, '#FFFFFF', font(400, fs.size), 'center', g.W - 80);
      if (!fs.fits) { X.res.notes.push('A contact line is too long to fit. Shorten it in Churches.'); }
    }
  }
  function footGeo(g, ft, lines) {
    var fh = lines.length ? ft.strip + 2 * ft.pad + lines.length * ft.lh : ft.strip + 8;
    return { fh: fh, footY: g.H - fh };
  }

  /* ================= Classic layout: curved panel, one sermon block ================= */
  var CLASSIC_P = {
    W: 1080, H: 1350, vert: false, len: 1080, edge: 540, big: 1350, k: 1, ringX: 930, ringY: 220, wmCx: 540, wmCy: 420, wm: 760,
    logoCx: 540, logoCy: 146, logoBox: 180, tx: 540, ta: 'center', nameY: 276, nameMax: 42, nameW: 960, distY: 320, distSize: 26, slogY: 362, slogSize: 28,
    pill: { x: 375, y: 388, w: 330, h: 46 }, pillY: 412,
    cx: 540, dW: 900, labelY: 576, titleCy: 712, titleMax: 68, titleMin: 40, divY: 858, spkL: 900, spkY: 944, spkMax: 52, scrL: 992, scrY: 1034, scrMax: 44,
    bar: { h: 120, val: 38 }, ft: { size: 24, lh: 32, pad: 14, strip: 12 }
  };
  var CLASSIC_S = {
    W: 1080, H: 1080, vert: false, len: 1080, edge: 410, big: 1080, k: 0.5, ringX: 900, ringY: 170, wmCx: 540, wmCy: 560, wm: 560,
    logoCx: 540, logoCy: 92, logoBox: 130, tx: 540, ta: 'center', nameY: 192, nameMax: 36, nameW: 960, distY: 232, distSize: 22, slogY: 268, slogSize: 24,
    pill: { x: 390, y: 294, w: 300, h: 40 }, pillY: 314,
    cx: 540, dW: 900, labelY: 436, titleCy: 548, titleMax: 50, titleMin: 32, divY: 650, spkL: 684, spkY: 720, spkMax: 42, scrL: 762, scrY: 798, scrMax: 36,
    bar: { h: 110, val: 34 }, ft: { size: 24, lh: 32, pad: 12, strip: 12 }
  };
  var CLASSIC_L = {
    W: 1600, H: 900, vert: true, len: 710, edge: 720, big: 1600, k: 1.667, ringX: 260, ringY: 650, wmCx: 330, wmCy: 400, wm: 640,
    logoCx: 145, logoCy: 139, logoBox: 150, tx: 70, ta: 'left', nameY: 270, nameMax: 38, nameW: 500, distY: 312, distSize: 24, slogY: 352, slogSize: 26,
    pill: { x: 70, y: 392, w: 300, h: 44 }, pillY: 414,
    cx: 1160, dW: 780, labelY: 90, titleCy: 250, titleMax: 60, titleMin: 34, divY: 414, spkL: 456, spkY: 498, spkMax: 44, scrL: 550, scrY: 590, scrMax: 38,
    bar: { h: 120, val: 36 }, ft: { size: 24, lh: 32, pad: 12, strip: 10 }
  };
  /* A4 is taller than the other shapes, so spread the vertical spacing and grow the type a little */
  function scaleGeo(g, fy, fs, H, vert) {
    var o = {}, k, i;
    var ys = ['logoCy', 'nameY', 'distY', 'slogY', 'pillY', 'labelY', 'titleCy', 'divY', 'spkL', 'spkY', 'scrL', 'scrY', 'ringY', 'wmCy'];
    var sz = ['logoBox', 'nameMax', 'distSize', 'slogSize', 'titleMax', 'titleMin', 'spkMax', 'scrMax'];
    for (k in g) { if (g.hasOwnProperty(k)) { o[k] = g[k]; } }
    for (i = 0; i < ys.length; i++) { o[ys[i]] = g[ys[i]] * fy; }
    for (i = 0; i < sz.length; i++) { o[sz[i]] = g[sz[i]] * fs; }
    o.H = H;
    o.pill = { x: g.pill.x, y: g.pill.y * fy, w: g.pill.w * fs, h: g.pill.h * fs };
    if (!vert) { o.edge = g.edge * fy; o.big = H; o.pill.x = (g.W - o.pill.w) / 2; }
    o.bar = { h: g.bar.h * fs, val: g.bar.val * fs };
    o.ft = { size: g.ft.size * fs, lh: g.ft.lh * fs, pad: g.ft.pad * fs, strip: g.ft.strip * fs };
    return o;
  }
  var CLASSIC = { p: CLASSIC_P, s: CLASSIC_S, l: CLASSIC_L };
  CLASSIC.a4p = scaleGeo(CLASSIC_P, 1527.6 / 1350, 1.06, 1527.6, false);
  CLASSIC.a4l = scaleGeo(CLASSIC_L, 1131.1 / 900, 1.1, 1131.1, true);

  /* The edge of the white panel: u runs along the edge, v is across it */
  function curvePath(c, t, g, off) {
    var r = t.curve.depth * g.k, s = t.curve.shape, v0 = g.edge + off, len = g.len, a, e, p, q;
    function m(u, v) { return g.vert ? [v, u] : [u, v]; }
    a = m(0, s === 'slant' ? v0 + r * 0.6 : v0);
    e = m(len, s === 'slant' ? v0 - r * 0.6 : v0);
    c.moveTo(a[0], a[1]);
    if (s === 'wave') {
      p = m(len * 0.3, v0 - 2 * r); q = m(len * 0.7, v0 + 2 * r);
      c.bezierCurveTo(p[0], p[1], q[0], q[1], e[0], e[1]);
    } else if (s === 'arc') {
      p = m(len / 2, v0 - 2 * r);
      c.quadraticCurveTo(p[0], p[1], e[0], e[1]);
    } else {
      c.lineTo(e[0], e[1]);
    }
  }

  function fitTitle(c, text, maxW, maxLines, max, min) {
    var s, lines = [], i, ok;
    for (s = max; s >= min; s -= 2) {
      c.font = font(700, s);
      lines = wrap(c, text, maxW);
      ok = lines.length <= maxLines;
      for (i = 0; ok && i < lines.length; i++) { if (c.measureText(lines[i]).width > maxW) { ok = false; } }
      if (ok) { return { size: s, lines: lines, fits: true }; }
    }
    return { size: min, lines: lines, fits: false };
  }

  function classic(X) {
    var c = X.c, t = X.t, d = X.d, ch = X.ch, cl = t.colors, g0 = X.geo, g = {}, k, lines, fg, i, f, two, nm, l2, sy, lh, j, sh = 0, ft, fs, sm, y0, e, notes = X.res.notes;
    for (k in g0) { if (g0.hasOwnProperty(k)) { g[k] = g0[k]; } }
    lines = packLines(c, contactLines(ch), g.W - 80, g.ft.size);
    fg = footGeo(g, g.ft, lines);
    g.barY = fg.footY - g.bar.h;
    if (g.vert) { g.len = g.barY; }

    background(X, g, g);
    strips(X, g, 20);

    /* header */
    logoMark(X, g.logoCx, g.logoCy, g.logoBox);
    nm = ch.name.toUpperCase();
    f = fit(c, nm, 700, g.nameW, g.nameMax, 28);
    if (f.fits) {
      txt(c, nm, g.tx, g.nameY, '#FFFFFF', font(700, f.size), g.ta, g.nameW);
    } else if (g.vert) {
      two = fitLines(c, nm, 700, g.nameW, 34, 22, 2);
      lh = two.size * 1.15;
      for (j = 0; j < two.lines.length && j < 2; j++) { txt(c, two.lines[j], g.tx, g.nameY + j * lh, '#FFFFFF', font(700, two.size), g.ta, g.nameW); }
      sh = (Math.min(two.lines.length, 2) - 1) * lh;
      if (!two.fits) { notes.push('The church name is too long to fit. Shorten it in Churches.'); }
    } else {
      f = fit(c, nm, 700, g.nameW, g.nameMax, 20);
      txt(c, nm, g.tx, g.nameY, '#FFFFFF', font(700, f.size), g.ta, g.nameW);
      if (!f.fits) { notes.push('The church name is too long to fit. Shorten it in Churches.'); }
    }
    if (ch.line2) {
      l2 = ch.line2.toUpperCase();
      f = fit(c, l2, 500, g.nameW, g.distSize, 16);
      txt(c, l2, g.tx, g.distY + sh, PALE, font(500, f.size), g.ta, g.nameW);
      if (!f.fits) { notes.push('The district or assembly line is too long to fit. Shorten it in Churches.'); }
    }
    if (ch.slogan) {
      sy = (ch.line2 ? g.slogY : g.distY) + sh;
      f = fit(c, ch.slogan, 400, g.nameW, g.slogSize, 16, true);
      txt(c, ch.slogan, g.tx, sy, '#FFFFFF', font(400, f.size, true), g.ta, g.nameW);
      if (!f.fits) { notes.push('The slogan is too long to fit. Shorten it in Churches.'); }
    }
    rr(c, g.pill.x, g.pill.y + sh, g.pill.w, g.pill.h, g.pill.h / 2, cl.accent);
    txt(c, X.type.pill || 'SUNDAY SERVICE', g.pill.x + g.pill.w / 2, g.pillY + sh, '#FFFFFF', font(500, g.pill.h > 42 ? 24 : 22));

    /* white panel */
    c.beginPath();
    curvePath(c, t, g, -14);
    c.strokeStyle = cl.accent;
    c.lineWidth = 12;
    c.stroke();
    c.beginPath();
    curvePath(c, t, g, 0);
    e = g.vert ? [g.big, g.len] : [g.len, g.big];
    c.lineTo(e[0], e[1]);
    e = g.vert ? [g.big, 0] : [0, g.big];
    c.lineTo(e[0], e[1]);
    c.closePath();
    c.fillStyle = '#FFFFFF';
    c.fill();

    /* details */
    sm = g.W < 1100 && g.H < 1200 ? 22 : 24;
    txt(c, 'This Sunday\u2019s message', g.cx, g.labelY, cl.accent, font(500, 28));
    if (d.title) {
      ft = fitTitle(c, d.title, g.dW, 3, g.titleMax, g.titleMin);
      lh = ft.size * 1.2;
      y0 = g.titleCy - (ft.lines.length - 1) * lh / 2;
      for (i = 0; i < ft.lines.length; i++) { txt(c, ft.lines[i], g.cx, y0 + i * lh, cl.main, font(700, ft.size), 'center', g.dW); }
      if (!ft.fits) { notes.push('The sermon title is too long to fit. Please shorten it.'); }
    } else {
      txt(c, 'Sermon title', g.cx, g.titleCy, HINT, font(700, 56));
      notes.push('Add the sermon title.');
    }
    rr(c, g.cx - 45, g.divY, 90, 6, 3, cl.accent);
    txt(c, 'Speaker', g.cx, g.spkL, MUTE, font(400, sm));
    if (d.speaker) {
      fs = fit(c, d.speaker, 500, g.dW, g.spkMax, 28);
      txt(c, d.speaker, g.cx, g.spkY, INK, font(500, fs.size), 'center', g.dW);
      if (!fs.fits) { notes.push('The speaker name is too long to fit. Please shorten it.'); }
    } else {
      txt(c, 'Speaker name', g.cx, g.spkY, HINT, font(500, g.spkMax));
      notes.push('Add the speaker.');
    }
    txt(c, 'Scripture', g.cx, g.scrL, MUTE, font(400, sm));
    if (d.scripture) {
      fs = fit(c, d.scripture, 500, g.dW, g.scrMax, 26);
      txt(c, d.scripture, g.cx, g.scrY, cl.main, font(500, fs.size), 'center', g.dW);
      if (!fs.fits) { notes.push('The scripture is too long to fit. Please shorten it.'); }
    } else {
      txt(c, 'Book 1:1', g.cx, g.scrY, HINT, font(500, g.scrMax));
      notes.push('Add the scripture.');
    }

    infoBar(X, 0, g.barY, g.W, g.bar.h, g.bar.val);
    footer(X, g, g.ft, lines, fg.footY, fg.fh);
  }

  /* ================= Bold layout: a flow of blocks that adapts to every shape ================= */

  /* Every block has gap (space above it at normal size), measure(f, w) and draw(x, y, w, f, align).
     f is a size factor the flow adjusts so everything fits. */
  function textBlock(X, o) {
    var b = { gap: o.gap || 0, floor: o.floor || 0 };
    function prep(f, w) {
      var c = X.c, s = o.size * f, tx = o.caps ? o.text.toUpperCase() : o.text;
      c.font = font(o.weight || 400, s, o.it, o.fam);
      setLS(c, (o.ls || 0) * f);
      return { s: s, lines: wrap(c, tx, w) };
    }
    b.measure = function (f, w) { var p = prep(f, w); setLS(X.c, 0); return p.lines.length * p.s * (o.lh || 1.2); };
    b.draw = function (x, y, w, f, al) {
      var c = X.c, p = prep(f, w), lh = p.s * (o.lh || 1.2), i, tx = al === 'left' ? x : x + w / 2;
      c.textBaseline = 'middle'; c.textAlign = al === 'left' ? 'left' : 'center';
      for (i = 0; i < p.lines.length; i++) {
        if (o.shadow) { c.fillStyle = o.shadow; c.fillText(p.lines[i], tx + p.s * 0.05, y + lh * (i + 0.5) + p.s * 0.05, w); }
        c.fillStyle = o.color;
        c.fillText(p.lines[i], tx, y + lh * (i + 0.5), w);
      }
      setLS(c, 0);
    };
    return b;
  }

  /* Big heavy title. Picks the largest size that fits in at most 3 lines.
     stack: true puts two or more words on two balanced lines when that still gives a big size. */
  function stackSplit(c, words) {
    var best = null, bw = 1e9, k, a, b, m;
    for (k = 1; k < words.length; k++) {
      a = words.slice(0, k).join(' '); b = words.slice(k).join(' ');
      m = Math.max(c.measureText(a).width, c.measureText(b).width);
      if (m < bw) { bw = m; best = [a, b]; }
    }
    return best;
  }
  function titleBlock(X, o) {
    var b = { gap: o.gap || 0 };
    function prep(f, w) {
      var c = X.c, tx = o.text.toUpperCase(), top = o.base * f, s = top, min = Math.min(top * 0.4, o.base * 0.16), padX = o.patch ? o.base * 0.14 * f : 0, aw = w - 2 * padX, lines = [], i, ok = false, mx, words = tx.replace(/\s+/g, ' ').split(' ');
      if (o.stack && words.length > 1) {
        for (s = top; s >= top * 0.55; s -= top * 0.03) {
          c.font = font(400, s, false, F_TITLE);
          lines = stackSplit(c, words);
          ok = true;
          for (i = 0; i < lines.length; i++) { if (c.measureText(lines[i]).width > aw) { ok = false; } }
          if (ok) { break; }
        }
      }
      if (!ok) {
        for (s = top; s >= min; s -= top * 0.03) {
          c.font = font(400, s, false, F_TITLE);
          lines = wrap(c, tx, aw);
          ok = lines.length <= (o.maxLines || 3);
          for (i = 0; ok && i < lines.length; i++) { if (c.measureText(lines[i]).width > aw) { ok = false; } }
          if (ok) { break; }
        }
      }
      mx = 0;
      for (i = 0; i < lines.length; i++) { mx = Math.max(mx, Math.min(aw, c.measureText(lines[i]).width)); }
      return { s: s, lines: lines, padX: padX, padY: o.patch ? s * 0.2 : 0, lh: s * 1.1, aw: aw, mx: mx, fits: ok };
    }
    b.measure = function (f, w) { var p = prep(f, w); return p.lines.length * p.lh + 2 * p.padY; };
    b.draw = function (x, y, w, f, al) {
      var c = X.c, p = prep(f, w), i, hh = p.lines.length * p.lh + 2 * p.padY, pw = Math.min(w, p.mx + 2 * p.padX), px = al === 'left' ? x : x + (w - pw) / 2, tx = al === 'left' ? px + p.padX : px + pw / 2, ty, last = p.lines.length - 1, inset;
      if (!p.fits) { X.res.notes.push('The title is too long to fit. Please shorten it.'); }
      if (o.patch) {
        c.save();
        c.shadowColor = 'rgba(0,0,0,0.35)'; c.shadowBlur = p.s * 0.18; c.shadowOffsetY = p.s * 0.06;
        rr(c, px, y, pw, hh, p.s * 0.18, shade(o.accent, -0.4));
        c.restore();
        rr(c, px, y, pw, hh, p.s * 0.18, null);
        c.lineWidth = Math.max(2, p.s * 0.02); c.strokeStyle = 'rgba(255,225,170,0.85)';
        inset = p.s * 0.1;
        c.setLineDash([p.s * 0.09, p.s * 0.06]);
        rr(c, px + inset, y + inset, pw - 2 * inset, hh - 2 * inset, p.s * 0.12, null);
        c.stroke();
        c.setLineDash([]);
      }
      c.font = font(400, p.s, false, F_TITLE);
      c.textBaseline = 'middle'; c.textAlign = al === 'left' ? 'left' : 'center';
      for (i = 0; i < p.lines.length; i++) {
        ty = y + p.padY + p.lh * (i + 0.5);
        if (o.shadow) { c.fillStyle = o.shadow; c.fillText(p.lines[i], tx + p.s * 0.035, ty + p.s * 0.035, p.aw); }
        c.fillStyle = (o.lastAccent && last > 0 && i === last) ? o.accent : '#FFFFFF';
        c.fillText(p.lines[i], tx, ty, p.aw);
      }
    };
    return b;
  }

  /* A coloured pill or bar with text. paper: true makes a torn paper strip. */
  function barBlock(X, o) {
    var b = { gap: o.gap || 0, floor: o.floor || 0 };
    function prep(f, w) {
      var c = X.c, s = o.size * f, padX = o.padX * f, padY = o.padY * f, tx = o.caps ? o.text.toUpperCase() : o.text, lines, i, mx = 0, lh = s * 1.2;
      c.font = font(o.weight || 600, s, false, o.fam);
      setLS(c, (o.ls || 0) * f);
      lines = wrap(c, tx, w - 2 * padX);
      for (i = 0; i < lines.length; i++) { mx = Math.max(mx, c.measureText(lines[i]).width); }
      setLS(c, 0);
      return { s: s, lines: lines, lh: lh, bw: o.full ? w : Math.min(w, mx + 2 * padX), bh: lines.length * lh + 2 * padY, padY: padY };
    }
    b.measure = function (f, w) { var p = prep(f, w); return p.bh + (o.paper ? 12 * f : 0); };
    b.draw = function (x, y, w, f, al) {
      var c = X.c, p = prep(f, w), bx = al === 'left' ? x : x + (w - p.bw) / 2, i, n, jx, ang = o.paper ? -0.018 : 0, oy = o.paper ? 6 * f : 0;
      c.save();
      if (o.paper) { c.translate(bx + p.bw / 2, y + oy + p.bh / 2); c.rotate(ang); c.translate(-(bx + p.bw / 2), -(y + oy + p.bh / 2)); }
      if (o.paper) {
        c.shadowColor = 'rgba(0,0,0,0.35)'; c.shadowBlur = 10 * f; c.shadowOffsetY = 4 * f;
        c.fillStyle = '#F6F1E4';
        c.beginPath();
        n = Math.max(8, Math.round(p.bw / (16 * f)));
        c.moveTo(bx, y + oy + 3 * f);
        for (i = 1; i <= n; i++) { jx = Math.sin(i * 12.9898) * 3 * f; c.lineTo(bx + p.bw * i / n, y + oy + (i % 2 ? 0 : 5 * f) + jx * 0.3); }
        for (i = n; i >= 0; i--) { jx = Math.sin(i * 78.233) * 3 * f; c.lineTo(bx + p.bw * i / n, y + oy + p.bh - (i % 2 ? 0 : 5 * f) + jx * 0.3); }
        c.closePath();
        c.fill();
        c.shadowColor = 'transparent';
      } else {
        rr(c, bx, y, p.bw, p.bh, o.radius === undefined ? p.bh / 2 : o.radius * f, o.fill);
      }
      c.fillStyle = o.color;
      c.font = font(o.weight || 600, p.s, false, o.fam);
      setLS(c, (o.ls || 0) * f);
      c.textBaseline = 'middle'; c.textAlign = 'center';
      for (i = 0; i < p.lines.length; i++) { c.fillText(p.lines[i], bx + p.bw / 2, y + oy + p.padY + p.lh * (i + 0.5), p.bw - 2 * o.padX * f); }
      setLS(c, 0);
      c.restore();
    };
    return b;
  }

  /* A white card with a small label and lines of text. rows: {chip}, or {text, size, weight, fam, color, it, gap} */
  function cardBlock(X, o) {
    var b = { gap: o.gap || 0, floor: o.floor || 0 }, cl = X.t.colors;
    function prep(f, w) {
      var c = X.c, pad = 30 * f, iw = w - 2 * pad, rows = [], i, r, h = pad, lines, s, cs, cw;
      for (i = 0; i < o.rows.length; i++) {
        r = o.rows[i];
        if (r.chip) {
          cs = 22 * f; c.font = font(700, cs); setLS(c, 3 * f); cw = c.measureText(r.chip).width + 40 * f; setLS(c, 0);
          rows.push({ chip: r.chip, h: cs * 1.2 + 16 * f, cw: cw, cs: cs, gap: i ? 14 * f : 0 });
        } else {
          s = r.size * f; c.font = font(r.weight || 400, s, r.it, r.fam); lines = wrap(c, r.text, iw);
          rows.push({ text: r, lines: lines, s: s, h: lines.length * s * 1.22, gap: i ? (r.gap || 8) * f : 0 });
        }
      }
      for (i = 0; i < rows.length; i++) { h += rows[i].gap + rows[i].h; }
      return { pad: pad, rows: rows, h: h + pad, iw: iw };
    }
    b.measure = function (f, w) { return prep(f, w).h; };
    b.draw = function (x, y, w, f) {
      var c = X.c, p = prep(f, w), yy = y + p.pad, i, j, r, cx = x + w / 2;
      if (o.glass) {
        rr(c, x, y, w, p.h, 24 * f, 'rgba(255,255,255,0.12)');
        c.lineWidth = 2 * f; c.strokeStyle = 'rgba(255,255,255,0.3)';
        rr(c, x, y, w, p.h, 24 * f, null);
        c.stroke();
      } else {
        c.save();
        c.shadowColor = 'rgba(0,0,0,0.3)'; c.shadowBlur = 16 * f; c.shadowOffsetY = 6 * f;
        rr(c, x, y, w, p.h, 24 * f, '#FFFFFF');
        c.restore();
      }
      for (i = 0; i < p.rows.length; i++) {
        r = p.rows[i]; yy += r.gap;
        if (r.chip) {
          rr(c, cx - r.cw / 2, yy, r.cw, r.h, r.h / 2, cl.accent);
          c.font = font(700, r.cs); setLS(c, 3 * f); c.fillStyle = '#FFFFFF'; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillText(r.chip, cx, yy + r.h / 2 + r.cs * 0.04); setLS(c, 0);
        } else {
          c.font = font(r.text.weight || 400, r.s, r.text.it, r.text.fam); c.fillStyle = r.text.color || INK; c.textAlign = 'center'; c.textBaseline = 'middle';
          for (j = 0; j < r.lines.length; j++) { c.fillText(r.lines[j], cx, yy + r.s * 1.22 * (j + 0.5), p.iw); }
        }
        yy += r.h;
      }
    };
    return b;
  }

  function dividerBlock(X, gap) {
    return {
      gap: gap || 0,
      measure: function (f) { return 6 * f; },
      draw: function (x, y, w, f, al) { var ww = 90 * f; rr(X.c, al === 'left' ? x : x + (w - ww) / 2, y, ww, 6 * f, 3 * f, X.t.colors.accent); }
    };
  }

  /* The logo, church name and district at the top. It does not resize with the flow. */
  function headerBlock(X, o) {
    var b = {};
    function prep(w) {
      var c = X.c, nm = X.ch.name.toUpperCase(), s, lines = [], i, ok, l2 = X.ch.line2 ? X.ch.line2.toUpperCase() : '', l2s = 0;
      for (s = o.nameSize; s >= o.nameSize * 0.55; s -= 2) {
        c.font = font(700, s);
        lines = wrap(c, nm, w);
        ok = lines.length <= 2;
        for (i = 0; ok && i < lines.length; i++) { if (c.measureText(lines[i]).width > w) { ok = false; } }
        if (ok) { break; }
      }
      if (!ok) { X.res.notes.push('The church name is too long to fit. Shorten it in Churches.'); }
      if (l2) { l2s = o.lineSize; while (l2s > o.lineSize * 0.7) { c.font = font(500, l2s); if (c.measureText(l2).width <= w) { break; } l2s -= 2; } }
      return { s: s, lines: lines, l2: l2, l2s: l2s };
    }
    b.measure = function (w) { var p = prep(w); return o.logoD + 16 + p.lines.length * p.s * 1.18 + (p.l2 ? 8 + p.l2s * 1.3 : 0); };
    b.draw = function (x, y, w, al) {
      var c = X.c, p = prep(w), i, cx = al === 'left' ? x + o.logoD / 2 : x + w / 2, tx = al === 'left' ? x : x + w / 2, yy;
      logoMark(X, cx, y + o.logoD / 2, o.logoD);
      yy = y + o.logoD + 16;
      for (i = 0; i < p.lines.length; i++) { txt(c, p.lines[i], tx, yy + p.s * 1.18 * (i + 0.5), '#FFFFFF', font(700, p.s), al === 'left' ? 'left' : 'center', w); }
      yy += p.lines.length * p.s * 1.18;
      if (p.l2) { txt(c, p.l2, tx, yy + 8 + p.l2s * 0.65, PALE, font(500, p.l2s), al === 'left' ? 'left' : 'center', w); }
    };
    return b;
  }

  /* Lay blocks out top to bottom inside a box. Grows the type when there is room, shrinks it when there is not.
     A block with a floor (for example the bank details) shrinks less than the rest, so the key facts stay readable.
     When even that is not enough, soft blocks (photos) give way first, then the floors ease off one step at a time. */
  function flow(X, blocks, box, al) {
    var i, f = 1, tot, sumG, free, gm = 1, used, y, cand = [1.25, 1.15, 1.07], found = false, level = 0, hasFloor = false;
    for (i = 0; i < blocks.length; i++) { if (blocks[i].floor) { hasFloor = true; } }
    function floorOf(b) {
      if (!b.floor) { return 0; }
      if (level === 0) { return b.floor; }
      if (level === 1) { return b.soft ? b.floor * 0.6 : b.floor; }
      if (level === 2) { return b.soft ? b.floor * 0.4 : b.floor * 0.85; }
      return b.soft ? b.floor * 0.3 : b.floor * 0.85;      /* last step: key facts never go below about 20px */
    }
    function total(ff) {
      var h = 0, g = 0, k, fk;
      for (k = 0; k < blocks.length; k++) {
        fk = Math.max(ff, floorOf(blocks[k]));
        blocks[k].F = fk;
        blocks[k].H = blocks[k].measure(fk, box.w);
        h += blocks[k].H;
        if (k) { g += blocks[k].gap * ff; }
      }
      return h + g;
    }
    function solve(lo) {
      var hi = 1, m, j, goal = box.h * 0.985;
      if (total(1) <= box.h) { return 1; }
      if (total(lo) > goal) { return lo; }
      for (j = 0; j < 18; j++) { m = (lo + hi) / 2; if (total(m) <= goal) { lo = m; } else { hi = m; } }
      return lo;
    }
    if (!blocks.length) { return; }
    for (i = 0; i < cand.length; i++) { if (total(cand[i]) <= box.h * 0.94) { f = cand[i]; found = true; break; } }
    if (!found) {
      /* 0.4 is the smallest text we call readable. Ease the protected blocks first rather than shrink the rest below it. */
      f = solve(0.4);
      while (hasFloor && level < 3 && total(f) > box.h + 1) { level++; f = solve(0.4); }
      if (total(f) > box.h + 1) { f = solve(0.28); }
    }
    tot = total(f);
    if (tot > box.h + 1) { X.res.notes.push('There is too much text for this shape. Shorten some lines.'); }
    else if (f < 0.4) { X.res.notes.push('There is a lot of text for this shape, so it is small. Try a taller shape or shorten some lines.'); }
    sumG = 0;
    for (i = 1; i < blocks.length; i++) { sumG += blocks[i].gap * f; }
    free = box.h - tot;
    if (free > 0 && sumG > 0) { gm = Math.min(1.8, 1 + free / sumG); }
    used = (tot - sumG) + sumG * gm;
    y = box.y + Math.max(0, (box.h - used) / 2);
    for (i = 0; i < blocks.length; i++) {
      if (i) { y += blocks[i].gap * f * gm; }
      blocks[i].draw(box.x, y, box.w, blocks[i].F, al);
      y += blocks[i].H;
    }
  }

  /* ---------- Decorations behind the blocks ---------- */
  function motifPanel(X, box, u) {
    var c = X.c;
    rr(c, box.x - 26 * u, box.y - 18 * u, box.w + 52 * u, box.h + 36 * u, 44 * u, 'rgba(255,255,255,0.07)');
    c.lineWidth = 3 * u; c.strokeStyle = 'rgba(255,255,255,0.28)';
    rr(c, box.x - 26 * u, box.y - 18 * u, box.w + 52 * u, box.h + 36 * u, 44 * u, null);
    c.stroke();
  }

  function motifDenim(X, W, H, u, top, bottom) {
    var c = X.c, i, gr;
    c.save();
    c.lineWidth = 1.2 * u;
    c.strokeStyle = 'rgba(255,255,255,0.05)';
    c.beginPath();
    for (i = -H; i < W; i += 7 * u) { c.moveTo(i, 0); c.lineTo(i + H, H); }
    c.stroke();
    c.strokeStyle = 'rgba(0,0,0,0.07)';
    c.beginPath();
    for (i = 0; i < W + H; i += 7 * u) { c.moveTo(i, 0); c.lineTo(i - H, H); }
    c.stroke();
    gr = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75);
    gr.addColorStop(0, 'rgba(0,0,0,0)');
    gr.addColorStop(1, 'rgba(0,0,0,0.4)');
    c.fillStyle = gr;
    c.fillRect(0, 0, W, H);
    c.setLineDash([12 * u, 9 * u]);
    c.lineWidth = 3 * u;
    c.strokeStyle = 'rgba(255,214,150,0.5)';
    rr(c, 24 * u, top, W - 48 * u, bottom - top, 30 * u, null);
    c.stroke();
    c.restore();
  }

  function motifBuild(X, g, u, bottom) {
    var c = X.c, W = g.W, H = g.H, i, x, y, w, h, mx, top, wide = g.kind === 'wide';
    c.save();
    c.strokeStyle = 'rgba(255,255,255,0.06)'; c.lineWidth = 1.5 * u;
    c.beginPath();
    for (x = 0; x < W; x += 60 * u) { c.moveTo(x, 0); c.lineTo(x, H); }
    for (y = 0; y < H; y += 60 * u) { c.moveTo(0, y); c.lineTo(W, y); }
    c.stroke();
    /* roof frame */
    w = wide ? W * 0.5 : W * 0.86; h = wide ? H * 0.34 : H * 0.24;
    x = wide ? W * 0.47 : (W - w) / 2; y = bottom - h - 8 * u;
    c.strokeStyle = 'rgba(255,255,255,0.2)'; c.lineWidth = Math.max(3, 6 * u); c.lineJoin = 'round'; c.lineCap = 'round';
    c.beginPath();
    c.moveTo(x, y + h * 0.48); c.lineTo(x + w / 2, y); c.lineTo(x + w, y + h * 0.48);
    c.moveTo(x, y + h * 0.48); c.lineTo(x + w, y + h * 0.48);
    c.moveTo(x + w / 2, y); c.lineTo(x + w / 2, y + h * 0.48);
    c.moveTo(x + w * 0.25, y + h * 0.24); c.lineTo(x + w / 2, y + h * 0.48);
    c.moveTo(x + w * 0.75, y + h * 0.24); c.lineTo(x + w / 2, y + h * 0.48);
    for (i = 0; i <= 8; i++) { mx = x + w * i / 8; c.moveTo(mx, y + h * 0.48); c.lineTo(mx, y + h); }
    c.moveTo(x, y + h); c.lineTo(x + w, y + h);
    c.stroke();
    /* crane */
    top = y - h * 0.55;
    mx = x + w * 0.93;
    c.lineWidth = Math.max(2, 3.5 * u);
    c.beginPath();
    c.moveTo(mx - 9 * u, y + h); c.lineTo(mx - 9 * u, top); c.moveTo(mx + 9 * u, y + h); c.lineTo(mx + 9 * u, top);
    for (i = 0; i < 12; i++) { c.moveTo(mx - 9 * u, top + (y + h - top) * i / 12); c.lineTo(mx + 9 * u, top + (y + h - top) * (i + 1) / 12); }
    c.moveTo(mx - w * 0.5, top); c.lineTo(mx + w * 0.08, top);
    c.moveTo(mx - 9 * u, top - 22 * u); c.lineTo(mx - w * 0.5, top); c.moveTo(mx - 9 * u, top - 22 * u); c.lineTo(mx + w * 0.08, top);
    c.moveTo(mx - w * 0.42, top); c.lineTo(mx - w * 0.42, top + (y - top) * 0.7);
    c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.2)';
    c.fillRect(mx - w * 0.42 - 7 * u, top + (y - top) * 0.7, 14 * u, 16 * u);
    c.fillRect(mx + w * 0.02, top, w * 0.06, 20 * u);
    c.restore();
  }

  function rnd(i) { var x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); }
  function star(c, x, y, r, fill) {
    var i, a, rr2;
    c.beginPath();
    for (i = 0; i < 10; i++) { a = -Math.PI / 2 + i * Math.PI / 5; rr2 = i % 2 ? r * 0.42 : r; c.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); }
    c.closePath(); c.fillStyle = fill; c.fill();
  }
  function bauble(c, x, y, r, hex, top) {
    var gr;
    c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = Math.max(1.5, r * 0.05);
    c.beginPath(); c.moveTo(x, top); c.lineTo(x, y - r); c.stroke();
    c.fillStyle = '#E8C766'; c.fillRect(x - r * 0.24, y - r - r * 0.2, r * 0.48, r * 0.24);
    gr = c.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
    gr.addColorStop(0, shade(hex, 0.55)); gr.addColorStop(0.5, hex); gr.addColorStop(1, shade(hex, -0.5));
    c.fillStyle = gr; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.5)'; c.beginPath(); c.ellipse(x - r * 0.38, y - r * 0.42, r * 0.22, r * 0.12, -0.6, 0, Math.PI * 2); c.fill();
  }
  function bough(c, x0, y0, len, ang, u) {
    var n = 16, i, t, x, nl;
    c.save(); c.translate(x0, y0); c.rotate(ang);
    c.lineCap = 'round';
    c.strokeStyle = '#17482F'; c.lineWidth = 6 * u;
    c.beginPath(); c.moveTo(0, 0); c.lineTo(len, 0); c.stroke();
    for (i = 1; i <= n; i++) {
      t = i / n; x = len * t; nl = (1 - t * 0.55) * 64 * u;
      c.strokeStyle = (i % 2) ? '#2E8B57' : '#1F6F43'; c.lineWidth = 4.5 * u;
      c.beginPath(); c.moveTo(x, 0); c.lineTo(x + nl * 0.35, -nl); c.moveTo(x, 0); c.lineTo(x + nl * 0.35, nl); c.stroke();
      if (i % 5 === 0) { c.fillStyle = '#D62828'; c.beginPath(); c.arc(x + 6 * u, 0, 6 * u, 0, Math.PI * 2); c.fill(); }
    }
    c.restore();
  }
  function lightString(c, W, y, sag, u) {
    var n = 11, i, t, x, yy, cols = ['#FF5A5F', '#FFC23D', '#4ADE80', '#60A5FA'], gr;
    c.strokeStyle = 'rgba(20,40,30,0.8)'; c.lineWidth = 2.5 * u;
    c.beginPath(); c.moveTo(0, y); c.quadraticCurveTo(W / 2, y + 2 * sag, W, y); c.stroke();
    for (i = 0; i < n; i++) {
      t = (i + 0.5) / n; x = W * t; yy = (1 - t) * (1 - t) * y + 2 * t * (1 - t) * (y + 2 * sag) + t * t * y;
      gr = c.createRadialGradient(x, yy + 10 * u, 0, x, yy + 10 * u, 22 * u);
      gr.addColorStop(0, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = gr; c.beginPath(); c.arc(x, yy + 10 * u, 22 * u, 0, Math.PI * 2); c.fill();
      c.fillStyle = cols[i % 4]; c.beginPath(); c.ellipse(x, yy + 11 * u, 6 * u, 10 * u, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#3B3B3B'; c.fillRect(x - 3 * u, yy - 1 * u, 6 * u, 5 * u);
    }
  }
  function motifXmas(X, g, u, stripH) {
    var c = X.c, W = g.W, H = g.H, base = Math.min(W, H), wide = g.kind === 'wide', i, x, y, r, gr, flip;
    c.save();
    gr = c.createRadialGradient(W / 2, H * 0.42, 0, W / 2, H * 0.42, base * 0.6);
    gr.addColorStop(0, 'rgba(255,214,120,0.2)'); gr.addColorStop(1, 'rgba(255,214,120,0)');
    c.fillStyle = gr; c.fillRect(0, 0, W, H);
    for (i = 0; i < 70; i++) {
      x = rnd(i + 1) * W; y = rnd(i + 101) * H; r = (1.2 + rnd(i + 201) * 3.2) * u;
      c.globalAlpha = 0.2 + rnd(i + 301) * 0.4; c.fillStyle = '#FFFFFF';
      c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
    }
    c.globalAlpha = 1;
    star(c, W * 0.5, H * 0.43, base * 0.3, 'rgba(255,214,120,0.07)');
    for (i = 0; i < 5; i++) { star(c, rnd(i + 11) * W, H * (0.3 + rnd(i + 21) * 0.4), (8 + rnd(i + 31) * 9) * u, 'rgba(255,225,150,0.65)'); }
    lightString(c, W, stripH + 10 * u, 16 * u, u);
    for (flip = wide ? 1 : 0; flip < 2; flip++) {
      c.save();
      if (flip) { c.translate(W, 0); c.scale(-1, 1); }
      bough(c, -10 * u, stripH + 6 * u, base * 0.24, 0.7, u);
      bough(c, -10 * u, stripH + 6 * u, base * 0.17, 0.3, u);
      bauble(c, W * 0.062, stripH + base * 0.17, base * 0.042, '#D62828', stripH + 4 * u);
      bauble(c, W * 0.135, stripH + base * 0.105, base * 0.03, '#E9B949', stripH + 4 * u);
      c.restore();
    }
    c.restore();
  }
  function note(c, x, y, s) {
    c.beginPath(); c.ellipse(x, y, s * 0.34, s * 0.24, -0.4, 0, Math.PI * 2); c.fill();
    c.fillRect(x + s * 0.27, y - s * 1.1, s * 0.07, s * 1.1);
    c.beginPath(); c.moveTo(x + s * 0.34, y - s * 1.1); c.quadraticCurveTo(x + s * 0.75, y - s * 0.9, x + s * 0.6, y - s * 0.5);
    c.quadraticCurveTo(x + s * 0.58, y - s * 0.78, x + s * 0.34, y - s * 0.82); c.fill();
  }
  function motifStage(X, g, u) {
    var c = X.c, W = g.W, H = g.H, i, x, y, r, gr, xs = [0.1, 0.36, 0.64, 0.9], lean = [-0.12, -0.04, 0.04, 0.12], cols = ['#FFFFFF', X.t.colors.accent, '#BFD3F5'];
    c.save();
    for (i = 0; i < 4; i++) {
      gr = c.createLinearGradient(0, 0, 0, H * 0.85);
      gr.addColorStop(0, 'rgba(255,255,255,0.2)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = gr;
      c.beginPath(); c.moveTo(W * xs[i], 0); c.lineTo(W * (xs[i] + lean[i] - 0.17), H * 0.85); c.lineTo(W * (xs[i] + lean[i] + 0.17), H * 0.85); c.closePath(); c.fill();
    }
    for (i = 0; i < 26; i++) {
      x = rnd(i + 3) * W; y = rnd(i + 53) * H; r = (14 + rnd(i + 93) * 46) * u;
      c.globalAlpha = 0.05 + rnd(i + 133) * 0.12; c.fillStyle = cols[i % 3];
      c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
    }
    c.globalAlpha = 0.14; c.fillStyle = '#FFFFFF';
    note(c, W * 0.07, H * 0.55, 60 * u); note(c, W * 0.9, H * 0.36, 76 * u); note(c, W * 0.12, H * 0.8, 50 * u); note(c, W * 0.86, H * 0.7, 56 * u);
    c.restore();
  }

  /* ---------- Photos of people: round portraits with a name and a small label ---------- */
  var PEOPLE_BASE = [0, 270, 250, 220, 190];
  function coverSquare(c, cv, focus, cx, cy, r) {
    var w0 = cv.width, h0 = cv.height, side = Math.min(w0, h0), sx = 0, sy = 0, fc = focus === undefined ? 0.5 : focus;
    if (h0 > w0) { sy = (h0 - side) * fc; } else { sx = (w0 - side) * fc; }
    c.imageSmoothingQuality = 'high';
    c.drawImage(cv, sx, sy, side, side, cx - r, cy - r, 2 * r, 2 * r);
  }
  function peopleBlock(X, u) {
    var P = X.people, N = P.length, b = { gap: 28 * u, floor: 0.7, soft: true }, i;
    for (i = 0; i < N; i++) {
      if (!P[i].cv) { X.res.notes.push('Add a photo for person ' + (i + 1) + '.'); }
      if (!trim(P[i].name)) { X.res.notes.push('Add a name for person ' + (i + 1) + '.'); }
    }
    function prep(f, w) {
      var c = X.c, gx = 24 * u * f, slot = (w - (N - 1) * gx) / N, D = Math.min(PEOPLE_BASE[N] * u * f, slot - 12 * u * f), ns = (N > 2 ? 32 : 38) * u * f,
        ls = 20 * u * f, size = ns, names = [], k, r, hasLab = false, maxL = 0, padY = 7 * u * f, pillH, capGap = 16 * u * f, h;
      for (k = 0; k < N; k++) {
        r = fitLines(c, trim(P[k].name), 700, slot, ns, ns * 0.6, 2);
        if (r.size < size) { size = r.size; }
        if (trim(P[k].label)) { hasLab = true; }
      }
      c.font = font(700, size);
      for (k = 0; k < N; k++) { names.push(trim(P[k].name) ? wrap(c, trim(P[k].name), slot) : []); if (names[k].length > maxL) { maxL = names[k].length; } }
      pillH = hasLab ? ls * 1.2 + 2 * padY : 0;
      h = D + capGap + maxL * size * 1.2 + (hasLab ? 10 * u * f + pillH : 0);
      return { gx: gx, slot: slot, D: D, size: size, names: names, ls: ls, hasLab: hasLab, pillH: pillH, padY: padY, capGap: capGap, nameH: maxL * size * 1.2, ring: 6 * u * f, h: h };
    }
    b.measure = function (f, w) { return prep(f, w).h; };
    b.draw = function (x, y, w, f) {
      var c = X.c, p = prep(f, w), k, j, cx, cy = y + p.D / 2, r = p.D / 2 - p.ring, txtW, pw, ty, lab;
      for (k = 0; k < N; k++) {
        cx = x + k * (p.slot + p.gx) + p.slot / 2;
        c.save();
        c.shadowColor = 'rgba(0,0,0,0.35)'; c.shadowBlur = 16 * u * f; c.shadowOffsetY = 6 * u * f;
        c.beginPath(); c.arc(cx, cy, p.D / 2, 0, Math.PI * 2); c.fillStyle = '#FFFFFF'; c.fill();
        c.restore();
        c.save();
        c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.clip();
        if (P[k].cv) {
          coverSquare(c, P[k].cv, P[k].focus, cx, cy, r);
        } else {
          c.fillStyle = '#DDE3F0'; c.fillRect(cx - r, cy - r, 2 * r, 2 * r);
          c.fillStyle = '#9AA6C2';
          c.beginPath(); c.arc(cx, cy - r * 0.2, r * 0.32, 0, Math.PI * 2); c.fill();
          c.beginPath(); c.ellipse(cx, cy + r * 0.78, r * 0.62, r * 0.5, 0, 0, Math.PI * 2); c.fill();
        }
        c.restore();
        for (j = 0; j < p.names[k].length; j++) {
          txt(c, p.names[k][j], cx, y + p.D + p.capGap + p.size * 1.2 * (j + 0.5), '#FFFFFF', font(700, p.size), 'center', p.slot);
        }
        lab = trim(P[k].label).toUpperCase();
        if (lab) {
          c.font = font(700, p.ls); setLS(c, 2.5 * u * f);
          txtW = c.measureText(lab).width;
          pw = Math.min(p.slot, txtW + 28 * u * f);
          ty = y + p.D + p.capGap + p.nameH + 10 * u * f;
          rr(c, cx - pw / 2, ty, pw, p.pillH, p.pillH / 2, X.t.colors.accent);
          c.fillStyle = '#FFFFFF'; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillText(lab, cx, ty + p.pillH / 2 + p.ls * 0.04, pw - 16 * u * f);
          setLS(c, 0);
        }
      }
    };
    return b;
  }
  /* Put the people block into a body list at idx and keep a clear gap after it */
  function placePeople(X, body, idx, u) {
    body.splice(idx, 0, peopleBlock(X, u));
    if (body[idx + 1]) { body[idx + 1].gap = Math.max(body[idx + 1].gap || 0, 26 * u); }
    return body;
  }

  /* ---------- What each program type puts on the flyer ---------- */
  function placeholder(X, text) { X.res.notes.push(text); }

  function personBlocks(X, d, u, label, name, ph) {
    var a = [];
    a.push(textBlock(X, { text: label, size: 24 * u, weight: 500, caps: true, color: PALE, ls: 4 * u, gap: 30 * u }));
    a.push(textBlock(X, { text: name || ph, size: 54 * u, weight: 600, color: name ? '#FFFFFF' : HINT, gap: 6 * u, lh: 1.2 }));
    return a;
  }
  function themeCard(X, d, u, gap) {
    var rows = [{ chip: 'THEME' }];
    if (d.theme) { rows.push({ text: d.theme, size: 44 * u, weight: 700, fam: F_SERIF, color: INK, gap: 12 }); }
    if (d.scripture) { rows.push({ text: d.scripture, size: 28 * u, weight: 500, color: X.t.colors.accent, gap: 8 }); }
    return cardBlock(X, { rows: rows, gap: gap });
  }
  function leadBlock(X, d, u) {
    return d.lead ? textBlock(X, { text: d.lead, size: 30 * u, weight: 500, caps: true, color: PALE, ls: 5 * u }) : null;
  }
  function compact(a) { var o = [], i; for (i = 0; i < a.length; i++) { if (a[i]) { o.push(a[i]); } } return o; }

  var BUILD = {
    sunday: function (X, d, u) {
      var A = X.t.colors.accent, head, body = [];
      head = compact([leadBlock(X, d, u), titleBlock(X, { text: d.title || 'Sermon title', base: 190 * u, shadow: A, gap: 22 * u })]);
      if (!d.title) { placeholder(X, 'Add the sermon title.'); }
      body.push(dividerBlock(X, 34 * u));
      if (X.people.length) { placePeople(X, body, body.length, u); }
      else {
        body = body.concat(personBlocks(X, d, u, 'Speaker', d.speaker, 'Speaker name'));
        if (!d.speaker) { placeholder(X, 'Add the speaker.'); }
      }
      body.push(barBlock(X, { text: d.scripture || 'Book 1:1', size: 34 * u, weight: 500, fill: A, color: d.scripture ? '#FFFFFF' : '#FFFFFF', padX: 36 * u, padY: 12 * u, gap: 26 * u }));
      if (!d.scripture) { placeholder(X, 'Add the scripture.'); }
      return { head: head, body: body, motif: 'panel' };
    },
    casual: function (X, d, u) {
      var A = X.t.colors.accent, head, body = [];
      head = compact([leadBlock(X, d, u), titleBlock(X, { text: d.title || 'Casual Sunday', base: 170 * u, patch: true, accent: A, gap: 24 * u })]);
      if (d.dress) { body.push(barBlock(X, { text: d.dress, size: 40 * u, weight: 700, color: INK, paper: true, padX: 40 * u, padY: 16 * u, caps: true, gap: 0 })); }
      if (d.theme || d.scripture) { body.push(themeCard(X, d, u, body.length ? 34 * u : 0)); }
      if (X.people.length) { placePeople(X, body, 0, u); }
      else if (d.speaker) { body = body.concat(personBlocks(X, d, u, 'Speaker', d.speaker, '')); }
      return { head: head, body: body, motif: 'denim' };
    },
    fund: function (X, d, u) {
      var A = X.t.colors.accent, head, body = [], rows, lines, i;
      head = compact([leadBlock(X, d, u), titleBlock(X, { text: d.title || 'Fund Raising', base: 200 * u, accent: '#FFC23D', lastAccent: true, stack: true, gap: 20 * u })]);
      if (d.purpose) { body.push(barBlock(X, { text: d.purpose, size: 38 * u, weight: 700, caps: true, fill: A, color: '#FFFFFF', padX: 40 * u, padY: 14 * u, ls: 2 * u, gap: 0 })); }
      if (d.theme || d.scripture) { body.push(themeCard(X, d, u, body.length ? 30 * u : 0)); }
      if (d.target) { body.push(barBlock(X, { text: 'Target: ' + d.target, size: 44 * u, weight: 700, caps: true, fill: '#FFC23D', color: INK, padX: 40 * u, padY: 12 * u, gap: 28 * u, floor: 0.8 })); }
      if (d.give) {
        rows = [{ chip: 'GIVE VIA' }];
        lines = d.give.split(/\r?\n/);
        for (i = 0; i < lines.length; i++) { if (trim(lines[i])) { rows.push({ text: trim(lines[i]), size: 30 * u, weight: 600, color: INK, gap: 10 }); } }
        body.push(cardBlock(X, { rows: rows, gap: 28 * u, floor: 0.8 }));
      }
      if (X.people.length) { placePeople(X, body, 0, u); }
      return { head: head, body: body, motif: 'build' };
    }
  };

  BUILD.xmas = function (X, d, u) {
    var G = '#F2C14E', head, body = [], rows, lines, i;
    head = compact([leadBlock(X, d, u),
      titleBlock(X, { text: d.title || 'Christmas Service', base: 165 * u, accent: G, lastAccent: true, stack: true, shadow: 'rgba(0,0,0,0.35)', gap: 20 * u }),
      d.tagline ? textBlock(X, { text: d.tagline, size: 56 * u, weight: 700, fam: F_SERIF, color: G, gap: 22 * u, lh: 1.15 }) : null]);
    if (X.people.length) { placePeople(X, body, 0, u); }
    else if (d.speaker) { body = body.concat(personBlocks(X, d, u, 'Host', d.speaker, '')); }
    if (d.schedule) {
      rows = [{ chip: 'SERVICES' }];
      lines = d.schedule.split(/\r?\n/);
      for (i = 0; i < lines.length; i++) { if (trim(lines[i])) { rows.push({ text: trim(lines[i]), size: 32 * u, weight: 600, color: INK, gap: 10 }); } }
      body.push(cardBlock(X, { rows: rows, gap: 30 * u, floor: 0.8 }));
    }
    return { head: head, body: body, motif: 'xmas', topPad: 30 * u, rightPad: 70 * u };
  };
  BUILD.music = function (X, d, u) {
    var A = X.t.colors.accent, head, body = [], rows, lines, i;
    head = compact([leadBlock(X, d, u),
      titleBlock(X, { text: d.title || 'Music Concert', base: 165 * u, stack: true, shadow: A, gap: 20 * u }),
      d.tagline ? textBlock(X, { text: d.tagline, size: 52 * u, weight: 700, fam: F_SERIF, color: '#FFC23D', gap: 20 * u, lh: 1.15 }) : null]);
    if (d.theme || d.scripture) { body.push(themeCard(X, d, u, 0)); }
    if (d.artists) {
      rows = [{ chip: 'MINISTERING' }];
      lines = d.artists.split(/\r?\n/);
      for (i = 0; i < lines.length; i++) { if (trim(lines[i])) { rows.push({ text: trim(lines[i]), size: 42 * u, weight: 600, color: '#FFFFFF', gap: 6 }); } }
      body.push(cardBlock(X, { rows: rows, glass: true, gap: body.length ? 28 * u : 0, floor: 0.8 }));
    }
    if (d.entry) { body.push(barBlock(X, { text: d.entry, size: 40 * u, weight: 700, caps: true, fill: '#FFC23D', color: INK, padX: 40 * u, padY: 12 * u, gap: 26 * u, floor: 0.8 })); }
    if (d.contact) { body.push(textBlock(X, { text: d.contact, size: 30 * u, weight: 500, color: PALE, gap: 22 * u })); }
    if (X.people.length) { placePeople(X, body, 0, u); }
    return { head: head, body: body, motif: 'stage' };
  };

  function bold(X) {
    var c = X.c, g = X.geo, t = X.t, d = X.d, ch = X.ch, W = g.W, H = g.H, u = Math.min(W, H * 1.2) / 1080, P = W * 0.055, stripH = W * 0.0185, wide = g.kind === 'wide',
      ft = { size: 24 * u, lh: 32 * u, pad: 14 * u, strip: 12 * u }, lines, fg, ibh, infoY, hdr, hw, hh, hy, spec, top, bot, box, boxL, boxR, all;
    lines = packLines(c, contactLines(ch), W - 80, ft.size);
    fg = footGeo(g, ft, lines);
    ibh = (g.kind === 'square' ? 104 : 118) * u;
    infoY = fg.footY - ibh;
    background(X, g, { ringX: W * 0.86, ringY: H * 0.15, wmCx: W / 2, wmCy: H * 0.45, wm: Math.min(W, H) * 0.7 });
    strips(X, g, stripH);

    hdr = headerBlock(X, { logoD: (g.kind === 'tall' ? 134 : g.kind === 'square' ? 108 : 120) * u, nameSize: (g.kind === 'square' ? 34 : 40) * u, lineSize: 24 * u });
    spec = BUILD[X.type.id](X, d, u);
    top = stripH + (g.kind === 'square' ? 28 : wide ? 34 : 42) * u + (spec.topPad || 0);
    bot = infoY - (wide ? 26 : 22) * u;

    if (spec.motif === 'denim') { motifDenim(X, W, H, u, stripH + 16 * u, fg.footY - 16 * u); }
    if (spec.motif === 'build') { motifBuild(X, g, u, infoY); }
    if (spec.motif === 'xmas') { motifXmas(X, g, u, stripH); }
    if (spec.motif === 'stage') { motifStage(X, g, u); }

    if (wide) {
      hw = W * 0.44 - P;
      hh = hdr.measure(hw);
      hdr.draw(P, top, hw, 'left');
      boxL = { x: P, y: top + hh + 22 * u, w: hw, h: bot - (top + hh + 22 * u) };
      boxR = { x: W * 0.5, y: top + (spec.rightPad || 0), w: W - P - W * 0.5, h: bot - top - (spec.rightPad || 0) };
      if (spec.motif === 'panel') { motifPanel(X, boxR, u); }
      if (spec.body.length) { flow(X, spec.head, boxL, 'left'); flow(X, spec.body, boxR, 'center'); } else { flow(X, spec.head, boxR, 'center'); }
    } else {
      hw = W - 2 * P;
      hh = hdr.measure(hw);
      hdr.draw(P, top, hw, 'center');
      hy = top + hh + (g.kind === 'square' ? 14 : 24) * u;
      box = { x: P, y: hy, w: hw, h: bot - hy };
      if (spec.motif === 'panel') { box.y += 24 * u; box.h -= 24 * u; motifPanel(X, box, u); }
      all = spec.head.concat(spec.body);
      flow(X, all, box, 'center');
    }
    infoBar(X, 0, infoY, W, ibh, 36 * u);
    footer(X, g, ft, lines, fg.footY, fg.fh);
  }

  /* ---------- Program types ---------- */
  function fld(id, label, o) {
    var f = { id: id, label: label, kind: 'text' }, k;
    for (k in (o || {})) { if (o.hasOwnProperty(k)) { f[k] = o[k]; } }
    return f;
  }
  var TIMEVENUE = [
    fld('time', 'Time', { opt: true, ph: 'Leave empty to use the church time' }),
    fld('venue', 'Venue', { opt: true, ph: 'Leave empty to use the church venue' })
  ];
  var TYPES = [
    {
      id: 'sunday', name: 'Normal Sunday', pill: 'SUNDAY SERVICE', layouts: ['classic', 'bold'], tpl: 'blue-dawn', slug: '', person: { field: 'speaker', label: 'Speaker' },
      hint: 'The weekly service flyer with the sermon, speaker and scripture.',
      fields: [
        fld('date', 'Service date', { kind: 'date' }),
        fld('lead', 'Small line above the title', { opt: true, def: 'Join us this Sunday', only: 'bold' }),
        fld('title', 'Sermon title', { ph: 'e.g. The Power of Prayer', caps: 'sentences' }),
        fld('speaker', 'Speaker', { ph: 'e.g. Elder Kwame Mensah', caps: 'words' }),
        fld('scripture', 'Scripture', { ph: 'e.g. Jeremiah 33:10', caps: 'words' })
      ].concat(TIMEVENUE),
      samples: {
        typical: { title: 'The Power of Prayer', speaker: 'Elder Kwame Mensah', scripture: 'Jeremiah 33:10', lead: 'Join us this Sunday' },
        long: { title: 'Walking in Faith, Hope and Love Through Every Season of Life and Ministry in Our Generation', speaker: 'Reverend Doctor Emmanuel Kwabena Owusu-Ansah', scripture: '2 Corinthians 5:17-21 and Romans 8:28-39', lead: 'Join us this Sunday' },
        short: { title: 'Grace', speaker: 'Eli', scripture: 'John 3:16', lead: 'Join us this Sunday' }
      }
    },
    {
      id: 'casual', name: 'Casual Sunday', pill: 'CASUAL SUNDAY', layouts: ['bold'], tpl: 'denim', slug: 'Casual-Sunday', person: { field: 'speaker', label: 'Speaker' },
      hint: 'A dress-down service. Add the dress code, and a speaker or theme if you like.',
      fields: [
        fld('date', 'Service date', { kind: 'date' }),
        fld('lead', 'Small line above the title', { opt: true, def: 'Join us for' }),
        fld('title', 'Programme title', { def: 'Casual Sunday', ph: 'e.g. Casual Sunday' }),
        fld('dress', 'Dress code', { opt: true, def: 'Dress in casual wear', ph: 'e.g. White top on jeans' }),
        fld('speaker', 'Speaker or host', { opt: true, ph: 'e.g. Rev. Victor Agyei Lala', caps: 'words' }),
        fld('theme', 'Theme', { opt: true, ph: 'e.g. Come as you are' }),
        fld('scripture', 'Scripture', { opt: true, ph: 'e.g. Romans 15:7', caps: 'words' })
      ].concat(TIMEVENUE),
      samples: {
        typical: { lead: 'Join us for', title: 'Casual Sunday', dress: 'White top on jeans', speaker: 'Rev. Victor Agyei Lala', theme: 'Come as you are', scripture: 'Romans 15:7' },
        long: { lead: 'Join us for', title: 'Casual Sunday Thanksgiving Service for All Our Three Worship Services', dress: 'Dress in casual wear for all our three worship services this month', speaker: 'Reverend Doctor Emmanuel Kwabena Owusu-Ansah', theme: 'Walking together in faith, hope and love in every season', scripture: '2 Corinthians 5:17-21 and Romans 8:28-39' },
        short: { lead: 'Join us for', title: 'Dress Down', dress: 'Jeans day', speaker: 'Eli', theme: '', scripture: '' }
      }
    },
    {
      id: 'fund', name: 'Fundraising', pill: 'FUND RAISING', layouts: ['bold'], tpl: 'foundation', slug: 'Fundraising',
      hint: 'A fund-raising launch or appeal, with the purpose, target and how to give.',
      fields: [
        fld('date', 'Date', { kind: 'date' }),
        fld('lead', 'Small line above the title', { opt: true, def: 'You are invited to' }),
        fld('title', 'Title', { def: 'Fund Raising', ph: 'e.g. Fund Raising' }),
        fld('purpose', 'Purpose', { opt: true, def: 'Towards church building', ph: 'e.g. Towards church building' }),
        fld('theme', 'Theme', { opt: true, ph: 'e.g. Chosen to build God\u2019s sanctuary' }),
        fld('scripture', 'Scripture', { opt: true, ph: 'e.g. 1 Chronicles 28:10', caps: 'words' }),
        fld('target', 'Target amount', { opt: true, ph: 'e.g. GH\u20B5 5,000' }),
        fld('give', 'How to give', { opt: true, kind: 'area', ph: 'One line each, for example:\nEcobank \u00B7 Church Building Account \u00B7 0123456789\nMobile Money \u00B7 0241234567' })
      ].concat(TIMEVENUE),
      samples: {
        typical: { lead: 'You are invited to', title: 'Fund Raising', purpose: 'Towards church building', theme: 'Chosen to build God\u2019s sanctuary', scripture: '1 Chronicles 28:10', target: 'GH\u20B5 5,000', give: 'Ecobank \u00B7 Church Building Account \u00B7 0123456789\nMobile Money \u00B7 0241234567' },
        long: { lead: 'You are invited to', title: 'Annual Fund Raising Launch and Harvest of the Lord\u2019s House', purpose: 'Towards the completion of the church auditorium and the children\u2019s block', theme: 'Arise and build, for the Lord is with us in every season of work', scripture: 'Nehemiah 2:20 and 1 Chronicles 29:6-7', target: 'GH\u20B5 250,000', give: 'Ecobank Ghana \u00B7 The Apostolic Church Building Account \u00B7 0123456789012\nMobile Money \u00B7 0241234567 (Church Treasurer)\nCash at the church office after service' },
        short: { lead: 'You are invited to', title: 'Appeal', purpose: 'For the roof', theme: '', scripture: '', target: '', give: 'MoMo \u00B7 0241234567' }
      }
    }
    ,
    {
      id: 'xmas', name: 'Christmas', pill: 'CHRISTMAS SERVICE', layouts: ['bold'], tpl: 'evergreen', slug: 'Christmas', dateDef: 'xmas', person: { field: 'speaker', label: 'Host' },
      hint: 'A Christmas service with seasonal decoration. The date starts on 25 December.',
      fields: [
        fld('date', 'Date', { kind: 'date' }),
        fld('lead', 'Small line above the title', { opt: true, def: 'Join us for' }),
        fld('title', 'Title', { def: 'Christmas Service', ph: 'e.g. Christmas Service' }),
        fld('tagline', 'Theme line', { opt: true, ph: 'e.g. Joy to the World' }),
        fld('speaker', 'Host or preacher', { opt: true, ph: 'e.g. Rev. Michael Johnson', caps: 'words' }),
        fld('schedule', 'Services', { opt: true, kind: 'area', ph: 'One line each, for example:\nChristmas Eve \u00B7 Family celebration \u00B7 6 PM\nChristmas Day \u00B7 Service \u00B7 9 AM' })
      ].concat(TIMEVENUE),
      samples: {
        typical: { lead: 'Join us for', title: 'Christmas Service', tagline: 'Joy to the World', speaker: 'Rev. Michael Johnson', schedule: 'Christmas Eve \u00B7 Family celebration \u00B7 6 PM\nChristmas Eve \u00B7 Holy Communion \u00B7 11 PM\nChristmas Day \u00B7 Service \u00B7 9 AM' },
        long: { lead: 'Join us for', title: 'Christmas Carols and Thanksgiving Service for the Whole Family', tagline: 'Glory to God in the highest, and on earth peace to all people', speaker: 'Reverend Doctor Emmanuel Kwabena Owusu-Ansah', schedule: 'Christmas Eve \u00B7 Family celebration and children\u2019s nativity play \u00B7 6 PM\nChristmas Eve \u00B7 Watchnight and Holy Communion \u00B7 11 PM\nChristmas Day \u00B7 Thanksgiving service \u00B7 9 AM' },
        short: { lead: 'Join us for', title: 'Christmas', tagline: '', speaker: 'Eli', schedule: '' }
      }
    },
    {
      id: 'music', name: 'Music program', pill: 'MUSIC PROGRAM', layouts: ['bold'], tpl: 'concert', slug: 'Music',
      hint: 'A concert, worship night or song service. Add who is ministering, and photos of the artists if you like.',
      fields: [
        fld('date', 'Date', { kind: 'date' }),
        fld('lead', 'Small line above the title', { opt: true, def: 'Come and worship with us' }),
        fld('title', 'Title', { def: 'Music Concert', ph: 'e.g. Praise and Worship Night' }),
        fld('tagline', 'Tagline', { opt: true, ph: 'e.g. Reaching hearts with music' }),
        fld('theme', 'Theme', { opt: true, ph: 'e.g. As He is' }),
        fld('scripture', 'Scripture', { opt: true, ph: 'e.g. 1 John 4:17', caps: 'words' }),
        fld('artists', 'Who is ministering', { opt: true, kind: 'area', ph: 'One name or group each, for example:\nMinister Moses Bliss\nSanctuary Choir' }),
        fld('entry', 'Entry', { opt: true, ph: 'e.g. Free entry, or Tickets GH\u20B5 20' }),
        fld('contact', 'Contact or registration', { opt: true, ph: 'e.g. Call or WhatsApp 0241234567' })
      ].concat(TIMEVENUE),
      samples: {
        typical: { lead: 'Come and worship with us', title: 'Music Concert', tagline: 'Reaching hearts with music', theme: 'As He is', scripture: '1 John 4:17', artists: 'Minister Moses Bliss\nSanctuary Choir\nPastor Emim Iyke', entry: 'Free entry', contact: 'Call or WhatsApp 0241234567' },
        long: { lead: 'Come and worship with us', title: 'Annual Praise and Worship Night with the Combined Choirs', tagline: 'Reaching the celestial kingdom with music, song and worship', theme: 'Come to Zion with songs and everlasting joy upon our heads', scripture: 'Isaiah 51:11 and Psalm 150:1-6', artists: 'Reverend Doctor Emmanuel Kwabena Owusu-Ansah\nThe Combined Children, Teenagers and Sanctuary Choirs\nMinister Moses Bliss and Friends\nPastor Emim Iyke', entry: 'Tickets GH\u20B5 20 at the door', contact: 'Call or WhatsApp 0241234567 or 0501234567' },
        short: { lead: 'Come and worship with us', title: 'Worship', tagline: '', theme: '', scripture: '', artists: 'Eli', entry: '', contact: '' }
      }
    }
  ];

  function typeById(id) {
    var i;
    for (i = 0; i < TYPES.length; i++) { if (TYPES[i].id === id) { return TYPES[i]; } }
    return TYPES[0];
  }

  /* ---------- Draw one flyer ---------- */
  function draw(cv, spec) {
    var sh = SHAPES[spec.shape] || SHAPES.p, sc = spec.scale || 1, c = cv.getContext('2d'), res = { notes: [], infos: [] }, X;
    cv.width = Math.round(sh.W * sc);
    cv.height = Math.round(sh.H * sc);
    c.setTransform(sc, 0, 0, sc, 0, 0);
    setLS(c, 0);
    X = { c: c, t: spec.t, d: spec.d, ch: spec.ch, lg: spec.lg, res: res, type: spec.type || TYPES[0], geo: sh, people: spec.layout === 'bold' ? (spec.people || []) : [] };
    if (spec.layout === 'bold') { bold(X); } else { X.geo = CLASSIC[spec.shape] || CLASSIC.p; classic(X); }
    return res;
  }

  root.HF = {
    SHAPES: SHAPES, SHAPE_ORDER: SHAPE_ORDER, TYPES: TYPES, typeById: typeById, draw: draw
  };
})(window);
