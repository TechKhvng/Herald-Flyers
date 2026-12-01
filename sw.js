var PREFIX = 'herald-flyers-';
var LEGACY = 'asikafo-flyer-';
var CACHE = PREFIX + 'v1.4.0';
var ASSETS = ['./', 'index.html', 'style.css', 'flyer.js', 'app.js', 'manifest.json',
  'icon-192.png', 'icon-512.png', 'icon-maskable-512.png',
  'assets/logo-mark.svg', 'assets/church-logo.png',
  'assets/fonts/poppins-400.woff', 'assets/fonts/poppins-400i.woff',
  'assets/fonts/poppins-500.woff', 'assets/fonts/poppins-700.woff',
  'assets/fonts/anton-400.woff', 'assets/fonts/crimson-700.woff'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(ASSETS.map(function (u) { return c.add(u).catch(function () {}); }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) {
      return (k.indexOf(PREFIX) === 0 && k !== CACHE) || k.indexOf(LEGACY) === 0;
    }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

function put(req, res) {
  if (res && res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
  return res;
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) { return; }
  var live = req.mode === 'navigate' || req.destination === 'document' || req.destination === 'style' || req.destination === 'script';
  if (live) {
    e.respondWith(fetch(req).then(function (res) { return put(req, res); }).catch(function () {
      return caches.match(req).then(function (r) { return r || caches.match('index.html'); });
    }));
  } else {
    e.respondWith(caches.match(req).then(function (r) {
      return r || fetch(req).then(function (res) { return put(req, res); });
    }));
  }
});
