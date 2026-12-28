/* v0.7: prima la cache, sempre. Dalla seconda apertura shell, stili, font e giochi arrivano dal telefono senza aspettare la rete.
   VERSION è l'impronta di tutti i file di CORE: la scrive `node scripts/cache-version.mjs` (tests/release-v7.mjs fallisce se è vecchia).
   Se cambia anche un solo file cambia sw.js, il browser scarica la nuova versione completa e app.js passa a quella al primo cambio di pagina.
   Le API /api/* (account, sincronizzazione) non passano MAI dalla cache. La pulizia tocca solo le cache brainboard-shell-* e
   brainboard-chalk-* (mai localStorage). Percorsi relativi allo scope: funziona anche nella sottocartella di GitHub Pages. */
const VERSION = '60476a022c';
const CACHE = 'brainboard-shell-v7-' + VERSION;
const CORE = [
  './', './styles.css', './app.js', './calendar.js', './daily.js', './analysis.js', './data.js', './scoring.js', './sync.js', './audio.js', './stats.js',
  './manifest.webmanifest', './icon.svg', './icon-home-180.png', './icon-home-192.png', './icon-home-512.png', './icon-mask-512.png',
  './ui/kit.js', './ui/pencil.js', './ui/materials.js', './ui/paper.css',
  './ui/shell-draw.js', './ui/shell-brain.js', './ui/shell-icons.js', './ui/notebook-icons.js', './ui/chalkboard.js', './ui/countries.js', './ui/i18n.js', './ui/en.js', './ui/share.js', './ui/flip.js', './ui/charts.js',
  './games/catalog.js', './games/torri.js', './games/orbita.js', './games/sentiero.js', './games/nonogram.js', './games/sudoku.js', './games/circuito.js',
  './games/bilancia.js', './games/mosaico.js', './games/somma.js', './games/serie.js', './games/frazioni.js', './games/eco.js',
  './games/duo.js', './games/lampo.js', './games/anagrammi.js', './games/lessico.js', './games/alfabeto.js',
  './games/corone.js', './games/eclissi.js', './games/riquadri.js', './games/scala.js', './games/filo.js',
  './games/base.js', './games/figures.js',
  './games/codice.js', './games/mine.js', './games/travaso.js', './games/indagine.js',
  './games/incastro.js', './games/specchi.js', './games/ponti.js', './games/parcheggio.js', './games/simmetria.js', './games/rotazioni.js',
  './games/bersaglio.js', './games/piramide.js', './games/cifrario.js', './games/linea.js', './games/orologi.js', './games/fusione.js',
  './games/mappa.js', './games/manca.js', './games/indietro.js', './games/bicchieri.js', './games/scatola.js', './games/racconto.js', './games/ritratto.js',
  './games/segreta.js', './games/intreccio.js', './games/cruciverba.js', './games/contrari.js', './games/proverbi.js',
  './fonts/chalk-nanum.woff2', './fonts/chalk-extra.woff2'
];
const BASE = self.registration.scope;
const HOME = new URL('./', BASE).href;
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

// dalla cache di QUESTA versione; la rete solo se manca (cache svuotata dal sistema)
const fromCache = (key, req) => caches.open(CACHE).then(cache => cache.match(key)).then(hit => hit || fetch(req));

self.addEventListener('fetch', event => {
  const req = event.request;
  // API: solo rete, nessuna risposta in cache (dati personali, cookie, redirect OAuth)
  if (isApi(req.url)) return;
  if (req.method !== 'GET' || !req.url.startsWith(BASE)) return;
  const url = req.url.split(/[?#]/)[0];
  if (req.mode === 'navigate') {
    if (url === HOME || url === HOME + 'index.html') { event.respondWith(fromCache(HOME, req)); return; }
    // altre pagine (informative): rete, e offline si torna alla lavagna
    event.respondWith(fetch(req).catch(() => fromCache(HOME, req)));
    return;
  }
  if (!knownAssets.has(url)) return;
  event.respondWith(fromCache(url, req));
});
