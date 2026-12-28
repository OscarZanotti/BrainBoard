import { session, dice, lv, L, h, css, range, gridBoard, pointerCells, draw, el, canDraw } from './base.js';
/* SIMMETRIA — metà disegno c'è già: completa l'altra metà come in uno specchio. */
const LEVEL = [[6, 1, ['v'], .4], [6, 2, ['v', 'h'], .45], [8, 2, ['v', 'h', 'd'], .42], [8, 3, ['h', 'd', 'e'], .5], [10, 3, ['d', 'e', 'c'], .5]]; // lato, colori, assi, quante caselle piene
const TINT = ['#91d9ba', '#f3cc81', '#efacbd'], SIGN = ['●', '▲', '■'], NAME = [['cerchio', 'circle'], ['triangolo', 'triangle'], ['quadrato', 'square']];
export const twin = (i, N, axis) => { const r = Math.floor(i / N), c = i % N, m = N - 1; const [a, b] = { v: [r, m - c], h: [m - r, c], d: [c, r], e: [m - c, m - r], c: [m - r, m - c] }[axis]; return a * N + b; };
const given = (i, N, axis) => { const r = Math.floor(i / N), c = i % N; return { v: c < N / 2, h: r < N / 2, d: c >= r, e: r + c < N, c: r < N / 2 }[axis]; };
export function generatePuzzle(seed = 0, difficulty = 'normal') {
  const [N, colors, axes, fill] = LEVEL[lv(difficulty)], D = dice(seed, 'simmetria'), axis = D.pick(axes), full = Array(N * N).fill(0);
  for (;;) { full.fill(0); let n = 0; range(N * N).forEach(i => { if (given(i, N, axis) && D.chance(fill)) { const v = D.int(1, colors), t = twin(i, N, axis); full[i] = full[t] = v; if (t !== i) n++; } }); if (n >= N && new Set(full.filter(Boolean)).size === colors) break; }
  return { size: N, colors, axis, solution: [...full], givens: range(N * N, i => given(i, N, axis)) };
}
export const isSolved = (P, cells) => cells.every((v, i) => v === P.solution[i]);
export const game = {
  id: 'simmetria', title: 'Simmetria', subtitle: 'L’altra metà', description: 'Completa la metà mancante del disegno come se fosse riflessa in uno specchio.', icon: '◨', accent: '#3f8f73', category: 'visuale',
  create(container, ctx) {
    css('simmetria', `.simp .sy-cell{transform:none;font:normal calc(min(100cqw,100cqh)/var(--cols)*.5)/1 sans-serif;color:var(--z,var(--ink))}.simp .sy-cell.on{background:color-mix(in srgb,var(--z) 24%,transparent)}.simp .sy-cell.half{background-color:#0d1f1c55}.simp .sy-cell.half.on{background:color-mix(in srgb,var(--z) 24%,transparent)}.simp .sy-cell.bad{background:repeating-linear-gradient(45deg,#f6a0a155 0 3px,transparent 3px 8px)}.simp .sy-color{font:normal 25px/1 sans-serif;color:var(--z)}`);
    const P = generatePuzzle(ctx.seed, ctx.difficulty), N = P.size, cells = P.solution.map((v, i) => P.givens[i] ? v : 0), total = P.solution.filter((v, i) => v && !P.givens[i]).length; let color = 1, bad = -1;
    const how = { v: L('Lo specchio è la linea verticale al centro.', 'The mirror is the vertical line in the middle.'), h: L('Lo specchio è la linea orizzontale al centro.', 'The mirror is the horizontal line in the middle.'), d: L('Lo specchio è la diagonale.', 'The mirror is the diagonal line.'), e: L('Lo specchio è la diagonale.', 'The mirror is the diagonal line.'), c: L('Attenzione: qui il disegno non è riflesso, ma girato di mezzo giro attorno al centro.', 'Careful: here the drawing is not reflected but turned half a turn around the centre.') }[P.axis];
    const s = session(container, ctx, { cls: 'simp', category: 'visuale', note: how + ' ' + (P.colors > 1 ? L('Scegli un segno e tocca le caselle da completare.', 'Choose a mark and tap the squares to complete.') : L('Tocca le caselle da completare.', 'Tap the squares to complete.')) }), { p } = s;
    const sq = h('div'); p.board.append(sq); const g = gridBoard(sq, N, 'simmetria' + N, { cellClass: 'sy-cell', label: L(`Griglia ${N} per ${N}`, `${N} by ${N} grid`) });
    if (canDraw()) { const line = { v: [150, -4, 150, 304], h: [-4, 150, 304, 150], d: [0, 0, 300, 300], e: [300, 0, 0, 300] }[P.axis]; if (line) el('path', { d: `M${line[0]} ${line[1]}L${line[2]} ${line[3]}`, stroke: '#ffde9e', 'stroke-width': 3, 'stroke-dasharray': '9 6', 'stroke-linecap': 'round' }, g.over); else { el('path', { d: 'M-4 150L304 150', stroke: '#ffde9e', 'stroke-width': 2, 'stroke-dasharray': '3 8' }, g.over); el('circle', { cx: 150, cy: 150, r: 6, fill: '#ffde9e' }, g.over); } }
    const keys = h('div', 'keys'); keys.style.setProperty('--k', P.colors); if (P.colors > 1) p.tools.append(keys);
    const cb = range(P.colors, k => { const b = h('button', 'key sy-color', SIGN[k], { type: 'button', 'aria-label': L(...NAME[k]) }); b.style.setProperty('--z', TINT[k]); b.addEventListener('click', () => { color = k + 1; render(); }); keys.append(b); return b; });
    function put(i, v) { cells[i] = v; bad = -1; render(); if (isSolved(P, cells)) s.win(L('Simmetria perfetta!', 'Perfect symmetry!')); else ctx.feedback?.('correct'); }
    function tap(i) { if (s.done || P.givens[i] || cells[i]) return; s.moves++; if (P.solution[i] === color) { put(i, color); return; } bad = i; render(true); s.wrong(P.solution[i] ? L('Il posto è giusto, il segno no.', 'Right place, wrong mark.') : L('Qui resta vuoto: guarda la casella riflessa.', 'This one stays empty: look at the mirrored square.')); }
    s.off(pointerCells(sq, g, { down: tap }));
    function render(keep) {
      g.cells.forEach((b, i) => { const v = cells[i]; b.className = 'cell sy-cell' + (P.givens[i] ? '' : ' half') + (v ? ' on' : '') + (i === bad ? ' bad' : ''); b.textContent = v ? SIGN[v - 1] : ''; if (v) b.style.setProperty('--z', TINT[v - 1]); b.setAttribute('aria-label', L(`Riga ${Math.floor(i / N) + 1}, colonna ${i % N + 1}: ${v ? NAME[v - 1][0] : 'vuota'}`, `Row ${Math.floor(i / N) + 1}, column ${i % N + 1}: ${v ? NAME[v - 1][1] : 'empty'}`)); });
      cb.forEach((b, k) => b.setAttribute('aria-pressed', String(color === k + 1))); const n = cells.filter((v, i) => v && !P.givens[i]).length; if (!keep && !s.done) p.say(L(`Caselle da completare: ${total - n}`, `Squares to complete: ${total - n}`));
    }
    ctx.setHint?.(() => { if (s.done) return false; const i = P.solution.findIndex((v, k) => v && !cells[k]); if (i < 0) return false; s.moves++; put(i, P.solution[i]); return true; });
    render(); return () => s.end();
  },
};
