import { generatePuzzle } from '../logic/sudoku.js';
import { h, gridBoard, pointerCells, wordButton, el, ink, raw, Pen } from './kit.js';

function allowed(board, r, c, v) { // stessa regola del modulo originale
  const N = board.length, bw = N / 2;
  for (let i = 0; i < N; i++) { if (i !== c && board[r][i] === v) return false; if (i !== r && board[i][c] === v) return false; }
  const br = Math.floor(r / 2) * 2, bc = Math.floor(c / bw) * bw;
  for (let i = br; i < br + 2; i++) for (let j = bc; j < bc + bw; j++) if ((i !== r || j !== c) && board[i][j] === v) return false;
  return true;
}

export function mount(ctx) {
  const { m, els } = ctx;
  const { givens, solution } = generatePuzzle(ctx.seed, ctx.difficulty);
  const N = solution.length, bw = N / 2, board = givens.map(r => [...r]);
  let moves = 0, errors = 0, solved = false;
  const first = givens.flat().indexOf(0); let sel = first;
  els.note.textContent = `Ogni riga, colonna e riquadro contiene i numeri da 1 a ${N}, una volta sola.`;
  const sq = h('div', 'sq sudoku'); els.board.append(sq);
  const g = gridBoard(sq, N, m, 'sudoku' + N, { label: `Griglia Sudoku ${N} per ${N}`, heavy: (i, d) => d === 'v' ? i % bw === 0 : i % 2 === 0 });
  g.cells.forEach((b, i) => { if (givens[Math.floor(i / N)][i % N]) b.classList.add('given'); });
  pointerCells(sq, g, { down: i => { if (!solved) { sel = i; render(); } } });
  const keys = h('div', 'keys'); keys.style.setProperty('--k', N + 1);
  const keyBtns = [];
  for (let v = 1; v <= N; v++) {
    const k = h('button', 'key', String(v), { type: 'button', 'aria-label': `Inserisci ${v}` });
    k.addEventListener('click', () => enter(v)); keys.append(k); keyBtns.push(k);
  }
  const er = h('button', 'key key-erase', null, { type: 'button', 'aria-label': 'Cancella numero' });
  er.innerHTML = '<span>gomma</span>'; er.addEventListener('click', () => enter(0)); keys.append(er); keyBtns.push(er);
  els.tools.append(keys);
  requestAnimationFrame(() => keyBtns.forEach((k, i) => { // riquadri dei tasti disegnati
    const s = el('svg', { class: 'key-box', 'aria-hidden': 'true', viewBox: `0 0 ${k.offsetWidth} ${k.offsetHeight}`, preserveAspectRatio: 'none' }); k.prepend(s);
    const p = new Pen(m.pen, 'key' + i);
    ink(s, p.rect(4, 4, k.offsetWidth - 8, k.offsetHeight - 8, { passes: 1, w: 0.9 }), { opacity: 0.75 });
    if (i === N) { const x = k.offsetWidth / 2; ink(s, p.rect(x - 9, 10, 18, 11, { passes: 1, w: .8 }), { opacity: .6 }); raw(s, p.hatch([[x - 9, 10], [x - 1, 10], [x - 1, 21], [x - 9, 21]], { gap: 2.2, zigzag: true }), { opacity: .5 }); }
  }));

  function render() {
    const sr = Math.floor(sel / N), sc = sel % N;
    g.cells.forEach((b, i) => {
      const r = Math.floor(i / N), c = i % N, v = board[r][c];
      b.textContent = v || '';
      const bad = !!v && !givens[r][c] && !allowed(board, r, c, v);
      b.classList.toggle('bad', bad); b.classList.toggle('sel', i === sel);
      b.setAttribute('aria-pressed', String(i === sel));
      b.setAttribute('aria-label', `Riga ${r + 1}, colonna ${c + 1}: ${v || 'vuota'}${givens[r][c] ? ', indizio fisso' : ''}`);
      g.mark(i, (mg, p) => {
        const R = g.rect(i);
        if (i === sel && !solved) ink(mg, p.circle(R.x + R.s / 2, R.y + R.s / 2, R.s * 0.4, R.s * 0.38, { passes: 1 }), { color: ctx.areaInk, scale: 1.4 });
        else if (!solved && (r === sr || c === sc)) raw(mg, p.hatch([[R.x, R.y], [R.x + R.s, R.y], [R.x + R.s, R.y + R.s], [R.x, R.y + R.s]], { gap: 7, angle: 50, inset: 3 }), { color: ctx.area, w: 1, opacity: 0.28 });
        if (bad) ink(mg, p.curve([[R.x + R.s * .3, R.y + R.s * .82], [R.x + R.s * .45, R.y + R.s * .77], [R.x + R.s * .6, R.y + R.s * .84], [R.x + R.s * .72, R.y + R.s * .78]], { passes: 1 }), { color: 'var(--red)' });
      });
    });
    const left = board.flat().filter(v => !v).length;
    if (!solved) ctx.status(`${left} caselle da completare`);
  }
  function enter(v) {
    if (solved) return;
    const r = Math.floor(sel / N), c = sel % N;
    if (givens[r][c]) { ctx.status('Questa casella è un indizio fisso.', true); return; }
    if (board[r][c] === v) return;
    board[r][c] = v; moves++;
    if (v && v !== solution[r][c]) errors++;
    render();
    if (board.every((row, r) => row.every((x, c) => x === solution[r][c]))) win();
    else if (v && !allowed(board, r, c, v)) ctx.status(`Il ${v} si ripete: controlla riga, colonna e riquadro.`, true);
  }
  function win() { solved = true; keyBtns.forEach(k => k.disabled = true); g.cells.forEach(b => b.disabled = true); render(); ctx.complete({ moves, errors }); }
  function onKey(e) {
    if (solved || e.altKey || e.metaKey || e.ctrlKey) return;
    if (/^[1-9]$/.test(e.key) && +e.key <= N) { e.preventDefault(); enter(+e.key); }
    if (e.key === 'Backspace' || e.key === 'Delete') { e.preventDefault(); enter(0); }
    const d = { ArrowUp: -N, ArrowDown: N, ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (d) { e.preventDefault(); sel = (sel + d + N * N) % (N * N); render(); g.cells[sel].focus(); }
  }
  document.addEventListener('keydown', onKey);
  render();
  return {
    puzzle: { givens, solution },
    solve() { for (let i = 0; i < N * N; i++) { const r = Math.floor(i / N), c = i % N; if (!givens[r][c] && board[r][c] !== solution[r][c]) { sel = i; enter(solution[r][c]); } } },
    demo() { let k = 0; for (let i = 0; i < N * N && k < 3; i++) { const r = Math.floor(i / N), c = i % N; if (!givens[r][c]) { sel = i; enter(solution[r][c]); k++; } } const e = givens.flat().lastIndexOf(0); sel = e; render(); },
    destroy() { document.removeEventListener('keydown', onKey); },
  };
}
