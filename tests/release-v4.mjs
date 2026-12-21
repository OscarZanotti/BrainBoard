// v0.4 — rilascio del quaderno: registro dei 17 giochi, grafo completo degli asset (import ES, CSS url(),
// link di index.html) tutto precaricato in CORE e pubblicato dall'allowlist, cache v4, pulizia limitata
// alle cache brainboard-shell-*, file di sviluppo e prototipi esclusi, manifest coerente con la carta.
import assert from 'node:assert/strict';
import { readFile, access, readdir } from 'node:fs/promises';
import { resolve, dirname, posix } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import vm from 'node:vm';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const file = p => readFile(resolve(root, p), 'utf8');
const ids = ['torri', 'orbita', 'sentiero', 'nonogram', 'sudoku', 'circuito', 'bilancia', 'mosaico', 'somma', 'serie', 'frazioni', 'eco', 'duo', 'lampo', 'anagrammi', 'lessico', 'alfabeto'];
const source = await file('app.js'), html = await file('index.html');

// Registro: app.js importa esattamente i 17 moduli, ognuno rispetta il contratto.
const appImports = [...source.matchAll(/\bfrom\s*["'](\.\/[^"']+)["']/g)].map(m => m[1]);
assert.deepEqual([...new Set(appImports.filter(p => p.startsWith('./games/')).map(p => p.split('/').pop().replace('.js', '')))].sort(), [...ids].sort());
for (const id of ids) {
  const { game } = await import(pathToFileURL(resolve(root, 'games', `${id}.js`)));
  assert.equal(game.id, id); assert.equal(typeof game.create, 'function'); assert(game.title && game.description, id);
}
assert.doesNotMatch(html, /theme\.css/, 'theme.css retired in v0.4');
await assert.rejects(access(resolve(root, 'theme.css')), 'theme.css removed');

// Grafo degli asset raggiungibili dalla pagina: link e script di index.html, import ES ricorsivi, url() nei CSS.
const needed = new Set(['./', './index.html', './sw.js']);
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
for (const must of ['./ui/kit.js', './ui/pencil.js', './ui/materials.js', './ui/paper.css', './styles.css', './data.js', './audio.js', './stats.js']) assert(needed.has(must), must);
const fonts = (await readdir(resolve(root, 'fonts'))).filter(f => f.endsWith('.woff2'));
assert.equal(fonts.length, 10);
for (const f of fonts) assert(needed.has('./fonts/' + f), 'font reachable from CSS: ' + f);

// Service worker: CORE = esattamente il grafo necessario (meno sw.js), cache v4.
const sw = await file('sw.js');
let installPaths = [], currentCache, claimed = false, skipped = false;
const events = new Map(), deleted = [];
const cache = { addAll: async paths => { installPaths = Array.from(paths); }, put: async () => {} };
const self = { registration: { scope: 'https://example.test/BrainBoard/' }, addEventListener: (n, fn) => events.set(n, fn), skipWaiting: async () => { skipped = true; }, clients: { claim: async () => { claimed = true; } } };
const caches = { open: async n => { currentCache = n; return cache; }, keys: async () => ['brainboard-shell-v1', 'brainboard-shell-v3', 'brainboard-shell-v4', currentCache, 'another-app-cache', 'brainboard-user-data'], delete: async n => { deleted.push(n); return true; }, match: async req => ({ cached: typeof req === 'string' ? req : req.url }) };
vm.runInNewContext(sw, { self, caches, URL, Set, Promise, fetch: async () => { throw new Error('offline'); } });
let p; events.get('install')({ waitUntil: v => { p = v; } }); await p;
assert.equal(currentCache, 'brainboard-shell-v4-account1'); assert(skipped);
const expected = [...needed].filter(x => x !== './sw.js').sort();
assert.deepEqual([...installPaths].sort(), expected, 'CORE must list every offline asset and nothing else');
for (const x of installPaths) await access(resolve(root, x));
events.get('activate')({ waitUntil: v => { p = v; } }); await p;
assert.deepEqual(deleted, ['brainboard-shell-v1', 'brainboard-shell-v3', 'brainboard-shell-v4'], 'only old brainboard-shell caches are removed'); assert(claimed);
for (const asset of ['index.html', 'styles.css', 'ui/kit.js', 'ui/shell-draw.js', 'fonts/kalam-latin-700-normal.woff2', 'games/sudoku.js']) {
  const url = 'https://example.test/BrainBoard/' + asset;
  events.get('fetch')({ request: { method: 'GET', mode: asset === 'index.html' ? 'navigate' : 'cors', url }, respondWith: v => { p = v; } });
  assert.equal((await p).cached, asset === 'index.html' ? url : url);
}
let skippedFetch = true;
events.get('fetch')({ request: { method: 'GET', mode: 'cors', url: 'https://example.test/BrainBoard/prototypes/d-matita/app.js' }, respondWith: () => { skippedFetch = false; } });
assert(skippedFetch, 'prototypes are not served from the cache');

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
for (const x of ['tests/shell-v4.mjs', 'docs/QA-v03.md', 'dev/shot.py', 'dev/gioco.html', 'prototypes/d-matita/app.js', 'prototypes/README.md', 'README.md', 'CLAUDE.md', 'wrangler.jsonc', 'backend/worker.js', 'migrations/0001_accounts.sql', 'ui/notes.md', 'fonts/LICENSE.txt', 'games/README.md'])
  assert(ignored(x), 'not published: ' + x);

// Manifest e documento coerenti con la carta del quaderno; Cloudflare invariato.
for(const path of ['api/session','api/auth/callback','api/export','api/sync']){
  let intercepted=false;
  events.get('fetch')({request:{method:'GET',mode:'navigate',url:'https://example.test/BrainBoard/'+path},respondWith:()=>{intercepted=true;}});
  assert.equal(intercepted,false,'API must bypass service worker: '+path);
}
const manifest = JSON.parse(await file('manifest.webmanifest'));
assert.equal(manifest.background_color, '#fbfbf7'); assert.equal(manifest.theme_color, '#fbfbf7');
assert.equal(manifest.start_url, './'); assert.equal(manifest.scope, './');
assert.match(html, /<meta name="theme-color" content="#fbfbf7">/);
assert.match(html, /viewport-fit=cover/);
assert.match(html, /<filter id="wc"/, 'watercolour filter used by areaFill (avorio) is defined once in the document');
assert.doesNotMatch(html + source, /(?:href|src|from)\s*=?\s*["']\/(?!\/)/, 'no absolute paths (GitHub Pages subdirectory)');
const wrangler = JSON.parse(await file('wrangler.jsonc'));
assert.equal(wrangler.name, 'brainboard'); assert.equal(wrangler.workers_dev, true); assert.equal(wrangler.assets.directory, '.'); assert.equal(wrangler.main,'backend/worker.js'); assert.deepEqual(wrangler.assets.run_worker_first,['/api/*']); assert.equal(wrangler.vars.ACCOUNTS_ENABLED,'0');
console.log(`PASS v0.4 — ${ids.length} game modules; ${installPaths.length} offline assets (shell, ui kit, 10 fonts); cache v4; allowlist without dev/prototypes; manifest on paper colours.`);
