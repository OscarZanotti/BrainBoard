/* Scope-relative paths allow the same PWA to run under a GitHub Pages project subdirectory. */
const CACHE = 'brainboard-shell-v3';
const CORE = [
  './', './index.html', './styles.css', './app.js', './data.js', './theme.css', './audio.js', './stats.js',
  './manifest.webmanifest', './icon.svg', './icon-192.png', './icon-512.png',
  './games/torri.js', './games/orbita.js', './games/sentiero.js', './games/nonogram.js', './games/sudoku.js',
  './games/circuito.js', './games/bilancia.js', './games/mosaico.js',
  './games/somma.js', './games/serie.js', './games/frazioni.js',
  './games/eco.js', './games/duo.js', './games/lampo.js',
  './games/anagrammi.js', './games/lessico.js', './games/alfabeto.js'
];
const BASE = self.registration.scope;
const knownAssets = new Set(CORE.map(path => new URL(path, BASE).href));

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith('brainboard-shell-') && key !== CACHE)
    .map(key => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || !req.url.startsWith(BASE)) return;
  if (req.mode === 'navigate') {
    // Prefer fresh documents; offline always fall back to the installed application shell.
    event.respondWith(fetch(req).then(response => {
      if (!response.ok) throw new Error('Navigation failed');
      return response;
    }).catch(() => caches.match(new URL('./index.html', BASE).href)));
    return;
  }
  if (!knownAssets.has(req.url)) return;
  event.respondWith(fetch(req).then(response => {
    if (response.ok) {
      const copy = response.clone();
      caches.open(CACHE).then(cache => cache.put(req, copy));
      return response;
    }
    throw new Error('Asset fetch failed');
  }).catch(() => caches.match(req)));
});
