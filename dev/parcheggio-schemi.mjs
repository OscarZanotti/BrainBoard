// Cerca schemi per games/parcheggio.js e li stampa nel formato di BANK (non pubblicato).
//   node dev/parcheggio-schemi.mjs <lato> <mezzi> <mosse minime> <mosse massime> <quanti>
import { dice } from '../games/base.js';
import { cellsOf, reach, isSolved } from '../games/parcheggio.js';
const [N, K, lo, hi, want] = process.argv.slice(2).map(Number), row = Math.floor((N - 1) / 2);
function board(P, pos) { const g = new Int8Array(P.size ** 2).fill(-1); P.cars.forEach((_, k) => cellsOf(P, k, pos[k]).forEach(i => { g[i] = k; })); return g; }
function distances(P, start, cap) { // distanza di ogni posizione dall'uscita più vicina
  const key = p => p.join(''), seen = new Map([[key(start), start]]), todo = [start], near = new Map();
  while (todo.length) { const q = todo.pop(), list = []; P.cars.forEach((_, k) => reach(P, q, k).forEach(x => { const n = [...q]; n[k] = x; const c = key(n); list.push(c); if (!seen.has(c)) { seen.set(c, n); todo.push(n); } })); near.set(key(q), list); if (seen.size > cap) return null; }
  const dist = new Map(); let layer = [...seen].filter(([, p]) => isSolved(P, p)).map(([c]) => c); layer.forEach(c => dist.set(c, 0));
  for (let d = 1; layer.length; d++) { const next = []; for (const c of layer) for (const n of near.get(c)) if (!dist.has(n)) { dist.set(n, d); next.push(n); } layer = next; }
  return [...dist].map(([c, d]) => [seen.get(c), d]);
}
for (let seed = 0, found = 0; found < want; seed++) {
  const D = dice(seed, 'parcheggio'), P = { size: N, cars: [{ hor: true, line: row, len: 2 }] }, pos = [D.int(0, 1)];
  for (let t = 0; P.cars.length < K && t < 200; t++) {
    const hor = D.chance(.45), len = D.chance(N === 6 ? .35 : .2) ? 3 : 2, line = D.int(0, N - 1), x = D.int(0, N - len); if (hor && line === row) continue;
    const g = board(P, pos); P.cars.push({ hor, line, len }); if (cellsOf(P, P.cars.length - 1, x).some(i => g[i] >= 0)) P.cars.pop(); else pos.push(x);
  }
  if (P.cars.length < K) continue;
  const all = distances(P, pos, 5000)?.filter(q => q[1] >= lo && q[1] <= hi); if (!all?.length) continue;
  const [start, moves] = all.reduce((a, b) => (b[1] > a[1] ? b : a)); found++;
  console.log(P.cars.map((c, k) => (c.hor ? 'h' : 'v') + c.line + start[k] + c.len).join(''), moves);
}
