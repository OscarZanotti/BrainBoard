// v0.7 — rilascio (sostituisce release-v6): registro dei 50 giochi, caricati su richiesta da games/catalog.js, grafo completo degli asset (import ES,
// CSS url(), link di index.html, sync.js, scoring.js, calendar.js, font a gesso) tutto precaricato in CORE e pubblicato
// dall'allowlist, cache v7 con impronta dei contenuti, prima cache e poi rete, pulizia limitata alle cache brainboard-shell-* e brainboard-chalk-*, niente account demo, API /api/* mai dalla cache, legal/*.html pubblicati, worker/migrations/
// docs/dev/prototypes/tests esclusi, wrangler.jsonc con Worker, run_worker_first e binding D1.
import assert from 'node:assert/strict';
import { readFile, access, readdir } from 'node:fs/promises';
import { resolve, dirname, posix } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import vm from 'node:vm';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const file = p => readFile(resolve(root, p), 'utf8');
const ids = ['torri', 'orbita', 'sentiero', 'nonogram', 'sudoku', 'circuito', 'bilancia', 'mosaico', 'somma', 'serie', 'frazioni', 'eco', 'duo', 'lampo', 'anagrammi', 'lessico', 'alfabeto', 'corone', 'eclissi', 'riquadri', 'scala', 'filo',
  'codice', 'mine', 'travaso', 'indagine', 'incastro', 'specchi', 'ponti', 'parcheggio', 'simmetria', 'rotazioni', 'bersaglio', 'piramide', 'cifrario', 'linea', 'orologi', 'fusione', 'mappa', 'manca', 'indietro', 'bicchieri', 'scatola', 'racconto', 'ritratto', 'segreta', 'intreccio', 'cruciverba', 'contrari', 'proverbi'];
const source = await file('app.js'), html = await file('index.html');

// Registro: la shell importa solo il catalogo; il catalogo elenca e carica esattamente i 50 moduli, con gli stessi testi.
const appImports = [...source.matchAll(/\bfrom\s*["'](\.\/[^"']+)["']/g)].map(m => m[1]);
assert.deepEqual(appImports.filter(p => p.startsWith('./games/')), ['./games/catalog.js'], 'games are loaded on demand');
const { CATALOG, loadGame, loadedGame } = await import(pathToFileURL(resolve(root, 'games/catalog.js')));
const listed = Object.values(CATALOG).flat();
assert.deepEqual(listed.map(g => g.id).sort(), [...ids].sort());
for (const g of listed) {
  assert.equal(loadedGame(g.id), null); const module = await loadGame(g.id); assert.equal(loadedGame(g.id), module);
  for (const k of ['id', 'title', 'subtitle', 'description']) assert.equal(module[k], g[k], g.id + ' ' + k);
}
await assert.rejects(loadGame('constructor'));
for (const id of ids) {
  const { game } = await import(pathToFileURL(resolve(root, 'games', `${id}.js`)));
  assert.equal(game.id, id); assert.equal(typeof game.create, 'function'); assert(game.title && game.description, id);
}
assert.doesNotMatch(html, /theme\.css/, 'theme.css retired in v0.4');
await assert.rejects(access(resolve(root, 'theme.css')), 'theme.css removed');

