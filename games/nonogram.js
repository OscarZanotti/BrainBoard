import { paper, gridBoard, dualPointerCells, wordButton, later, css, h, el, ink, raw, Pen, canDraw, material } from '../ui/kit.js';
const N = 5;
const PATTERNS = [
  ["01110","11011","11111","01110","00100"],
  ["00100","01110","11111","00100","00100"],
  ["00100","01110","11111","10001","10001"],
  ["01110","10001","10001","10001","01110"],
  ["10001","01010","00100","01010","10001"],
  ["00100","01110","11111","01110","00100"],
  ["00100","00100","11111","10001","11111"],
  ["11111","00001","01111","01000","01111"],
  ["01110","11000","11100","11000","01110"],
  ["00100","01100","11111","01100","00100"],
  ["11111","10001","10101","10001","11111"],
  ["01110","11111","10101","11111","01110"],
  ["00100","10101","11111","01110","00100"],
  ["11000","11100","01110","00111","00011"],
  ["00100","01110","00100","11111","01010"],
  ["10000","11000","11100","11110","11111"],
  ["11111","10000","11110","00001","11111"],
  ["11011","11011","00100","11011","11011"],
];

export function clues(line) {
  const values = [];
  let run = 0;
  for (const cell of line) {
    if (cell) run++;
    else if (run) { values.push(run); run = 0; }
  }
  if (run) values.push(run);
  return values.length ? values : [0];
}

function allLines(size) {
  return Array.from({length: 2 ** size}, (_, mask) =>
    Array.from({length:size}, (_, i) => (mask >> i) & 1));
}
function clueKey(line) { return clues(line).join(","); }

// Exact bounded solver; uses row candidates and compatible column prefixes.
export function countSolutions(rows, cols, limit = 2) {
  const nr = rows.length, nc = cols.length;
  const rowCandidates = rows.map(clue => allLines(nc).filter(l => clueKey(l) === clue.join(",")));
  const columnCandidates = cols.map(clue => allLines(nr).filter(l => clueKey(l) === clue.join(",")));
  let count = 0;
  function search(rowIndex, columns) {
    if (count >= limit) return;
    if (rowIndex === nr) { count++; return; }
    for (const line of rowCandidates[rowIndex]) {
      const remaining = columns.map((candidates, column) =>
        candidates.filter(c => c[rowIndex] === line[column]));
      if (remaining.every(c => c.length)) search(rowIndex + 1, remaining);
      if (count >= limit) break;
    }
  }
  search(0, columnCandidates);
  return count;
}

function rotate(board) { const N=board.length; return board.map((_, r) => board.map((_, c) => board[N-1-c][r])); }
function clueData(solution) {
  return {
    rows: solution.map(clues),
    cols: solution[0].map((_, c) => clues(solution.map(row => row[c]))),
  };
}
const UNIQUE_PATTERNS = PATTERNS.map(pattern => pattern.map(row => [...row].map(Number))).filter(board => {
  const {rows, cols} = clueData(board);
  return countSolutions(rows, cols) === 1;
});

export function generatePuzzle(seed = 0, difficulty="normal") {
  const number = Number.isFinite(Number(seed)) ? Math.trunc(Number(seed)) >>> 0 : 0;
  // Mix the seed so successive challenges don't look like chronological rotations.
  let x = (number ^ 0x9e3779b9) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x21f0aaad) >>> 0;
  x = Math.imul(x ^ (x >>> 15), 0x735a2d97) >>> 0;
  x ^= x >>> 15;
  let solution;
  if(difficulty!=="normal"){
    const N=difficulty==="beginner"?3:difficulty==="easy"?4:difficulty==="expert"?8:7;
    let state=x>>>0;
    const random=()=>{state=(state+0x6d2b79f5)>>>0;let t=Math.imul(state^(state>>>15),1|state);t^=t+Math.imul(t^(t>>>7),61|t);return ((t^(t>>>14))>>>0)/4294967296;};
    // Generate a balanced solvable design, and bound the generation work.
    for(let i=0;i<60;i++){
      const candidate=Array.from({length:N},()=>Array.from({length:N},()=>random()<.58?1:0));
      const {rows,cols}=clueData(candidate);
      const filled=candidate.flat().filter(Boolean).length;
      if(filled>N*N*.35&&filled<N*N*.8&&countSolutions(rows,cols)===1){solution=candidate;break;}
    }
    if(!solution)solution=Array.from({length:N},(_,r)=>Array.from({length:N},(_,c)=>c<=r?1:0));
  } else solution = UNIQUE_PATTERNS[(x >>> 0) % UNIQUE_PATTERNS.length].map(row => [...row]);
  for (let n = 0; n < ((x >>> 12) & 3); n++) solution = rotate(solution);
  if ((x >>> 18) & 1) solution = solution.map(row => [...row].reverse());
  return {solution, ...clueData(solution)};
}


