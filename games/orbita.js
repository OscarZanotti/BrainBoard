/*
 * ORBITA — binary constraint puzzle, with the exact number of planets for
 * every row and column. Empty cells must be filled with planets or comets.
 * Givens are removed incrementally only if the solution remains unique.
 */
const SIZE = 4;
const TOTAL = SIZE * SIZE;
const EMPTY = 0;
const PLANET = 1;
const COMET = 2;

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
function rowNumbers(cells) {
  const SIZE=Math.sqrt(cells.length);
  return Array.from({length: SIZE}, (_, row) =>
    cells.slice(row * SIZE, (row + 1) * SIZE).filter(v => v === PLANET).length);
}
function colNumbers(cells) {
  const SIZE=Math.sqrt(cells.length);
  return Array.from({length: SIZE}, (_, col) =>
    cells.filter((v, index) => v === PLANET && index % SIZE === col).length);
}

export function countSolutions(puzzle, limit = 2) {
  const { rows, cols, givens } = puzzle;
  const SIZE=rows.length;
  let count = 0;
  const colUsed = Array(SIZE).fill(0);
  // Enumerate the possible four-bit masks for each row.
  const rowMasks = rows.map((target, row) => {
    const masks = [];
    for (let mask = 0; mask < 1 << SIZE; mask++) {
      let planets = 0, valid = true;
      for (let col = 0; col < SIZE; col++) {
        const value = mask & (1 << col) ? PLANET : COMET;
        if (value === PLANET) planets++;
        if (givens[row * SIZE + col] && givens[row * SIZE + col] !== value) valid = false;
      }
      if (valid && planets === target) masks.push(mask);
    }
    return masks;
  });

  function dfs(row) {
    if (count >= limit) return;
    if (row === SIZE) {
      if (colUsed.every((used, col) => used === cols[col])) count++;
      return;
    }
    for (const mask of rowMasks[row]) {
      for (let col = 0; col < SIZE; col++) colUsed[col] += (mask >> col) & 1;
      const left = SIZE - row - 1;
      if (colUsed.every((used, col) => used <= cols[col] && used + left >= cols[col])) dfs(row + 1);
      for (let col = 0; col < SIZE; col++) colUsed[col] -= (mask >> col) & 1;
      if (count >= limit) return;
    }
  }
  dfs(0);
  return count;
}

export function generatePuzzle(seed = 1, difficulty = "normal") {
  const SIZE=difficulty==="easy"?3:difficulty==="hard"?6:4, TOTAL=SIZE*SIZE;
  const target=difficulty==="easy"?5:difficulty==="hard"?10:7;
  const rand = randomGenerator(seed ^ 0x53F31);
  // A bounded shuffle ensures a balanced board with no empty/full rows.
  let solution;
  for (let trial = 0; trial < 40; trial++) {
    solution = shuffle([
      ...Array(Math.floor(TOTAL/2)).fill(PLANET),
      ...Array(Math.ceil(TOTAL/2)).fill(COMET)
    ], rand);
    if ([...rowNumbers(solution), ...colNumbers(solution)].every(n => n > 0 && n < SIZE)) break;
  }
  const rows = rowNumbers(solution);
  const cols = colNumbers(solution);
  const givens = [...solution];
  // Use 7–9 given cells to keep the puzzle quick and accessible.
  let remaining = TOTAL;
  for (const index of shuffle(Array.from({length: TOTAL}, (_, i) => i), rand)) {
    if (remaining <= target) break;
    givens[index] = EMPTY;
    if (countSolutions({rows, cols, givens}) !== 1) givens[index] = solution[index];
    else remaining--;
  }
  return { rows, cols, givens, solution };
}

export function isSolved(cells, puzzle) {
  return cells.every((value, i) => value !== EMPTY && (!puzzle.givens[i] || value === puzzle.givens[i])) &&
    rowNumbers(cells).every((n, i) => n === puzzle.rows[i]) &&
    colNumbers(cells).every((n, i) => n === puzzle.cols[i]);
}

