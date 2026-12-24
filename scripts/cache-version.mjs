// Impronta dei file offline → VERSION in sw.js. Da eseguire prima di ogni commit che tocca l'app:
//   node scripts/cache-version.mjs          aggiorna sw.js
//   node scripts/cache-version.mjs --check  esce con errore se sw.js non è aggiornato
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
const root = new URL('../', import.meta.url), sw = await readFile(new URL('sw.js', root), 'utf8');
export const core = [...sw.match(/const CORE = \[([\s\S]*?)\];/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
const hash = createHash('sha256').update(sw.replace(/const VERSION = '[^']*'/, ''));
for (const p of core) hash.update(p).update(await readFile(new URL(p === './' ? 'index.html' : p, root)));
export const version = hash.digest('hex').slice(0, 10);
export const current = sw.match(/const VERSION = '([^']*)'/)[1];
if (process.argv[1]?.endsWith('cache-version.mjs')) {
  if (process.argv.includes('--check')) { if (version !== current) { console.error(`sw.js non aggiornato: ${current} → ${version}. Esegui: node scripts/cache-version.mjs`); process.exit(1); } }
  else { await writeFile(new URL('sw.js', root), sw.replace(/const VERSION = '[^']*'/, `const VERSION = '${version}'`)); }
  console.log('cache', version, core.length, 'file');
}