// Grafo degli asset raggiungibili dalla pagina: link e script di index.html, import ES ricorsivi, url() nei CSS.
const needed = new Set(['./', './sw.js']); // './' e non './index.html': Cloudflare lo reindirizza e una risposta reindirizzata non può aprire la pagina offline
const queue = [...html.matchAll(/(?:href|src)=["'](\.\/[^"'#?]+)["']/g)].map(m => m[1]);
while (queue.length) {
  const p = posix.normalize(queue.shift()).replace(/^(?!\.\/)/, './');
  if (needed.has(p)) continue;
  needed.add(p);
  await access(resolve(root, p));
  const dir = posix.dirname(p);
  if (p.endsWith('.js')) for (const m of (await file(p)).matchAll(/(?:\bfrom|\bimport)\s*\(?\s*["'](\.{1,2}\/[^"']+)["']/g)) queue.push('./' + posix.join(dir, m[1]));
  if (p.endsWith('.css')) for (const m of (await file(p)).matchAll(/url\((?!data:|#)["']?([^"')]+)["']?\)/g)) queue.push('./' + posix.join(dir, m[1]));
  if (p.endsWith('.webmanifest')) for (const icon of JSON.parse(await file(p)).icons) queue.push('./' + icon.src);
}
for (const id of ids) assert(needed.has(`./games/${id}.js`), id);
for (const must of ['./sync.js', './scoring.js', './calendar.js', './ui/chalkboard.js', './ui/kit.js', './ui/pencil.js', './ui/materials.js', './ui/paper.css', './styles.css', './data.js', './audio.js', './stats.js']) assert(needed.has(must), must);
assert.deepEqual([...needed].filter(f => f.startsWith('./fonts/')).sort(), ['./fonts/chalk-extra.woff2', './fonts/chalk-nanum.woff2'], 'the app downloads only the two chalk fonts');
// Peso: la prima apertura non deve tornare a crescere senza accorgersene (byte non compressi, senza i giochi; v0.12: +12 KB per testi e vignette di 28 giochi)
const { stat } = await import('node:fs/promises');
let shellBytes = 0; for (const f of needed) if (!/^\.\/games\/(?!catalog)|^\.\/icon-|^\.\/ui\/en\.js|^\.\/$|sw\.js/.test(f)) shellBytes += (await stat(resolve(root, f))).size;
assert(shellBytes < 430_000, 'shell weight ' + shellBytes);

// Service worker: CORE = esattamente il grafo necessario (meno sw.js), versione = impronta dei contenuti.
const sw = await file('sw.js');
const { version, current } = await import(pathToFileURL(resolve(root, 'scripts/cache-version.mjs')));
assert.equal(current, version, 'sw.js is stale: run node scripts/cache-version.mjs');
let offline = true, installPaths = [], currentCache, claimed = false, skipped = false;
const events = new Map(), deleted = [];
const stored = new Set(), fetched = [];
const cache = { match: async k => stored.has(k) ? { cached: k } : undefined, addAll: async paths => { installPaths = Array.from(paths, x => typeof x === 'string' ? x : './' + x.url.slice('https://example.test/BrainBoard/'.length)); }, put: async () => {} };
const self = { registration: { scope: 'https://example.test/BrainBoard/' }, addEventListener: (n, fn) => events.set(n, fn), skipWaiting: async () => { skipped = true; }, clients: { claim: async () => { claimed = true; } } };
const caches = { open: async n => { currentCache = n; return cache; }, keys: async () => ['brainboard-shell-v1', 'brainboard-shell-v3', 'brainboard-shell-v4', 'brainboard-shell-v5', 'brainboard-shell-v6', 'brainboard-chalk-v10', currentCache, 'another-app-cache', 'brainboard-user-data'], delete: async n => { deleted.push(n); return true; }, match: async req => ({ cached: typeof req === 'string' ? req : req.url }) };
vm.runInNewContext(sw, { self, caches, URL, Set, Promise, Request: class { constructor(u, o) { this.url = String(u); this.cache = o?.cache; } }, fetch: async r => { fetched.push(r.url); if (offline) throw new Error('offline'); return { network: r.url }; } });
let p; events.get('install')({ waitUntil: v => { p = v; } }); await p;
assert.equal(currentCache, 'brainboard-shell-v7-' + version); for (const x of installPaths) stored.add(new URL(x, 'https://example.test/BrainBoard/').href); assert(skipped);
const expected = [...needed].filter(x => x !== './sw.js').sort();
assert.deepEqual([...installPaths].sort(), expected, 'CORE must list every offline asset and nothing else');
for (const x of installPaths) await access(resolve(root, x));
for (const gone of ['./demo-api.js', './demo-progress.js', './account.js', './legal.js', './legal-config.js']) { assert(!installPaths.includes(gone), 'demo account removed: ' + gone); await assert.rejects(access(resolve(root, gone)), gone); }
events.get('activate')({ waitUntil: v => { p = v; } }); await p;
assert.deepEqual(deleted, ['brainboard-shell-v1', 'brainboard-shell-v3', 'brainboard-shell-v4', 'brainboard-shell-v5', 'brainboard-shell-v6', 'brainboard-chalk-v10'], 'only old brainboard caches are removed'); assert(claimed);
offline = false; // anche online: la cache risponde per prima, senza toccare la rete
for (const asset of ['', 'index.html', 'styles.css', 'ui/kit.js', 'ui/shell-draw.js', 'fonts/chalk-nanum.woff2', 'games/corone.js']) {
  const url = 'https://example.test/BrainBoard/' + asset, page = asset === '' || asset === 'index.html';
  events.get('fetch')({ request: { method: 'GET', mode: page ? 'navigate' : 'cors', url }, respondWith: v => { p = v; } });
  assert.equal((await p).cached, page ? 'https://example.test/BrainBoard/' : url);
}
assert.deepEqual(fetched, [], 'cache first: no network for known assets');
const legal = { method: 'GET', mode: 'navigate', url: 'https://example.test/BrainBoard/legal/privacy-it.html' };
events.get('fetch')({ request: legal, respondWith: v => { p = v; } }); assert.equal((await p).network, legal.url, 'legal pages come from the network');
offline = true; events.get('fetch')({ request: legal, respondWith: v => { p = v; } }); assert.equal((await p).cached, 'https://example.test/BrainBoard/', 'offline fallback to the board');
let skippedFetch = true;
events.get('fetch')({ request: { method: 'GET', mode: 'cors', url: 'https://example.test/BrainBoard/prototypes/d-matita/app.js' }, respondWith: () => { skippedFetch = false; } });
assert(skippedFetch, 'prototypes are not served from the cache');
// API: mai dalla cache, nemmeno le navigazioni (redirect OAuth) e nemmeno con scope in sottocartella
for (const [url, mode, method] of [['https://example.test/BrainBoard/api/health', 'cors', 'GET'], ['https://example.test/api/me', 'cors', 'GET'], ['https://example.test/api/auth/google/start?return=%2F%23profile', 'navigate', 'GET'], ['https://example.test/api/me/export', 'navigate', 'GET'], ['https://example.test/api/sync', 'cors', 'POST']]) {
  let intercepted = false;
  events.get('fetch')({ request: { method, mode, url }, respondWith: () => { intercepted = true; } });
  assert(!intercepted, 'API is network-only: ' + url);
}
assert(installPaths.includes('./sync.js'), 'sync.js precached');
assert(installPaths.includes('./ui/countries.js'), 'country list precached');
// la lista dei Paesi della PWA e quella del Worker coincidono (ISO 3166-1 alpha-2, 249 codici)
const pwaCountries = (await import(pathToFileURL(resolve(root, 'ui/countries.js')))).COUNTRY_CODES, workerCountries = (await import(pathToFileURL(resolve(root, 'worker/countries.js')))).COUNTRY_CODES;
assert.deepEqual([...pwaCountries], [...workerCountries]); assert.equal(pwaCountries.length, 249); assert.equal(new Set(pwaCountries).size, 249);
assert(pwaCountries.includes('IT') && pwaCountries.includes('US') && !pwaCountries.includes('XK') && !pwaCountries.includes('UK'));

// Allowlist Cloudflare (.assetsignore, sintassi gitignore): pubblica tutto il necessario, niente dev/prototipi/test.
const rules = (await file('.assetsignore')).split(/\r?\n/).map(x => x.trim()).filter(x => x && !x.startsWith('#'));
const glob = pat => new RegExp('^' + pat.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*') + '$');
function ignored(path) { // path relativo alla root, senza ./
  let out = false;
  for (const raw of rules) {
    const neg = raw.startsWith('!'), r = (neg ? raw.slice(1) : raw).replace(/^\//, '');
    const dirRule = r.endsWith('/'), pat = dirRule ? r.slice(0, -1) : r;
    const segs = path.split('/');
    const hit = dirRule ? segs.slice(0, -1).some((_, i) => glob(pat).test(segs.slice(0, i + 1).join('/'))) : glob(pat).test(path) || segs.slice(0, -1).some((_, i) => glob(pat).test(segs.slice(0, i + 1).join('/')));
    if (hit) out = !neg;
  }
  return out;
}
for (const x of needed) if (x !== './') assert(!ignored(x.slice(2)), 'published: ' + x);
for (const x of ['legal/privacy-it.html', 'legal/termini-it.html', 'legal/privacy-en.html', 'legal/terms-en.html']) assert(!ignored(x), 'legal page published: ' + x);
for (const x of ['legal/notes.md', 'worker/index.js', 'worker/google.js', 'migrations/0001_init.sql', 'docs/backend.md', 'tests/worker-v5.mjs', 'tests/d1-fake.mjs', '.dev.vars', 'package.json']) assert(ignored(x), 'not published: ' + x);
for (const x of ['tests/shell-v4.mjs', 'docs/QA-v03.md', 'dev/shot.py', 'dev/gioco.html', 'prototypes/d-matita/app.js', 'prototypes/README.md', 'README.md', 'CLAUDE.md', 'wrangler.jsonc', 'ui/notes.md', 'fonts/LICENSE.txt', 'games/README.md'])
  assert(ignored(x), 'not published: ' + x);

// Manifest e documento coerenti con la carta del quaderno; Cloudflare invariato.
const manifest = JSON.parse(await file('manifest.webmanifest'));
assert.equal(manifest.background_color, '#19322e'); assert.equal(manifest.theme_color, '#19322e');
assert.equal(manifest.start_url, './'); assert.equal(manifest.scope, './');
assert.match(html, /<meta name="theme-color" content="#19322e">/);
// prestazioni: nessun filtro SVG o fusione a schermo intero, che il telefono ricalcolerebbe a ogni ridisegno
assert.doesNotMatch(html + await file('styles.css') + await file('ui/paper.css'), /feTurbulence|filter:\s*url\(|mix-blend-mode|backdrop-filter/, 'no live SVG filters');
assert.match(await file('_headers'), /\/fonts\/\*\n\s+Cache-Control: public, max-age=31536000, immutable/);
assert.match(html, /viewport-fit=cover/);
assert.doesNotMatch(html + source, /(?:href|src|from)\s*=?\s*["']\/(?!\/)/, 'no absolute paths (GitHub Pages subdirectory)');
// wrangler.jsonc (JSON con commenti): stesso progetto, Worker per le sole /api/*, binding D1 con segnaposto marcato.
const jsonc = (await file('wrangler.jsonc')).replace(/("(?:[^"\\]|\\.)*")|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, (m, str) => str || '');
const wrangler = JSON.parse(jsonc);
assert.equal(wrangler.name, 'brainboard'); assert.equal(wrangler.workers_dev, true); assert.equal(wrangler.assets.directory, '.');
assert.equal(wrangler.assets.not_found_handling, 'single-page-application');
for (const m of ['0001_init.sql', '0002_country.sql', '0003_chalk_scoring.sql', '0004_countdown_scoring.sql']) await access(resolve(root, 'migrations/' + m));
if (!wrangler.main) {
  // main con account spento (22/12/2026): solo file statici, nessun Worker, database o cron finché non si attiva l'account
  assert.equal(wrangler.d1_databases, undefined); assert.equal(wrangler.triggers, undefined); assert.equal(wrangler.assets.run_worker_first, undefined);
  assert.match(await file('wrangler.jsonc'), /SOLO file statici/, 'static-only mode is declared');
} else {
  assert.equal(wrangler.main, 'worker/index.js'); await access(resolve(root, wrangler.main));
  assert.equal(wrangler.assets.binding, 'ASSETS'); assert.deepEqual(wrangler.assets.run_worker_first, ['/api/*']);
  assert.equal(wrangler.d1_databases.length, 1);
  assert.equal(wrangler.triggers.crons.length, 1, 'one daily cleanup cron'); assert.match(wrangler.triggers.crons[0], /^\d+ \d+ \* \* \*$/);
  const d1 = wrangler.d1_databases[0];
  assert.equal(d1.binding, 'DB'); assert.equal(d1.database_name, 'brainboard-db'); assert.equal(d1.migrations_dir, 'migrations');
  assert.match(await file('wrangler.jsonc'), /SEGNAPOSTO/, 'placeholder database_id clearly marked until activation');
}
assert(!/GOOGLE_CLIENT_SECRET"\s*:|ID_PEPPER"\s*:/.test(jsonc), 'no secrets in wrangler.jsonc');
// il Worker non usa dipendenze npm: solo import relativi
for (const f of (await readdir(resolve(root, 'worker'))).filter(f => f.endsWith('.js')))
  for (const m of (await file('worker/' + f)).matchAll(/\bfrom\s*["']([^"']+)["']/g)) assert(m[1].startsWith('./') || m[1] === '../scoring.js', 'worker import ' + m[1]);
// il punteggio della PWA e quello del Worker sono lo stesso modulo (nessuna copia che possa divergere)
assert.match(await file('worker/validate.js'), /from '\.\.\/scoring\.js'/);
assert.match(await file('data.js'), /from '\.\/scoring\.js'/);
console.log(`PASS v0.7 — ${ids.length} game modules; ${installPaths.length} offline assets (chalk shell, sync.js, scoring.js, ui kit, 2 fonts); content-hashed cache-first service worker; lazy games; demo account removed; shared scoring.js; /api/* network-only; allowlist with legal/*.html, without worker/migrations/docs/dev/prototypes/tests; wrangler with Worker + D1.`);