const styles = `
.orbita-puzzle { display: grid; justify-items: center; gap: 12px; width: 100%; color: inherit; }
.orbita-puzzle .game-note { max-width: 430px; width: 100%; margin: 0; line-height: 1.45; }
.orbita-puzzle .orbita-board { width: 100%; max-width: 354px; display: grid; grid-template-columns: 29px repeat(4, minmax(0,1fr)); grid-template-rows: 29px repeat(4, auto); gap: 5px; background: #e6e5f3; border-radius: 20px; padding: 8px; box-sizing: border-box; }
.orbita-puzzle .orbita-marker { display: flex; align-items: center; justify-content: center; font-size: .94rem; min-width: 0; font-weight: 800; border-radius: 7px; color: #5b5383; background: #d7d4ee; }
.orbita-puzzle .orbita-marker.match { background: #cfe7d3; color: #295437; }
.orbita-puzzle .orbita-marker.warning { background: #f0cfc4; color: #882e26; }
.orbita-puzzle .orbita-corner { background: transparent; color: #625a87; }
.orbita-puzzle .orbita-cell { appearance: none; padding: 0; margin: 0; display: flex; align-items: center; justify-content: center; width: 100%; aspect-ratio: 1; min-width: 0; min-height: 0; color: #8d89a8; background: #fdfcfe; border: 2px solid #cac5de; border-radius: 12px; font-size: clamp(23px, 7.5vw, 40px); cursor: pointer; line-height: 1; touch-action: manipulation; -webkit-tap-highlight-color: transparent; transition: transform .12s, background .12s; }
.orbita-puzzle .orbita-cell:not(:disabled):active { transform: scale(.94); }
.orbita-puzzle .orbita-cell:focus-visible, .orbita-puzzle .orbita-select:focus-visible { outline: 3px solid #5e59ae; outline-offset: 2px; }
.orbita-puzzle .orbita-cell.planet { color: #4a49a3; background: #ddddff; border-color: #a6a2df; }
.orbita-puzzle .orbita-cell.comet { color: #a36826; background: #fae7bc; border-color: #dcb987; }
.orbita-puzzle .orbita-cell.fixed { position: relative; border-style: solid; border-width: 3px; border-color: #7d799d; opacity: 1; cursor: default; }
.orbita-puzzle .orbita-cell.fixed::after { content: ''; height: 5px; width: 5px; border-radius: 50%; background: #675e8d; position: absolute; right: 4px; top: 4px; }
.orbita-puzzle .orbita-cell.conflict { border-color: #a7392d; }
.orbita-puzzle .orbita-tools { width: 100%; max-width: 354px; display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 6px; }
.orbita-puzzle .orbita-select { appearance: none; border: 2px solid #cac5de; border-radius: 11px; background: #fdfcfe; color: #514978; font: inherit; font-weight: 700; font-size: .83rem; min-height: 48px; padding: 5px; cursor: pointer; line-height: 1.2; }
.orbita-puzzle .orbita-select span { display: block; font-size: 1.4rem; line-height: 1.2; }
.orbita-puzzle .orbita-select.active { border-color: #5e59ae; box-shadow: inset 0 0 0 1px #5e59ae; background: #e8e5fb; }
.orbita-puzzle .orbita-select[data-value="1"] span { color: #4a49a3; }
.orbita-puzzle .orbita-select[data-value="2"] span { color: #a36826; }
.orbita-puzzle .orbita-footer { width: 100%; max-width: 354px; display: flex; justify-content: space-between; align-items: center; gap: 10px; font-size: .86rem; font-weight: 650; }
.orbita-puzzle .orbita-reset { color: inherit; font: inherit; border: 0; background: transparent; text-decoration: underline; padding: 7px 4px; cursor: pointer; }
.orbita-puzzle .orbita-status { min-height: 1.4em; margin: 0; font-size: .84rem; text-align: center; color: inherit; }
.orbita-puzzle .orbita-status.caution { color: #a63d2a; font-weight: 700; }
.orbita-puzzle .orbita-status.success { color: #28714a; font-weight: 700; }
@media (prefers-reduced-motion: reduce) { .orbita-puzzle .orbita-cell { transition: none; } }
`;

