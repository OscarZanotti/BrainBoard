/*
 * Lampo — look closely at familiar geometric marks. Each board contains one
 * outlier, with five independent, deterministic rounds and no timeouts.
 */
export const MOTIFS = Object.freeze([
  [{sign:'◐',name:'cerchio pieno a sinistra'},{sign:'◑',name:'cerchio pieno a destra'}],
  [{sign:'↗',name:'freccia verso alto a destra'},{sign:'↘',name:'freccia verso basso a destra'}],
  [{sign:'◆',name:'rombo pieno'},{sign:'◇',name:'rombo vuoto'}],
  [{sign:'⊕',name:'cerchio con più'},{sign:'⊖',name:'cerchio con meno'}],
  [{sign:'▲',name:'triangolo verso l’alto'},{sign:'▼',name:'triangolo verso il basso'}],
  [{sign:'▰',name:'parallelogramma pieno'},{sign:'▱',name:'parallelogramma vuoto'}],
  [{sign:'◉',name:'cerchio con disco centrale'},{sign:'◎',name:'doppio cerchio'}],
  [{sign:'▣',name:'quadrato con centro pieno'},{sign:'▢',name:'quadrato vuoto'}]
]);
function rng(seed) {
  let n = (Number(seed) >>> 0) || 0xa167aa45;
  return () => {
    n = (n + 0x6d2b79f5) >>> 0;
    let x = Math.imul(n ^ (n >>> 15), 1 | n);
    x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}
export function generatePuzzle(seed=1,difficulty='normal') {
  const random = rng(seed);
  const hard=difficulty==='hard',easy=difficulty==='easy';
  // Near-identical but visually distinct symbols for advanced scanning.
  const motifs = hard ? [
    [{sign:'↙',name:'freccia verso il basso a sinistra'},{sign:'↘',name:'freccia verso il basso a destra'}],
    [{sign:'◁',name:'triangolo vuoto a sinistra'},{sign:'▷',name:'triangolo vuoto a destra'}],
    [{sign:'⊕',name:'cerchio con più'},{sign:'⊗',name:'cerchio con croce diagonale'}],
    [{sign:'⊂',name:'arco aperto a destra'},{sign:'⊃',name:'arco aperto a sinistra'}],
    [{sign:'◒',name:'cerchio pieno sotto'},{sign:'◓',name:'cerchio pieno sopra'}],
    [{sign:'┬',name:'tratto verticale verso il basso'},{sign:'┴',name:'tratto verticale verso l’alto'}],
    [{sign:'└',name:'angolo aperto in alto a destra'},{sign:'┘',name:'angolo aperto in alto a sinistra'}],
    [{sign:'◤',name:'triangolo in alto a sinistra'},{sign:'◥',name:'triangolo in alto a destra'}]
  ] : MOTIFS.slice();
  for(let i=motifs.length-1;i>0;i--) {
    const j = Math.floor(random() * (i+1));
    [motifs[i],motifs[j]] = [motifs[j],motifs[i]];
  }
  return motifs.slice(0,easy?3:hard?7:5).map((pair, r) => {
    const side = easy?3:hard?5:r < 2 ? 3 : 4;
    const flip = random() < 0.5;
    const base = pair[flip ? 1 : 0], odd = pair[flip ? 0 : 1];
    const target = Math.floor(random() * side * side);
    const cells = Array.from({length:side * side},(_, i) => ({...(i===target ? odd : base)}));
    return {side, cells, target, base, odd};
  });
}
export function isCorrect(round, index) {
  return Number.isInteger(index) && round.target === index;
}
export function isSolved(rounds, selected) {
  return selected.length === rounds.length && selected.every((index, i) => isCorrect(rounds[i],index));
}

const styles = `
.lampo-root{display:grid;justify-items:center;gap:13px;width:100%;max-width:420px;margin:auto;--lamp:#bf7b2c;--lamp-soft:#fae3c4}
.lampo-root .game-note{margin:0;max-width:365px}
.lampo-head{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;color:#8f632e;font-size:.84rem;font-weight:700}
.lampo-progress{display:flex;gap:4px}
.lampo-progress i{width:15px;height:7px;border-radius:6px;background:#e4d7c2}
.lampo-progress .lampo-past{background:#549265}
.lampo-progress .lampo-current{background:#bf7b2c}
.lampo-root .lampo-board{display:grid;grid-template-columns:repeat(var(--side,3),minmax(0,1fr));width:100%;max-width:340px;aspect-ratio:1;min-width:0;margin:0;border-radius:19px;padding:9px;gap:6px;background:#f1e4d0}
.lampo-root .lampo-cell{appearance:none;display:grid;place-items:center;min-width:0;width:100%;height:auto;aspect-ratio:1;margin:0;padding:0;border:2px solid #e8d6b7;border-radius:12px;background:#fffbf2;color:#8f6125;font-size:var(--lamp-font,clamp(24px,9vw,45px));font-family:Arial,sans-serif;font-weight:500;line-height:1;transition:transform .12s,background .12s,border-color .12s;touch-action:manipulation}
.lampo-root .lampo-cell:not(:disabled):active{transform:scale(.94)}
.lampo-root .lampo-cell:focus-visible{outline:3px solid #9a6227;outline-offset:1px}
.lampo-root .lampo-cell.lampo-miss{background:#fce6e0;color:#9c452e;border-color:#d08c75}
.lampo-root .lampo-cell.lampo-hit{background:#dff1df;color:#3a7045;border-color:#69a377;box-shadow:inset 0 0 0 2px #79aa803b}
.lampo-root .lampo-cell:disabled{opacity:1;cursor:default}
.lampo-status{margin:0;min-height:2.9em;color:#8c6637;font-size:.87rem;font-weight:650;line-height:1.45;text-align:center}
.lampo-status.is-error{color:#a3482f}
@media(max-width:335px){.lampo-root .lampo-board{gap:4px;padding:5px}.lampo-root .lampo-cell{border-radius:8px}}
@media(prefers-reduced-motion:reduce){.lampo-root .lampo-cell{transition:none}}
`;

function create(container,ctx) {
  const rounds = generatePuzzle(ctx.seed,ctx.difficulty);
  let current = 0,moves = 0,errors = 0,done = false,locked = false,timer = null;
  let misses = new Set(),answers = [];
  const root = document.createElement('section');
  root.className = 'lampo-root';
  root.innerHTML = `<style>${styles}</style><p class="game-note">Trova l’unico simbolo diverso dagli altri. Ci sono <strong>${rounds.length} griglie</strong>: osserva con calma e tocca l’intruso.</p>
    <div class="lampo-head"><span class="lampo-count"></span><span class="lampo-progress" aria-hidden="true"></span></div>
    <div class="game-grid lampo-board" role="group" aria-label="Griglia di attenzione visiva"></div>
    <p class="lampo-status" role="status" aria-live="polite"></p>`;
  container.appendChild(root);
  const board = root.querySelector('.lampo-board'),status = root.querySelector('.lampo-status');
  const progress = root.querySelector('.lampo-progress'),count = root.querySelector('.lampo-count');
  const abort = new AbortController();
  board.addEventListener('click', e => {
    const cell = e.target.closest('.lampo-cell');
    if (!cell || !board.contains(cell)) return;
    tap(Number(cell.dataset.index));
  },{signal:abort.signal});
  let cells = [];
  function newRound() {
    const round = rounds[current];
    board.style.setProperty('--side',round.side);
    board.style.setProperty('--lamp-font',round.side===5?'clamp(19px,6.6vw,32px)':'clamp(24px,9vw,45px)');
    board.replaceChildren();
    cells = round.cells.map((symbol,i) => {
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = 'game-cell lampo-cell';
      cell.dataset.index = i;
      cell.textContent = symbol.sign;
      cell.setAttribute('aria-label',`Riga ${Math.floor(i/round.side)+1}, colonna ${i%round.side+1}: ${symbol.name}`);
      board.appendChild(cell);
      return cell;
    });
    misses = new Set();
    draw('Tocca l’unico simbolo diverso.');
  }
  function tap(index) {
    if(locked || done || !Number.isInteger(index) || !cells[index] || misses.has(index))return;
    moves++;
    if(!isCorrect(rounds[current], index)) {
      errors++;ctx.feedback?.('wrong');
      misses.add(index);
      draw('Questo simbolo si ripete. Osserva gli altri!', true);
      return;
    }
    answers.push(index);
    locked = true;
    if(isSolved(rounds,answers)) {
      done = true;
      draw('Tutti gli intrusi scovati!');
      ctx.complete({moves,errors});
      return;
    }
    ctx.feedback?.('correct');
    draw('Trovato! Arriva una nuova griglia.');
    // A very short acknowledgement protects against accidental double taps.
    timer = setTimeout(() => {
      current++;
      locked = false;
      timer = null;
      newRound();
    },380);
  }
  function draw(message,invalid = false) {
    count.textContent = `Griglia ${current+1}/${rounds.length} · ${errors} errori`;
    progress.replaceChildren();
    rounds.forEach((_,i) => {
      const dot = document.createElement('i');
      dot.className = i < answers.length ? 'lampo-past' : i === current && !done ? 'lampo-current' : '';
      progress.appendChild(dot);
    });
    cells.forEach((cell,i) => {
      const hit = locked && i === rounds[current].target;
      cell.className = 'game-cell lampo-cell' + (hit ? ' lampo-hit' : misses.has(i) ? ' lampo-miss' : '');
      cell.disabled = locked || done || misses.has(i);
    });
    status.textContent = message;
    status.classList.toggle('is-error',invalid);
  }
  newRound();
  return () => {
    abort.abort();
    if(timer !== null) clearTimeout(timer);
    root.remove();
  };
}

export const game = {
  id:'lampo', title:'Lampo', subtitle:'Occhio al dettaglio', description:'Scova l’unico simbolo diverso, griglia dopo griglia.', icon:'ϟ', accent:'#c78d45', category:'memoria', create
};
