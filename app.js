(function () {
  'use strict';

  var VERSION = '1.0.0';

  /* ---------- Template (data) ---------- */
  var T = {
    id: 'blue-dawn',
    name: 'Blue Dawn',
    width: 1080,
    height: 1350,
    colors: { blue: '#0B3C8C', navy: '#071F4A', sky: '#2F6FE4', red: '#C8202A', white: '#FFFFFF', ink: '#0F1B33', mute: '#4A5B7C', pale: '#BFD3F5', hint: '#B8C3DA' },
    fixed: {
      church: 'THE APOSTOLIC CHURCH-GHANA',
      district: 'CAPE COAST DISTRICT \u00B7 ASIKAFO ASSEMBLY',
      slogan: 'Belting the globe with the Gospel',
      label: 'SUNDAY SERVICE',
      time: '8:30 AM \u2013 11:30 AM',
      venue: 'Asikafo Assembly Auditorium',
      footer: [],
      logo: 'assets/church-logo.png'
    },
    layers: ['background', 'tricolor', 'header', 'curve', 'details', 'infobar', 'footer']
  };

  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  /* ---------- Dates (always local, never UTC) ---------- */
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parseYmd(s) {
    var p = (s || '').split('-');
    if (p.length !== 3) { return null; }
    var d = new Date(+p[0], +p[1] - 1, +p[2]);
    return isNaN(d.getTime()) ? null : d;
  }
  function nextSunday() {
    var n = new Date();
    var d = new Date(n.getFullYear(), n.getMonth(), n.getDate());
    d.setDate(d.getDate() + ((7 - d.getDay()) % 7));
    return d;
  }
  function ordinal(n) {
    var v = n % 100, r = n % 10;
    if (v >= 11 && v <= 13) { return n + 'th'; }
    return n + (r === 1 ? 'st' : r === 2 ? 'nd' : r === 3 ? 'rd' : 'th');
  }
  function dateText(d) { return ordinal(d.getDate()) + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear(); }

  /* ---------- Page elements ---------- */
  var el = {
    date: document.getElementById('f-date'),
    title: document.getElementById('f-title'),
    speaker: document.getElementById('f-speaker'),
    scripture: document.getElementById('f-scripture'),
    notes: document.getElementById('notes'),
    msg: document.getElementById('msg'),
    btn: document.getElementById('btn-download')
  };
  var canvas = document.getElementById('flyer');
  var ctx = canvas.getContext('2d');
  canvas.width = T.width;
  canvas.height = T.height;

  var notes = [];
  var logo = { img: new Image(), ok: null };

  /* ---------- Text helpers ---------- */
  function font(w, s, it) { return (it ? 'italic ' : '') + w + ' ' + s + 'px Poppins, Arial, sans-serif'; }

  function txt(c, s, x, y, color, f, align) {
    c.font = f;
    c.fillStyle = color;
    c.textAlign = align || 'center';
    c.textBaseline = 'middle';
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

  /* ---------- Layers ---------- */
  var L = {
    background: function (c) {
      var g = c.createLinearGradient(0, 0, 0, T.height), r;
      g.addColorStop(0, T.colors.blue);
      g.addColorStop(1, T.colors.navy);
      c.fillStyle = g;
      c.fillRect(0, 0, T.width, T.height);
      c.save();
      c.globalAlpha = 0.1;
      c.strokeStyle = '#FFFFFF';
      c.lineWidth = 4;
      for (r = 300; r <= 460; r += 80) { c.beginPath(); c.arc(930, 220, r, 0, Math.PI * 2); c.stroke(); }
      c.restore();
    },

    tricolor: function (c) {
      var w = T.width / 3, cols = [T.colors.sky, T.colors.white, T.colors.red], i;
      for (i = 0; i < 3; i++) { c.fillStyle = cols[i]; c.fillRect(i * w, 0, w, 20); }
    },

    header: function (c) {
      var F = T.fixed, box = 180, x = (T.width - box) / 2, y = 56, r, f;
      if (logo.ok) {
        r = Math.min(box / logo.img.width, box / logo.img.height);
        c.drawImage(logo.img, x + (box - logo.img.width * r) / 2, y + (box - logo.img.height * r) / 2, logo.img.width * r, logo.img.height * r);
      } else {
        c.strokeStyle = '#FFFFFF';
        c.lineWidth = 6;
        c.beginPath(); c.arc(540, 146, 80, 0, Math.PI * 2); c.stroke();
        txt(c, 'a', 540, 152, '#FFFFFF', font(700, 110));
        if (logo.ok === false) { notes.push('Church logo not added yet. Save it as assets/church-logo.png.'); }
      }
      f = fit(c, F.church, 700, 960, 42, 28);
      txt(c, F.church, 540, 276, '#FFFFFF', font(700, f.size));
      txt(c, F.district, 540, 320, T.colors.pale, font(500, 26));
      txt(c, F.slogan, 540, 362, '#FFFFFF', font(400, 28, true));
      rr(c, 375, 388, 330, 46, 23, T.colors.red);
      txt(c, F.label, 540, 412, '#FFFFFF', font(500, 24));
    },

    curve: function (c) {
      c.beginPath();
      c.moveTo(0, 526);
      c.quadraticCurveTo(540, 406, 1080, 526);
      c.strokeStyle = T.colors.red;
      c.lineWidth = 12;
      c.stroke();
      c.beginPath();
      c.moveTo(0, 540);
      c.quadraticCurveTo(540, 420, 1080, 540);
      c.lineTo(1080, T.height);
      c.lineTo(0, T.height);
      c.closePath();
      c.fillStyle = '#FFFFFF';
      c.fill();
    },

    details: function (c, d) {
      var ft, lh, y0, i, fs;
      txt(c, 'This Sunday\u2019s message', 540, 580, T.colors.red, font(500, 28));

      if (d.title) {
        ft = fitTitle(c, d.title, 900, 3, 72, 40);
        lh = ft.size * 1.2;
        y0 = 730 - (ft.lines.length - 1) * lh / 2;
        for (i = 0; i < ft.lines.length; i++) { txt(c, ft.lines[i], 540, y0 + i * lh, T.colors.blue, font(700, ft.size)); }
        if (!ft.fits) { notes.push('The sermon title is too long to fit. Please shorten it.'); }
      } else {
        txt(c, 'Sermon title', 540, 730, T.colors.hint, font(700, 56));
        notes.push('Add the sermon title.');
      }

      rr(c, 495, 876, 90, 6, 3, T.colors.red);

      txt(c, 'Speaker', 540, 925, T.colors.mute, font(400, 24));
      if (d.speaker) {
        fs = fit(c, d.speaker, 500, 900, 54, 28);
        txt(c, d.speaker, 540, 974, T.colors.ink, font(500, fs.size));
        if (!fs.fits) { notes.push('The speaker name is too long to fit. Please shorten it.'); }
      } else {
        txt(c, 'Speaker name', 540, 974, T.colors.hint, font(500, 46));
        notes.push('Add the speaker.');
      }

      txt(c, 'Scripture', 540, 1030, T.colors.mute, font(400, 24));
      if (d.scripture) {
        fs = fit(c, d.scripture, 500, 900, 46, 26);
        txt(c, d.scripture, 540, 1078, T.colors.blue, font(500, fs.size));
        if (!fs.fits) { notes.push('The scripture is too long to fit. Please shorten it.'); }
      } else {
        txt(c, 'Book 1:1', 540, 1078, T.colors.hint, font(500, 40));
        notes.push('Add the scripture.');
      }
    },

    infobar: function (c, d) {
      var F = T.fixed, y = 1140, h = 130, x = 0, i, b, fs;
      var blocks = [
        { l: 'Date', v: d.dateText || 'Pick a date', w: 350, bg: T.colors.red },
        { l: 'Time', v: F.time, w: 290, bg: T.colors.blue },
        { l: 'Venue', v: F.venue, w: 440, bg: T.colors.navy }
      ];
      for (i = 0; i < blocks.length; i++) {
        b = blocks[i];
        c.fillStyle = b.bg;
        c.fillRect(x, y, b.w, h);
        txt(c, b.l, x + 28, y + 34, '#EAF0FC', font(400, 22), 'left');
        fs = fit(c, b.v, 500, b.w - 52, 38, 22);
        txt(c, b.v, x + 28, y + 86, '#FFFFFF', font(500, fs.size), 'left');
        x += b.w;
      }
    },

    footer: function (c) {
      var lines = T.fixed.footer, n = lines.length, lh = 32, y0, i, fs;
      c.fillStyle = T.colors.navy;
      c.fillRect(0, 1270, T.width, 80);
      L.tricolorAt(c, 1338, 12);
      if (!n) { notes.push('Footer contact lines are not set yet.'); return; }
      y0 = 1304 - (n - 1) * lh / 2;
      for (i = 0; i < n; i++) {
        fs = fit(c, lines[i], 400, 1000, 24, 16);
        txt(c, lines[i], 540, y0 + i * lh, '#FFFFFF', font(400, fs.size));
      }
    },

    tricolorAt: function (c, y, h) {
      var w = T.width / 3, cols = [T.colors.sky, T.colors.white, T.colors.red], i;
      for (i = 0; i < 3; i++) { c.fillStyle = cols[i]; c.fillRect(i * w, y, w, h); }
    }
  };

  /* ---------- Draw ---------- */
  function readFields() {
    var d = {
      date: parseYmd(el.date.value),
      title: el.title.value.replace(/^\s+|\s+$/g, ''),
      speaker: el.speaker.value.replace(/^\s+|\s+$/g, ''),
      scripture: el.scripture.value.replace(/^\s+|\s+$/g, '')
    };
    d.dateText = d.date ? dateText(d.date) : '';
    return d;
  }

  function showNotes() {
    var i, li;
    el.notes.innerHTML = '';
    if (!notes.length) { notes.push('OK'); }
    for (i = 0; i < notes.length; i++) {
      li = document.createElement('li');
      if (notes[i] === 'OK') { li.className = 'ok'; li.textContent = 'Everything fits.'; } else { li.textContent = notes[i]; }
      el.notes.appendChild(li);
    }
  }

  function render() {
    var d = readFields(), i;
    notes = [];
    ctx.clearRect(0, 0, T.width, T.height);
    for (i = 0; i < T.layers.length; i++) { L[T.layers[i]](ctx, d); }
    if (!d.date) { notes.push('Pick the service date.'); }
    showNotes();
    return d;
  }

  var timer = null;
  function schedule() {
    if (timer) { clearTimeout(timer); }
    timer = setTimeout(render, 80);
  }

  /* ---------- Download ---------- */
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
        a.download = 'Asikafo-Flyer-' + ymd(d.date) + '.jpg';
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

  /* ---------- Start ---------- */
  function loadFonts() {
    var specs = ['400 30px Poppins', '500 30px Poppins', '700 30px Poppins', 'italic 400 30px Poppins'];
    if (!document.fonts || !document.fonts.load) { return Promise.resolve(); }
    return Promise.all(specs.map(function (s) { return document.fonts.load(s); }));
  }

  function init() {
    el.date.value = ymd(nextSunday());
    el.date.addEventListener('input', schedule);
    el.title.addEventListener('input', schedule);
    el.speaker.addEventListener('input', schedule);
    el.scripture.addEventListener('input', schedule);
    el.btn.addEventListener('click', download);

    logo.img.onload = function () { logo.ok = true; schedule(); };
    logo.img.onerror = function () { logo.ok = false; schedule(); };
    logo.img.src = T.fixed.logo;

    render();
    loadFonts().then(render, render);

    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
    }
  }

  init();
  window.AsikafoFlyer = { version: VERSION };
})();