function create(container, ctx) {
  const puzzle = generatePuzzle(ctx.seed,ctx.difficulty);
  const SIZE=puzzle.rows.length, TOTAL=SIZE*SIZE;
  const cells = [...puzzle.givens];
  let brush = PLANET, moves = 0, errors = 0, finished = false;
  const abort = new AbortController();
  const options = {signal: abort.signal};
  container.innerHTML = `<style>${styles}</style>
    <section class="orbita-puzzle">
      <p class="game-note">Completa il cosmo con pianeti <strong>●</strong> e comete <strong>✦</strong>. I numeri indicano quanti pianeti ci devono essere in ogni riga e colonna. Le caselle con bordo scuro sono fisse.</p>
      <div class="game-tools orbita-tools" role="group" aria-label="Seleziona il simbolo da piazzare">
        <button class="game-action orbita-select" data-value="1" type="button"><span aria-hidden="true">●</span>Pianeta</button>
        <button class="game-action orbita-select" data-value="2" type="button"><span aria-hidden="true">✦</span>Cometa</button>
        <button class="game-action orbita-select" data-value="0" type="button"><span aria-hidden="true">×</span>Gomma</button>
      </div>
      <div class="game-grid orbita-board" role="group" style="grid-template-columns:29px repeat(${SIZE},minmax(0,1fr));grid-template-rows:29px repeat(${SIZE},auto)" aria-label="Griglia ${SIZE} per ${SIZE} con indizi">
        <div class="orbita-marker orbita-corner" aria-hidden="true">●</div>
      </div>
      <div class="orbita-footer">
        <span class="orbita-progress" aria-live="polite"></span>
        <button type="button" class="orbita-reset">Svuota</button>
      </div>
      <p class="orbita-status" role="status"></p>
    </section>`;
  const root = container.querySelector('.orbita-puzzle');
  const grid = root.querySelector('.orbita-board');
  const progress = root.querySelector('.orbita-progress');
  const status = root.querySelector('.orbita-status');
  const reset = root.querySelector('.orbita-reset');
  const brushButtons = [...root.querySelectorAll('.orbita-select')];
  const buttons = [];
  const rowLabels = [];
  const colLabels = [];
  function marker(target, axis, index) {
    const label = document.createElement('span');
    label.className = 'orbita-marker';
    label.textContent = target;
    label.setAttribute('aria-label', `${axis} ${index + 1}: ${target} pianeti`);
    return label;
  }
  for (let col = 0; col < SIZE; col++) {
    const label = marker(puzzle.cols[col], 'Colonna', col);
    colLabels.push(label);
    grid.appendChild(label);
  }

  for (let row = 0; row < SIZE; row++) {
    const label = marker(puzzle.rows[row], 'Riga', row);
    rowLabels.push(label);
    grid.appendChild(label);
    for (let col = 0; col < SIZE; col++) {
      const i = row * SIZE + col;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'game-cell orbita-cell';
      btn.addEventListener('click', () => {
        if (finished || puzzle.givens[i]) return;
        const next = cells[i] === brush ? EMPTY : brush;
        if (next === cells[i]) return;
        cells[i] = next;
        moves++;
        if (next && next !== puzzle.solution[i]) errors++;
        if (isSolved(cells, puzzle)) finished = true;
        if(next&&!finished) {
          const row=Math.floor(i/SIZE),col=i%SIZE;
          const rv=cells.slice(row*SIZE,(row+1)*SIZE),cv=cells.filter((_,k)=>k%SIZE===col);
          if(impossible(rv,puzzle.rows[row])||impossible(cv,puzzle.cols[col]))ctx.feedback?.("wrong");
          else if(exact(rv,puzzle.rows[row])||exact(cv,puzzle.cols[col]))ctx.feedback?.("correct");
        }
        render();
        if (finished) ctx.complete({moves, errors});
      }, options);
      buttons.push(btn);
      grid.appendChild(btn);
    }
  }
  for (const btn of brushButtons) {
    btn.addEventListener('click', () => {
      if (finished) return;
      brush = Number(btn.dataset.value);
      render();
    }, options);
  }
  reset.addEventListener('click', () => {
    if (finished) return;
    for (let i = 0; i < TOTAL; i++) {
      if (!puzzle.givens[i] && cells[i] !== EMPTY) {
        cells[i] = EMPTY;
        moves++;
      }
    }
    render();
  }, options);
  function impossible(values, target) {
    const planets = values.filter(v => v === PLANET).length;
    const free = values.filter(v => v === EMPTY).length;
    return planets > target || planets + free < target;
  }
  function exact(values, target) {
    return values.every(v => v !== EMPTY) && values.filter(v => v === PLANET).length === target;
  }
  function render() {
    for (const btn of brushButtons) {
      const active = Number(btn.dataset.value) === brush;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
      btn.disabled = finished;
    }
    const rowValues = Array.from({length: SIZE}, (_, i) => cells.slice(i * SIZE, (i + 1) * SIZE));
    const colValues = Array.from({length: SIZE}, (_, i) => cells.filter((_, n) => n % SIZE === i));
    const badRows = rowValues.map((values, i) => impossible(values, puzzle.rows[i]));
    const badCols = colValues.map((values, i) => impossible(values, puzzle.cols[i]));
    for (let i = 0; i < SIZE; i++) {
      rowLabels[i].classList.toggle('match', exact(rowValues[i], puzzle.rows[i]));
      rowLabels[i].classList.toggle('warning', badRows[i]);
      colLabels[i].classList.toggle('match', exact(colValues[i], puzzle.cols[i]));
      colLabels[i].classList.toggle('warning', badCols[i]);
    }
    for (let i = 0; i < TOTAL; i++) {
      const row = Math.floor(i / SIZE), col = i % SIZE;
      const btn = buttons[i];
      const value = cells[i];
      btn.textContent = value === PLANET ? '●' : value === COMET ? '✦' : '·';
      btn.classList.toggle('planet', value === PLANET);
      btn.classList.toggle('comet', value === COMET);
      btn.classList.toggle('fixed', Boolean(puzzle.givens[i]));
      btn.classList.toggle('conflict', badRows[row] || badCols[col]);
      btn.disabled = finished || Boolean(puzzle.givens[i]);
      btn.setAttribute('aria-label', `Riga ${row + 1}, colonna ${col + 1}: ${value === PLANET ? 'pianeta' : value === COMET ? 'cometa' : 'vuota'}${puzzle.givens[i] ? ', fissa' : ''}`);
    }
    const remaining = cells.filter(v => v === EMPTY).length;
    progress.textContent = `${remaining} da completare · ${moves} mosse`;
    reset.disabled = finished;
    const conflict = badRows.some(Boolean) || badCols.some(Boolean);
    status.classList.toggle('caution', conflict && !finished);
    status.classList.toggle('success', finished);
    status.textContent = finished ? 'Hai riportato ordine nel cosmo!' : conflict ? 'Una linea non può più raggiungere il numero richiesto.' : 'I numeri diventano verdi quando una linea è completa.';
  }
  render();
  return () => abort.abort();
}

export const game = {
  id: 'orbita',
  title: 'Orbita',
  subtitle: 'Sistemazione cosmica',
  description: 'Conta i pianeti nelle righe e nelle colonne.',
  icon: '●',
  accent: '#7775bb',
  create
};
