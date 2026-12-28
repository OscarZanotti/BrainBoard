import { session, actions, dice, lv, L, h, css, range, gridBoard, el, canDraw } from './base.js';
/* FUSIONE — tutte le tessere scivolano insieme e due uguali si uniscono: resta un solo numero, entro le mosse date. */
const LEVEL = [[3, 4, 2, 4, 3], [3, 5, 4, 5, 3], [4, 6, 5, 6, 2], [4, 8, 7, 8, 2], [4, 10, 9, 12, 2]]; // lato, tessere, mosse minime e massime, margine
/** 0 sinistra, 1 su, 2 destra, 3 giù */
export function slide(cells, N, dir) {
  const out = Array(N * N).fill(0); let moved = false;
  for (let k = 0; k < N; k++) { const line = range(N, i => dir === 0 ? k * N + i : dir === 2 ? k * N + N - 1 - i : dir === 1 ? i * N + k : (N - 1 - i) * N + k), v = line.map(i => cells[i]).filter(Boolean), r = []; for (let i = 0; i < v.length; i++) if (v[i] === v[i + 1]) { r.push(v[i] * 2); i++; } else r.push(v[i]); line.forEach((i, j) => { out[i] = r[j] || 0; if (out[i] !== cells[i]) moved = true; }); }
  return moved ? out : null;
}
export const isSolved = cells => cells.filter(Boolean).length === 1;
export function solve(start, N, max = 14) { let layer = [[start, []]]; const seen = new Set([start.join()]); for (let d = 0; d <= max && layer.length; d++) { const next = []; for (const [c, way] of layer) { if (isSolved(c)) return way; for (let k = 0; k < 4; k++) { const n = slide(c, N, k); if (!n || seen.has(n.join())) continue; seen.add(n.join()); next.push([n, [...way, k]]); } } layer = next; if (seen.size > 60000) return null; } return null; }
export function generatePuzzle(seed = 0, difficulty = 'normal') {
  const [N, K, lo, hi, extra] = LEVEL[lv(difficulty)], D = dice(seed, 'fusione'); let best = null, bestN = 0;
  for (let t = 0; t < 300 || !best; t++) {
    let v = [2 ** Math.min(6, 3 + Math.floor(K / 3))]; while (v.length < K) { const big = v.filter(x => x > 2); if (!big.length) break; const x = D.pick(big); v.splice(v.indexOf(x), 1); v.push(x / 2, x / 2); } if (v.length < K) continue;
    const cells = Array(N * N).fill(0), at = D.shuffle(range(N * N)); v.forEach((x, i) => { cells[at[i]] = x; }); const way = solve(cells, N, hi); if (!way || way.length < Math.min(lo, K - 2)) { if (way && way.length > bestN) { bestN = way.length; best = { size: N, cells, max: way.length + extra, best: way.length }; } continue; }
    if (way.length >= lo) return { size: N, cells, max: way.length + extra, best: way.length }; if (way.length > bestN) { bestN = way.length; best = { size: N, cells, max: way.length + extra, best: way.length }; }
  }
  return best;
}
const TINT = { 2: '#f1ead6', 4: '#f3cc81', 8: '#e58f6d', 16: '#efacbd', 32: '#c9b0ee', 64: '#9dc7f2' };
export const game = {
  id: 'fusione', title: 'Fusione', subtitle: 'Due uguali fanno uno', description: 'Fai scivolare le tessere e unisci i numeri uguali finché ne resta uno solo.', icon: '⊞', accent: '#b98a35', category: 'numeri',
  create(container, ctx) {
    css('fusione', `.fusp .fu-cell{transform:none;font-size:calc(min(100cqw,100cqh)/var(--cols)*.42*var(--num-k));color:#19322e}.fusp .fu-cell.on{background:radial-gradient(circle,var(--z) 0 96%,transparent);border-radius:12px 9px 13px 8px;margin:6%}.fusp .fu-pad{display:grid;grid-template-columns:repeat(4,64px);gap:8px;justify-content:center}.fusp .fu-pad .key{min-height:54px;border:1.4px dashed #e6ebd280;border-radius:12px 9px 13px 8px}.fusp .fu-pad svg{width:28px;height:28px}`);
    const P = generatePuzzle(ctx.seed, ctx.difficulty), N = P.size; let cells = P.cells; const past = [];
    const s = session(container, ctx, { cls: 'fusp', category: 'numeri', note: L(`Scorri il dito o usa le frecce: tutte le tessere si spostano insieme. Hai ${P.max} mosse per farne restare una sola.`, `Swipe or use the arrows: all the tiles move together. You have ${P.max} moves to leave just one.`) }), { p } = s;
    const sq = h('div'); p.board.append(sq); const g = gridBoard(sq, N, 'fusione' + N, { cellClass: 'fu-cell', label: L(`Griglia ${N} per ${N}`, `${N} by ${N} grid`) }); g.cells.forEach(b => { b.disabled = true; });
    const pad = h('div', 'fu-pad'), names = [L('Sinistra', 'Left'), L('Su', 'Up'), L('Destra', 'Right'), L('Giù', 'Down')]; range(4, k => { const b = h('button', 'key fu-dir', null, { type: 'button', 'aria-label': names[k] }), v = el('svg', { viewBox: '0 0 30 30', 'aria-hidden': 'true' }); el('path', { d: 'M24 15L6 15M13 8L6 15L13 22', fill: 'none', stroke: 'currentColor', 'stroke-width': 2.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', transform: `rotate(${k * 90} 15 15)` }, v); b.append(v); b.addEventListener('click', () => go(k)); pad.append(b); }); p.tools.append(pad);
    const [undo] = actions(p.tools, [[L('annulla', 'undo'), () => { if (s.done || !past.length) return; cells = past.pop(); render(); }], [L('ricomincia', 'restart'), () => { if (s.done) return; past.length = 0; cells = P.cells; render(); }]]);
    if (canDraw()) { let from = null; sq.addEventListener('pointerdown', e => { from = [e.clientX, e.clientY]; try { sq.setPointerCapture(e.pointerId); } catch {} }); sq.addEventListener('pointerup', e => { if (!from) return; const x = e.clientX - from[0], y = e.clientY - from[1]; from = null; if (Math.max(Math.abs(x), Math.abs(y)) < 22) return; go(Math.abs(x) > Math.abs(y) ? (x < 0 ? 0 : 2) : y < 0 ? 1 : 3); }); const f = e => { const k = ['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown'].indexOf(e.key); if (k >= 0) { e.preventDefault(); go(k); } }; document.addEventListener('keydown', f); s.off(() => document.removeEventListener('keydown', f)); }
    function go(k) {
      if (s.done) return; const n = slide(cells, N, k); if (!n) { p.say(L('Da quella parte non si muove nulla.', 'Nothing moves that way.')); return; }
      past.push(cells); cells = n; s.moves++; render(); if (isSolved(cells)) { s.win(L('Una sola tessera!', 'Just one tile!')); return; }
      if (past.length >= P.max) { past.length = 0; cells = P.cells; render(); s.wrong(L('Mosse finite: si ricomincia.', 'Out of moves: start again.')); return; } ctx.feedback?.('tap');
    }
    function render() { g.cells.forEach((b, i) => { const v = cells[i]; b.className = 'cell fu-cell' + (v ? ' on' : ''); b.textContent = v ? String(v) : ''; if (v) b.style.setProperty('--z', TINT[v] || '#91d9ba'); b.setAttribute('aria-label', L(`Riga ${Math.floor(i / N) + 1}, colonna ${i % N + 1}: ${v || 'vuota'}`, `Row ${Math.floor(i / N) + 1}, column ${i % N + 1}: ${v || 'empty'}`)); }); undo.disabled = !past.length; if (!s.done) p.say(L(`Mosse rimaste: ${P.max - past.length}`, `Moves left: ${P.max - past.length}`)); }
    ctx.setHint?.(() => { if (s.done) return false; let way = solve(cells, N, P.max - past.length); while (!way && past.length) { cells = past.pop(); way = solve(cells, N, P.max - past.length); } if (!way?.length) return false; go(way[0]); if (!s.done) p.say(L(`Mossa giusta: ${names[way[0]].toLowerCase()}.`, `Good move: ${names[way[0]].toLowerCase()}.`)); return true; });
    render(); return () => s.end();
  },
};