// Interfaccia a matita del quaderno. La logica sopra (figure, indizi, risolutore, generatore) è invariata.
const STYLE = `
.ngp .ng{--G:min(calc(100cqw / (1 + var(--kx))),calc(100cqh / (1 + var(--ky))));--cf:min(25px,calc(var(--G) / var(--n) * .44));display:grid;grid-template-columns:calc(var(--G) * var(--kx)) var(--G);grid-template-rows:calc(var(--G) * var(--ky)) var(--G)}
.ngp .ng .sq{width:var(--G);height:var(--G)}
.ngp .ng-corner{font:calc(14px*var(--note-k))/1 var(--f-note);color:var(--ink-soft);display:grid;place-items:center;opacity:.8}
.ngp .ng-cols{display:grid;grid-template-columns:repeat(var(--n),1fr);padding:0 2%;align-items:end}
.ngp .ng-rows{display:grid;grid-template-rows:repeat(var(--n),1fr);padding:2% 0}
.ngp .ng-col{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;padding-bottom:3px}
.ngp .ng-row{display:flex;align-items:center;justify-content:flex-end;gap:.55em;padding-right:7px}
.ngp .ng-col span,.ngp .ng-row span{font:var(--num-w) calc(var(--cf)*var(--num-k))/1.08 var(--f-num);color:var(--ink)}
.ngp .ng-col.is-done span,.ngp .ng-row.is-done span{color:var(--ink-soft);opacity:.5;text-decoration:line-through 1.5px}
.ngp .ng-col.is-bad span,.ngp .ng-row.is-bad span{color:var(--red);text-decoration:underline wavy 1px;text-underline-offset:3px}
.ngp .ng-cell{touch-action:none}
.ngp .ng-mode .word-t{display:inline-flex;align-items:center;gap:7px}
.ngp .ng-ic{width:18px;height:18px;flex:none;overflow:visible}
.ngp .ng-mode[aria-pressed=false] .word-t{color:var(--ink-soft)}
`;

/** una casella colorata a mano, secondo il materiale: pastello a zig-zag, acquerello o evidenziatore */
function fillCell(g, pen, m, R, o = {}) {
  const q = R.s * (o.inset ?? 0.09), x0 = R.x + q, y0 = R.y + q, x1 = R.x + R.s - q, y1 = R.y + R.s - q;
  const poly = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], trace = o.trace ? { dur: 0.22 } : undefined;
  if (m.fill === 'hatch') {
    raw(g, pen.hatch(poly, { angle: -40, gap: Math.max(2.2, R.s / 16), zigzag: true, inset: 0.4 }), { color: 'var(--ai)', w: 1.2, opacity: 0.9, trace });
    return;
  }
  if (m.fill === 'wash') {
    const j = () => pen.rand(-1, 1) * R.s * 0.035, pts = [[x0 + j(), y0 + j()], [(x0 + x1) / 2 + j(), y0 + j()], [x1 + j(), y0 + j()], [x1 + j(), (y0 + y1) / 2 + j()], [x1 + j(), y1 + j()], [(x0 + x1) / 2 + j(), y1 + j()], [x0 + j(), y1 + j()], [x0 + j(), (y0 + y1) / 2 + j()]];
    const d = 'M' + pts.map(([x, y]) => x.toFixed(1) + ' ' + y.toFixed(1)).join('L') + 'Z';
    const a = el('path', { d, fill: 'var(--a)', opacity: 0.62, stroke: 'var(--a)', 'stroke-width': 1.4, 'stroke-opacity': 0.5, 'stroke-linejoin': 'round', class: trace ? 'fade' : undefined }, g);
    a.style?.setProperty?.('--d', '0s');
  } else {
    const w = (y1 - y0) / 2 + 1;
    raw(g, `M${x0.toFixed(1)} ${(y0 + w / 2).toFixed(1)}L${x1.toFixed(1)} ${(y0 + w / 2 + pen.rand(-.8, .8)).toFixed(1)}`, { color: 'var(--a)', w, opacity: 0.7, cap: 'butt', blend: 'multiply', trace });
    raw(g, `M${x0.toFixed(1)} ${(y1 - w / 2).toFixed(1)}L${x1.toFixed(1)} ${(y1 - w / 2 + pen.rand(-.8, .8)).toFixed(1)}`, { color: 'var(--a)', w, opacity: 0.7, cap: 'butt', blend: 'multiply', trace: trace && { dur: 0.22, delay: 0.1 } });
  }
  raw(g, pen.hatch(poly, { angle: 40, gap: Math.max(4, R.s / 9), inset: 1 }), { color: 'var(--ai)', w: 0.7, opacity: 0.4 });
}

