import { session, dice, lv, L, h, css, range } from './base.js';
/* INDAGINE — chi abita dove? Si incrociano le frasi finché ogni casa ha il suo inquilino, il suo animale… */
const LEVEL = [[3, 2, 0], [3, 3, 0], [4, 3, 1], [4, 4, 2], [5, 4, 2]]; // case, categorie, quanto sono indirette le frasi
export const CATS = [
  { it: 'nome', en: 'name', items: [['Anna', 'Anna'], ['Bruno', 'Bruno'], ['Carla', 'Carla'], ['Dario', 'Dario'], ['Elena', 'Elena']], who: ([a]) => a, whoEn: ([, a]) => a },
  { it: 'animale', en: 'pet', items: [['gatto', 'cat'], ['cane', 'dog'], ['coniglio', 'rabbit'], ['canarino', 'canary'], ['criceto', 'hamster']], who: ([a]) => 'chi ha il ' + a, whoEn: ([, a]) => 'the ' + a + ' owner' },
  { it: 'bevanda', en: 'drink', items: [['tè', 'tea'], ['caffè', 'coffee'], ['latte', 'milk'], ['succo', 'juice'], ['cacao', 'cocoa']], who: ([a]) => 'chi beve ' + a, whoEn: ([, a]) => 'the ' + a + ' drinker' },
  { it: 'hobby', en: 'hobby', items: [['scacchi', 'chess'], ['pittura', 'painting'], ['nuoto', 'swimming'], ['chitarra', 'guitar'], ['cucina', 'cooking']], who: ([a]) => 'chi ama ' + ({ scacchi: 'gli scacchi', pittura: 'la pittura', nuoto: 'il nuoto', chitarra: 'la chitarra', cucina: 'la cucina' })[a], whoEn: ([, a]) => 'the ' + a + ' fan' },
];
// frase: [tipo, categoria, valore, categoria2, valore2 | casa]
const TEST = { at: (a, _, q) => a === q[3], not: (a, _, q) => a !== q[3], same: (a, b) => a === b, diff: (a, b) => a !== b, left: (a, b) => a + 1 === b, near: (a, b) => Math.abs(a - b) === 1, before: (a, b) => a < b };
const two = k => k !== 'at' && k !== 'not';
/** pos[categoria][valore] = casa */
export const holds = (q, pos) => TEST[q[0]](pos[q[1]][q[2]], two(q[0]) ? pos[q[3]][q[4]] : 0, q);
const perms = n => n ? perms(n - 1).flatMap(p => range(n, i => [...p.slice(0, i), n - 1, ...p.slice(i)])) : [[]];
/** visita le disposizioni compatibili; on(pos) restituisce true per fermarsi */
function search(P, on) {
  const all = perms(P.n), pair = q => two(q[0]) && q[3] !== q[1], own = range(P.cats, c => P.clues.filter(q => q[1] === c && !pair(q))), pos = [];
  const lists = range(P.cats, c => all.filter(x => own[c].every(q => { const t = []; t[c] = x; return holds(q, t); })));
  return (function go(lists) { // si fissa la categoria con meno possibilità e si sfoltiscono le altre
    const left = lists.map((l, c) => c).filter(c => lists[c]); if (!left.length) return on(pos); const c = left.sort((a, b) => lists[a].length - lists[b].length || a - b)[0];
    for (const x of lists[c]) {
      pos[c] = x; let ok = true;
      const next = lists.map((l, d) => { if (!l || d === c || !ok) return null; const qs = P.clues.filter(q => pair(q) && ((q[1] === c && q[3] === d) || (q[1] === d && q[3] === c))); const f = qs.length ? l.filter(y => { pos[d] = y; return qs.every(q => holds(q, pos)); }) : l; if (!f.length) ok = false; return f; });
      if (ok && go(next)) return true;
    }
    return false;
  })(lists);
}
export function countSolutions(P, limit = 2) { let n = 0; search(P, () => ++n >= limit); return n; }
const another = P => { let out = null; const key = JSON.stringify(P.pos); search(P, x => JSON.stringify(x) !== key && (out = x.map(r => [...r]), true)); return out; };
export function generatePuzzle(seed = 0, difficulty = 'normal') {
  const [n, cats, hard] = LEVEL[lv(difficulty)], D = dice(seed, 'indagine'), pos = range(cats, () => D.shuffle(range(n))), pool = [];
  for (let c = 0; c < cats; c++) for (let v = 0; v < n; v++) {
    pool.push([hard ? 2.2 + D.r() : D.r() * 2, ['at', c, v, pos[c][v]]]); { const k = D.pick(range(n).filter(x => x !== pos[c][v])); pool.push([1 + D.r(), ['not', c, v, k]]); }
    for (let d = 0; d < cats; d++) for (let w = 0; w < n; w++) {
      if (d === c && w <= v) continue; const a = pos[c][v], b = pos[d][w];
      if (d > c) { if (a === b) pool.push([D.r() * 1.4, ['same', c, v, d, w]]); else pool.push([1.6 + D.r(), ['diff', c, v, d, w]]); }
      if (d >= c && a !== b) { const x = a < b ? [c, v, d, w] : [d, w, c, v], gap = Math.abs(a - b); if (gap === 1) pool.push([D.r() * 1.3, [D.chance(.5) ? 'near' : 'left', ...x]]); else pool.push([.6 + D.r() * 1.3, ['before', ...x]]); }
    }
  }
  pool.sort((a, b) => a[0] - b[0]); const P = { n, cats, clues: [], pos };
  for (let x; (x = another(P));) P.clues.push(pool.find(([, q]) => !holds(q, x))[1]); // ogni frase nuova esclude una disposizione sbagliata
  for (const q of [...P.clues]) { const clues = P.clues.filter(x => x !== q); if (!another({ ...P, clues })) P.clues = clues; }
  P.clues = D.shuffle(P.clues); return P;
}
export const isSolved = (P, pos) => P.clues.every(q => holds(q, pos));
const cap = t => t[0].toUpperCase() + t.slice(1);
export function sentence([k, c, v, d, w]) {
  const A = CATS[c].who(CATS[c].items[v]), E = CATS[c].whoEn(CATS[c].items[v]), B = two(k) && CATS[d].who(CATS[d].items[w]), F = two(k) && CATS[d].whoEn(CATS[d].items[w]);
  return cap({
    at: () => L(`${A} sta nella casa ${d + 1}.`, `${E} lives in house ${d + 1}.`), not: () => L(`${A} non sta nella casa ${d + 1}.`, `${E} doesn’t live in house ${d + 1}.`),
    same: () => L(`${A} è ${B}.`, `${E} is ${F}.`), diff: () => L(`${A} non è ${B}.`, `${E} is not ${F}.`),
    left: () => L(`${A} sta subito a sinistra di ${B}.`, `${E} lives just to the left of ${F}.`), near: () => L(`${A} sta accanto a${/^a/i.test(B) ? 'd' : ''} ${B}.`, `${E} lives next to ${F}.`),
    before: () => L(`${A} sta più a sinistra di ${B}.`, `${E} lives further left than ${F}.`),
  }[k]());
}
export const game = {
  id: 'indagine', title: 'Indagine', subtitle: 'Chi abita dove?', description: 'Incrocia gli indizi e scopri chi vive in ogni casa e che cosa ama.', icon: '⌕', accent: '#4f78a8', category: 'logica',
  create(container, ctx) {
    css('indagine', `.indp .in-clues{margin:0;padding:0;list-style:none;display:grid;gap:1px}.indp .in-clue{width:100%;text-align:left;font-size:15px;line-height:1.25;padding:5px 8px 5px 22px;position:relative;color:var(--ink);min-height:30px}
.indp .in-clue::before{content:'–';position:absolute;left:8px;color:var(--ai)}.indp .in-clue[aria-pressed=true]{opacity:.45;text-decoration:line-through}.indp .in-clue.bad{color:var(--red)}
.indp .in-grid{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:4px;margin-top:8px}.indp .in-house{text-align:center;font:var(--title-w) 18px/1.2 var(--f-title);color:var(--ink-soft)}
.indp .in-cell{min-height:44px;border:1.4px dashed #e6ebd266;border-radius:8px 5px 9px 6px;font:var(--num-w) calc(16px*var(--num-k))/1 var(--f-num);color:var(--ai);overflow:hidden;padding:2px}.indp .in-cell[aria-pressed=true]{border:2px solid var(--ai);background:color-mix(in srgb,var(--a) 16%,transparent)}
.indp .keys{gap:4px;margin-top:8px}.indp .pp-tools{border-top:1.5px dashed #e6ebd22e}.indp .in-key{min-height:48px;font-size:calc(17px*var(--num-k));border:1px solid #e6ebd233;border-radius:7px 5px 8px 5px}.indp .in-key.used{opacity:.45}`);
    const P = generatePuzzle(ctx.seed, ctx.difficulty), { n, cats } = P, grid = range(cats, () => Array(n).fill(-1)); let sel = [0, 0];
    const s = session(container, ctx, { cls: 'indp', category: 'logica', flow: true, note: L('Le case sono in fila, dalla 1 a sinistra. Tocca una frase per segnarla come usata.', 'The houses are in a row, number 1 on the left. Tap a sentence to mark it as used.') }), { p } = s;
    const list = h('ul', 'in-clues'); p.board.append(list);
    const clues = P.clues.map(q => { const li = h('li'), b = h('button', 'in-clue', sentence(q), { type: 'button', 'aria-pressed': 'false' }); b.addEventListener('click', () => b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true'))); li.append(b); list.append(li); return b; });
    const box = h('div', 'in-grid'); box.style.setProperty('--n', n); p.tools.append(box); range(n, i => box.append(h('span', 'in-house', L('casa ', 'house ') + (i + 1))));
    const cells = grid.map((_, c) => range(n, i => { const b = h('button', 'in-cell', '', { type: 'button' }); b.addEventListener('click', () => { if (s.done) return; sel = [c, i]; render(); }); box.append(b); return b; }));
    const keys = h('div', 'keys'); keys.style.setProperty('--k', n); p.tools.append(keys);
    const name = (c, v) => { const [a, b] = CATS[c].items[v]; return L(a, b); };
    const keyB = range(n, v => { const b = h('button', 'key in-key', '', { type: 'button' }); b.addEventListener('click', () => put(v)); keys.append(b); return b; });
    function put(v) {
      if (s.done) return; const [c, i] = sel, row = grid[c], had = row[i] === v; s.moves++; clues.forEach(b => b.classList.remove('bad')); const old = row.indexOf(v); if (old >= 0) row[old] = -1; if (!had) row[i] = v;
      if (grid.every(r => !r.includes(-1))) {
        const pos = grid.map(r => range(n, x => r.indexOf(x)));
        if (isSolved(P, pos)) { sel = [-1, -1]; render(true); s.win(L('Caso risolto!', 'Case solved!')); return; }
        const bad = P.clues.findIndex(q => !holds(q, pos)); clues[bad].classList.add('bad'); clues[bad].setAttribute('aria-pressed', 'false'); s.wrong(L('Una frase non torna: è in rosso.', 'One sentence doesn’t fit: it is in red.')); render(true); return;
      }
      if (!had) { const k = row.indexOf(-1); if (k >= 0) sel = [c, k]; else sel = [grid.findIndex(r => r.includes(-1)), 0], sel[1] = grid[sel[0]].indexOf(-1); } render();
    }
    function render(keep) {
      const [c] = sel; cells.forEach((r, a) => r.forEach((b, i) => { const v = grid[a][i]; b.textContent = v < 0 ? '' : name(a, v); b.setAttribute('aria-pressed', String(a === sel[0] && i === sel[1])); b.setAttribute('aria-label', L(`Casa ${i + 1}, ${CATS[a].it}: ${v < 0 ? 'da scoprire' : name(a, v)}`, `House ${i + 1}, ${CATS[a].en}: ${v < 0 ? 'to find' : name(a, v)}`)); }));
      if (c >= 0) keyB.forEach((b, v) => { b.textContent = name(c, v); b.classList.toggle('used', grid[c].includes(v)); }); if (!keep && !s.done) p.say(L(`Casa ${sel[1] + 1}: scegli ${['il nome', 'l’animale', 'la bevanda', 'il passatempo'][c]}.`, `House ${sel[1] + 1}: choose the ${CATS[c].en}.`));
    }
    ctx.setHint?.(() => { if (s.done) return false; for (let c = 0; c < cats; c++) for (let i = 0; i < n; i++) { const v = P.pos[c].indexOf(i); if (grid[c][i] !== v) { sel = [c, i]; put(v); if (!s.done) p.say(L(`Casa ${i + 1}: ${name(c, v)}.`, `House ${i + 1}: ${name(c, v)}.`)); return true; } } return false; });
    render(); return () => s.end();
  },
};
