// Percorsi di vittoria dei giochi della v0.12, calcolati dal generatore: li usano tests/games-v12.mjs (DOM finto)
// e dev/qa-v12.py (tocchi veri nel browser). Non pubblicato.
// Passi: { s: '.selettore', i: indice } tocca, { wait: ms } aspetta (nei test fa scattare i timer).
export async function recipe(id, m, P) {
  const a = [], c = (s, i = 0) => a.push({ s, i }), w = ms => a.push({ wait: ms }), READY = '.bx-ready', sorted = x => JSON.stringify([...x].sort((p, q) => p - q));
  const type = word => { for (const ch of word) c('.bx-key', 'ABCDEFGHILMNOPQRSTUVZ'.indexOf(ch)); };
  switch (id) {
    case 'codice': P.solution.forEach((v, i) => { c('.cod-slot', i); c('.cod-key', v - 1); }); break;
    case 'mine': { const open = m.openFrom(P.start, P, new Set()); for (let i = 0; i < P.size ** 2; i++) if (!open.has(i) && !P.mines.includes(i)) { c('.mn-cell', i); m.openFrom(i, P, open); } break; }
    case 'travaso': for (const [x, y] of m.solve(P.tubes, P.cap)) { c('.tv-tube', x); c('.tv-tube', y); } break;
    case 'indagine': P.pos.forEach((row, k) => { for (let i = 0; i < P.n; i++) { c('.in-cell', k * P.n + i); c('.in-key', row.indexOf(i)); } }); break;
    case 'incastro': { const { turn, normal, place } = m; let sel = 0; P.pieces.forEach((q, k) => { if (k !== sel) c('.ic-piece', k); const goal = JSON.stringify(normal(q.solution.map(i => [Math.floor(i / P.cols), i % P.cols]))); let now = q.cells, n = 0; while (JSON.stringify(now) !== goal && n++ < 4) { now = turn(now); c('.ic-piece', k); } for (let i = 0; i < P.rows * P.cols; i++) if (sorted(place(P, now, i) || []) === JSON.stringify(q.solution)) { c('.ic-cell', i); break; } sel = k + 1; }); break; }
    case 'specchi': for (const [i, k] of Object.entries(P.solution)) { c('.se-cell', +i); if (k === '\\') c('.se-cell', +i); } break;
    case 'ponti': P.edges.forEach(([x, y], e) => { for (let k = 0; k < P.solution[e]; k++) { c('.pt-cell', P.isles[x].at); c('.pt-cell', P.isles[y].at); } }); break;
    case 'parcheggio': { let pos = [...P.start]; for (const [k, x] of m.solve(P, P.start)) { c('.pk-cell', m.cellsOf(P, k, pos[k])[0]); const to = m.cellsOf(P, k, x); c('.pk-cell', x > pos[k] ? to.at(-1) : to[0]); pos[k] = x; } break; }
    case 'simmetria': for (let k = 1; k <= P.colors; k++) { if (P.colors > 1) c('.sy-color', k - 1); P.solution.forEach((v, i) => { if (v === k && !P.givens[i]) c('.sy-cell', i); }); } break;
    case 'bersaglio': for (const r of P.rounds) { let nums = [...r.nums], sel = -1; for (const [x, op, y] of m.solve(nums, r.target, P.ops)) { if (sel !== x) { if (sel >= 0) c('.be-num', sel); c('.be-num', x); } c('.be-op', [...P.ops].indexOf(op)); c('.be-num', y); const v = m.calc(nums[x], op, nums[y]); nums = [...nums.filter((_, k) => k !== x && k !== y), v]; sel = nums.length - 1; } } break;
    case 'piramide': { let n = -1; P.rows.forEach((r, y) => r.forEach((v, i) => { n++; if (P.givens.some(g => g[0] === y && g[1] === i)) return; c('.pi-brick', n); for (const d of String(v)) c('.bx-key', '12345<67890!'.indexOf(d)); })); break; }
    case 'cifrario': [...new Set(P.words.join(''))].forEach(x => { if (x in P.givens) return; c('.ci-cell', P.words.join('').indexOf(x)); c('.ci-key', (P.solution[x] + 9) % 10); }); break;
    case 'linea': for (const r of P.rounds) { const d = Math.round(r.pos * m.STEPS) - m.STEPS / 2; for (let k = 0; k < Math.abs(d); k++) c(d > 0 ? '.ln-more' : '.ln-less'); c('.ln-ok'); w(1000); } break;
    case 'fusione': for (const k of m.solve(P.cells, P.size)) c('.fu-dir', k); break;
    case 'mappa': for (const r of P.rounds) { c(READY); for (const o of r) c('.mp-cell', o.at); } break;
    case 'rotazioni': case 'orologi': case 'proverbi': for (const r of P.rounds) c('.bx-opt', r.answer); break;
    case 'manca': for (const r of P.rounds) { c(READY); c('.bx-opt', r.answer); } break;
    case 'racconto': c(READY); for (const r of P.rounds) c('.bx-opt', r.answer); break;
    case 'indietro': P.cards.forEach((_, i) => i < 2 ? c('.id-next') : c('.bx-opt', P.answers[i] ? 0 : 1)); break;
    case 'bicchieri': for (const r of P.rounds) { c('.bc-go'); w(600 + r.swaps.length * (P.ms + m.PAUSE)); c('.bc-cup', r.ball); w(1000); } break;
    case 'scatola': for (const r of P.rounds) { r.steps.forEach(() => c('.sc-next')); for (const x of r.inside) c('.bx-opt', r.options.indexOf(x)); } break;
    case 'ritratto': for (const r of P.rounds) { c(READY); r.ask.forEach((k, j) => { for (let n = (r.target[k] - r.start[k] + P.variants) % P.variants; n > 0; n--) c('.ri-part', j); }); c('.ri-ok'); } break;
    case 'segreta': type(P.answer); c('.bx-key', 22); break;
    case 'intreccio': for (const x of P.words) { c('.it-cell', x.from); c('.it-cell', x.to); } break;
    case 'cruciverba': { const seen = new Map(), all = [...new Set(P.words.flatMap(x => m.cellsOf(P, x)))].sort((x, y) => x - y); P.words.forEach(x => m.cellsOf(P, x).forEach((k, i) => seen.set(k, x.word[i]))); for (const k of all) { c('.cv-cell', all.indexOf(k)); type(seen.get(k)); } break; }
    case 'contrari': for (const r of P.rounds) for (const [x, y] of r.pairs) { c('.co-a', r.left.indexOf(x)); c('.co-b', r.right.indexOf(y)); } break;
  }
  return a;
}
