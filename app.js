(function () {
  'use strict';

  var VERSION = '1.5.0';
  var PFX = 'herald-flyers-';
  var KEY_T = PFX + 'templates-v1';
  var KEY_P = PFX + 'prefs-v1';
  var KEY_C = PFX + 'churches-v1';
  var OLD_T = 'asikafo-flyer-templates-v1';
  var OLD_P = 'asikafo-flyer-prefs-v1';
  var MAXC = 10;
  var HEX = /^#[0-9a-f]{6}$/i;
  var DEFAULT_BARS = ['#2B2A6B', '#FFFFFF', '#F5A524'];
  var BGS = ['gradient', 'solid', 'rings', 'dots', 'logo'];
  var SHAPES = ['arc', 'wave', 'slant'];
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var SUFFIX = { p: '', s: '-square', l: '-landscape', a4p: '-A4', a4l: '-A4-landscape' };
  var LAYOUT_NAMES = { classic: 'Classic (curved panel)', bold: 'Bold (big title)' };

  /* The Asikafo details, offered as an example and kept for existing users */
  var ASIKAFO = {
    id: 'asikafo', name: 'The Apostolic Church-Ghana', line2: 'Cape Coast District \u00B7 Asikafo Assembly',
    slogan: 'Belting the globe with the Gospel', time: '8:30 AM \u2013 11:30 AM', venue: 'Asikafo Assembly Auditorium',
    contact: { fb: 'The Apostolic Church-Cape Coast Central-Asikafo', phone: '+233595818675', email: 'theapostolicchurchasikafo@gmail.com', web: '' },
    bars: ['#2F6FE4', '#FFFFFF', '#C8202A'], logo: 'assets/church-logo.png', badge: true
  };

  var BUILTIN = { id: 'blue-dawn', name: 'Blue Dawn', built: true, colors: { main: '#0B3C8C', dark: '#071F4A', accent: '#C8202A' }, bg: 'rings', curve: { shape: 'arc', depth: 60 }, bar: 'blocks' };
  var BUILTINS = [
    BUILTIN,
    { id: 'denim', name: 'Denim', built: true, colors: { main: '#2E5C9A', dark: '#122543', accent: '#B45309' }, bg: 'gradient', curve: { shape: 'arc', depth: 60 }, bar: 'blocks' },
    { id: 'foundation', name: 'Foundation', built: true, colors: { main: '#1E3A5F', dark: '#0B1624', accent: '#C2410C' }, bg: 'gradient', curve: { shape: 'arc', depth: 60 }, bar: 'blocks' },
    { id: 'evergreen', name: 'Evergreen', built: true, colors: { main: '#14532D', dark: '#0A2E1A', accent: '#B91C1C' }, bg: 'gradient', curve: { shape: 'arc', depth: 60 }, bar: 'blocks' },
    { id: 'concert', name: 'Concert Night', built: true, colors: { main: '#5B21B6', dark: '#1E0B4B', accent: '#BE185D' }, bg: 'gradient', curve: { shape: 'arc', depth: 60 }, bar: 'blocks' }
  ];

  var PRESETS = [
    ['Blue Dawn', '#0B3C8C', '#071F4A', '#C8202A'],
    ['Midnight', '#1B2A5A', '#0B1230', '#D6303C'],
    ['Ocean', '#0B5C8E', '#062F4D', '#C8202A'],
    ['Royal', '#2A2F9A', '#15195E', '#C8202A'],
    ['Forest', '#0F5A3A', '#08301F', '#C8202A']
  ];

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
  var S = { templates: [], churches: [], tid: BUILTIN.id, cid: '', o: 'p', type: 'sunday', layout: 'classic' };
  var notes = [], infos = [];
  var logoCache = {};
  var PH = { count: 0, people: [] };    /* photos of people: kept in memory only, never saved */
  var NOLOGO = { img: null, ok: false, src: '' };
  var el = {
    fields: $('fields'), count: $('f-count'), people: $('people'), phNote: $('ph-note'), type: $('f-type'), typeHint: $('f-type-hint'), layout: $('f-layout'), rowLayout: $('row-layout'), shape: $('f-shape'), moShape: $('mo-shape'),
    notes: $('notes'), msg: $('msg'), btn: $('btn-download'), tpl: $('f-template'), church: $('f-church'),
    vFlyer: $('view-flyer'), vTpl: $('view-templates'), vMk: $('view-maker'), vChs: $('view-churches'), vCh: $('view-church'),
    tabs: $('tabs'), tabF: $('tab-flyer'), tabT: $('tab-templates'), tabC: $('tab-churches'),
    list: $('tpl-list'), tplNew: $('tpl-new'),
    mkBody: $('mk-body'), mkStep: $('mk-step'), mkAdvice: $('mk-advice'), mkBack: $('mk-back'), mkNext: $('mk-next'),
    mkSave: $('mk-save'), mkShuffle: $('mk-shuffle'), mkCancel: $('mk-cancel'), mkMsg: $('mk-msg'),
    chList: $('ch-list'), chNew: $('ch-new'), chIntro: $('ch-intro'), chName: $('ch-name'), chLine2: $('ch-line2'), chSlogan: $('ch-slogan'),
    chTime: $('ch-time'), chVenue: $('ch-venue'), chFile: $('ch-file'), chWhite: $('ch-white'), chBadge: $('ch-badge'),
    chImg: $('ch-logo-img'), chNone: $('ch-logo-none'), chClear: $('ch-logo-clear'),
    chFb: $('ch-fb'), chPhone: $('ch-phone'), chEmail: $('ch-email'), chWeb: $('ch-web'),
    chC0: $('ch-c0'), chC1: $('ch-c1'), chC2: $('ch-c2'),
    chSave: $('ch-save'), chCancel: $('ch-cancel'), chAsikafo: $('ch-asikafo'), chMsg: $('ch-msg'), ver: $('ver')
  };
  var canvas = $('flyer'), mkCanvas = $('mk-canvas');

  function allT() { return BUILTINS.concat(S.templates); }
  function isBuiltin(id) { var i; for (i = 0; i < BUILTINS.length; i++) { if (BUILTINS[i].id === id) { return true; } } return false; }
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
  function curType() { return HF.typeById(S.type); }
  function savePrefs() { if (S.churches.length) { save(KEY_P, { v: 2, tid: S.tid, cid: S.cid, o: S.o, type: S.type, layout: S.layout }); } }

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

  /* ---------- Flyer screen ---------- */
  var VT = {};                          /* what was typed, kept for each program type */
  var dateTouched = false;
  function nextChristmas() {
    var n = new Date(), y = n.getFullYear(), d = new Date(y, 11, 25);
    if (new Date(y, n.getMonth(), n.getDate()) > d) { d = new Date(y + 1, 11, 25); }
    return d;
  }
  function defaultDate(ty) { return ymd(ty.dateDef === 'xmas' ? nextChristmas() : nextSunday()); }
  var SHARED = { date: 1, time: 1, venue: 1 };

  function val(id) { var k = SHARED[id] ? '_' : S.type; return (VT[k] && VT[k][id] !== undefined) ? VT[k][id] : ''; }
  function setVal(id, v) { var k = SHARED[id] ? '_' : S.type; if (!VT[k]) { VT[k] = {}; } VT[k][id] = v; }
  /* The layout this program type really uses. S.layout stays the person's own choice, so it comes back
     when they return to a type that offers it. */
  function lay() { var ty = curType(); return ty.layouts.indexOf(S.layout) < 0 ? ty.layouts[0] : S.layout; }
  function photosOn() { return PH.count > 0 && lay() === 'bold'; }

  /* Fill in each field's starting text the first time a program type is used */
  function applyDefaults() {
    var ty = curType(), i, f, k = S.type;
    for (i = 0; i < ty.fields.length; i++) {
      f = ty.fields[i];
      if (f.def !== undefined && !SHARED[f.id] && (!VT[k] || VT[k][f.id] === undefined)) { setVal(f.id, f.def); }
    }
  }

  function buildFields() {
    var ty = curType(), ch = curChurch(), h = '', i, f, id, lab, ph, nodes;
    for (i = 0; i < ty.fields.length; i++) {
      f = ty.fields[i];
      if (f.only && f.only !== lay()) { continue; }
      if (ty.person && f.id === ty.person.field && photosOn()) { continue; }   /* the photo names replace it */
      id = 'fv-' + f.id;
      lab = '<label for="' + id + '">' + esc(f.label) + (f.opt ? ' <small>(optional)</small>' : '') + '</label>';
      ph = f.ph || '';
      if (ch && f.id === 'time') { ph = 'Church time: ' + ch.time; }
      if (ch && f.id === 'venue') { ph = 'Church venue: ' + ch.venue; }
      if (f.kind === 'date') { h += lab + '<input id="' + id + '" data-f="' + f.id + '" type="date" autocomplete="off">'; }
      else if (f.kind === 'area') { h += lab + '<textarea id="' + id + '" data-f="' + f.id + '" rows="4" autocomplete="off" autocapitalize="sentences" placeholder="' + esc(ph) + '"></textarea>'; }
      else { h += lab + '<input id="' + id + '" data-f="' + f.id + '" type="text" autocomplete="off" autocapitalize="' + (f.caps || 'sentences') + '" placeholder="' + esc(ph) + '">'; }
    }
    el.fields.innerHTML = h;
    nodes = el.fields.querySelectorAll('[data-f]');
    for (i = 0; i < nodes.length; i++) { nodes[i].value = val(nodes[i].getAttribute('data-f')); }
    el.typeHint.textContent = ty.hint;
    fillLayouts();
  }

  function onField(e) {
    var id = e.target && e.target.getAttribute ? e.target.getAttribute('data-f') : null;
    if (!id) { return; }
    if (id === 'date') { dateTouched = true; }
    setVal(id, e.target.value);
    schedule();
  }

  function readFields() {
    var ty = curType(), d = {}, i, f;
    for (i = 0; i < ty.fields.length; i++) { f = ty.fields[i]; d[f.id] = trim(val(f.id)); }
    d.date = parseYmd(val('date'));
    d.dateText = d.date ? dateText(d.date) : '';
    d.weekday = d.date ? DAYS[d.date.getDay()] : '';
    return d;
  }

  function showNotes(list, more) {
    var i, li, all = list.concat(more);
    el.notes.innerHTML = '';
    if (!all.length) { all = ['OK']; }
    for (i = 0; i < all.length; i++) {
      li = document.createElement('li');
      if (all[i] === 'OK') { li.className = 'ok'; li.textContent = 'Everything fits.'; } else { li.textContent = all[i]; }
      el.notes.appendChild(li);
    }
  }

  function makeSpec(shape, scale, d, t) {
    var ch = curChurch();
    return { type: curType(), layout: lay(), shape: shape, t: t, d: d, ch: ch, lg: logoOf(ch), scale: scale, people: PH.count ? PH.people.slice(0, PH.count) : [] };
  }

  function render() {
    var d = readFields(), ch = curChurch(), res, n;
    if (!ch) { return d; }
    notePhotos();
    res = HF.draw(canvas, makeSpec(S.o, 1, d, getT(S.tid)));
    n = res.notes.slice(0);
    if (!d.date) { n.push('Pick the date.'); }
    showNotes(n, res.infos);
    return d;
  }

  function shapeLabel(k) {
    var sh = HF.SHAPES[k];
    return sh.name + ' \u00B7 ' + Math.round(sh.W * sh.ex) + ' \u00D7 ' + Math.round(sh.H * sh.ex);
  }

  function fillLayouts() {
    var ty = curType(), i, op;
    el.layout.innerHTML = '';
    for (i = 0; i < ty.layouts.length; i++) {
      op = document.createElement('option');
      op.value = ty.layouts[i];
      op.textContent = LAYOUT_NAMES[ty.layouts[i]];
      el.layout.appendChild(op);
    }
    el.layout.value = lay();
    el.rowLayout.hidden = ty.layouts.length < 2;
  }

  function fillSelects() {
    var a = allT(), i, op, k;
    el.type.innerHTML = '';
    for (i = 0; i < HF.TYPES.length; i++) {
      op = document.createElement('option');
      op.value = HF.TYPES[i].id;
      op.textContent = HF.TYPES[i].name;
      el.type.appendChild(op);
    }
    el.type.value = S.type;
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
    el.shape.innerHTML = '';
    el.moShape.innerHTML = '';
    for (i = 0; i < HF.SHAPE_ORDER.length; i++) {
      k = HF.SHAPE_ORDER[i];
      op = document.createElement('option'); op.value = k; op.textContent = shapeLabel(k); el.shape.appendChild(op);
      op = document.createElement('option'); op.value = k; op.textContent = shapeLabel(k); el.moShape.appendChild(op);
    }
    el.shape.value = S.o;
    el.moShape.value = M.o;
    fillLayouts();
  }

  function setType(id) {
    var ty;
    S.type = HF.typeById(id).id;
    ty = curType();
    applyDefaults();
    if (!dateTouched) { setVal('date', defaultDate(ty)); }
    if (isBuiltin(S.tid) && ty.tpl) { S.tid = ty.tpl; }
    fillSelects();
    buildFields();
    savePrefs();
    render();
  }

  function say(s) { el.msg.textContent = s; }

  function saveBlob(blob, name, note) {
    var a = document.createElement('a'), url = URL.createObjectURL(blob);
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    say('Saved as ' + name + (note || ''));
  }

  /* Draw at the full size of the saved file. If the phone runs short of memory, try a smaller size. */
  function exportFlyer(d, name, scale, small) {
    var ex = document.createElement('canvas');
    HF.draw(ex, makeSpec(S.o, scale, d, getT(S.tid)));
    try {
      ex.toBlob(function (blob) {
        if (!blob) {
          if (!small) { exportFlyer(d, name, scale * 0.7, true); } else { say('The flyer could not be made. Please try again.'); }
          return;
        }
        saveBlob(blob, name, small ? ' (a smaller size, because this phone ran low on memory)' : '');
      }, 'image/jpeg', 0.94);
    } catch (e) {
      say('This browser blocked the download. Open the app from its web address and try again.');
    }
  }

  function download() {
    var d = readFields(), lg = logoOf(curChurch()), ty = curType(), name;
    if (!d.date) { say('Pick the date first.'); return; }
    if (lg.ok === null) { say('The logo is still loading. Try again in a moment.'); return; }
    if (photosOn()) {
      for (var pi = 0; pi < PH.count; pi++) {
        if (!PH.people[pi].cv) { say('Add the photo for person ' + (pi + 1) + ', or choose fewer people.'); return; }
        if (!trim(PH.people[pi].name)) { say('Add the name for person ' + (pi + 1) + '.'); return; }
      }
    }
    render();
    say('Making your flyer\u2026');
    name = 'Herald-Flyer-' + (ty.slug ? ty.slug + '-' : '') + ymd(d.date) + SUFFIX[S.o] + '.jpg';
    exportFlyer(d, name, HF.SHAPES[S.o].ex, false);
  }

  /* ---------- Photos of people (kept in memory, never saved) ---------- */
  function notePhotos() {
    var s = (PH.count > 0 && lay() !== 'bold') ? 'Photos show in the Bold layout. Choose Bold under Look to use them.' : '';
    el.phNote.textContent = s;
    el.phNote.hidden = !s;
  }

  function newPerson(i) {
    var ty = curType(), p = { name: '', label: '', cv: null, thumb: '', focus: 0.5 };
    if (i === 0 && ty.person) { p.name = trim(val(ty.person.field)); p.label = ty.person.label; }
    return p;
  }

  function thumbOf(cv, focus) {
    var t = document.createElement('canvas'), side = Math.min(cv.width, cv.height), sx = 0, sy = 0;
    t.width = 96; t.height = 96;
    if (cv.height > cv.width) { sy = (cv.height - side) * focus; } else { sx = (cv.width - side) * focus; }
    t.getContext('2d').drawImage(cv, sx, sy, side, side, 0, 0, 96, 96);
    return t.toDataURL('image/jpeg', 0.8);
  }

  function moveLabel(p) { return p.cv && p.cv.height > p.cv.width ? 'Move photo up or down' : 'Move photo left or right'; }

  function renderPeople() {
    var h = '', i, p;
    for (i = 0; i < PH.count; i++) {
      p = PH.people[i];
      h += '<div class="person" data-i="' + i + '"><h3>Person ' + (i + 1) + '</h3>' +
        '<div class="logo-row"><div class="logo-box ph-box">' + (p.thumb ? '<img alt="" src="' + p.thumb + '">' : '<span>No photo</span>') + '</div>' +
        '<button class="btn" type="button" data-p="clear"' + (p.cv ? '' : ' hidden') + '>Remove photo</button></div>' +
        '<label for="pp-file-' + i + '">Photo</label><input id="pp-file-' + i + '" data-p="file" type="file" accept="image/*">' +
        '<div class="pp-move"' + (p.cv && p.cv.width !== p.cv.height ? '' : ' hidden') + '><label for="pp-focus-' + i + '">' + moveLabel(p) + '</label>' +
        '<input id="pp-focus-' + i + '" data-p="focus" type="range" min="0" max="100" step="5" value="' + Math.round(p.focus * 100) + '"></div>' +
        '<label for="pp-name-' + i + '">Name</label><input id="pp-name-' + i + '" data-p="name" type="text" autocomplete="off" autocapitalize="words" placeholder="e.g. Elder Kwame Mensah" value="' + esc(p.name) + '">' +
        '<label for="pp-label-' + i + '">Label <small>(optional)</small></label><input id="pp-label-' + i + '" data-p="label" type="text" list="pp-labels" autocomplete="off" autocapitalize="words" placeholder="e.g. Speaker" value="' + esc(p.label) + '">' +
        '</div>';
    }
    el.people.innerHTML = h;
  }

  function setCount(n) {
    var i;
    PH.count = n;
    for (i = PH.people.length; i < n; i++) { PH.people.push(newPerson(i)); }
    renderPeople();
    buildFields();
    render();
  }

  /* Shrink the chosen photo to a working copy. Only this copy is used; the original is never kept. */
  function onPhoto(i, input) {
    var f = input.files && input.files[0], U = window.URL || window.webkitURL, url, im;
    if (!f) { return; }
    if (!/^image\//.test(f.type)) { say('Choose a photo, such as a JPG or PNG.'); return; }
    url = U.createObjectURL(f);
    im = new Image();
    im.onload = function () {
      var s = Math.min(1, 900 / Math.max(im.naturalWidth, im.naturalHeight)), cv = document.createElement('canvas'), p = PH.people[i];
      cv.width = Math.max(1, Math.round(im.naturalWidth * s));
      cv.height = Math.max(1, Math.round(im.naturalHeight * s));
      cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
      U.revokeObjectURL(url);
      if (!p) { return; }
      p.cv = cv;
      p.focus = cv.height > cv.width ? 0.2 : 0.5;      /* faces sit in the upper part of a tall photo */
      p.thumb = thumbOf(cv, p.focus);
      say('');
      renderPeople();
      render();
    };
    im.onerror = function () { U.revokeObjectURL(url); say('That photo could not be opened. Try a JPG or PNG.'); };
    im.src = url;
  }

  function onPeople(e) {
    var box = up(e.target, 'data-i', el.people), k = e.target.getAttribute ? e.target.getAttribute('data-p') : null, i, p, im;
    if (!box || !k) { return; }
    i = +box.getAttribute('data-i');
    p = PH.people[i];
    if (!p) { return; }
    if (e.type === 'click') {
      if (k === 'clear') { p.cv = null; p.thumb = ''; renderPeople(); render(); }
      return;
    }
    if (e.type === 'change') {
      if (k === 'file') { onPhoto(i, e.target); }
      return;
    }
    if (k === 'name') { p.name = e.target.value; }
    else if (k === 'label') { p.label = e.target.value; }
    else if (k === 'focus' && p.cv) {
      p.focus = (+e.target.value) / 100;
      im = box.querySelector('.ph-box img');
      if (im) { im.src = thumbOf(p.cv, p.focus); }
    }
    schedule();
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
    if (v === 'flyer') { buildFields(); render(); }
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
    var ty = curType(), smp = ty.samples[M.sample] || ty.samples.typical, d = {}, k, dt = nextSunday();
    for (k in smp) { if (smp.hasOwnProperty(k)) { d[k] = smp[k]; } }
    d.date = dt; d.dateText = dateText(dt); d.weekday = DAYS[dt.getDay()];
    return d;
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
      h = '<p class="hint">Try each sample, in every shape, to see if the text fits.</p><div class="chips">' + chip('@sample', 'typical', 'Typical', M.sample) + chip('@sample', 'long', 'Very long title', M.sample) + chip('@sample', 'short', 'Very short name', M.sample) + '</div>';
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

  /* True when another template (built in or your own) already has this name */
  function nameTaken(nm, exceptId) {
    var a = allT(), i, n = trim(nm).toLowerCase();
    for (i = 0; i < a.length; i++) { if (a[i].name.toLowerCase() === n && a[i].id !== exceptId) { return true; } }
    return false;
  }

  function adviceFor(step, t, warns) {
    var a = [], rm = ratio('#FFFFFF', t.colors.main), ra = ratio('#FFFFFF', t.colors.accent), i, nm, dupe = false, lg = logoOf(curChurch());
    if (step === 0) {
      nm = trim(t.name).toLowerCase();
      dupe = nameTaken(nm, M.editing);
      if (!nm) { a.push('Give the template a name, for example the month and year.'); }
      else if (dupe) { a.push('A template with this name already exists. Use a different name so you can tell them apart.'); }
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
      if (lay() === 'bold') { a.push('The curve only shows in the Classic layout of Normal Sunday. Choose that layout to see it.'); }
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
    var warns, adv, h = '', i, ch = curChurch(), res;
    res = HF.draw(mkCanvas, { type: curType(), layout: lay(), shape: M.o, t: M.t, d: sampleData(), ch: ch, lg: logoOf(ch), scale: 1 });
    warns = res.notes.slice(0);
    adv = adviceFor(M.step, M.t, warns);
    for (i = 0; i < adv.length; i++) { h += '<li>' + esc(adv[i]) + '</li>'; }
    el.mkAdvice.innerHTML = '<h3>Advice</h3><ul>' + h + '</ul>';
    el.mkStep.textContent = 'Step ' + (M.step + 1) + ' of ' + STEPS.length + ': ' + STEPS[M.step];
    el.mkBack.disabled = M.step === 0;
    el.mkNext.hidden = M.step === STEPS.length - 1;
    el.mkSave.hidden = M.step !== STEPS.length - 1;
    el.moShape.value = M.o;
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
    var t = M.t, i, nm = trim(t.name), isNew = !M.editing, prev = S.templates.slice(0);
    if (!nm) { M.step = 0; body(); refreshMk(); el.mkMsg.textContent = 'Give the template a name first.'; return; }
    if (nameTaken(nm, M.editing)) { M.step = 0; body(); refreshMk(); el.mkMsg.textContent = 'That name is already used. Choose a different name.'; return; }
    t.name = nm;
    if (isNew) { t.id = 'tpl-' + new Date().getTime(); S.templates.push(t); }
    else { for (i = 0; i < S.templates.length; i++) { if (S.templates[i].id === M.editing) { t.id = M.editing; S.templates[i] = t; } } }
    if (!save(KEY_T, { v: 1, list: S.templates })) {
      S.templates = prev;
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
    var specs = ['400 30px Poppins', '500 30px Poppins', '700 30px Poppins', 'italic 400 30px Poppins', '400 30px Anton', '700 30px "Crimson Text"'];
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
    S.o = HF.SHAPES[p.o] ? p.o : 'p';
    S.type = HF.typeById(p.type).id;
    S.layout = LAYOUT_NAMES[p.layout] ? p.layout : 'classic';
  }

  function init() {
    loadData();
    el.ver.textContent = 'Version ' + VERSION;
    setVal('date', defaultDate(curType()));
    applyDefaults();

    el.fields.addEventListener('input', onField);
    el.count.addEventListener('change', function () { setCount(+el.count.value); });
    el.people.addEventListener('input', onPeople);
    el.people.addEventListener('change', onPeople);
    el.people.addEventListener('click', onPeople);
    el.btn.addEventListener('click', download);
    el.type.addEventListener('change', function () { setType(el.type.value); });
    el.layout.addEventListener('change', function () { S.layout = el.layout.value; buildFields(); savePrefs(); render(); });
    el.tpl.addEventListener('change', function () { S.tid = el.tpl.value; savePrefs(); render(); });
    el.church.addEventListener('change', function () { S.cid = el.church.value; savePrefs(); renderChurches(); buildFields(); render(); });
    el.shape.addEventListener('change', function () { S.o = el.shape.value; savePrefs(); render(); });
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
    el.moShape.addEventListener('change', function () { M.o = el.moShape.value; refreshMk(); });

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
