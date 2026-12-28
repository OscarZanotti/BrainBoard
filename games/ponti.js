import { session, actions, dice, lv, L, h, css, range, gridBoard, pointerCells, draw, el, canDraw } from './base.js';
/* PONTI — collega le isole con ponti dritti, uno o due per coppia, senza incroci: tutto l'arcipelago resta unito. */
const LEVEL = [[4, 5], [5, 7], [6, 10], [7, 14], [8, 18]];
/** archi possibili fra isole che si vedono: [a, b, caselle fra le due] */
export function edgesOf(N, isles) {
  const at = new Map(isles.map((q, k) => [q.at, k])), out = [];
  isles.forEach((q, k) => { for (const step of [1, N]) { const mid = []; let i = q.at; for (;;) { if (step === 1 && i % N === N - 1) break; i += step; if (i >= N * N) break; if (at.has(i)) { out.push([k, at.get(i), mid]); break; } mid.push(i); } } });
  return out;
}
const linked = (n, edges, v) => { const seen = new Set([0]), todo = [0]; while (todo.length) { const a = todo.pop(); edges.forEach(([x, y], e) => { if (!v[e] || (x !== a && y !== a)) return; const b = x === a ? y : x; if (!seen.has(b)) { seen.add(b); todo.push(b); } }); } return seen.size === n; };
export const isSolved = (P, v) => P.isles.every((q, k) => P.edges.reduce((t, [a, b], e) => t + (a === k || b === k ? v[e] : 0), 0) === q.n) && linked(P.isles.length, P.edges, v);
export function countSolutions(P, limit = 2) {
  const { isles, edges } = P, need = isles.map(q => q.n), room = isles.map((_, k) => edges.reduce((t, [a, b]) => t + (a === k || b === k ? 2 : 0), 0)), v = edges.map(() => 0), used = new Uint8Array(P.size ** 2); let n = 0;
  (function go(e) {
    if (e === edges.length) { if (linked(isles.length, edges, v)) n++; return; }
    const [a, b, mid] = edges[e]; room[a] -= 2; room[b] -= 2;
    for (let x = 2; x >= 0 && n < limit; x--) {
      if (need[a] < x || need[b] < x || need[a] - x > room[a] || need[b] - x > room[b] || (x && mid.some(i => used[i]))) continue;
      v[e] = x; need[a] -= x; need[b] -= x; if (x) for (const i of mid) used[i] = 1; go(e + 1); if (x) for (const i of mid) used[i] = 0; need[a] += x; need[b] += x; v[e] = 0;
    }
    room[a] += 2; room[b] += 2;
  })(0);
  return n;
}
export function generatePuzzle(seed = 0, difficulty = 'normal') {
  const [N, K] = LEVEL[lv(difficulty)], D = dice(seed, 'ponti');
  for (let want = K, tries = 0; ; tries++) {
    if (tries > 150) { want--; tries = 0; } const used = new Uint8Array(N * N), pos = [D.int(0, N * N - 1)], links = []; used[pos[0]] = 1;
    for (let t = 0; pos.length < want && t < 200; t++) {
      const from = D.int(0, pos.length - 1), [dr, dc] = D.pick([[0, 1], [1, 0], [0, -1], [-1, 0]]), len = D.int(2, Math.min(5, N - 1)); let r = Math.floor(pos[from] / N), c = pos[from] % N; const mid = []; let ok = true;
      for (let k = 1; k <= len; k++) { r += dr; c += dc; if (r < 0 || c < 0 || r >= N || c >= N || used[r * N + c]) { ok = false; break; } if (k < len) mid.push(r * N + c); }
      if (!ok || [[0, 1], [1, 0], [0, -1], [-1, 0]].some(([x, y]) => (x !== -dr || y !== -dc) && r + x >= 0 && c + y >= 0 && r + x < N && c + y < N && pos.includes((r + x) * N + c + y))) continue;
      used[r * N + c] = 1; mid.forEach(i => { used[i] = 1; }); links.push([pos[from], r * N + c, D.int(1, 2)]); pos.push(r * N + c);
    }
    if (pos.length < want) continue;
    const isles = [...pos].sort((a, b) => a - b).map(at => ({ at, n: links.reduce((t, [a, b, x]) => t + (a === at || b === at ? x : 0), 0) })), edges = edgesOf(N, isles), solution = edges.map(() => 0);
    links.forEach(([a, b, x]) => { const e = edges.findIndex(([p, q]) => isles[p].at === Math.min(a, b) && isles[q].at === Math.max(a, b)); if (e >= 0) solution[e] = x; });
    // qualche ponte in più fra isole che si vedono, dove non incrocia nulla
    edges.forEach(([a, b, mid], e) => { if (!solution[e] && D.chance(.4) && !mid.some(i => used[i])) { const x = D.int(1, 2); solution[e] = x; isles[a].n += x; isles[b].n += x; mid.forEach(i => { used[i] = 1; }); } });
    const P = { size: N, isles, edges, solution }; if (isles.some(q => q.n > 8) || !isSolved(P, solution)) continue;
    if (countSolutions(P) === 1) return P;
  }
}
export const game = {
  id: 'ponti', title: 'Ponti', subtitle: 'Un solo arcipelago', description: 'Collega le isole: il numero dice quanti ponti partono da ognuna.', icon: '⌢', accent: '#3f8f73', category: 'visuale',
  create(container, ctx) {
    css('ponti', `.ponp .pt-cell{transform:none;font-size:calc(min(100cqw,100cqh)/var(--cols)*.48*var(--num-k));color:var(--ink)}.ponp .pt-cell.ok{color:var(--ai)}.ponp .pt-cell.over{color:var(--red)}`);
    const P = generatePuzzle(ctx.seed, ctx.difficulty), N = P.size, v = P.edges.map(() => 0), at = new Map(P.isles.map((q, k) => [q.at, k])), past = []; let sel = -1, drag = false;
    const s = session(container, ctx, { cls: 'ponp', category: 'visuale', note: L('Trascina da un’isola all’altra, o toccale una dopo l’altra: un ponte, poi due, poi nessuno. I ponti non si incrociano e tutte le isole devono restare collegate.', 'Drag from one island to another, or tap one and then the other: one bridge, then two, then none. Bridges never cross and all the islands must stay connected.') }), { p } = s;
    const sq = h('div'); p.board.append(sq); const g = gridBoard(sq, N, 'ponti' + N, { cellClass: 'pt-cell', noLines: true, label: L('Arcipelago', 'Islands') }); const roads = canDraw() ? el('g', {}, g.under) : null;
    const [undo] = actions(p.tools, [[L('annulla', 'undo'), () => { if (s.done || !past.length) return; past.pop().forEach((x, e) => { v[e] = x; }); render(); }], [L('svuota', 'clear'), () => { if (s.done) return; past.push([...v]); v.fill(0); render(); }]]);
    const cross = e => P.edges.some(([, , m], k) => k !== e && v[k] && m.some(i => P.edges[e][2].includes(i)));
    function join(a, b) {
      const e = P.edges.findIndex(([x, y]) => (x === a && y === b) || (x === b && y === a)); if (e < 0) { p.say(L('Queste isole non si vedono in linea retta.', 'These islands don’t face each other in a straight line.'), true); return false; }
      if (!v[e] && cross(e)) { p.say(L('Un altro ponte sbarra la strada.', 'Another bridge is in the way.'), true); return false; }
      past.push([...v]); v[e] = (v[e] + 1) % 3; s.moves++; done(); return true;
    }
    function done() { render(); if (isSolved(P, v)) s.win(L('Arcipelago collegato!', 'All the islands are connected!')); else ctx.feedback?.('tap'); }
    s.off(pointerCells(sq, g, {
      down(i) { if (s.done) return; const k = at.get(i); drag = false; if (k === undefined) { sel = -1; render(); return; } if (sel >= 0 && sel !== k) { const a = sel; if (join(a, k)) sel = -1; else sel = k; if (!s.done) render(sel >= 0); return; } sel = sel === k ? -1 : k; render(); },
      move(i) { const k = at.get(i); if (s.done || sel < 0 || k === undefined || k === sel) return; const a = sel; sel = k; if (join(a, k)) { sel = -1; if (!s.done) render(); } },
    }));
    function render(keep) {
      const have = P.isles.map((_, k) => P.edges.reduce((t, [a, b], e) => t + (a === k || b === k ? v[e] : 0), 0));
      g.cells.forEach((b, i) => {
        const k = at.get(i); if (k === undefined) { b.setAttribute('aria-hidden', 'true'); b.setAttribute('tabindex', '-1'); return; } const q = P.isles[k]; b.textContent = String(q.n); b.className = 'cell pt-cell' + (have[k] === q.n ? ' ok' : have[k] > q.n ? ' over' : '');
        b.setAttribute('aria-label', L(`Isola riga ${Math.floor(i / N) + 1}, colonna ${i % N + 1}: ${have[k]} ponti su ${q.n}${k === sel ? ', scelta' : ''}`, `Island row ${Math.floor(i / N) + 1}, column ${i % N + 1}: ${have[k]} of ${q.n} bridges${k === sel ? ', selected' : ''}`));
        g.mark(i, (mg, w) => { const [x, y] = g.center(i), z = g.c * .4; el('circle', { cx: x, cy: y, r: z, fill: k === sel ? '#3f6d61' : '#19322e' }, mg); draw(mg, w.circle(x, y, z, z, { passes: 1 }), k === sel ? 'var(--ai)' : have[k] > q.n ? 'var(--red)' : have[k] === q.n ? 'var(--ai)' : 'var(--ink)', { scale: k === sel ? 1.7 : 1 }); });
      });
      if (roads) { roads.replaceChildren(); P.edges.forEach(([a, b], e) => { if (!v[e]) return; const [x1, y1] = g.center(P.isles[a].at), [x2, y2] = g.center(P.isles[b].at), hor = y1 === y2; for (const o of v[e] === 2 ? [-g.c * .1, g.c * .1] : [0]) el('path', { d: `M${x1 + (hor ? 0 : o)} ${y1 + (hor ? o : 0)}L${x2 + (hor ? 0 : o)} ${y2 + (hor ? o : 0)}`, stroke: 'var(--ai)', 'stroke-width': 2.6, 'stroke-linecap': 'round' }, roads); }); }
      undo.disabled = !past.length; if (!keep && !s.done) p.say(sel >= 0 ? L('Ora l’isola da collegare.', 'Now the island to connect.') : L(`${have.filter((x, k) => x === P.isles[k].n).length} di ${P.isles.length} isole a posto`, `${have.filter((x, k) => x === P.isles[k].n).length} of ${P.isles.length} islands done`));
    }
    ctx.setHint?.(() => { if (s.done) return false; const e = v.findIndex((x, k) => x !== P.solution[k] && P.solution[k] > 0), k = e >= 0 ? e : v.findIndex((x, j) => x !== P.solution[j]); if (k < 0) return false; past.push([...v]); P.edges.forEach(([, , m], j) => { if (j !== k && v[j] && !P.solution[j] && m.some(i => P.edges[k][2].includes(i))) v[j] = 0; }); v[k] = P.solution[k]; s.moves++; sel = -1; done(); return true; });
    render(); return () => s.end();
  },
};
