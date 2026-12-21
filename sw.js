/* v0.6 Chalk + account: shell a lavagna, kit (ui/), font locali, scoring.js e sync.js precaricati per l'offline.
   Le API /api/* (account, sincronizzazione) non passano MAI dalla cache: rete diretta, gestite dal browser.
   La pulizia all'attivazione tocca solo le cache brainboard-shell-* e brainboard-chalk-* (mai localStorage).
   Scope-relative paths allow the same PWA to run under a GitHub Pages project subdirectory. */
const CACHE = 'brainboard-shell-v6';
const CORE = [
  './', './index.html', './styles.css', './app.js', './calendar.js', './data.js', './scoring.js', './sync.js', './audio.js', './stats.js',
  './manifest.webmanifest', './icon.svg', './icon-192.png', './icon-512.png',
  './ui/kit.js', './ui/pencil.js', './ui/materials.js', './ui/paper.css',
  './ui/shell-draw.js', './ui/shell-brain.js', './ui/shell-icons.js', './ui/notebook-icons.js', './ui/chalkboard.js', './ui/countries.js',
  './games/torri.js', './games/orbita.js', './games/sentiero.js', './games/nonogram.js', './games/sudoku.js', './games/circuito.js',
  './games/bilancia.js', './games/mosaico.js', './games/somma.js', './games/serie.js', './games/frazioni.js', './games/eco.js',
  './games/duo.js', './games/lampo.js', './games/anagrammi.js', './games/lessico.js', './games/alfabeto.js',
  './fonts/chalk-nanum.woff2', './fonts/chalk-script-700.woff2', './fonts/chalk-print-400.woff2', './fonts/caveat-latin-500-normal.woff2', './fonts/caveat-latin-700-normal.woff2',
  './fonts/kalam-latin-400-normal.woff2', './fonts/kalam-latin-700-normal.woff2',
  './fonts/klee-one-latin-400-normal.woff2', './fonts/klee-one-latin-600-normal.woff2',
  './fonts/nanum-pen-script-latin-400-normal.woff2', './fonts/patrick-hand-latin-400-normal.woff2',
  './fonts/reenie-beanie-latin-400-normal.woff2', './fonts/shadows-into-light-two-latin-400-normal.woff2'
];
const BASE = self.registration.scope;
const knownAssets = new Set(CORE.map(path => new URL(path, BASE).href));
const API = new URL('api/', BASE).href;
const isApi = url => url.startsWith(API) || new URL(url).pathname.startsWith('/api/');

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(CORE.map(path => new Request(new URL(path, BASE), {cache:'reload'})))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => (key.startsWith('brainboard-shell-') || key.startsWith('brainboard-chalk-')) && key !== CACHE)
    .map(key => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const req = event.request;
  // API: network only, nessuna risposta in cache (dati personali, cookie, redirect OAuth)
  if (isApi(req.url)) return;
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