export const game = {
  id: "nonogram",
  title: "Nonogram",
  subtitle: "Logica visiva",
  description: "Colora le caselle seguendo gli indizi e scopri la figura nascosta.",
  icon: "▦",
  accent: "#7057cd",
  create(container, ctx) {
    css('nonogram', STYLE);
    const {solution, rows, cols} = generatePuzzle(ctx.seed, ctx.difficulty);
    const N = solution.length, m = material(), draw = canDraw();
    // 0 = da decidere, 1 = colorata, 2 = segnata vuota
    const grid = Array.from({length: N}, () => Array(N).fill(0));
    let mode = 1, moves = 0, errors = 0, solved = false, target = 1, strokeWrong = false;
    const mr = Math.max(...rows.map(r => r.length)), mc = Math.max(...cols.map(c => c.length));
    const kx = (mr * 0.42 + 0.34) / N, ky = (mc * 0.46 + 0.3) / N;
    const p = paper(container, { cls: 'ngp', category: 'visuale', aspect: (1 + kx) / (1 + ky),
      note: 'I numeri sono gruppi di caselle piene, separati da almeno una vuota. Trascina per colorare; doppio tocco o tasto destro per segnare vuoto.' });
    const wrap = h('div', 'ng'), corner = h('div', 'ng-corner', `${N}×${N}`, { 'aria-hidden': 'true' });
    const colBox = h('div', 'ng-cols'), rowBox = h('div', 'ng-rows'), sq = h('div', 'ng-board');
    wrap.style.setProperty('--kx', kx.toFixed(4)); wrap.style.setProperty('--ky', ky.toFixed(4)); wrap.style.setProperty('--n', N);
    wrap.append(corner, colBox, rowBox, sq); p.board.append(wrap);
    const colEls = cols.map((cl, c) => { const d = h('div', 'ng-col', null, { 'aria-label': `Indizi colonna ${c + 1}: ${cl.join(', ')}` }); cl.forEach(n => d.append(h('span', '', String(n)))); colBox.append(d); return d; });
    const rowEls = rows.map((cl, r) => { const d = h('div', 'ng-row', null, { 'aria-label': `Indizi riga ${r + 1}: ${cl.join(', ')}` }); cl.forEach(n => d.append(h('span', '', String(n)))); rowBox.append(d); return d; });
    const g = gridBoard(sq, N, 'nonogram' + N, { cellClass: 'ng-cell', label: 'Griglia Nonogram' });

    const tools = h('div', 'row-words');
    const paint = wordButton('colora', 'ngp', { cls: 'ng-mode ng-paint', ring: false });
    const empty = wordButton('segna vuoto', 'nge', { cls: 'ng-mode ng-empty', ring: false });
    tools.append(paint, empty); p.tools.append(tools);
    if (draw) { // piccole icone a matita dentro le parole: un quadretto colorato e una X
      const ip = new Pen(m.pen, 'ng-icone');
      const a = el('svg', { class: 'ng-ic', viewBox: '0 0 20 20', 'aria-hidden': 'true' }); paint.querySelector('.word-t').prepend(a);
      ink(a, ip.rect(2, 2, 16, 16, { passes: 1, w: 0.9 })); fillCell(a, ip, m, { x: 2, y: 2, s: 16 }, { inset: 0.05 });
      const b = el('svg', { class: 'ng-ic', viewBox: '0 0 20 20', 'aria-hidden': 'true' }); empty.querySelector('.word-t').prepend(b);
      ink(b, ip.rect(2, 2, 16, 16, { passes: 1, w: 0.9 })); ink(b, ip.cross(10, 10, 4.5), { color: 'var(--ink-soft)', scale: 1.2 });
    }
    function setMode(v) {
      mode = v;
      paint.setAttribute('aria-pressed', String(v === 1)); empty.setAttribute('aria-pressed', String(v === 2));
      paint.classList.toggle('is-active', v === 1); empty.classList.toggle('is-active', v === 2);
      paint.ring(v === 1); empty.ring(v === 2);
    }
    paint.addEventListener('click', () => setMode(1)); empty.addEventListener('click', () => setMode(2));
    const unLater = later(() => setMode(mode));

    const rowCandidates = rows.map(clue => allLines(N).filter(line => clueKey(line) === clue.join(",")));
    const colCandidates = cols.map(clue => allLines(N).filter(line => clueKey(line) === clue.join(",")));
    const canFit = (line, candidates) => candidates.some(candidate => line.every((v, i) => !v || (v === 1) === Boolean(candidate[i])));
    const total = solution.flat().filter(Boolean).length;

    function paintCell(i, fresh) {
      const r = Math.floor(i / N), c = i % N, v = grid[r][c];
      g.cells[i].classList.toggle('is-filled', v === 1); g.cells[i].classList.toggle('is-empty', v === 2);
      g.cells[i].setAttribute('aria-label', `Riga ${r + 1}, colonna ${c + 1}: ${['non assegnata', 'colorata', 'vuota'][v]}`);
      g.cells[i].setAttribute('aria-pressed', String(v === 1));
      g.mark(i, (mg, pen) => {
        const R = g.rect(i);
        if (v === 1) fillCell(mg, pen, m, R, { trace: fresh });
        else if (v === 2 && !solved) { const [x, y] = g.center(i); ink(mg, pen.cross(x, y, R.s * 0.16), { color: 'var(--ink-soft)', scale: 1.2, opacity: 0.85, trace: fresh ? { dur: 0.12 } : undefined }); }
      });
    }
    function lines() {
      for (let r = 0; r < N; r++) {
        rowEls[r].classList.toggle('is-done', clueKey(grid[r].map(x => x === 1)) === rows[r].join(','));
        rowEls[r].classList.toggle('is-bad', !canFit(grid[r], rowCandidates[r]));
      }
      for (let c = 0; c < N; c++) {
        const col = grid.map(row => row[c]);
        colEls[c].classList.toggle('is-done', clueKey(col.map(x => x === 1)) === cols[c].join(','));
        colEls[c].classList.toggle('is-bad', !canFit(col, colCandidates[c]));
      }
      const filled = grid.flat().filter(v => v === 1).length;
      if (!solved) p.say(`${filled} di ${total} caselle colorate`);
    }
    function set(i, v) {
      if (solved) return;
      const r = Math.floor(i / N), c = i % N;
      if (grid[r][c] === v) return;
      grid[r][c] = v; moves++;
      if ((v === 1 && solution[r][c] === 0) || (v === 2 && solution[r][c] === 1)) errors++;
      paintCell(i, true); lines();
      if (grid.every((row, r) => row.every((x, c) => (x === 1) === Boolean(solution[r][c])))) {
        solved = true; paint.disabled = empty.disabled = true; g.cells.forEach(b => b.disabled = true);
        for (let k = 0; k < N * N; k++) if (grid[Math.floor(k / N)][k % N] === 2) paintCell(k); // via le X: resta la figura
        p.say('Figura completata!'); ctx.complete({moves, errors});
      } else if (v) {
        const row = grid[r], col = grid.map(line => line[c]);
        if (!canFit(row, rowCandidates[r]) || !canFit(col, colCandidates[c])) { if (!strokeWrong) ctx.feedback?.('wrong'); strokeWrong = true; }
        else if (clueKey(row.map(x => x === 1)) === rows[r].join(',') || clueKey(col.map(x => x === 1)) === cols[c].join(',')) ctx.feedback?.('correct');
      }
    }
    // tocco: alterna la casella; trascinando, tutte le caselle attraversate prendono lo stesso valore della prima
    let before=null;
    const toggleEmpty=(i,second)=>{strokeWrong=false;const r=Math.floor(i/N),c=i%N;if(solved)return;if(second&&before){grid[r][c]=before.v;({moves,errors}=before);} /* doppio tocco: il primo non conta */set(i,grid[r][c]===2?0:2);};
    const off = dualPointerCells(sq,g,{
      primary: i => { strokeWrong=false;const r=Math.floor(i/N),c=i%N;before={v:grid[r][c],moves,errors};target=grid[r][c]===mode?0:mode;set(i,target); },
      alternate:toggleEmpty,
      move:i=>set(i,target)
    });
    ctx.setHint?.(()=>{const i=solution.flat().findIndex((v,i)=>grid[Math.floor(i/N)][i%N]!== (v?1:2));if(i<0)return false;const r=Math.floor(i/N),c=i%N;set(i,solution[r][c]?1:2);if(!solved)p.say(`Indizio: riga ${r+1}, colonna ${c+1}.`);return true;});
    function onKey(e) {
      if (solved || e.altKey || e.metaKey || e.ctrlKey) return;
      const k = g.cells.indexOf(e.target); if (k < 0) return;
      const d = {ArrowUp: -N, ArrowDown: N, ArrowLeft: -1, ArrowRight: 1}[e.key];
      if (d) { e.preventDefault(); g.cells[(k + d + N * N) % (N * N)].focus?.(); }

    }
    p.root.addEventListener('keydown', onKey);
    for (let i = 0; i < N * N; i++) paintCell(i);
    setMode(1); lines();
    return () => { unLater(); off(); p.root.removeEventListener?.('keydown', onKey); p.destroy(); };
  },
};
