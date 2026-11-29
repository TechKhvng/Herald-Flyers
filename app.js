(function () {
  'use strict';

  var VERSION = '1.1.0';
  var KEY_T = 'asikafo-flyer-templates-v1';
  var KEY_P = 'asikafo-flyer-prefs-v1';
  var INK = '#0F1B33', MUTE = '#4A5B7C', HINT = '#B8C3DA', PALE = '#BFD3F5';
  var TRI = ['#2F6FE4', '#FFFFFF', '#C8202A'];
  var BGS = ['gradient', 'solid', 'rings', 'dots', 'logo'];
  var SHAPES = ['arc', 'wave', 'slant'];
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  var FIXED = {
    church: 'THE APOSTOLIC CHURCH-GHANA',
    district: 'CAPE COAST DISTRICT \u00B7 ASIKAFO ASSEMBLY',
    slogan: 'Belting the globe with the Gospel',
    label: 'SUNDAY SERVICE',
    time: '8:30 AM \u2013 11:30 AM',
    venue: 'Asikafo Assembly Auditorium',
    footer: [],
    logo: 'assets/church-logo.png'
  };

  var BUILTIN = { id: 'blue-dawn', name: 'Blue Dawn', built: true, colors: { main: '#0B3C8C', dark: '#071F4A', accent: '#C8202A' }, bg: 'rings', curve: { shape: 'arc', depth: 60 }, bar: 'blocks' };

  var PRESETS = [
    ['Blue Dawn', '#0B3C8C', '#071F4A', '#C8202A'],
    ['Midnight', '#1B2A5A', '#0B1230', '#D6303C'],
    ['Ocean', '#0B5C8E', '#062F4D', '#C8202A'],
    ['Royal', '#2A2F9A', '#15195E', '#C8202A'],
    ['Forest', '#0F5A3A', '#08301F', '#C8202A']
  ];

  /* Layout numbers for each shape: p = portrait, l = landscape */
  var GEO = {
    p: { W: 1080, H: 1350, vert: false, len: 1080, edge: 540, big: 1350, k: 1, ringX: 930, ringY: 220, wmCx: 540, wmCy: 420, wm: 760,
      logoCx: 540, logoCy: 146, logoBox: 180, tx: 540, ta: 'center', nameY: 276, nameMax: 42, nameW: 960, distY: 320, distSize: 26, slogY: 362, slogSize: 28,
      pill: { x: 375, y: 388, w: 330, h: 46 }, pillY: 412,
      cx: 540, dW: 900, labelY: 580, titleCy: 730, titleMax: 72, titleMin: 40, divY: 876, spkL: 925, spkY: 974, spkMax: 54, scrL: 1030, scrY: 1078, scrMax: 46,
      bar: { y: 1140, h: 130, w: [350, 290, 440], val: 38 }, foot: { y: 1270, h: 80, cy: 1304, triY: 1338, triH: 12 } },
    l: { W: 1600, H: 900, vert: true, len: 710, edge: 720, big: 1600, k: 1.667, ringX: 260, ringY: 650, wmCx: 330, wmCy: 400, wm: 640,
      logoCx: 145, logoCy: 139, logoBox: 150, tx: 70, ta: 'left', nameY: 270, nameMax: 38, nameW: 560, distY: 312, distSize: 24, slogY: 352, slogSize: 26,
      pill: { x: 70, y: 392, w: 300, h: 44 }, pillY: 414,
      cx: 1160, dW: 780, labelY: 100, titleCy: 280, titleMax: 64, titleMin: 36, divY: 450, spkL: 500, spkY: 545, spkMax: 46, scrL: 600, scrY: 645, scrMax: 40,
      bar: { y: 710, h: 120, w: [520, 440, 640], val: 36 }, foot: { y: 830, h: 70, cy: 856, triY: 890, triH: 10 } }
  };

  var LAYERS = ['background', 'tricolor', 'header', 'curve', 'details', 'infobar', 'footer'];

  /* ---------- Small helpers ---------- */
  function $(id) { return document.getElementById(id); }
  function trim(s) { return String(s).replace(/^\s+|\s+$/g, ''); }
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
  function ordinal(n) {
    var v = n % 100, r = n % 10;
    if (v >= 11 && v <= 13) { return n + 'th'; }
    return n + (r === 1 ? 'st' : r === 2 ? 'nd' : r === 3 ? 'rd' : 'th');
  }
  function dateText(d) { return ordinal(d.getDate()) + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear(); }

  function lum(h) {
    function f(v) { v = v / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
    return 0.2126 * f(parseInt(h.substr(1, 2), 16)) + 0.7152 * f(parseInt(h.substr(3, 2), 16)) + 0.0722 * f(parseInt(h.substr(5, 2), 16));
  }
  function ratio(a, b) {
    var x = lum(a), y = lum(b);
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  }

  function load(key, def) { try { var s = localStorage.getItem(key); return s ? JSON.parse(s) : def; } catch (e) { return def; } }
  function save(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); return true; } catch (e) { return false; } }

  function validT(t) {
    var hex = /^#[0-9a-f]{6}$/i;
    return !!(t && typeof t.id === 'string' && typeof t.name === 'string' && t.colors && hex.test(t.colors.main) && hex.test(t.colors.dark) &&
      hex.test(t.colors.accent) && t.curve && typeof t.curve.depth === 'number' && SHAPES.indexOf(t.curve.shape) > -1 &&
      BGS.indexOf(t.bg) > -1 && (t.bar === 'blocks' || t.bar === 'single'));
  }

  function up(node, attr, root) {
    while (node && node !== root) {
      if (node.getAttribute && node.getAttribute(attr) !== null) { return node; }
      node = node.parentNode;
    }
    return null;
  }

  /* ---------- State ---------- */
  var S = { templates: [], tid: BUILTIN.id, o: 'p' };
  var notes = [], infos = [];
  var logo = { img: new Image(), ok: null };
  var el = {
    date: $('f-date'), title: $('f-title'), speaker: $('f-speaker'), scripture: $('f-scripture'),
    notes: $('notes'), msg: $('msg'), btn: $('btn-download'), tpl: $('f-template'),
    op: $('o-p'), ol: $('o-l'), vFlyer: $('view-flyer'), vTpl: $('view-templates'), vMk: $('view-maker'),
    tabF: $('tab-flyer'), tabT: $('tab-templates'), list: $('tpl-list'), tplNew: $('tpl-new'),
    mkBody: $('mk-body'), mkStep: $('mk-step'), mkAdvice: $('mk-advice'), mkBack: $('mk-back'), mkNext: $('mk-next'),
    mkSave: $('mk-save'), mkShuffle: $('mk-shuffle'), mkCancel: $('mk-cancel'), mkMsg: $('mk-msg'), mop: $('mo-p'), mol: $('mo-l')
  };
  var canvas = $('flyer'), mkCanvas = $('mk-canvas');

  function allT() { return [BUILTIN].concat(S.templates); }
  function getT(id) {
    var a = allT(), i;
    for (i = 0; i < a.length; i++) { if (a[i].id === id) { return a[i]; } }
    return BUILTIN;
  }
  function savePrefs() { save(KEY_P, { v: 1, tid: S.tid, o: S.o }); }

  /* ---------- Text helpers ---------- */
  function font(w, s, it) { return (it ? 'italic ' : '') + w + ' ' + s + 'px Poppins, Arial, sans-serif'; }
  function txt(c, s, x, y, color, f, align) {
    c.font = f; c.fillStyle = color; c.textAlign = align || 'center'; c.textBaseline = 'middle';
    c.fillText(s, x, y);
  }
  function fit(c, text, w, maxW, max, min) {
    var s;
    for (s = max; s >= min; s -= 2) {
      c.font = font(w, s);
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
    background: function (c, t, g) {
      var cl = t.colors, gr, r, x, y, row, w, h;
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
      if (t.bg === 'rings' || (t.bg === 'logo' && !logo.ok)) {
        for (r = 300; r <= 460; r += 80) { c.beginPath(); c.arc(g.ringX, g.ringY, r, 0, Math.PI * 2); c.stroke(); }
      } else if (t.bg === 'dots') {
        row = 0;
        for (y = 40; y < g.H; y += 60) {
          for (x = (row % 2 ? 70 : 40); x < g.W; x += 60) { c.beginPath(); c.arc(x, y, 4, 0, Math.PI * 2); c.fill(); }
          row++;
        }
      } else if (t.bg === 'logo') {
        r = Math.min(g.wm / logo.img.width, g.wm / logo.img.height);
        w = logo.img.width * r; h = logo.img.height * r;
        c.globalAlpha = 0.08;
        c.drawImage(logo.img, g.wmCx - w / 2, g.wmCy - h / 2, w, h);
      }
      c.restore();
    },

    tricolor: function (c, t, g) {
      var w = g.W / 3, i;
      for (i = 0; i < 3; i++) { c.fillStyle = TRI[i]; c.fillRect(i * w, 0, w, 20); }
    },

    header: function (c, t, g) {
      var F = FIXED, x = g.logoCx, y = g.logoCy, b = g.logoBox, r, f;
      if (logo.ok) {
        r = Math.min(b / logo.img.width, b / logo.img.height);
        c.drawImage(logo.img, x - logo.img.width * r / 2, y - logo.img.height * r / 2, logo.img.width * r, logo.img.height * r);
      } else {
        c.strokeStyle = '#FFFFFF';
        c.lineWidth = 6;
        c.beginPath(); c.arc(x, y, b * 0.44, 0, Math.PI * 2); c.stroke();
        txt(c, 'a', x, y + b * 0.035, '#FFFFFF', font(700, Math.round(b * 0.6)));
        if (logo.ok === false) { infos.push('Church logo not added yet. Save it as assets/church-logo.png.'); }
      }
      f = fit(c, F.church, 700, g.nameW, g.nameMax, 28);
      txt(c, F.church, g.tx, g.nameY, '#FFFFFF', font(700, f.size), g.ta);
      f = fit(c, F.district, 500, g.nameW, g.distSize, 16);
      txt(c, F.district, g.tx, g.distY, PALE, font(500, f.size), g.ta);
      txt(c, F.slogan, g.tx, g.slogY, '#FFFFFF', font(400, g.slogSize, true), g.ta);
      rr(c, g.pill.x, g.pill.y, g.pill.w, g.pill.h, g.pill.h / 2, t.colors.accent);
      txt(c, F.label, g.pill.x + g.pill.w / 2, g.pillY, '#FFFFFF', font(500, 24));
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
      var cl = t.colors, ft, lh, y0, i, fs;
      txt(c, 'This Sunday\u2019s message', g.cx, g.labelY, cl.accent, font(500, 28));

      if (d.title) {
        ft = fitTitle(c, d.title, g.dW, 3, g.titleMax, g.titleMin);
        lh = ft.size * 1.2;
        y0 = g.titleCy - (ft.lines.length - 1) * lh / 2;
        for (i = 0; i < ft.lines.length; i++) { txt(c, ft.lines[i], g.cx, y0 + i * lh, cl.main, font(700, ft.size)); }
        if (!ft.fits) { notes.push('The sermon title is too long to fit. Please shorten it.'); }
      } else {
        txt(c, 'Sermon title', g.cx, g.titleCy, HINT, font(700, 56));
        notes.push('Add the sermon title.');
      }

      rr(c, g.cx - 45, g.divY, 90, 6, 3, cl.accent);

      txt(c, 'Speaker', g.cx, g.spkL, MUTE, font(400, 24));
      if (d.speaker) {
        fs = fit(c, d.speaker, 500, g.dW, g.spkMax, 28);
        txt(c, d.speaker, g.cx, g.spkY, INK, font(500, fs.size));
        if (!fs.fits) { notes.push('The speaker name is too long to fit. Please shorten it.'); }
      } else {
        txt(c, 'Speaker name', g.cx, g.spkY, HINT, font(500, 46));
        notes.push('Add the speaker.');
      }

      txt(c, 'Scripture', g.cx, g.scrL, MUTE, font(400, 24));
      if (d.scripture) {
        fs = fit(c, d.scripture, 500, g.dW, g.scrMax, 26);
        txt(c, d.scripture, g.cx, g.scrY, cl.main, font(500, fs.size));
        if (!fs.fits) { notes.push('The scripture is too long to fit. Please shorten it.'); }
      } else {
        txt(c, 'Book 1:1', g.cx, g.scrY, HINT, font(500, 40));
        notes.push('Add the scripture.');
      }
    },

    infobar: function (c, t, g, d) {
      var cl = t.colors, B = g.bar, x = 0, i, b, fs;
      var blocks = [
        { l: 'Date', v: d.dateText || 'Pick a date', bg: cl.accent },
        { l: 'Time', v: FIXED.time, bg: cl.main },
        { l: 'Venue', v: FIXED.venue, bg: cl.dark }
      ];
      for (i = 0; i < 3; i++) {
        b = blocks[i];
        c.fillStyle = t.bar === 'single' ? cl.dark : b.bg;
        c.fillRect(x, B.y, B.w[i], B.h);
        if (t.bar === 'single' && i > 0) { c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(x, B.y + 18, 3, B.h - 36); }
        txt(c, b.l, x + 28, B.y + B.h * 0.26, '#EAF0FC', font(400, 22), 'left');
        fs = fit(c, b.v, 500, B.w[i] - 52, B.val, 22);
        txt(c, b.v, x + 28, B.y + B.h * 0.66, '#FFFFFF', font(500, fs.size), 'left');
        x += B.w[i];
      }
    },

    footer: function (c, t, g) {
      var F = g.foot, lines = FIXED.footer, n = lines.length, lh = 32, y0, i, fs, w = g.W / 3;
      c.fillStyle = t.colors.dark;
      c.fillRect(0, F.y, g.W, F.h);
      for (i = 0; i < 3; i++) { c.fillStyle = TRI[i]; c.fillRect(i * w, F.triY, w, F.triH); }
      if (!n) { infos.push('Footer contact lines are not set yet.'); return; }
      y0 = F.cy - (n - 1) * lh / 2;
      for (i = 0; i < n; i++) {
        fs = fit(c, lines[i], 400, g.W - 80, 24, 16);
        txt(c, lines[i], g.W / 2, y0 + i * lh, '#FFFFFF', font(400, fs.size));
      }
    }
  };

  function drawFlyer(cv, t, o, d) {
    var g = GEO[o], c = cv.getContext('2d'), i;
    cv.width = g.W;
    cv.height = g.H;
    notes = [];
    infos = [];
    for (i = 0; i < LAYERS.length; i++) { L[LAYERS[i]](c, t, g, d); }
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
    var d = readFields();
    drawFlyer(canvas, getT(S.tid), S.o, d);
    if (!d.date) { notes.push('Pick the service date.'); }
    showNotes();
    return d;
  }

  function setShape(o) {
    S.o = o;
    el.op.setAttribute('aria-pressed', o === 'p' ? 'true' : 'false');
    el.ol.setAttribute('aria-pressed', o === 'l' ? 'true' : 'false');
    savePrefs();
    render();
  }

  function fillSelect() {
    var a = allT(), i, op;
    el.tpl.innerHTML = '';
    for (i = 0; i < a.length; i++) {
      op = document.createElement('option');
      op.value = a[i].id;
      op.textContent = a[i].name;
      if (a[i].id === S.tid) { op.selected = true; }
      el.tpl.appendChild(op);
    }
    el.tpl.value = S.tid;
  }

  function say(s) { el.msg.textContent = s; }

  function download() {
    var d = render();
    if (!d.date) { say('Pick the service date first.'); return; }
    say('Making your flyer\u2026');
    try {
      canvas.toBlob(function (blob) {
        if (!blob) { say('The flyer could not be made. Please try again.'); return; }
        var a = document.createElement('a'), url = URL.createObjectURL(blob);
        a.href = url;
        a.download = 'Asikafo-Flyer-' + ymd(d.date) + (S.o === 'l' ? '-landscape' : '') + '.jpg';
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
  function show(v) {
    el.vFlyer.hidden = v !== 'flyer';
    el.vTpl.hidden = v !== 'templates';
    el.vMk.hidden = v !== 'maker';
    if (v === 'flyer') { el.tabF.setAttribute('aria-current', 'page'); el.tabT.removeAttribute('aria-current'); render(); }
    else { el.tabT.setAttribute('aria-current', 'page'); el.tabF.removeAttribute('aria-current'); }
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
      h = '<p class="hint">Try each sample, in both shapes, to see if the text fits.</p><div class="chips">' + chip('@sample', 'typical', 'Typical', M.sample) + chip('@sample', 'long', 'Very long title', M.sample) + chip('@sample', 'short', 'Very short name', M.sample) + '</div>';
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
    var a = [], rm = ratio('#FFFFFF', t.colors.main), ra = ratio('#FFFFFF', t.colors.accent), i, nm, dupe = false;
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
        t.bg === 'rings' ? 'Rings echo the globe in the slogan and stay subtle.' : t.bg === 'dots' ? 'Dots work best with mid to dark colours.' :
        (logo.ok ? 'The faded logo is kept very light so the text stays clear.' : 'Add assets/church-logo.png to see the faded logo. Until then rings are shown.'));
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
      if (!warns.length) { a.push('Everything fits with this sample. Try the other samples and the other shape too.'); }
    }
    return a;
  }

  function refreshMk() {
    var warns, adv, h = '', i;
    drawFlyer(mkCanvas, M.t, M.o, sampleData());
    warns = notes.slice();
    adv = adviceFor(M.step, M.t, warns);
    for (i = 0; i < adv.length; i++) { h += '<li>' + esc(adv[i]) + '</li>'; }
    el.mkAdvice.innerHTML = '<h3>Advice</h3><ul>' + h + '</ul>';
    el.mkStep.textContent = 'Step ' + (M.step + 1) + ' of ' + STEPS.length + ': ' + STEPS[M.step];
    el.mkBack.disabled = M.step === 0;
    el.mkNext.hidden = M.step === STEPS.length - 1;
    el.mkSave.hidden = M.step !== STEPS.length - 1;
    el.mop.setAttribute('aria-pressed', M.o === 'p' ? 'true' : 'false');
    el.mol.setAttribute('aria-pressed', M.o === 'l' ? 'true' : 'false');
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
    var p = PRESETS[rand(PRESETS.length)], bgs = logo.ok ? BGS : BGS.slice(0, 4);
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
    fillSelect();
    renderList();
    show('templates');
  }

  function onList(e) {
    var b = up(e.target, 'data-a', el.list), a, id, t, i;
    if (!b) { return; }
    a = b.getAttribute('data-a'); id = b.getAttribute('data-id'); t = getT(id);
    if (a === 'use') { S.tid = id; savePrefs(); fillSelect(); renderList(); }
    else if (a === 'dup') { openMaker(t, 'dup'); }
    else if (a === 'edit') { openMaker(t, 'edit'); }
    else if (a === 'del') {
      if (!window.confirm('Delete the template "' + t.name + '"? Flyers made with it can no longer be recreated.')) { return; }
      for (i = S.templates.length - 1; i >= 0; i--) { if (S.templates[i].id === id) { S.templates.splice(i, 1); } }
      save(KEY_T, { v: 1, list: S.templates });
      if (S.tid === id) { S.tid = BUILTIN.id; }
      savePrefs(); fillSelect(); renderList();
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

  function init() {
    var p = load(KEY_P, {}), stored = load(KEY_T, { list: [] });
    S.templates = (stored && stored.list ? stored.list : []).filter(validT);
    S.tid = getT(p.tid).id;
    S.o = p.o === 'l' ? 'l' : 'p';

    el.date.value = ymd(nextSunday());
    el.date.addEventListener('input', schedule);
    el.title.addEventListener('input', schedule);
    el.speaker.addEventListener('input', schedule);
    el.scripture.addEventListener('input', schedule);
    el.btn.addEventListener('click', download);
    el.tpl.addEventListener('change', function () { S.tid = el.tpl.value; savePrefs(); render(); });
    el.op.addEventListener('click', function () { setShape('p'); });
    el.ol.addEventListener('click', function () { setShape('l'); });
    el.tabF.addEventListener('click', function () { show('flyer'); });
    el.tabT.addEventListener('click', function () { renderList(); show('templates'); });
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
    el.mol.addEventListener('click', function () { M.o = 'l'; refreshMk(); });

    logo.img.onload = function () { logo.ok = true; schedule(); };
    logo.img.onerror = function () { logo.ok = false; schedule(); };
    logo.img.src = FIXED.logo;

    fillSelect();
    renderList();
    setShape(S.o);
    loadFonts().then(redraw, redraw);

    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
    }
  }

  init();
  window.AsikafoFlyer = { version: VERSION };
})();
