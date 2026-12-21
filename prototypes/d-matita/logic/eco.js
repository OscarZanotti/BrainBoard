/*
 * Eco — three small spatial sequences. Memorise ordered positions, hide the
 * sequence and reproduce it. No countdown: the player controls the reveal.
 */
const SIZE = 3;
function rng(seed) {
  let n = (Number(seed) >>> 0) || 0xa53ce018;
  return () => {
    n = (n + 0x6d2b79f5) >>> 0;
    let x = Math.imul(n ^ (n >>> 15), 1 | n);
    x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

export function generatePuzzle(seed = 1, difficulty = 'normal') {
  const random = rng(seed);
  const size=difficulty==='hard'?4:SIZE;
  const lengths=difficulty==='easy'?[2,3]:difficulty==='hard'?[5,7,9,10]:[3,4,5];
  return lengths.map(length => {
    const positions = Array.from({length: size * size}, (_, i) => i);
    for (let i = positions.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [positions[i], positions[j]] = [positions[j], positions[i]];
    }
    return positions.slice(0, length);
  });
}

export function isCorrectNext(sequence, prefix, cell) {
  return prefix.length < sequence.length &&
    prefix.every((entry, i) => entry === sequence[i]) &&
    sequence[prefix.length] === cell;
}
export function isSolved(sequence, answer) {
  return answer.length === sequence.length && answer.every((cell, i) => cell === sequence[i]);
}

const styles = `
.eco-root{display:grid;justify-items:center;gap:12px;width:100%;margin:auto;max-width:400px;--eco:#664996;--eco-soft:#e9def7}
.eco-root .game-note{margin:0;max-width:350px}
.eco-head{display:flex;width:100%;align-items:center;justify-content:space-between;gap:8px;color:#625577;font-size:.83rem;font-weight:700}
.eco-phase{background:#eee7f6;color:#644689;border-radius:20px;padding:7px 12px;line-height:1.2}
.eco-root .eco-board{width:100%;max-width:300px;display:grid;grid-template-columns:repeat(var(--side,3),minmax(0,1fr));gap:7px;padding:9px;margin:0;background:#e8e1f2;border-radius:20px;box-shadow:inset 0 1px 5px #47236c0a}
.eco-root .eco-cell{appearance:none;display:grid;place-items:center;aspect-ratio:1;width:100%;padding:0;min-width:0;min-height:0;border:2px solid #d5c9e6;border-radius:15px;background:#fffcff;color:#664996;font-size:clamp(23px,8vw,40px);font-weight:800;line-height:1;cursor:pointer;transition:background .15s,transform .15s;touch-action:manipulation}
.eco-root .eco-cell:not(:disabled):active{transform:scale(.94)}
.eco-root .eco-cell:focus-visible{outline:3px solid #664996;outline-offset:2px}
.eco-root .eco-cell.eco-cue{background:var(--eco);border-color:#543581;color:white;box-shadow:inset 0 0 0 2px #ffffff18}
.eco-root .eco-cell.eco-found{background:#e5f3e8;border-color:#76a481;color:#326740}
.eco-root .eco-cell.eco-wrong{background:#fff0eb;border-color:#d09279;color:#9e4c30}
.eco-root .eco-cell:disabled{opacity:1;cursor:default}
.eco-track{display:flex;justify-content:center;gap:7px;min-height:14px}
.eco-dot{width:15px;height:7px;background:#d9d2e5;border-radius:8px}
.eco-dot.is-ok{background:#549265}
.eco-dot.is-next{background:var(--eco)}
.eco-status{font-size:.87rem;font-weight:600;line-height:1.45;text-align:center;min-height:2.9em;color:#645a77}
.eco-status.is-error{color:#a3482f}
.eco-control{min-width:190px}
@media (prefers-reduced-motion:reduce){.eco-root .eco-cell{transition:none}}
`;

function create(container, ctx) {
  const rounds = generatePuzzle(ctx.seed, ctx.difficulty);
  const size=ctx.difficulty==='hard'?4:SIZE;
  const root = document.createElement('section');
  root.className = 'eco-root';
  root.innerHTML = `<style>${styles}</style><p class="game-note">Memorizza le caselle numerate e ripeti l’ordine quando saranno nascoste. ${rounds.length} sequenze, sempre un po’ più lunghe.</p>
    <div class="eco-head"><span class="eco-round"></span><span class="eco-phase"></span></div>
    <div class="game-grid eco-board" role="group" aria-label="Griglia di memoria"></div>
    <div class="eco-track" aria-hidden="true"></div>
    <p class="eco-status" role="status" aria-live="polite"></p>
    <button class="game-action eco-control" type="button"></button>`;
  container.appendChild(root);
  const board = root.querySelector('.eco-board');
  board.style.setProperty('--side',String(size));
  const roundText = root.querySelector('.eco-round');
  const phaseText = root.querySelector('.eco-phase');
  const track = root.querySelector('.eco-track');
  const status = root.querySelector('.eco-status');
  const control = root.querySelector('.eco-control');
  const abort = new AbortController();
  const options = {signal: abort.signal};
  let round = 0, prefix = [], reveal = true, replaying = false;
  let moves = 0, errors = 0, wrong = null, done = false;
  const cells = Array.from({length: size * size}, (_, i) => {
    const cell = document.createElement('button');
    cell.type = 'button';
    cell.addEventListener('click', () => select(i), options);
    board.appendChild(cell);
    return cell;
  });

  function select(index) {
    if (reveal || done || prefix.includes(index)) return;
    moves++;
    if (!isCorrectNext(rounds[round], prefix, index)) {
      errors++;ctx.feedback?.('wrong'); wrong = index;
      draw('Non è la prossima casella. Riprova!', true);
      return;
    }
    wrong = null;
    prefix.push(index);
    if (isSolved(rounds[round], prefix)) {
      if (round === rounds.length - 1) {
        done = true;
        draw('Ottimo! Hai ricordato tutte le sequenze.');
        ctx.complete({moves, errors});
        return;
      }
      ctx.feedback?.('correct');
      round++;
      prefix = [];
      reveal = true;
      replaying = false;
      draw('Bravo! Ecco la prossima sequenza.');
      return;
    }
    ctx.feedback?.('correct');
    draw('Esatto! Continua con il ' + (prefix.length + 1) + '° numero.');
  }

  control.addEventListener('click', () => {
    if (done) return;
    wrong = null;
    if (reveal) {
      reveal = false;
      draw('Seleziona la casella del ' + (prefix.length + 1) + '° numero.');
      return;
    }
    // A replay is always available, but has the same cost as an incorrect attempt.
    moves++;
    errors++;ctx.feedback?.('wrong');
    replaying = true;
    reveal = true;
    draw('Osserva di nuovo finché ne hai bisogno.');
  }, options);

  function draw(message, invalid = false) {
    const sequence = rounds[round];
    roundText.textContent = `Sequenza ${round + 1}/${rounds.length} · ${sequence.length} caselle`;
    phaseText.textContent = done ? 'Completato' : reveal ? 'Memorizza' : 'Ripeti';
    cells.forEach((cell, i) => {
      const cue = sequence.indexOf(i);
      const found = prefix.indexOf(i);
      const showCue = reveal && cue >= 0;
      const showFound = !reveal && found >= 0;
      cell.className = ['game-cell', 'eco-cell', showCue ? 'eco-cue' : '', showFound ? 'eco-found' : '', !reveal && i === wrong ? 'eco-wrong' : ''].filter(Boolean).join(' ');
      cell.textContent = showCue ? String(cue + 1) : showFound ? String(found + 1) : !reveal && i === wrong ? '×' : '·';
      cell.disabled = reveal || done || showFound;
      cell.setAttribute('aria-label', `Riga ${Math.floor(i/size)+1}, colonna ${i%size+1}${showCue ? ', numero ' + (cue+1) : showFound ? ', già trovata, numero ' + (found+1) : !reveal && i === wrong ? ', scelta errata' : ', vuota'}`);
    });
    track.replaceChildren();
    for (let i=0; i<sequence.length; i++) {
      const dot = document.createElement('span');
      dot.className = 'eco-dot' + (i < prefix.length ? ' is-ok' : !reveal && i === prefix.length ? ' is-next' : '');
      track.appendChild(dot);
    }
    status.textContent = message || (reveal ? 'Osserva con calma la posizione dei numeri.' : 'Tocca le caselle nell’ordine memorizzato.');
    status.classList.toggle('is-error', invalid);
    control.disabled = done;
    control.hidden = done;
    control.textContent = reveal ? (replaying ? 'Nascondi di nuovo' : 'Pronto, nascondi') : 'Rivedi · +1 errore';
    if (reveal) control.setAttribute('aria-label', 'Nascondi la sequenza e inizia a ripeterla');
    else control.setAttribute('aria-label', 'Rivedi la sequenza: costa un errore');
  }
  draw();
  return () => { abort.abort(); root.remove(); };
}

export const game = {
  id:'eco', title:'Eco', subtitle:'Ricorda la sequenza', description:'Memorizza sequenze di caselle e ripeti l’ordine.', icon:'◉', accent:'#8865ad', category:'memoria', create
};
