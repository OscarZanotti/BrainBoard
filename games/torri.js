/*
 * TORRI — place one rook in each row and column, avoiding the ruins.
 * A seeded upper-triangular set of allowable placements guarantees a unique
 * solution: some row/column must be solved before the next becomes available.
 */
const SIZE = 4;
const CELLS = SIZE * SIZE;

function randomGenerator(seed) {
  let n = (Number(seed) >>> 0) || 1;
  return () => {
    n = (n + 0x6D2B79F5) >>> 0;
    let t = n;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(items, random) {
  const values = [...items];
  for (let i = values.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [values[i], values[j]] = [values[j], values[i]];
  }
  return values;
}

export function generatePuzzle(seed = 1, difficulty = "normal") {
  const SIZE = difficulty === "easy" ? 3 : difficulty === "hard" ? 6 : 4, CELLS=SIZE*SIZE;
  const rand = randomGenerator(seed);
  const rows = shuffle(Array.from({length:SIZE},(_,i)=>i), rand);
  const cols = shuffle(Array.from({length:SIZE},(_,i)=>i), rand);
  const allowed = Array(CELLS).fill(false);
  const solution = [];
  const extras = [];
  for (let i = 0; i < SIZE; i++) {
    const cell = rows[i] * SIZE + cols[i];
    solution.push(cell);
    allowed[cell] = true;
    for (let j = i + 1; j < SIZE; j++) {
      extras.push(rows[i] * SIZE + cols[j]);
    }
  }
  const picked = shuffle(extras, rand).slice(0, difficulty==="easy"?2:difficulty==="hard"?15:5);
  for (const cell of picked) allowed[cell] = true;
  return { allowed, solution: solution.sort((a, b) => a - b) };
}

export function countSolutions(allowed) {
  const SIZE=Math.sqrt(allowed.length);
  let count = 0;
  function dfs(row, usedColumns) {
    if (row === SIZE) { count += 1; return; }
    for (let col = 0; col < SIZE; col++) {
      if ((usedColumns & (1 << col)) === 0 && allowed[row * SIZE + col]) {
        dfs(row + 1, usedColumns | (1 << col));
      }
    }
  }
  dfs(0, 0);
  return count;
}

export function isSolved(selected, allowed) {
  const SIZE=Math.sqrt(allowed.length);
  if (selected.size !== SIZE) return false;
  const rows = new Set(), cols = new Set();
  for (const index of selected) {
    if (!allowed[index]) return false;
    rows.add(Math.floor(index / SIZE));
    cols.add(index % SIZE);
  }
  return rows.size === SIZE && cols.size === SIZE;
}

const styles = `
.torri-puzzle { display: grid; gap: 14px; justify-items: center; width: 100%; color: inherit; }
.torri-puzzle .game-note { width: 100%; max-width: 430px; margin: 0; line-height: 1.45; }
.torri-puzzle .torri-board { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; width: 100%; max-width: 342px; padding: 9px; border-radius: 20px; background: #e8dfd0; box-sizing: border-box; }
.torri-puzzle .torri-cell { appearance: none; display: flex; align-items: center; justify-content: center; width: 100%; min-width: 0; min-height: 0; aspect-ratio: 1; margin: 0; padding: 0; border: 2px solid #e4d7bf; border-radius: 12px; background: #fffaf0; color: #806344; font-family: inherit; font-size: clamp(24px, 8vw, 46px); line-height: 1; cursor: pointer; touch-action: manipulation; -webkit-tap-highlight-color: transparent; transition: background .12s, transform .12s, border-color .12s; }
.torri-puzzle .torri-cell:not(:disabled):active { transform: scale(.93); }
.torri-puzzle .torri-cell:focus-visible { outline: 3px solid #aa521d; outline-offset: 2px; }
.torri-puzzle .torri-cell.ruin { color: #9c8b74; font-size: clamp(15px, 5vw, 30px); background: repeating-linear-gradient(45deg, #c0ad92, #c0ad92 5px, #c8b79e 5px, #c8b79e 10px); border-color: #b7a487; cursor: default; opacity: 1; }
.torri-puzzle .torri-cell.tower { border-color: #445b49; background: #445b49; color: #fff; }
.torri-puzzle .torri-cell.tower.conflict { border-color: #ac4734; background: #ac4734; color: #fff; }
.torri-puzzle.is-solved .torri-cell.tower { border-color: #2f784f; background: #2f784f; }
.torri-puzzle .torri-meta { width: 100%; max-width: 342px; display: flex; align-items: center; justify-content: space-between; gap: 10px; font-size: .86rem; font-weight: 650; }
.torri-puzzle .torri-counts { color: inherit; opacity: .8; }
.torri-puzzle .torri-reset { color: inherit; font: inherit; border: 0; background: transparent; text-decoration: underline; padding: 7px 4px; cursor: pointer; }
.torri-puzzle .torri-status { margin-top: 0; min-height: 1.4em; text-align: center; font-size: .84rem; color: inherit; }
.torri-puzzle .torri-status.caution { color: #a63d2a; font-weight: 700; }
.torri-puzzle .torri-status.success { color: #28714a; font-weight: 700; }
@media (prefers-reduced-motion: reduce) { .torri-puzzle .torri-cell { transition: none; } }
`;

function create(container, ctx) {
  const puzzle = generatePuzzle(ctx.seed, ctx.difficulty);
  const SIZE=Math.sqrt(puzzle.allowed.length), CELLS=SIZE*SIZE;
  const selected = new Set();
  let moves = 0, errors = 0, finished = false;
  container.innerHTML = `<style>${styles}</style>
    <section class="torri-puzzle">
      <p class="game-note">Piazza <strong>${SIZE} torri</strong> sui riquadri liberi: una sola per riga e per colonna. Le pietre non sono utilizzabili. Tocca una casella per aggiungere o togliere la torre.</p>
      <div class="game-grid torri-board" role="group" style="grid-template-columns:repeat(${SIZE},minmax(0,1fr))" aria-label="Scacchiera ${SIZE} per ${SIZE}"></div>
      <div class="torri-meta">
        <span class="torri-counts" aria-live="polite"></span>
        <button type="button" class="torri-reset">Svuota</button>
      </div>
      <div class="torri-status" role="status"></div>
    </section>`;
  const root = container.querySelector('.torri-puzzle');
  const grid = root.querySelector('.torri-board');
  const counts = root.querySelector('.torri-counts');
  const status = root.querySelector('.torri-status');
  const reset = root.querySelector('.torri-reset');
  const buttons = [];
  const abort = new AbortController();
  const options = {signal: abort.signal};
  for (let i = 0; i < CELLS; i++) {
    const cell = document.createElement('button');
    cell.type = 'button';
    cell.className = 'game-cell torri-cell';
    cell.disabled = !puzzle.allowed[i];
    cell.dataset.index = i;
    cell.addEventListener('click', () => {
      if (finished || !puzzle.allowed[i]) return;
      moves++;
      if (selected.has(i)) selected.delete(i);
      else {
        const col = i % SIZE, row = Math.floor(i / SIZE);
        const conflict=[...selected].some(j => j % SIZE === col || Math.floor(j / SIZE) === row);
        if(conflict) {errors++;ctx.feedback?.("wrong");} else if (selected.size< SIZE-1) ctx.feedback?.("correct");
        selected.add(i);
      }
      render();
      if (isSolved(selected, puzzle.allowed)) {
        finished = true;
        render();
        ctx.complete({moves, errors});
      }
    }, options);
    buttons.push(cell);
    grid.appendChild(cell);
  }

  reset.addEventListener('click', () => {
    if (finished || !selected.size) return;
    moves += selected.size;
    selected.clear();
    render();
  }, options);

  function render() {
    const rowCounts = Array(SIZE).fill(0);
    const colCounts = Array(SIZE).fill(0);
    for (const cell of selected) {
      rowCounts[Math.floor(cell / SIZE)]++;
      colCounts[cell % SIZE]++;
    }
    const conflicts = rowCounts.some(n => n > 1) || colCounts.some(n => n > 1);
    root.classList.toggle('is-solved', finished);
    for (let i = 0; i < CELLS; i++) {
      const row = Math.floor(i / SIZE), col = i % SIZE;
      const isTower = selected.has(i);
      const isRuin = !puzzle.allowed[i];
      const isConflict = isTower && (rowCounts[row] > 1 || colCounts[col] > 1);
      const cell = buttons[i];
      cell.classList.toggle('ruin', isRuin);
      cell.classList.toggle('tower', isTower);
      cell.classList.toggle('conflict', isConflict);
      cell.textContent = isRuin ? '▧' : isTower ? '♜' : '·';
      cell.disabled = isRuin || finished;
      cell.setAttribute('aria-label', `Riga ${row + 1}, colonna ${col + 1}: ${isRuin ? 'pietre' : isTower ? 'torre' : 'libera'}${isConflict ? ', conflitto' : ''}`);
      if (!isRuin) cell.setAttribute('aria-pressed', String(isTower));
    }
    counts.textContent = `${selected.size}/${SIZE} torri · ${moves} mosse`;
    reset.disabled = finished;
    status.classList.toggle('caution', conflicts && !finished);
    status.classList.toggle('success', finished);
    status.textContent = finished ? 'Ottimo, tutte le torri sono al sicuro!' :
      conflicts ? 'Due torri si trovano sulla stessa linea.' :
      'Nessun conflitto sulla scacchiera.';
  }
  render();
  return () => abort.abort();
}

export const game = {
  id: 'torri',
  title: 'Torri',
  subtitle: 'Posiziona le torri',
  description: 'Una torre su ogni riga e colonna.',
  icon: '♜',
  accent: '#607c63',
  create
};
