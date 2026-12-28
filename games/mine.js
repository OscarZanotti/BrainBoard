import { session, dice, lv, L, h, css, gridBoard, pointerCells, draw } from './base.js';
/* MINE — campo minato senza fortuna: ogni campo si risolve ragionando, a partire dalla zona già scoperta. */
const LEVEL = [[5, 4], [6, 6], [7, 9], [8, 13], [9, 17]];
export const around = (i, N) => { const r = Math.floor(i / N), c = i % N, out = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if ((a || b) && r + a >= 0 && r + a < N && c + b >= 0 && c + b < N) out.push((r + a) * N + c + b); return out; };
export function openFrom(i, P, open) { const todo = [i]; while (todo.length) { const k = todo.pop(); if (open.has(k)) continue; open.add(k); if (P.counts[k] === 0) todo.push(...around(k, P.size)); } return open; }
/** deduzioni certe dato ciò che è scoperto: { safe, mines } */
export function deduce(P, open, known = new Set()) {
  const N = P.size, sets = [], safe = new Set(), mines = new Set();
  for (const i of open) { const hidden = around(i, N).filter(k => !open.has(k)), rest = hidden.filter(k => !known.has(k)), n = P.counts[i] - (hidden.length - rest.length); if (rest.length) sets.push([rest, n]); }
  const use = ([cells, n]) => { if (n === 0) cells.forEach(k => safe.add(k)); else if (n === cells.length) cells.forEach(k => mines.add(k)); };
  sets.forEach(use); if (safe.size || mines.size) return { safe, mines };
  for (const [a, n] of sets) for (const [b, m] of sets) if (a !== b && a.length < b.length && a.every(k => b.includes(k))) use([b.filter(k => !a.includes(k)), m - n]);
  if (!safe.size && !mines.size) { const rest = P.counts.map((_, i) => i).filter(i => !open.has(i) && !known.has(i)), n = P.mines.length - known.size; if (rest.length) use([rest, n]); }
  return { safe, mines };
}
export function solvable(P) {
  const open = openFrom(P.start, P, new Set()), known = new Set();
  for (;;) { if (open.size === P.size ** 2 - P.mines.length) return true; const d = deduce(P, open, known); if (!d.safe.size && !d.mines.size) return false; d.mines.forEach(k => known.add(k)); d.safe.forEach(k => openFrom(k, P, open)); }
}
export function generatePuzzle(seed = 0, difficulty = 'normal') {
  const [N, M] = LEVEL[lv(difficulty)], D = dice(seed, 'mine');
  for (;;) {
    const start = D.int(1, N - 2) * N + D.int(1, N - 2), no = new Set([start, ...around(start, N)]);
    const mines = D.shuffle(Array.from({ length: N * N }, (_, i) => i).filter(i => !no.has(i))).slice(0, M).sort((a, b) => a - b), set = new Set(mines);
    const P = { size: N, start, mines, counts: Array.from({ length: N * N }, (_, i) => set.has(i) ? -1 : around(i, N).filter(k => set.has(k)).length) };
    if (openFrom(start, P, new Set()).size < (N * N - M) * .7 && solvable(P)) return P;
  }
}
export const isSolved = (P, open) => open.size === P.size ** 2 - P.mines.length && P.mines.every(i => !open.has(i));
export const game = {
  id: 'mine', title: 'Mine', subtitle: 'Un campo da ripulire', description: 'Scopri tutte le caselle sicure: i numeri dicono quante mine ci sono intorno.', icon: '✹', accent: '#4f78a8', category: 'logica',
  create(container, ctx) {
    css('mine', `.minp .mn-cell{transform:none;font-size:calc(min(100cqw,100cqh)/var(--cols)*.6*var(--num-k))}.minp .mn-cell.hid{background:#c9dfe62b;box-shadow:inset 0 0 0 1px #e6ebd21c}.minp .mn-cell.n1{color:#b4d8ff}.minp .mn-cell.n2{color:#a5e5c7}.minp .mn-cell.n3{color:#ffde9e}.minp .mn-cell.n4,.minp .mn-cell.n5,.minp .mn-cell.n6{color:#ffc0d0}.minp .mn-cell.hint{outline:2px dashed var(--ai);outline-offset:-4px}.minp .mn-mode{min-height:52px;font-size:calc(20px*var(--num-k))}.minp .bx-opts{max-width:360px}`);
    const P = generatePuzzle(ctx.seed, ctx.difficulty), N = P.size, mineSet = new Set(P.mines), open = openFrom(P.start, P, new Set()), flags = new Set(); let flagging = false, tip = -1, hit = -1;
    const s = session(container, ctx, { cls: 'minp', category: 'logica', note: L(`Ci sono ${P.mines.length} mine. Ogni numero conta quelle nelle otto caselle intorno: si risolve ragionando, senza tirare a caso.`, `There are ${P.mines.length} mines. Each number counts those in the eight squares around it: it can be solved by reasoning, with no guessing.`) }), { p } = s;
    const sq = h('div'); p.board.append(sq); const g = gridBoard(sq, N, 'mine' + N, { cellClass: 'mn-cell', label: L(`Campo ${N} per ${N}`, `${N} by ${N} field`) });
    const box = h('div', 'bx-opts'); p.tools.append(box);
    const modes = [L('scopri', 'uncover'), L('bandierina', 'flag')].map((t, k) => { const b = h('button', 'bx-opt mn-mode', t, { type: 'button' }); b.addEventListener('click', () => { flagging = !!k; render(); }); box.append(b); return b; });
    function flag(i) { if (s.done || open.has(i)) return; s.moves++; flags.has(i) ? flags.delete(i) : flags.add(i); tip = -1; ctx.feedback?.('tap'); render(); }
    function tap(i, e) {
      if (s.done || open.has(i)) return; if (flagging || e?.button === 2) { flag(i); return; }
      if (flags.has(i)) { p.say(L('Qui c’è una bandierina: toglila prima di scoprire.', 'There is a flag here: remove it first.')); return; }
      s.moves++; tip = -1;
      if (mineSet.has(i)) { flags.add(i); hit = i; s.wrong(L('Era una mina! L’ho segnata: continua.', 'That was a mine! I marked it: carry on.')); render(true); return; }
      openFrom(i, P, open); open.forEach(k => flags.delete(k)); render();
      if (isSolved(P, open)) { P.mines.forEach(k => flags.add(k)); s.win(L('Campo ripulito!', 'Field cleared!')); render(true); } else ctx.feedback?.('correct');
    }
    s.off(pointerCells(sq, g, { down: tap }));
    const menu = e => { e.preventDefault?.(); const i = g.cellAt(e); if (i >= 0) flag(i); }; sq.addEventListener('contextmenu', menu);
    function render(keep) {
      g.cells.forEach((b, i) => {
        const o = open.has(i), f = flags.has(i), v = P.counts[i]; b.className = 'cell mn-cell' + (o ? ' n' + v : ' hid') + (i === tip ? ' hint' : ''); b.textContent = o && v ? String(v) : '';
        b.setAttribute('aria-label', L(`Riga ${Math.floor(i / N) + 1}, colonna ${i % N + 1}: ${o ? v || 'libera' : f ? 'bandierina' : 'coperta'}`, `Row ${Math.floor(i / N) + 1}, column ${i % N + 1}: ${o ? v || 'clear' : f ? 'flag' : 'covered'}`));
        g.mark(i, f ? (mg, q) => { const { x, y, s: z } = g.rect(i), c = i === hit ? 'var(--red)' : 'var(--ai)'; draw(mg, [...q.line(x + z * .36, y + z * .2, x + z * .36, y + z * .82, { passes: 1 }), ...q.line(x + z * .36, y + z * .22, x + z * .74, y + z * .36, { passes: 1 }), ...q.line(x + z * .74, y + z * .36, x + z * .36, y + z * .52, { passes: 1 })], c); } : null);
      });
      modes.forEach((b, k) => b.setAttribute('aria-pressed', String(flagging === !!k)));
      if (!keep && !s.done) p.say(L(`Da scoprire: ${N * N - P.mines.length - open.size} · bandierine: ${flags.size}/${P.mines.length}`, `To uncover: ${N * N - P.mines.length - open.size} · flags: ${flags.size}/${P.mines.length}`));
    }
    ctx.setHint?.(() => {
      if (s.done) return false; const known = new Set(); let d = deduce(P, open, known); while (!d.safe.size && d.mines.size) { d.mines.forEach(k => known.add(k)); d = deduce(P, open, known); }
      const i = [...d.safe][0]; if (i === undefined) return false; flags.delete(i); tip = i; render(); p.say(L(`Riga ${Math.floor(i / N) + 1}, colonna ${i % N + 1}: è sicura.`, `Row ${Math.floor(i / N) + 1}, column ${i % N + 1}: it is safe.`)); return true;
    });
    render(); return () => s.end();
  },
};
