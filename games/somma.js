/* Somma — select a precise number of tiles whose sum matches the target.
   Each seeded round has at least one valid solution; alternative sums are accepted. */
function rng(seed) {
  let n = (Number(seed) >>> 0) ^ 0x7d1f42a9;
  return () => {
    n = (n + 0x6d2b79f5) >>> 0;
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

export function generatePuzzle(seed = 0, difficulty = 'normal') {
  const random = rng(seed);
  const easy = difficulty === 'easy', hard = difficulty === 'hard';
  const rounds = Array.from({length: easy ? 3 : hard ? 6 : 4}, (_, round) => {
    const pool = hard ? Array.from({length:24}, (_,i)=>i+2) : [1,2,3,4,5,6,7,8,9];
    const values = shuffle(pool, random).slice(0, easy ? 6 : hard ? 12 : 8);
    const count = easy ? 2 : hard ? (round < 2 ? 3 : 4) : round < 2 ? 2 : 3;
    const solution = shuffle(values.map((_, i) => i), random).slice(0, count).sort((a, b) => a - b);
    const target = solution.reduce((sum, i) => sum + values[i], 0);
    return {values, count, solution, target};
  });
  return {rounds};
}

export function isRoundSolved(round, selected) {
  if (!Array.isArray(selected) || selected.length !== round.count || new Set(selected).size !== selected.length) return false;
  return selected.every(i => Number.isInteger(i) && i >= 0 && i < round.values.length)
    && selected.reduce((sum, i) => sum + round.values[i], 0) === round.target;
}
export function isSolved(puzzle, selections) {
  return Array.isArray(selections) && selections.length === puzzle.rounds.length
    && puzzle.rounds.every((round, i) => isRoundSolved(round, selections[i]));
}

const styles = `
.sum-puzzle{width:100%;max-width:380px;margin:0 auto;display:grid;gap:12px;min-width:0}
.sum-puzzle .game-note{margin:0;text-align:center}
.sum-puzzle .sum-rounds{display:flex;justify-content:center;gap:5px}
.sum-puzzle .sum-rounds i{display:block;width:min(28px,12%);height:7px;background:#dce1d8;border-radius:20px}
.sum-puzzle .sum-rounds i.done{background:#386b57}
.sum-puzzle .sum-rounds i.current{background:#dcb864}
.sum-puzzle .sum-target{min-width:0;display:grid;grid-template-columns:1fr 1fr;gap:8px}
.sum-puzzle .sum-target>div{background:#e5eee4;display:grid;justify-items:center;padding:11px 6px;border-radius:14px;min-width:0;border:1px solid #d5e0d1}
.sum-puzzle .sum-target>div:first-child{background:#f7e9bc;border-color:#ead6a4}
.sum-puzzle .sum-target span{font-size:.77rem;font-weight:650;color:#4c6151}
.sum-puzzle .sum-target strong{font-size:clamp(2rem,10vw,3rem);line-height:1.04;font-variant-numeric:tabular-nums;color:#214638}
.sum-puzzle .sum-grid.game-grid{width:100%;margin:2px 0;gap:8px;grid-template-columns:repeat(4,minmax(0,1fr))}
.sum-puzzle .sum-chip.game-cell{border-radius:14px;background:#fffefa;color:#214638;border:1px solid #d1d9cd;box-shadow:0 2px 0 #e6e9df;font-size:clamp(1.35rem,7vw,2.1rem);min-height:44px}
.sum-puzzle .sum-chip[aria-pressed=true]{background:#cee4d2;border-color:#568164;box-shadow:inset 0 0 0 2px #568164,0 2px 0 #b5caba}
.sum-puzzle .sum-chip[aria-pressed=true]::after{content:"✓";position:absolute;right:4px;top:3px;font-size:.7rem;line-height:1;color:#345f48}
.sum-puzzle .sum-chip:active{transform:translateY(1px)}
.sum-puzzle .sum-count{text-align:center;color:#506657;font-size:.86rem;font-weight:700}
.sum-puzzle .sum-confirm{width:100%;min-height:48px}
.sum-puzzle .sum-status{min-height:2.5rem;font-size:.85rem;font-weight:650;text-align:center;line-height:1.4;margin:0}
.sum-puzzle .sum-status.error{color:#a44439}
.sum-puzzle .sum-status.good{color:#32704d}
@media (max-width:340px){.sum-puzzle .sum-grid.game-grid{gap:5px}.sum-puzzle .sum-chip.game-cell{border-radius:9px}}
@media (prefers-reduced-motion:reduce){.sum-puzzle .game-cell{transition:none}}
`;

function create(container, ctx) {
  const puzzle = generatePuzzle(ctx.seed, ctx.difficulty);
  let index = 0, selected = new Set(), moves = 0, errors = 0, finished = false, disposed = false;
  const abort = new AbortController();
  const options = {signal: abort.signal};
  container.innerHTML = `<style>${styles}</style><section class="sum-puzzle">
    <p class="game-note">Seleziona il numero esatto di tessere per raggiungere il totale. Tocca di nuovo per deselezionare.</p>
    <div class="sum-rounds" aria-hidden="true">${puzzle.rounds.map(() => '<i></i>').join('')}</div>
    <div class="sum-target">
      <div><span>Obiettivo</span><strong class="sum-goal"></strong></div>
      <div><span>Totale selezionato</span><strong class="sum-current" aria-live="polite"></strong></div>
    </div>
    <div class="sum-grid game-grid" role="group" aria-label="Tessere numeriche"></div>
    <p class="sum-count" aria-live="polite"></p>
    <button class="primary-button sum-confirm" type="button">Conferma somma</button>
    <p class="sum-status" role="status"></p>
  </section>`;
  const root = container.querySelector('.sum-puzzle');
  const grid = root.querySelector('.sum-grid');
  const target = root.querySelector('.sum-goal');
  const current = root.querySelector('.sum-current');
  const count = root.querySelector('.sum-count');
  const status = root.querySelector('.sum-status');
  const confirm = root.querySelector('.sum-confirm');
  const dots = [...root.querySelectorAll('.sum-rounds i')];
  let cells = [];

  function update() {
    const round = puzzle.rounds[index];
    const total = [...selected].reduce((acc, i) => acc + round.values[i], 0);
    current.textContent = total;
    count.textContent = `${selected.size} / ${round.count} tessere · Turno ${index + 1}/${puzzle.rounds.length}`;
    cells.forEach((cell, i) => cell.setAttribute('aria-pressed', String(selected.has(i))));
    confirm.disabled = finished || selected.size !== round.count;
  }
  function newRound() {
    const round = puzzle.rounds[index];
    selected.clear();
    target.textContent = round.target;
    dots.forEach((dot, i) => {dot.classList.toggle('done', i < index);dot.classList.toggle('current', i === index);});
    grid.replaceChildren();
    grid.style.gridTemplateColumns=round.values.length===6?'repeat(3,minmax(0,1fr))':'repeat(4,minmax(0,1fr))';
    cells = round.values.map((n, i) => {
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = 'sum-chip game-cell';
      cell.dataset.index = String(i);
      cell.textContent = n;
      cell.setAttribute('aria-label', `Tessera ${n}`);
      cell.addEventListener('click', () => {
        if (finished || disposed) return;
        if (selected.has(i)) selected.delete(i);
        else if (selected.size < round.count) selected.add(i);
        else {status.textContent = 'Deseleziona una tessera prima di sceglierne un’altra.';status.className = 'sum-status';return;}
        status.textContent = '';
        status.className = 'sum-status';
        update();
      }, options);
      grid.append(cell);
      return cell;
    });
    update();
  }
  confirm.addEventListener('click', () => {
    if (finished || disposed || confirm.disabled) return;
    moves++;
    const round = puzzle.rounds[index];
    if (!isRoundSolved(round, [...selected])) {
      errors++;ctx.feedback?.('wrong');
      status.textContent = 'La somma non coincide. Modifica le tessere e riprova.';
      status.className = 'sum-status error';
      return;
    }
    if (++index === puzzle.rounds.length) {
      finished = true;
      cells.forEach(cell => {cell.disabled = true;});
      confirm.disabled = true;
      status.textContent = 'Tutti i totali raggiunti!';
      status.className = 'sum-status good';
      dots.forEach(dot => {dot.classList.add('done');dot.classList.remove('current');});
      ctx.complete({moves, errors});
      return;
    }
    ctx.feedback?.('correct');
    newRound();
    status.textContent = 'Esatto! Nuovo obiettivo.';
    status.className = 'sum-status good';
    cells[0]?.focus({preventScroll: true});
  }, options);
  newRound();
  return () => {disposed = true;abort.abort();container.replaceChildren();};
}

export const game = {
  id: 'somma', title: 'Somma', subtitle: 'Tessere numeriche',
  description: 'Scegli le tessere giuste e raggiungi il totale indicato.',
  icon: '∑', accent: '#e8b65b', category: 'numeri', create
};
