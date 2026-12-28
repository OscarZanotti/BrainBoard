import { session, actions, dice, lv, L, h, css, range, gridBoard, pointerCells, draw, pen, el, canDraw, CHALKS } from './base.js';
/* INCASTRO — riempi la sagoma con tutti i pezzi. Ogni copertura completa è valida. */
const LEVEL = [[4, 4, 0, false], [5, 5, 2, false], [5, 5, 1, true], [6, 6, 3, true], [7, 7, 5, true]]; // righe, colonne, buchi, pezzi ruotati
export const normal = cells => { const r = Math.min(...cells.map(c => c[0])), k = Math.min(...cells.map(c => c[1])); return cells.map(([a, b]) => [a - r, b - k]).sort((x, y) => x[0] - y[0] || x[1] - y[1]); };
export const turn = cells => normal(cells.map(([r, c]) => [c, -r]));
export function generatePuzzle(seed = 0, difficulty = 'normal') {
  const [R, C, holes, spin] = LEVEL[lv(difficulty)], D = dice(seed, 'incastro'), near = i => [i - C, i + C, i % C ? i - 1 : -1, i % C < C - 1 ? i + 1 : -1].filter(k => k >= 0 && k < R * C);
  for (let guard = 0; ; guard++) {
    const hole = new Set(D.shuffle(range(R * C)).slice(0, holes)), left = new Set(range(R * C).filter(i => !hole.has(i))), groups = []; let ok = true;
    while (left.size && ok) { // si parte sempre dalla casella con meno vicini liberi: restano pochi avanzi
      const free = i => near(i).filter(k => left.has(k)); const i = [...left].sort((a, b) => free(a).length - free(b).length || a - b)[0], g = [i], size = D.int(3, 5); left.delete(i);
      while (g.length < size) { const next = [...new Set(g.flatMap(free))]; if (!next.length) break; const k = D.pick(next); g.push(k); left.delete(k); }
      if (g.length < 3) ok = false; groups.push(g);
    }
    if (!ok) continue;
    const pieces = groups.map(g => { const abs = g.map(i => [Math.floor(i / C), i % C]), solved = normal(abs), turns = spin ? D.int(0, 3) : 0; let shown = solved; for (let k = 0; k < turns; k++) shown = turn(shown); return { cells: shown, solution: g.slice().sort((a, b) => a - b) }; });
    const keys = pieces.map(p => JSON.stringify(p.cells)); if (new Set(keys).size < pieces.length - 1 && guard < 60) continue; // pochi pezzi uguali
    return { rows: R, cols: C, holes: [...hole].sort((a, b) => a - b), spin, pieces: D.shuffle(pieces) };
  }
}
export function place(P, cells, at) { // cells con la prima casella appoggiata su at
  const [r0, c0] = cells[0], r = Math.floor(at / P.cols) - r0, c = at % P.cols - c0, out = cells.map(([a, b]) => [a + r, b + c]);
  return out.every(([a, b]) => a >= 0 && b >= 0 && a < P.rows && b < P.cols && !P.holes.includes(a * P.cols + b)) ? out.map(([a, b]) => a * P.cols + b) : null;
}
export function isSolved(P, placed) { const all = placed.filter(Boolean).flat(); return all.length === P.rows * P.cols - P.holes.length && new Set(all).size === all.length && placed.every(Boolean) && all.every(i => !P.holes.includes(i)); }
export const game = {
  id: 'incastro', title: 'Incastro', subtitle: 'Ogni pezzo al suo posto', description: 'Riempi la sagoma usando tutti i pezzi, senza sovrapporli.', icon: '◫', accent: '#3f8f73', category: 'visuale',
  create(container, ctx) {
    css('incastro', `.incp .ic-cell{transform:none}.incp .ic-cell.hole{background:repeating-linear-gradient(45deg,#0d1f1c88 0 5px,#0d1f1c33 5px 9px)}.incp .ic-cell.on{background:color-mix(in srgb,var(--z) 58%,transparent)}
.incp .ic-tray{display:grid;grid-template-columns:repeat(var(--k),minmax(0,1fr));gap:5px;width:100%;max-width:480px;margin:0 auto}.incp .ic-piece{min-height:58px;padding:5px;border-radius:9px;display:grid;place-items:center;border:1.4px solid transparent}.incp .ic-piece[aria-pressed=true]{border:2px solid var(--ai);background:color-mix(in srgb,var(--a) 14%,transparent)}.incp .ic-piece.used{opacity:.28}.incp .ic-piece svg{width:100%;height:50px}`);
    const P = generatePuzzle(ctx.seed, ctx.difficulty), { rows: R, cols: C } = P, now = P.pieces.map(q => q.cells), placed = P.pieces.map(() => null); let sel = 0;
    const s = session(container, ctx, { cls: 'incp', category: 'visuale', aspect: C / R, note: P.spin ? L('Scegli un pezzo e tocca la lavagna. Tocca di nuovo il pezzo scelto per girarlo. Un tocco su un pezzo già messo lo toglie.', 'Choose a piece and tap the board. Tap the chosen piece again to turn it. Tap a placed piece to take it back.') : L('Scegli un pezzo e tocca dove metterlo: il pallino mostra il punto d’appoggio. Un tocco su un pezzo già messo lo toglie.', 'Choose a piece and tap where it goes: the dot marks the anchor point. Tap a placed piece to take it back.') }), { p } = s;
    const sq = h('div'); p.board.append(sq); const g = gridBoard(sq, C, 'incastro' + C, { cols: C, rows: R, cellClass: 'ic-cell', label: L('Sagoma da riempire', 'Shape to fill') });
    const tray = h('div', 'ic-tray', null, { role: 'group', 'aria-label': L('Pezzi', 'Pieces') }); tray.style.setProperty('--k', Math.min(6, Math.max(4, Math.ceil(P.pieces.length / 2)))); p.tools.append(tray);
    const btns = P.pieces.map((_, i) => { const b = h('button', 'ic-piece', null, { type: 'button' }); b.addEventListener('click', () => pick(i)); tray.append(b); return b; });
    function pick(i) { if (s.done) return; if (placed[i]) { placed[i] = null; s.moves++; } else if (sel === i && P.spin) { now[i] = turn(now[i]); s.moves++; } sel = i; render(); }
    function set(i, cells) { placed.forEach((q, k) => { if (q && q.some(c => cells.includes(c))) placed[k] = null; }); placed[i] = cells; s.moves++; sel = placed.findIndex(q => !q); render(); if (isSolved(P, placed)) s.win(L('Tutto combacia!', 'A perfect fit!')); else ctx.feedback?.('correct'); }
    function tap(i) {
      if (s.done || P.holes.includes(i)) return; const k = placed.findIndex(q => q?.includes(i));
      if (k >= 0) { placed[k] = null; sel = k; s.moves++; render(); return; }
      if (sel < 0) return; const taken = new Set(placed.filter(Boolean).flat()), free = q => q && q.every(c => !taken.has(c));
      const first = place(P, now[sel], i), all = free(first) ? [first] : range(R * C, a => place(P, now[sel], a)).filter(q => free(q) && q.includes(i));
      if (all.length) set(sel, all[0]); else p.say(L('Qui questo pezzo non ci sta.', 'This piece doesn’t fit here.'), true);
    }
    s.off(pointerCells(sq, g, { down: tap }));
    function render() {
      const owner = Array(R * C).fill(-1); placed.forEach((q, k) => q?.forEach(c => { owner[c] = k; }));
      g.cells.forEach((b, i) => { const k = owner[i], o = P.holes.includes(i); b.className = 'cell ic-cell' + (o ? ' hole' : k >= 0 ? ' on' : ''); if (k >= 0) b.style.setProperty('--z', CHALKS[k % 8]); b.setAttribute('aria-label', L(`Riga ${Math.floor(i / C) + 1}, colonna ${i % C + 1}: ${o ? 'fuori dalla sagoma' : k >= 0 ? 'pezzo ' + (k + 1) : 'libera'}`, `Row ${Math.floor(i / C) + 1}, column ${i % C + 1}: ${o ? 'outside the shape' : k >= 0 ? 'piece ' + (k + 1) : 'free'}`)); });
      btns.forEach((b, i) => {
        b.className = 'ic-piece' + (placed[i] ? ' used' : ''); b.setAttribute('aria-pressed', String(i === sel && !placed[i])); b.setAttribute('aria-label', L(`Pezzo ${i + 1}, ${now[i].length} caselle${placed[i] ? ', già messo' : ''}`, `Piece ${i + 1}, ${now[i].length} squares${placed[i] ? ', placed' : ''}`));
        b.replaceChildren(); if (!canDraw()) return; const w = Math.max(...now[i].map(c => c[1])) + 1, t = Math.max(...now[i].map(c => c[0])) + 1, v = el('svg', { viewBox: `-1 -1 ${Math.max(w, 3) * 20 + 2} ${Math.max(t, 3) * 20 + 2}`, 'aria-hidden': 'true' }), q = pen('ic' + i);
        now[i].forEach(([r, c], k) => { el('rect', { x: c * 20, y: r * 20, width: 20, height: 20, fill: CHALKS[i % 8], opacity: .45 }, v); draw(v, q.rect(c * 20, r * 20, 20, 20, { passes: 1, w: .7 }), CHALKS[i % 8]); if (!k) el('circle', { cx: c * 20 + 10, cy: r * 20 + 10, r: 3.5, fill: 'var(--ink)' }, v); }); b.append(v);
      });
      if (!s.done) p.say(L(`${placed.filter(Boolean).length} di ${placed.length} pezzi sistemati`, `${placed.filter(Boolean).length} of ${placed.length} pieces placed`));
    }
    ctx.setHint?.(() => { if (s.done) return false; const same = (a, b) => a && JSON.stringify([...a].sort((x, y) => x - y)) === JSON.stringify(b), i = P.pieces.findIndex((q, k) => !same(placed[k], q.solution)); if (i < 0) return false; const q = P.pieces[i].solution; now[i] = normal(q.map(c => [Math.floor(c / C), c % C])); set(i, [...q]); return true; });
    render(); return () => s.end();
  },
};
