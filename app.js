(function () {
  'use strict';

  var VERSION = '1.2.0';
  var PFX = 'herald-flyers-';
  var KEY_T = PFX + 'templates-v1';
  var KEY_P = PFX + 'prefs-v1';
  var KEY_C = PFX + 'churches-v1';
  var OLD_T = 'asikafo-flyer-templates-v1';
  var OLD_P = 'asikafo-flyer-prefs-v1';
  var MAXC = 10;
  var INK = '#0F1B33', MUTE = '#4A5B7C', HINT = '#B8C3DA', PALE = '#BFD3F5';
  var HEX = /^#[0-9a-f]{6}$/i;
  var DEFAULT_BARS = ['#2B2A6B', '#FFFFFF', '#F5A524'];
  var BGS = ['gradient', 'solid', 'rings', 'dots', 'logo'];
  var SHAPES = ['arc', 'wave', 'slant'];
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var SUFFIX = { p: '', s: '-square', l: '-landscape' };

  var FIXED = { label: 'SUNDAY SERVICE' };

  /* The Asikafo details, offered as an example and kept for existing users */
  var ASIKAFO = {
    id: 'asikafo', name: 'The Apostolic Church-Ghana', line2: 'Cape Coast District \u00B7 Asikafo Assembly',
    slogan: 'Belting the globe with the Gospel', time: '8:30 AM \u2013 11:30 AM', venue: 'Asikafo Assembly Auditorium',
    contact: { fb: 'The Apostolic Church-Cape Coast Central-Asikafo', phone: '+233595818675', email: 'theapostolicchurchasikafo@gmail.com', web: '' },
    bars: ['#2F6FE4', '#FFFFFF', '#C8202A'], logo: 'assets/church-logo.png', badge: true
  };

  var BUILTIN = { id: 'blue-dawn', name: 'Blue Dawn', built: true, colors: { main: '#0B3C8C', dark: '#071F4A', accent: '#C8202A' }, bg: 'rings', curve: { shape: 'arc', depth: 60 }, bar: 'blocks' };

  var PRESETS = [
    ['Blue Dawn', '#0B3C8C', '#071F4A', '#C8202A'],
    ['Midnight', '#1B2A5A', '#0B1230', '#D6303C'],
    ['Ocean', '#0B5C8E', '#062F4D', '#C8202A'],
    ['Royal', '#2A2F9A', '#15195E', '#C8202A'],
    ['Forest', '#0F5A3A', '#08301F', '#C8202A']
  ];

  /* Layout numbers for each shape. p = portrait 1080x1350, s = square 1080x1080,
     l = landscape drawn on a 1600x900 grid and scaled by 1.2 to 1920x1080. */
  var GEO = {
    p: { W: 1080, H: 1350, sc: 1, vert: false, len: 1080, edge: 540, big: 1350, k: 1, ringX: 930, ringY: 220, wmCx: 540, wmCy: 420, wm: 760,
      logoCx: 540, logoCy: 146, logoBox: 180, tx: 540, ta: 'center', nameY: 276, nameMax: 42, nameW: 960, distY: 320, distSize: 26, slogY: 362, slogSize: 28,
      pill: { x: 375, y: 388, w: 330, h: 46 }, pillY: 412,
      cx: 540, dW: 900, labelY: 576, titleCy: 712, titleMax: 68, titleMin: 40, divY: 858, spkL: 900, spkY: 944, spkMax: 52, scrL: 992, scrY: 1034, scrMax: 44,
      bar: { h: 120, w: [350, 290, 440], val: 38 }, ft: { size: 24, lh: 32, pad: 14, strip: 12 } },
    s: { W: 1080, H: 1080, sc: 1, vert: false, len: 1080, edge: 410, big: 1080, k: 0.5, ringX: 900, ringY: 170, wmCx: 540, wmCy: 560, wm: 560,
      logoCx: 540, logoCy: 92, logoBox: 130, tx: 540, ta: 'center', nameY: 192, nameMax: 36, nameW: 960, distY: 232, distSize: 22, slogY: 268, slogSize: 24,
      pill: { x: 390, y: 294, w: 300, h: 40 }, pillY: 314,
      cx: 540, dW: 900, labelY: 436, titleCy: 548, titleMax: 50, titleMin: 32, divY: 650, spkL: 684, spkY: 720, spkMax: 42, scrL: 762, scrY: 798, scrMax: 36,
      bar: { h: 110, w: [350, 290, 440], val: 34 }, ft: { size: 24, lh: 32, pad: 12, strip: 12 } },
    l: { W: 1600, H: 900, sc: 1.2, vert: true, len: 710, edge: 720, big: 1600, k: 1.667, ringX: 260, ringY: 650, wmCx: 330, wmCy: 400, wm: 640,
      logoCx: 145, logoCy: 139, logoBox: 150, tx: 70, ta: 'left', nameY: 270, nameMax: 38, nameW: 500, distY: 312, distSize: 24, slogY: 352, slogSize: 26,
      pill: { x: 70, y: 392, w: 300, h: 44 }, pillY: 414,
      cx: 1160, dW: 780, labelY: 90, titleCy: 250, titleMax: 60, titleMin: 34, divY: 414, spkL: 456, spkY: 498, spkMax: 44, scrL: 550, scrY: 590, scrMax: 38,
      bar: { h: 120, w: [520, 440, 640], val: 36 }, ft: { size: 24, lh: 32, pad: 12, strip: 10 } }
  };

  var LAYERS = ['background', 'tricolor', 'header', 'curve', 'details', 'infobar', 'footer'];

  /* ---------- Small helpers ---------- */
  function $(id) { return document.getElementById(id); }
  function trim(s) { return String(s === null || s === undefined ? '' : s).replace(/^\s+|\s+$/g, ''); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function rand(n) { return Math.floor(Math.random() * n); }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parseYmd(s) {
    var p = (s || '').split('-');
    if (p.length !== 3) { return null; }
    var d = new Date(+p[0], +p[1] - 1, +p[2]);
    return isNaN(d.getTime()) ? null : d;
  }
  function nextSunday() {
    var n = new Date(), d = new Date(n.getFullYear(), n.getMonth(), n.getDate());
    d.setDate(d.getDate() + ((7 - d.getDay()) % 7));
    return d;
  }
  /* 03 May 2026 */
  function dateText(d) { return pad(d.getDate()) + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear(); }

  function lum(h) {
    function f(v) { v = v / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
    return 0.2126 * f(parseInt(h.substr(1, 2), 16)) + 0.7152 * f(parseInt(h.substr(3, 2), 16)) + 0.0722 * f(parseInt(h.substr(5, 2), 16));
  }
  function ratio(a, b) {
    var x = lum(a), y = lum(b);
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  }

  function has(key) { try { return localStorage.getItem(key) !== null; } catch (e) { return false; } }
  function load(key, def) { try { var s = localStorage.getItem(key); return s ? JSON.parse(s) : def; } catch (e) { return def; } }
  function save(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); return true; } catch (e) { return false; } }

  function validT(t) {
    return !!(t && typeof t.id === 'string' && typeof t.name === 'string' && t.colors && HEX.test(t.colors.main) && HEX.test(t.colors.dark) &&
      HEX.test(t.colors.accent) && t.curve && typeof t.curve.depth === 'number' && SHAPES.indexOf(t.curve.shape) > -1 &&
      BGS.indexOf(t.bg) > -1 && (t.bar === 'blocks' || t.bar === 'single'));
  }

  /* Tidy a saved church, filling anything missing. Returns null if it cannot be used. */
  function normC(c) {
    var k, b, i, out;
    if (!c || typeof c.id !== 'string' || typeof c.name !== 'string' || !trim(c.name)) { return null; }
    k = c.contact || {};
    b = (c.bars && c.bars.length === 3) ? c.bars : [];
    out = {
      id: c.id, name: trim(c.name), line2: trim(c.line2), slogan: trim(c.slogan), time: trim(c.time), venue: trim(c.venue),
      contact: { fb: trim(k.fb), phone: trim(k.phone), email: trim(k.email), web: trim(k.web) },
      bars: [], logo: typeof c.logo === 'string' ? c.logo : '', badge: c.badge !== false
    };
    for (i = 0; i < 3; i++) { out.bars.push(HEX.test(b[i] || '') ? b[i] : DEFAULT_BARS[i]); }
    return out;
  }
  function newChurch() {
    return { id: '', name: '', line2: '', slogan: '', time: '', venue: '', contact: { fb: '', phone: '', email: '', web: '' }, bars: DEFAULT_BARS.slice(0), logo: '', badge: true };
  }

  function up(node, attr, root) {
    while (node && node !== root) {
      if (node.getAttribute && node.getAttribute(attr) !== null) { return node; }
      node = node.parentNode;
    }
    return null;
  }

  /* ---------- State ---------- */
  var S = { templates: [], churches: [], tid: BUILTIN.id, cid: '', o: 'p' };
  var notes = [], infos = [];
  var logoCache = {};
  var NOLOGO = { img: null, ok: false, src: '' };
  var el = {
    date: $('f-date'), title: $('f-title'), speaker: $('f-speaker'), scripture: $('f-scripture'),
    notes: $('notes'), msg: $('msg'), btn: $('btn-download'), tpl: $('f-template'), church: $('f-church'),
    op: $('o-p'), os: $('o-s'), ol: $('o-l'),
    vFlyer: $('view-flyer'), vTpl: $('view-templates'), vMk: $('view-maker'), vChs: $('view-churches'), vCh: $('view-church'),
    tabs: $('tabs'), tabF: $('tab-flyer'), tabT: $('tab-templates'), tabC: $('tab-churches'),
    list: $('tpl-list'), tplNew: $('tpl-new'),
    mkBody: $('mk-body'), mkStep: $('mk-step'), mkAdvice: $('mk-advice'), mkBack: $('mk-back'), mkNext: $('mk-next'),
    mkSave: $('mk-save'), mkShuffle: $('mk-shuffle'), mkCancel: $('mk-cancel'), mkMsg: $('mk-msg'), mop: $('mo-p'), mos: $('mo-s'), mol: $('mo-l'),
    chList: $('ch-list'), chNew: $('ch-new'), chIntro: $('ch-intro'), chName: $('ch-name'), chLine2: $('ch-line2'), chSlogan: $('ch-slogan'),
    chTime: $('ch-time'), chVenue: $('ch-venue'), chFile: $('ch-file'), chWhite: $('ch-white'), chBadge: $('ch-badge'),
    chImg: $('ch-logo-img'), chNone: $('ch-logo-none'), chClear: $('ch-logo-clear'),
    chFb: $('ch-fb'), chPhone: $('ch-phone'), chEmail: $('ch-email'), chWeb: $('ch-web'),
    chC0: $('ch-c0'), chC1: $('ch-c1'), chC2: $('ch-c2'),
    chSave: $('ch-save'), chCancel: $('ch-cancel'), chAsikafo: $('ch-asikafo'), chMsg: $('ch-msg'), ver: $('ver')
  };
  var canvas = $('flyer'), mkCanvas = $('mk-canvas');

  function allT() { return [BUILTIN].concat(S.templates); }
  function getT(id) {
    var a = allT(), i;
    for (i = 0; i < a.length; i++) { if (a[i].id === id) { return a[i]; } }
    return BUILTIN;
  }
  function getC(id) {
    var i;
    for (i = 0; i < S.churches.length; i++) { if (S.churches[i].id === id) { return S.churches[i]; } }
    return S.churches[0] || null;
  }
  function curChurch() { return getC(S.cid); }
  function savePrefs() { if (S.churches.length) { save(KEY_P, { v: 2, tid: S.tid, cid: S.cid, o: S.o }); } }

  /* The logo for a church, loaded once and kept. ok is null while it loads. */
  function logoOf(ch) {
    var e;
    if (!ch || !ch.logo) { return NOLOGO; }
    e = logoCache[ch.id];
    if (!e || e.src !== ch.logo) {
      e = { src: ch.logo, img: new Image(), ok: null };
      logoCache[ch.id] = e;
      e.img.onload = function () { e.ok = true; schedule(); };
      e.img.onerror = function () { e.ok = false; schedule(); };
      e.img.src = ch.logo;
    }
    return e;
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

  /* ---------- Text helpers ---------- */
  function font(w, s, it) { return (it ? 'italic ' : '') + w + ' ' + s + 'px Poppins, Arial, sans-serif'; }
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
    var words = text.replace(/\s+/g, ' ').split(' '), lines = [], line = '', i, test;
    for (i = 0; i < words.length; i++) {
      test = line ? line + ' ' + words[i] : words[i];
      if (line && c.measureText(test).width > maxW) { lines.push(line); line = words[i]; } else { line = test; }
    }
    if (line) { lines.push(line); }
    return lines;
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
  /* Join short contact items on one line when they fit, so the footer stays small */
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
  function rr(c, x, y, w, h, r, fill) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
    c.fillStyle = fill;
    c.fill();
  }

  /* Work out where the footer, info bar and panel end once the footer lines are known */
  function layout(g0, lines) {
    var g = {}, k, f = g0.ft;
    for (k in g0) { if (g0.hasOwnProperty(k)) { g[k] = g0[k]; } }
    g.lines = lines;
    g.fh = lines.length ? f.strip + 2 * f.pad + lines.length * f.lh : f.strip + 8;
    g.footY = g.H - g.fh;
    g.barY = g.footY - g.bar.h;
    if (g.vert) { g.len = g.barY; }
    return g;
  }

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

  /* ---------- Layers ---------- */
  var L = {
    background: function (c, t, g, d, ch) {
      var cl = t.colors, gr, r, x, y, row, w, h, lg = logoOf(ch);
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
        for (r = 300; r <= 460; r += 80) { c.beginPath(); c.arc(g.ringX, g.ringY, r, 0, Math.PI * 2); c.stroke(); }
      } else if (t.bg === 'dots') {
        row = 0;
        for (y = 40; y < g.H; y += 60) {
          for (x = (row % 2 ? 70 : 40); x < g.W; x += 60) { c.beginPath(); c.arc(x, y, 4, 0, Math.PI * 2); c.fill(); }
          row++;
        }
      } else if (t.bg === 'logo') {
        r = Math.min(g.wm / lg.img.width, g.wm / lg.img.height);
        w = lg.img.width * r; h = lg.img.height * r;
        c.globalAlpha = 0.08;
        c.drawImage(lg.img, g.wmCx - w / 2, g.wmCy - h / 2, w, h);
      }
      c.restore();
    },

    tricolor: function (c, t, g, d, ch) {
      var w = g.W / 3, i;
      for (i = 0; i < 3; i++) { c.fillStyle = ch.bars[i]; c.fillRect(i * w, 0, w, 20); }
    },

    header: function (c, t, g, d, ch) {
      var lg = logoOf(ch), x = g.logoCx, y = g.logoCy, b = g.logoBox, r, w, h, inner, f, two, nm, l2, sy, lh, j, sh = 0;
      if (lg.ok) {
        inner = ch.badge ? b * 0.68 : b;
        if (ch.badge) { c.beginPath(); c.arc(x, y, b / 2, 0, Math.PI * 2); c.fillStyle = '#FFFFFF'; c.fill(); }
        r = Math.min(inner / lg.img.width, inner / lg.img.height);
        w = lg.img.width * r; h = lg.img.height * r;
        c.drawImage(lg.img, x - w / 2, y - h / 2, w, h);
      } else {
        c.strokeStyle = '#FFFFFF';
        c.lineWidth = 6;
        c.beginPath(); c.arc(x, y, b * 0.44, 0, Math.PI * 2); c.stroke();
        txt(c, ch.name.charAt(0).toUpperCase(), x, y + b * 0.035, '#FFFFFF', font(700, Math.round(b * 0.5)));
        if (!ch.logo) { infos.push('No logo added for this church. Add one in Churches.'); }
        else if (lg.ok === false) { infos.push('The logo could not be loaded. Add it again in Churches.'); }
      }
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
      rr(c, g.pill.x, g.pill.y + sh, g.pill.w, g.pill.h, g.pill.h / 2, t.colors.accent);
      txt(c, FIXED.label, g.pill.x + g.pill.w / 2, g.pillY + sh, '#FFFFFF', font(500, g.pill.h > 42 ? 24 : 22));
    },

    curve: function (c, t, g) {
      var e;
      c.beginPath();
      curvePath(c, t, g, -14);
      c.strokeStyle = t.colors.accent;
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
    },

    details: function (c, t, g, d) {
      var cl = t.colors, ft, lh, y0, i, fs, sm = g.W < 1100 && g.H < 1200 ? 22 : 24;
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
    },

    infobar: function (c, t, g, d, ch) {
      var cl = t.colors, B = g.bar, y = g.barY, x = 0, i, j, b, fs, lh;
      var blocks = [
        { l: d.date ? DAYS[d.date.getDay()] : 'Date', v: d.dateText || 'Pick a date', bg: cl.accent },
        { l: 'Time', v: ch.time, bg: cl.main },
        { l: 'Venue', v: ch.venue, bg: cl.dark }
      ];
      for (i = 0; i < 3; i++) {
        b = blocks[i];
        c.fillStyle = t.bar === 'single' ? cl.dark : b.bg;
        c.fillRect(x, y, B.w[i], B.h);
        if (t.bar === 'single' && i > 0) { c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(x, y + 18, 3, B.h - 36); }
        txt(c, b.l, x + 28, y + B.h * 0.26, '#EAF0FC', font(400, 22), 'left');
        fs = fit(c, b.v, 500, B.w[i] - 52, B.val, 28);
        if (fs.fits) {
          txt(c, b.v, x + 28, y + B.h * 0.66, '#FFFFFF', font(500, fs.size), 'left', B.w[i] - 52);
        } else {
          fs = fitLines(c, b.v, 500, B.w[i] - 52, 28, 20, 2);
          lh = fs.size * 1.15;
          for (j = 0; j < fs.lines.length; j++) {
            txt(c, fs.lines[j], x + 28, y + B.h * 0.68 - (fs.lines.length - 1) * lh / 2 + j * lh, '#FFFFFF', font(500, fs.size), 'left', B.w[i] - 52);
          }
          if (!fs.fits) { notes.push('The ' + ['date', 'time', 'venue'][i] + ' text is too long to fit.'); }
        }
        x += B.w[i];
      }
    },

    footer: function (c, t, g, d, ch) {
      var f = g.ft, lines = g.lines, n = lines.length, w = g.W / 3, i, fs, y0;
      c.fillStyle = t.colors.dark;
      c.fillRect(0, g.footY, g.W, g.fh);
      for (i = 0; i < 3; i++) { c.fillStyle = ch.bars[i]; c.fillRect(i * w, g.H - f.strip, w, f.strip); }
      if (!n) { infos.push('No contact lines added for this church.'); return; }
      y0 = g.footY + f.pad + f.lh / 2;
      for (i = 0; i < n; i++) {
        fs = fit(c, lines[i], 400, g.W - 80, f.size, 16);
        txt(c, lines[i], g.W / 2, y0 + i * f.lh, '#FFFFFF', font(400, fs.size), 'center', g.W - 80);
        if (!fs.fits) { notes.push('A contact line is too long to fit. Shorten it in Churches.'); }
      }
    }
  };

  function drawFlyer(cv, t, o, d, ch) {
    var g0 = GEO[o], sc = g0.sc, c = cv.getContext('2d'), g, i;
    cv.width = Math.round(g0.W * sc);
    cv.height = Math.round(g0.H * sc);
    c.setTransform(sc, 0, 0, sc, 0, 0);
    notes = [];
    infos = [];
    g = layout(g0, packLines(c, contactLines(ch), g0.W - 80, g0.ft.size));
    for (i = 0; i < LAYERS.length; i++) { L[LAYERS[i]](c, t, g, d, ch); }
  }

  /* ---------- Flyer screen ---------- */
  function readFields() {
    var d = { date: parseYmd(el.date.value), title: trim(el.title.value), speaker: trim(el.speaker.value), scripture: trim(el.scripture.value) };
    d.dateText = d.date ? dateText(d.date) : '';
    return d;
  }

  function showNotes() {
    var i, li, all = notes.concat(infos);
    el.notes.innerHTML = '';
    if (!all.length) { all = ['OK']; }
    for (i = 0; i < all.length; i++) {
      li = document.createElement('li');
      if (all[i] === 'OK') { li.className = 'ok'; li.textContent = 'Everything fits.'; } else { li.textContent = all[i]; }
      el.notes.appendChild(li);
    }
  }

  function render() {
    var d = readFields(), ch = curChurch();
    if (!ch) { return d; }
    drawFlyer(canvas, getT(S.tid), S.o, d, ch);
    if (!d.date) { notes.push('Pick the service date.'); }
    showNotes();
    return d;
  }

  function pressShape(a, o) {
    a[0].setAttribute('aria-pressed', o === 'p' ? 'true' : 'false');
    a[1].setAttribute('aria-pressed', o === 's' ? 'true' : 'false');
    a[2].setAttribute('aria-pressed', o === 'l' ? 'true' : 'false');
  }

  function setShape(o) {
    S.o = GEO[o] ? o : 'p';
    pressShape([el.op, el.os, el.ol], S.o);
    savePrefs();
    render();
  }

  function fillSelects() {
    var a = allT(), i, op;
    el.tpl.innerHTML = '';
    for (i = 0; i < a.length; i++) {
      op = document.createElement('option');
      op.value = a[i].id;
      op.textContent = a[i].name;
      el.tpl.appendChild(op);
    }
    el.tpl.value = S.tid;
    el.church.innerHTML = '';
    for (i = 0; i < S.churches.length; i++) {
      op = document.createElement('option');
      op.value = S.churches[i].id;
      op.textContent = S.churches[i].name;
      el.church.appendChild(op);
    }
    el.church.value = S.cid;
  }

  function say(s) { el.msg.textContent = s; }

  function download() {
    var d = render(), lg = logoOf(curChurch());
    if (!d.date) { say('Pick the service date first.'); return; }
    if (lg.ok === null) { say('The logo is still loading. Try again in a moment.'); return; }
    say('Making your flyer\u2026');
    try {
      canvas.toBlob(function (blob) {
        if (!blob) { say('The flyer could not be made. Please try again.'); return; }
        var a = document.createElement('a'), url = URL.createObjectURL(blob);
        a.href = url;
        a.download = 'Herald-Flyer-' + ymd(d.date) + SUFFIX[S.o] + '.jpg';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
        say('Saved as ' + a.download);
      }, 'image/jpeg', 0.94);
    } catch (e) {
      say('This browser blocked the download. Open the app from its web address and try again.');
    }
  }

  /* ---------- Views ---------- */
  function setTab(b) {
    var a = [el.tabF, el.tabT, el.tabC], i;
    for (i = 0; i < a.length; i++) {
      if (a[i] === b) { a[i].setAttribute('aria-current', 'page'); } else { a[i].removeAttribute('aria-current'); }
    }
  }

  function show(v) {
    el.vFlyer.hidden = v !== 'flyer';
    el.vTpl.hidden = v !== 'templates';
    el.vMk.hidden = v !== 'maker';
    el.vChs.hidden = v !== 'churches';
    el.vCh.hidden = v !== 'church';
    setTab(v === 'flyer' ? el.tabF : (v === 'templates' || v === 'maker') ? el.tabT : el.tabC);
    el.tabs.hidden = !S.churches.length;
    if (v === 'flyer') { render(); }
    window.scrollTo(0, 0);
  }

  function renderList() {
    var a = allT(), h = '', i, t, st;
    for (i = 0; i < a.length; i++) {
      t = a[i];
      st = (t.id === S.tid ? 'In use' : '') + (t.built ? (t.id === S.tid ? ' \u00B7 ' : '') + 'Built in' : '');
      h += '<li class="tpl"><span class="dots"><i style="background:' + t.colors.main + '"></i><i style="background:' + t.colors.dark + '"></i><i style="background:' + t.colors.accent + '"></i></span>' +
        '<div class="tn"><b>' + esc(t.name) + '</b><small>' + st + '</small></div><div class="ta">' +
        '<button class="btn" type="button" data-a="use" data-id="' + esc(t.id) + '">Use</button>' +
        '<button class="btn" type="button" data-a="dup" data-id="' + esc(t.id) + '">Duplicate</button>' +
        (t.built ? '' : '<button class="btn" type="button" data-a="edit" data-id="' + esc(t.id) + '">Edit</button><button class="btn" type="button" data-a="del" data-id="' + esc(t.id) + '">Delete</button>') +
        '</div></li>';
    }
    el.list.innerHTML = h;
  }

  /* ---------- Churches ---------- */
  var CF = { id: null, mode: 'new', logo: '', src: null, url: '' };

  function renderChurches() {
    var h = '', i, c;
    for (i = 0; i < S.churches.length; i++) {
      c = S.churches[i];
      h += '<li class="tpl">' +
        (c.logo ? '<img class="lt" alt="" src="' + esc(c.logo) + '">' : '<span class="lt none" aria-hidden="true">' + esc(c.name.charAt(0).toUpperCase()) + '</span>') +
        '<div class="tn"><b>' + esc(c.name) + '</b><small>' + (c.line2 ? esc(c.line2) : '') + (c.id === S.cid ? (c.line2 ? ' \u00B7 ' : '') + 'In use' : '') + '</small></div><div class="ta">' +
        '<button class="btn" type="button" data-a="use" data-id="' + esc(c.id) + '">Use</button>' +
        '<button class="btn" type="button" data-a="edit" data-id="' + esc(c.id) + '">Edit</button>' +
        (S.churches.length > 1 ? '<button class="btn" type="button" data-a="del" data-id="' + esc(c.id) + '">Delete</button>' : '') +
        '</div></li>';
    }
    el.chList.innerHTML = h;
    el.chNew.disabled = S.churches.length >= MAXC;
  }

  function chMsg(s) { el.chMsg.textContent = s; }

  function setLogoPreview() {
    if (CF.logo) { el.chImg.src = CF.logo; el.chImg.hidden = false; el.chNone.hidden = true; el.chClear.hidden = false; }
    else { el.chImg.removeAttribute('src'); el.chImg.hidden = true; el.chNone.hidden = false; el.chClear.hidden = true; }
  }

  function openChurch(src, mode) {
    var c = src ? clone(src) : newChurch();
    CF.id = mode === 'edit' ? src.id : null;
    CF.mode = mode;
    CF.logo = c.logo || '';
    CF.src = null;
    el.chName.value = c.name; el.chLine2.value = c.line2; el.chSlogan.value = c.slogan;
    el.chTime.value = c.time; el.chVenue.value = c.venue;
    el.chFb.value = c.contact.fb; el.chPhone.value = c.contact.phone; el.chEmail.value = c.contact.email; el.chWeb.value = c.contact.web;
    el.chC0.value = c.bars[0].toLowerCase(); el.chC1.value = c.bars[1].toLowerCase(); el.chC2.value = c.bars[2].toLowerCase();
    el.chBadge.checked = c.badge !== false;
    el.chWhite.checked = false;
    el.chFile.value = '';
    el.chIntro.hidden = mode !== 'setup';
    el.chAsikafo.hidden = mode !== 'setup';
    el.chCancel.hidden = mode === 'setup';
    chMsg('');
    setLogoPreview();
    show('church');
  }

  /* Make the white background around a logo see-through, without touching white inside the logo */
  function clearWhite(c, w, h) {
    var id = c.getImageData(0, 0, w, h), d = id.data, seen = new Uint8Array(w * h), stack = [], x, y, p, o;
    function near(q) { var k = q * 4; return d[k + 3] === 0 || (d[k] > 232 && d[k + 1] > 232 && d[k + 2] > 232); }
    for (x = 0; x < w; x++) { stack.push(x); stack.push((h - 1) * w + x); }
    for (y = 0; y < h; y++) { stack.push(y * w); stack.push(y * w + w - 1); }
    while (stack.length) {
      p = stack.pop();
      if (seen[p]) { continue; }
      seen[p] = 1;
      if (!near(p)) { continue; }
      o = p * 4;
      d[o + 3] = 0;
      x = p % w; y = (p - x) / w;
      if (x > 0 && !seen[p - 1]) { stack.push(p - 1); }
      if (x < w - 1 && !seen[p + 1]) { stack.push(p + 1); }
      if (y > 0 && !seen[p - w]) { stack.push(p - w); }
      if (y < h - 1 && !seen[p + w]) { stack.push(p + w); }
    }
    c.putImageData(id, 0, 0);
  }

  /* Cut away see-through margins so the logo fills its space */
  function trimCanvas(cv) {
    var w = cv.width, h = cv.height, d = cv.getContext('2d').getImageData(0, 0, w, h).data, x, y, x0 = w, y0 = h, x1 = -1, y1 = -1, out;
    for (y = 0; y < h; y++) {
      for (x = 0; x < w; x++) {
        if (d[(y * w + x) * 4 + 3] > 8) {
          if (x < x0) { x0 = x; } if (x > x1) { x1 = x; } if (y < y0) { y0 = y; } if (y > y1) { y1 = y; }
        }
      }
    }
    if (x1 < 0) { return cv; }
    out = document.createElement('canvas');
    out.width = x1 - x0 + 1; out.height = y1 - y0 + 1;
    out.getContext('2d').drawImage(cv, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
    return out;
  }

  function looksWhiteBacked(im) {
    var cv = document.createElement('canvas'), c, w, h, d, i, pts, opaque = true;
    w = Math.min(im.naturalWidth, 64); h = Math.min(im.naturalHeight, 64);
    if (!w || !h) { return false; }
    cv.width = w; cv.height = h; c = cv.getContext('2d', { willReadFrequently: true }); c.drawImage(im, 0, 0, w, h);
    d = c.getImageData(0, 0, w, h).data;
    for (i = 3; i < d.length; i += 4) { if (d[i] < 250) { opaque = false; break; } }
    pts = [0, (w - 1) * 4, (h - 1) * w * 4, ((h - 1) * w + w - 1) * 4];
    return opaque && d[pts[0]] > 232 && d[pts[0] + 1] > 232 && d[pts[0] + 2] > 232 && d[pts[1]] > 232 && d[pts[2]] > 232 && d[pts[3]] > 232;
  }

  /* Shrink the chosen logo so it stays small on the phone, then keep it as a PNG */
  function processLogo() {
    var im = CF.src, max = 400, work = 1024, cv, c, s, out = '', tries = 0, f, small, sc;
    if (!im) { return; }
    s = Math.min(1, work / Math.max(im.naturalWidth, im.naturalHeight));
    cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(im.naturalWidth * s));
    cv.height = Math.max(1, Math.round(im.naturalHeight * s));
    c = cv.getContext('2d', { willReadFrequently: true });
    c.drawImage(im, 0, 0, cv.width, cv.height);
    if (el.chWhite.checked) { clearWhite(c, cv.width, cv.height); }
    cv = trimCanvas(cv);
    while (tries < 4) {
      f = Math.min(1, max / Math.max(cv.width, cv.height));
      small = document.createElement('canvas');
      small.width = Math.max(1, Math.round(cv.width * f));
      small.height = Math.max(1, Math.round(cv.height * f));
      sc = small.getContext('2d');
      sc.drawImage(cv, 0, 0, small.width, small.height);
      out = small.toDataURL('image/png');
      if (out.length <= 220000) { break; }
      max = Math.round(max * 0.75);
      tries++;
    }
    CF.logo = out;
    setLogoPreview();
  }

  function onLogoFile() {
    var f = el.chFile.files && el.chFile.files[0], im, url, U = window.URL || window.webkitURL;
    if (!f) { return; }
    if (!/^image\//.test(f.type)) { chMsg('Choose an image file, such as a PNG or JPG.'); return; }
    if (CF.url) { U.revokeObjectURL(CF.url); CF.url = ''; }
    url = U.createObjectURL(f);
    CF.url = url;
    im = new Image();
    im.onload = function () {
      CF.src = im;
      el.chWhite.checked = looksWhiteBacked(im);
      processLogo();
      chMsg(el.chWhite.checked ? 'This logo has a white background, so it was removed. Untick the box below to keep it.' : '');
    };
    im.onerror = function () { chMsg('That image could not be opened. Try a PNG or JPG.'); };
    im.src = url;
  }

  function readChurch() {
    return {
      id: CF.id || ('ch-' + new Date().getTime()),
      name: trim(el.chName.value), line2: trim(el.chLine2.value), slogan: trim(el.chSlogan.value),
      time: trim(el.chTime.value), venue: trim(el.chVenue.value),
      contact: { fb: trim(el.chFb.value), phone: trim(el.chPhone.value), email: trim(el.chEmail.value), web: trim(el.chWeb.value) },
      bars: [el.chC0.value, el.chC1.value, el.chC2.value], logo: CF.logo, badge: el.chBadge.checked
    };
  }

  function afterChurchSaved(c, isNew, wasSetup) {
    if (isNew) { S.cid = c.id; }
    savePrefs();
    fillSelects();
    renderChurches();
    if (wasSetup) { show('flyer'); } else { show('churches'); }
  }

  function saveChurch() {
    var c = readChurch(), i, isNew = !CF.id, prev = S.churches.slice(0), wasSetup = CF.mode === 'setup';
    if (!c.name) { chMsg('Add the church name.'); el.chName.focus(); return; }
    if (!c.time) { chMsg('Add the service time.'); el.chTime.focus(); return; }
    if (!c.venue) { chMsg('Add the venue.'); el.chVenue.focus(); return; }
    if (isNew && S.churches.length >= MAXC) { chMsg('You can keep up to ' + MAXC + ' churches. Delete one first.'); return; }
    if (isNew) { S.churches.push(c); }
    else { for (i = 0; i < S.churches.length; i++) { if (S.churches[i].id === CF.id) { S.churches[i] = c; } } }
    if (!save(KEY_C, { v: 1, list: S.churches })) {
      S.churches = prev;
      chMsg('Could not save. Storage may be full or blocked. A smaller logo may help.');
      return;
    }
    afterChurchSaved(c, isNew, wasSetup);
  }

  function useAsikafo() {
    var c = clone(ASIKAFO);
    S.churches = [c];
    if (!save(KEY_C, { v: 1, list: S.churches })) { S.churches = []; chMsg('Could not save. Storage may be full or blocked.'); return; }
    afterChurchSaved(c, true, true);
  }

  function onChurchList(e) {
    var b = up(e.target, 'data-a', el.chList), a, id, c, i, prev;
    if (!b) { return; }
    a = b.getAttribute('data-a'); id = b.getAttribute('data-id'); c = getC(id);
    if (a === 'use') { S.cid = id; savePrefs(); fillSelects(); renderChurches(); }
    else if (a === 'edit') { openChurch(c, 'edit'); }
    else if (a === 'del') {
      if (!window.confirm('Delete ' + c.name + '? Its details and logo will be removed from this phone.')) { return; }
      prev = S.churches.slice(0);
      for (i = S.churches.length - 1; i >= 0; i--) { if (S.churches[i].id === id) { S.churches.splice(i, 1); } }
      if (!save(KEY_C, { v: 1, list: S.churches })) { S.churches = prev; return; }
      if (S.cid === id) { S.cid = S.churches[0].id; }
      savePrefs(); fillSelects(); renderChurches();
    }
  }

  /* ---------- Template Maker ---------- */
  var STEPS = ['Name and mood', 'Colours', 'Background', 'Curve', 'Info bar', 'Test and save'];
  var M = { step: 0, t: null, editing: null, o: 'p', sample: 'typical' };

  function openMaker(src, mode) {
    M.t = clone(src || BUILTIN);
    M.t.built = false;
    M.editing = mode === 'edit' ? src.id : null;
    if (!src) { M.t.name = ''; }
    if (mode === 'dup') { M.t.name = src.name + ' copy'; }
    M.step = 0; M.sample = 'typical'; M.o = S.o;
    el.mkMsg.textContent = '';
    show('maker');
    body();
    refreshMk();
  }

  function sampleData() {
    var d = nextSunday(), s = M.sample;
    return {
      date: d, dateText: dateText(d),
      title: s === 'long' ? 'Walking in Faith, Hope and Love Through Every Season of Life and Ministry in Our Generation' : s === 'short' ? 'Grace' : 'The Power of Prayer',
      speaker: s === 'long' ? 'Reverend Doctor Emmanuel Kwabena Owusu-Ansah' : s === 'short' ? 'Eli' : 'Elder Kwame Mensah',
      scripture: s === 'long' ? '2 Corinthians 5:17-21 and Romans 8:28-39' : s === 'short' ? 'John 3:16' : 'Jeremiah 33:10'
    };
  }

  function chip(k, v, label, cur) {
    return '<button type="button" class="chip" data-k="' + k + '" data-v="' + v + '" aria-pressed="' + (cur === v ? 'true' : 'false') + '">' + label + '</button>';
  }
  function colorRow(k, label, hint) {
    return '<label for="c-' + k + '">' + label + ' <small>' + hint + '</small></label><input id="c-' + k + '" type="color" data-k="colors.' + k + '" value="' + M.t.colors[k] + '">';
  }

  function body() {
    var t = M.t, s = M.step, h = '', i, p;
    if (s === 0) {
      h = '<label for="mk-name">Template name</label><input id="mk-name" type="text" data-k="name" autocomplete="off" value="' + esc(t.name) + '" placeholder="e.g. December 2026">' +
        '<p class="hint" style="margin-top:12px">Pick a mood to start from. You can change every colour next.</p><div class="chips">';
      for (i = 0; i < PRESETS.length; i++) {
        p = PRESETS[i];
        h += '<button type="button" class="chip" data-preset="' + i + '"><span class="dots"><i style="background:' + p[1] + '"></i><i style="background:' + p[2] + '"></i><i style="background:' + p[3] + '"></i></span>' + p[0] + '</button>';
      }
      h += '</div>';
    } else if (s === 1) {
      h = colorRow('main', 'Main colour', 'titles, panels') + colorRow('dark', 'Dark colour', 'background, venue block') + colorRow('accent', 'Accent colour', 'date block, highlights');
    } else if (s === 2) {
      h = '<div class="chips">' + chip('bg', 'gradient', 'Gradient', t.bg) + chip('bg', 'solid', 'Solid', t.bg) + chip('bg', 'rings', 'Rings', t.bg) + chip('bg', 'dots', 'Dots', t.bg) + chip('bg', 'logo', 'Faded logo', t.bg) + '</div>';
    } else if (s === 3) {
      h = '<div class="chips">' + chip('curve.shape', 'arc', 'Arc', t.curve.shape) + chip('curve.shape', 'wave', 'Wave', t.curve.shape) + chip('curve.shape', 'slant', 'Slant', t.curve.shape) + '</div>' +
        '<label for="mk-depth">Depth: <span id="mk-dv">' + t.curve.depth + '</span></label><input id="mk-depth" type="range" min="0" max="100" step="5" data-k="curve.depth" value="' + t.curve.depth + '">';
    } else if (s === 4) {
      h = '<div class="chips">' + chip('bar', 'blocks', 'Coloured blocks', t.bar) + chip('bar', 'single', 'Single bar', t.bar) + '</div>';
    } else {
      h = '<p class="hint">Try each sample, in all three shapes, to see if the text fits.</p><div class="chips">' + chip('@sample', 'typical', 'Typical', M.sample) + chip('@sample', 'long', 'Very long title', M.sample) + chip('@sample', 'short', 'Very short name', M.sample) + '</div>';
    }
    el.mkBody.innerHTML = h;
  }

  function setK(k, v) {
    var o = M.t, parts, i;
    if (k === '@sample') { M.sample = v; return; }
    parts = k.split('.');
    for (i = 0; i < parts.length - 1; i++) { o = o[parts[i]]; }
    o[parts[parts.length - 1]] = v;
  }

  function adviceFor(step, t, warns) {
    var a = [], rm = ratio('#FFFFFF', t.colors.main), ra = ratio('#FFFFFF', t.colors.accent), i, nm, dupe = false, lg = logoOf(curChurch());
    if (step === 0) {
      nm = trim(t.name).toLowerCase();
      for (i = 0; i < S.templates.length; i++) { if (S.templates[i].name.toLowerCase() === nm && S.templates[i].id !== M.editing) { dupe = true; } }
      if (!nm) { a.push('Give the template a name, for example the month and year.'); }
      else if (dupe) { a.push('You already have a template with this name. Use a different name so you can tell them apart.'); }
      else { a.push('Good name. A month and year makes it easy to find later.'); }
      a.push('A mood only sets the colours. You can change them in the next step.');
    } else if (step === 1) {
      if (rm < 4.5) { a.push('Watch out: white text on your main colour is hard to read (' + rm.toFixed(1) + ' to 1). Choose a darker main colour.'); }
      if (ra < 4.5) { a.push('Watch out: white text on the accent colour, used in the date block, is hard to read. Choose a darker accent.'); }
      if (ratio(t.colors.main, t.colors.dark) < 1.25) { a.push('Main and dark are almost the same, so the background will look flat.'); }
      if (ratio(t.colors.accent, t.colors.dark) < 2) { a.push('The accent may blend into the dark colour behind it.'); }
      if (!a.length) { a.push('Contrast looks good for reading on a phone.'); }
    } else if (step === 2) {
      a.push(t.bg === 'solid' ? 'Solid is the plainest and easiest to read.' : t.bg === 'gradient' ? 'A gradient adds depth without distracting from the text.' :
        t.bg === 'rings' ? 'Rings are a subtle pattern that stays out of the way of the text.' : t.bg === 'dots' ? 'Dots work best with mid to dark colours.' :
        (lg.ok ? 'The faded logo is kept very light so the text stays clear.' : 'Add a logo for this church in Churches to see the faded logo. Until then rings are shown.'));
      a.push('Photo backgrounds are not available yet.');
    } else if (step === 3) {
      if (t.curve.depth > 80) { a.push('Watch out: a very deep curve takes space from the title. Test a long title in the last step.'); }
      if (t.curve.depth < 15) { a.push('A very shallow curve looks almost flat.'); }
      a.push(t.curve.shape === 'wave' ? 'Waves feel lively but need more room at the sides.' : t.curve.shape === 'slant' ? 'A slant is bold and modern.' : 'An arc is calm and classic.');
    } else if (step === 4) {
      a.push(t.bar === 'blocks' ? 'Coloured blocks make the date stand out.' : 'A single bar is calmer. It suits busy backgrounds.');
    } else {
      if (!trim(t.name)) { a.push('Name the template before saving.'); }
      for (i = 0; i < warns.length; i++) { a.push('Watch out: ' + warns[i]); }
      if (!warns.length) { a.push('Everything fits with this sample. Try the other samples and the other shapes too.'); }
    }
    return a;
  }

  function refreshMk() {
    var warns, adv, h = '', i, ch = curChurch();
    drawFlyer(mkCanvas, M.t, M.o, sampleData(), ch);
    warns = notes.slice();
    adv = adviceFor(M.step, M.t, warns);
    for (i = 0; i < adv.length; i++) { h += '<li>' + esc(adv[i]) + '</li>'; }
    el.mkAdvice.innerHTML = '<h3>Advice</h3><ul>' + h + '</ul>';
    el.mkStep.textContent = 'Step ' + (M.step + 1) + ' of ' + STEPS.length + ': ' + STEPS[M.step];
    el.mkBack.disabled = M.step === 0;
    el.mkNext.hidden = M.step === STEPS.length - 1;
    el.mkSave.hidden = M.step !== STEPS.length - 1;
    pressShape([el.mop, el.mos, el.mol], M.o);
  }

  function onMk(e) {
    var n = up(e.target, 'data-preset', el.mkBody), k, v, p;
    if (e.type === 'click' && n) {
      p = PRESETS[+n.getAttribute('data-preset')];
      M.t.colors = { main: p[1], dark: p[2], accent: p[3] };
      body(); refreshMk();
      return;
    }
    n = up(e.target, 'data-k', el.mkBody);
    if (!n) { return; }
    k = n.getAttribute('data-k');
    if (e.type === 'click') {
      v = n.getAttribute('data-v');
      if (v === null) { return; }
      setK(k, v); body(); refreshMk();
    } else if (n.getAttribute('data-v') === null) {
      v = n.value;
      setK(k, k === 'curve.depth' ? +v : v);
      if (k === 'curve.depth') { $('mk-dv').textContent = v; }
      refreshMk();
    }
  }

  function shuffle() {
    var p = PRESETS[rand(PRESETS.length)], bgs = logoOf(curChurch()).ok ? BGS : BGS.slice(0, 4);
    M.t.colors = { main: p[1], dark: p[2], accent: p[3] };
    M.t.bg = bgs[rand(bgs.length)];
    M.t.curve.shape = SHAPES[rand(3)];
    M.t.curve.depth = 20 + 5 * rand(13);
    M.t.bar = rand(2) ? 'single' : 'blocks';
    body(); refreshMk();
  }

  function saveMk() {
    var t = M.t, i, nm = trim(t.name), isNew = !M.editing;
    if (!nm) { M.step = 0; body(); refreshMk(); el.mkMsg.textContent = 'Give the template a name first.'; return; }
    t.name = nm;
    if (isNew) { t.id = 'tpl-' + new Date().getTime(); S.templates.push(t); }
    else { for (i = 0; i < S.templates.length; i++) { if (S.templates[i].id === M.editing) { t.id = M.editing; S.templates[i] = t; } } }
    if (!save(KEY_T, { v: 1, list: S.templates })) {
      if (isNew) { S.templates.pop(); }
      el.mkMsg.textContent = 'Could not save. Storage may be full or blocked.';
      return;
    }
    S.tid = t.id;
    savePrefs();
    fillSelects();
    renderList();
    show('templates');
  }

  function onList(e) {
    var b = up(e.target, 'data-a', el.list), a, id, t, i;
    if (!b) { return; }
    a = b.getAttribute('data-a'); id = b.getAttribute('data-id'); t = getT(id);
    if (a === 'use') { S.tid = id; savePrefs(); fillSelects(); renderList(); }
    else if (a === 'dup') { openMaker(t, 'dup'); }
    else if (a === 'edit') { openMaker(t, 'edit'); }
    else if (a === 'del') {
      if (!window.confirm('Delete the template "' + t.name + '"? Flyers made with it can no longer be recreated.')) { return; }
      for (i = S.templates.length - 1; i >= 0; i--) { if (S.templates[i].id === id) { S.templates.splice(i, 1); } }
      save(KEY_T, { v: 1, list: S.templates });
      if (S.tid === id) { S.tid = BUILTIN.id; }
      savePrefs(); fillSelects(); renderList();
    }
  }

  /* ---------- Start ---------- */
  function redraw() {
    if (!el.vMk.hidden) { refreshMk(); } else if (!el.vFlyer.hidden) { render(); }
  }
  var timer = null;
  function schedule() {
    if (timer) { clearTimeout(timer); }
    timer = setTimeout(redraw, 80);
  }

  function loadFonts() {
    var specs = ['400 30px Poppins', '500 30px Poppins', '700 30px Poppins', 'italic 400 30px Poppins'];
    if (!document.fonts || !document.fonts.load) { return Promise.resolve(); }
    return Promise.all(specs.map(function (s) { return document.fonts.load(s); }));
  }

  /* Bring data over from the Asikafo Flyer Generator keys. The old keys are left in place. */
  function loadData() {
    var storedC = load(KEY_C, null), storedT, oldT, p, oldP, hadOld = has(OLD_T) || has(OLD_P);
    if (storedC && storedC.list) {
      S.churches = storedC.list.map(normC).filter(function (c) { return !!c; });
    } else if (hadOld) {
      S.churches = [clone(ASIKAFO)];
      save(KEY_C, { v: 1, list: S.churches });
    }
    storedT = has(KEY_T) ? load(KEY_T, { list: [] }) : null;
    if (!storedT) {
      oldT = load(OLD_T, { list: [] });
      storedT = oldT && oldT.list ? { v: 1, list: oldT.list.filter(validT) } : { v: 1, list: [] };
      if (storedT.list.length) { save(KEY_T, storedT); }
    }
    S.templates = (storedT && storedT.list ? storedT.list : []).filter(validT);
    p = has(KEY_P) ? load(KEY_P, {}) : null;
    if (!p) { oldP = load(OLD_P, {}); p = { tid: oldP.tid, o: oldP.o }; }
    S.tid = getT(p.tid).id;
    S.cid = S.churches.length ? getC(p.cid).id : '';
    S.o = GEO[p.o] ? p.o : 'p';
  }

  function init() {
    loadData();
    el.ver.textContent = 'Version ' + VERSION;

    el.date.value = ymd(nextSunday());
    el.date.addEventListener('input', schedule);
    el.title.addEventListener('input', schedule);
    el.speaker.addEventListener('input', schedule);
    el.scripture.addEventListener('input', schedule);
    el.btn.addEventListener('click', download);
    el.tpl.addEventListener('change', function () { S.tid = el.tpl.value; savePrefs(); render(); });
    el.church.addEventListener('change', function () { S.cid = el.church.value; savePrefs(); renderChurches(); render(); });
    el.op.addEventListener('click', function () { setShape('p'); });
    el.os.addEventListener('click', function () { setShape('s'); });
    el.ol.addEventListener('click', function () { setShape('l'); });
    el.tabF.addEventListener('click', function () { show('flyer'); });
    el.tabT.addEventListener('click', function () { renderList(); show('templates'); });
    el.tabC.addEventListener('click', function () { renderChurches(); show('churches'); });
    el.tplNew.addEventListener('click', function () { openMaker(null, 'new'); });
    el.list.addEventListener('click', onList);
    el.mkBody.addEventListener('click', onMk);
    el.mkBody.addEventListener('input', onMk);
    el.mkBack.addEventListener('click', function () { if (M.step > 0) { M.step--; body(); refreshMk(); } });
    el.mkNext.addEventListener('click', function () { if (M.step < STEPS.length - 1) { M.step++; body(); refreshMk(); } });
    el.mkSave.addEventListener('click', saveMk);
    el.mkShuffle.addEventListener('click', shuffle);
    el.mkCancel.addEventListener('click', function () { renderList(); show('templates'); });
    el.mop.addEventListener('click', function () { M.o = 'p'; refreshMk(); });
    el.mos.addEventListener('click', function () { M.o = 's'; refreshMk(); });
    el.mol.addEventListener('click', function () { M.o = 'l'; refreshMk(); });

    el.chList.addEventListener('click', onChurchList);
    el.chNew.addEventListener('click', function () { openChurch(null, 'new'); });
    el.chFile.addEventListener('change', onLogoFile);
    el.chWhite.addEventListener('change', processLogo);
    el.chClear.addEventListener('click', function () { CF.logo = ''; CF.src = null; el.chFile.value = ''; chMsg(''); setLogoPreview(); });
    el.chSave.addEventListener('click', saveChurch);
    el.chCancel.addEventListener('click', function () { renderChurches(); show('churches'); });
    el.chAsikafo.addEventListener('click', useAsikafo);

    fillSelects();
    renderList();
    renderChurches();
    if (S.churches.length) {
      setShape(S.o);
      show('flyer');
    } else {
      openChurch(null, 'setup');
    }
    loadFonts().then(redraw, redraw);

    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
    }
  }

  init();
  window.HeraldFlyers = { version: VERSION };
})();
