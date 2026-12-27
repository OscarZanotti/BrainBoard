// Esegue tutte le suite di tests/ e l'impronta della cache:  node scripts/test.mjs   (usato anche da GitHub Actions)
import { readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
const NOT_SUITES = new Set(['d1-fake.mjs', 'integration-v2.mjs']); // un aiuto per i test e una suite storica (vedi README §9)
const jobs = [['scripts/cache-version.mjs', '--check'], ...readdirSync(root + 'tests').filter(f => f.endsWith('.mjs') && !NOT_SUITES.has(f)).sort().map(f => ['tests/' + f])];
let failed = 0;
for (const args of jobs) {
  const r = spawnSync(process.execPath, ['--experimental-sqlite', '--no-warnings', ...args], { cwd: root, encoding: 'utf8', timeout: 180000 });
  if (r.status === 0) console.log('ok      ' + args[0]);
  else { failed++; console.log('FALLITO ' + args[0] + '\n' + (r.stdout + r.stderr).slice(-3000)); }
}
console.log(failed ? `${failed} su ${jobs.length} falliti` : `tutti passati (${jobs.length})`);
process.exit(failed ? 1 : 0);
