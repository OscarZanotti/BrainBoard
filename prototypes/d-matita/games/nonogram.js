import { generatePuzzle, clues } from '../logic/nonogram.js';
import { h, gridBoard, pointerCells, wordButton, el, ink, raw, Pen } from './kit.js';
import { areaFill } from '../materials.js';

export function mount(ctx) {
  const { m, els } = ctx;
  const { solution, rows, cols } = generatePuzzle(ctx.seed, ctx.difficulty);
  const N = solution.length, grid = Array.from({ length: N }, () => Array(N).fill(0));
  let mode = 1, moves = 0, errors = 0, solved = false, target = 1;
  els.note.textContent = 'I numeri sono gruppi di caselle piene, separati da almeno una vuota. Trascina per colorarne molte.';
  const wrap = h('div', 'ng'), colBox = h('div', 'ng-cols'), rowBox = h('div', 'ng-rows'), corner = h('div', 'ng-corner', `${N}×${N}`);
  const sq = h('div', 'sq nonogram');
  wrap.append(corner, colBox, rowBox, sq); els.board.append(wrap);
  const colEls = cols.map((cl, c) => { const d = h('div', 'ng-col', null, { 'aria-label': `Indizi colonna ${c + 1}: ${cl.join(', ')}` }); cl.forEach(n => d.append(h('span', '', String(n)))); colBox.append(d); return d; });
  const rowEls = rows.map((cl, r) => { const d = h('div', 'ng-row', null, { 'aria-label': `Indizi riga ${r + 1}: ${cl.join(', ')}` }); cl.forEach(n => d.append(h('span', '', String(n)))); rowBox.append(d); return d; });
  colBox.style.gridTemplateColumns = rowBox.style.gridTemplateRows = `repeat(${N},1fr)`;
  const g = gridBoard(sq, N, m, 'nonogram' + N, { label: 'Griglia Nonogram' });
  const mr = Math.max(...rows.map(r => r.length)), mc = Math.max(...cols.map(c => c.length));
  ctx.aspect = (1 + (mr * 0.42 + 0.3) / N) / (1 + (mc * 0.45 + 0.25) / N);
  const ro = new ResizeObserver(() => {
    const W = els.board.clientWidth, H = els.board.clientHeight;
    const kx = (mr * 0.42 + 0.3) / N, ky = (mc * 0.45 + 0.25) / N;
    const G = Math.floor(Math.min(W / (1 + kx), H / (1 + ky)));
    wrap.style.setProperty('--G', G + 'px'); wrap.style.setProperty('--bl', Math.round(G * kx) + 'px'); wrap.style.setProperty('--bt', Math.round(G * ky) + 'px');
    wrap.style.setProperty('--cf', Math.round(Math.min(26, G / N * 0.42)) + 'px');
  });
  ro.observe(els.board);

  const tools = h('div', 'row-words');
  const paint = wordButton('✎ colora', m, 'ngp'), empty = wordButton('× segna vuoto', m, 'nge');
  tools.append(paint, empty); els.tools.append(tools);
  function setMode(v) { mode = v; paint.setAttribute('aria-pressed', v === 1); empty.setAttribute('aria-pressed', v === 2); paint.ring(v === 1); empty.ring(v === 2); }
  paint.addEventListener('click', () => setMode(1)); empty.addEventListener('click', () => setMode(2));
  requestAnimationFrame(() => setMode(1));

  const color = m.fill === 'hatch' ? ctx.areaInk : ctx.area;
  function paintCell(i) {
    const r = Math.floor(i / N), c = i % N, v = grid[r][c];
    g.mark(i, (mg, p) => {
      const R = g.rect(i), q = R.s * 0.08;
      if (v === 1) {
        const poly = [[R.x + q, R.y + q], [R.x + R.s - q, R.y + q], [R.x + R.s - q, R.y + R.s - q], [R.x + q, R.y + R.s - q]];
        if (m.fill === 'hatch') { raw(mg, p.hatch(poly, { angle: -40, gap: 2.6, zigzag: true, inset: 0.4 }), { color, w: 1.2, opacity: 0.9, trace: { dur: 0.22 } }); }
        else areaFill(mg, poly, color, m, 'ng' + i, { scale: R.s / 60 * 1.1, trace: { dur: 0.22 } });
        if (m.fill !== 'hatch') raw(mg, p.hatch(poly, { angle: 40, gap: 5.5, inset: 1 }), { color: 'var(--ink)', w: 0.7, opacity: 0.35 });
      } else if (v === 2) { const [x, y] = g.center(i); ink(mg, p.cross(x, y, R.s * 0.17), { color: 'var(--ink-soft)', scale: 1.2, opacity: 0.85 }); }
    });
    g.cells[i].setAttribute('aria-label', `Riga ${r + 1}, colonna ${c + 1}: ${['non assegnata', 'colorata', 'vuota'][v]}`);
  }
  function lines() {
    for (let r = 0; r < N; r++) rowEls[r].classList.toggle('done', clues(grid[r].map(x => x === 1 ? 1 : 0)).join() === rows[r].join());
    for (let c = 0; c < N; c++) colEls[c].classList.toggle('done', clues(grid.map(row => row[c] === 1 ? 1 : 0)).join() === cols[c].join());
    const filled = grid.flat().filter(v => v === 1).length, tot = solution.flat().filter(Boolean).length;
    if (!solved) ctx.status(`${filled} di ${tot} caselle colorate`);
  }
  function set(i, v) {
    if (solved) return;
    const r = Math.floor(i / N), c = i % N;
    if (grid[r][c] === v) return;
    grid[r][c] = v; moves++;
    if ((v === 1 && !solution[r][c]) || (v === 2 && solution[r][c])) errors++;
    paintCell(i); lines();
    if (grid.every((row, r) => row.every((x, c) => (x === 1) === !!solution[r][c]))) {
      solved = true; paint.disabled = empty.disabled = true; g.cells.forEach(b => b.disabled = true);
      ctx.status('Figura completata!'); ctx.complete({ moves, errors });
    }
  }
  pointerCells(sq, g, {
    down: (i, e) => { const r = Math.floor(i / N), c = i % N, act = e.button === 2 ? 2 : mode; target = grid[r][c] === act ? 0 : act; set(i, target); },
    move: i => set(i, target),
  });
  sq.addEventListener('contextmenu', e => e.preventDefault());
  for (let i = 0; i < N * N; i++) paintCell(i);
  lines();
  return {
    puzzle: { solution, rows, cols },
    solve() { for (let i = 0; i < N * N; i++) { const s = solution[Math.floor(i / N)][i % N]; if (s && grid[Math.floor(i / N)][i % N] !== 1) set(i, 1); if (!s && grid[Math.floor(i / N)][i % N] === 1) set(i, 0); } },
    demo() { let k = 0; for (let i = 0; i < N * N; i++) { const s = solution[Math.floor(i / N)][i % N]; if (i < N * 3 && s) set(i, 1); else if (i < N * 2 && !s && k++ < 2) set(i, 2); } },
    destroy() { ro.disconnect(); },
  };
}
