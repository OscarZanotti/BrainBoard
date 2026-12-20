/* Serie — find the missing element in a short, clearly stated pattern. */
function rng(seed) {
  let n = (Number(seed) >>> 0) ^ 0xac4c4311;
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
  for(let i=values.length-1;i>0;i--) {
    const j=Math.floor(random()*(i+1));
    [values[i], values[j]]=[values[j], values[i]];
  }
  return values;
}
const range = (n, fn) => Array.from({length:n}, (_, i) => fn(i));

export function generatePuzzle(seed = 0, difficulty = 'normal') {
  const random = rng(seed);
  const integer = (low, high) => low + Math.floor(random() * (high - low + 1));
  const easy=difficulty==='easy', hard=difficulty==='hard';
  const types = easy ? ['increase','decrease','increase'] : hard
    ? ['stairs','alternate','double','fibonacci','multiplyadd','interleave','triangular']
    : ['increase', 'decrease', 'alternate', 'double', 'stairs'];
  const rounds = types.map((type, ordinal) => {
    let full, hint;
    if (type === 'increase') {
      const start = integer(1, 9), step = integer(2, 7);
      full = range(5, i => start + i * step);
      hint = 'Il passo è sempre lo stesso: i numeri crescono.';
    } else if (type === 'decrease') {
      const end = integer(2, 9), step = integer(2, 6);
      full = range(5, i => end + (4-i) * step);
      hint = 'I numeri diminuiscono sempre della stessa quantità.';
    } else if (type === 'alternate') {
      const start = integer(1, 5), stepA = integer(2, 5), stepB = stepA + integer(1, 3);
      full = [start];
      while (full.length < 6) full.push(full.at(-1) + (full.length % 2 ? stepA : stepB));
      hint = 'Si alternano due passi diversi.';
    } else if (type === 'double') {
      const start = integer(1, 5), factor = hard ? integer(2,3) : 2;
      full = range(5, i => start * factor ** i);
      hint = 'Ogni numero si ottiene moltiplicando per lo stesso fattore.';
    } else if (type === 'fibonacci') {
      full=[integer(1,5),integer(6,10)];
      while(full.length<6)full.push(full.at(-1)+full.at(-2));
      hint='Ogni termine dipende dai precedenti.';
    } else if(type==='multiplyadd') {
      const offset=integer(1,4),factor=2;
      full=[integer(1,4)];
      while(full.length<6) full.push(full.at(-1)*factor+offset);
      hint='Si ripetono due operazioni.';
    } else if(type==='interleave') {
      const a=integer(1,5),b=integer(30,40),stepA=integer(2,4),stepB=integer(2,5);
      full=range(6,i=>i%2 ? b-Math.floor(i/2)*stepB : a+Math.floor(i/2)*stepA);
      hint='Considera separatamente le posizioni pari e dispari.';
    } else if(type==='triangular') {
      const start=integer(1,9),step=integer(2,4);
      full=range(6,i=>start+step*i*(i+1)/2);
      hint='La differenza tra termini consecutivi non è costante.';
    } else {
      const start = integer(1, 9), step = integer(1, 4);
      full = range(6, i => start + i*step + (i*(i-1))/2);
      hint = 'Il passo aumenta di uno ogni volta.';
    }
    // Hide an interior number only after the simple opening rounds.
    const missingIndex = easy ? full.length-1 : hard ? integer(2,full.length-1) : ordinal < 2 ? full.length - 1 : integer(2, full.length - 1);
    const answer = full[missingIndex];
    const sequence = full.map((value, i) => i === missingIndex ? null : value);
    const offsets = shuffle([-5,-4,-3,-2,-1,1,2,3,4,5], random);
    const distractors = offsets.map(o => answer+o).filter(n => n > 0 && !full.includes(n)).slice(0,easy?2:hard?4:3);
    return {sequence, missingIndex, answer, hint:hard&&['stairs','alternate','double'].includes(type)?'Osserva come cambiano le differenze o i rapporti.':hint, type, choices:shuffle([answer,...distractors],random)};
  });
  return {rounds};
}

export function isRoundSolved(round, choice) {
  return typeof choice === 'number' && round.choices.includes(choice) && choice === round.answer;
}
export function isSolved(puzzle, choices) {
  return Array.isArray(choices) && choices.length === puzzle.rounds.length
    && puzzle.rounds.every((round, i) => isRoundSolved(round, choices[i]));
}

const styles = `
.series-puzzle{width:min(100%,400px);display:grid;gap:14px;margin:0 auto;min-width:0}
.series-puzzle .game-note{margin:0}
.series-puzzle .seq-steps{display:flex;align-items:center;justify-content:center;gap:6px}
.series-puzzle .seq-steps i{display:block;width:min(26px,11%);height:7px;border-radius:14px;background:#e1e2d8}
.series-puzzle .seq-steps i.done{background:#5b8fa1}
.series-puzzle .seq-steps i.current{background:#d6ab50}
.series-puzzle .seq-board{display:grid;grid-template-columns:repeat(var(--len),minmax(0,1fr));align-items:center;gap:5px;padding:12px 8px;border-radius:16px;background:#e8eff3;border:1px solid #d7e2e8}
.series-puzzle .seq-box{display:grid;place-items:center;min-width:0;min-height:42px;aspect-ratio:1/1;border-radius:8px;background:#fffefa;color:#416678;border:1px solid #ccdde1;font-weight:800;font-size:clamp(.94rem,4.7vw,1.52rem);font-variant-numeric:tabular-nums;box-shadow:0 2px 0 #dce5eb}
.series-puzzle .seq-box.missing{border:2px dashed #c89337;background:#f9edc9;color:#875b15}
.series-puzzle .seq-hint{background:#f8f6ea;color:#657054;border-radius:12px;padding:10px 12px;font-size:.85rem;line-height:1.4;text-align:center}
.series-puzzle .seq-hint strong{color:#4d5c46}
.series-puzzle .seq-choices{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.series-puzzle .seq-answer{background:#f7fbfb;border:1px solid #c8dce2;color:#335f71;font-size:1.35rem;font-variant-numeric:tabular-nums;min-height:56px;border-radius:13px;font-weight:800}
.series-puzzle .seq-answer:not(:disabled):hover{background:#e2eef2;border-color:#7babbc}
.series-puzzle .seq-answer.wrong{background:#f4dfdc;color:#a44439;border-color:#d39791;opacity:1;text-decoration:line-through}
.series-puzzle .seq-status{text-align:center;min-height:2.5em;margin:0;font-size:.86rem;font-weight:650}
.series-puzzle .seq-status.good{color:#32704d}
.series-puzzle .seq-status.error{color:#a44439}
.series-puzzle .seq-round{text-align:center;color:#64726a;font-size:.82rem;font-weight:650}
@media (max-width:340px){.series-puzzle .seq-board{gap:3px;padding:8px 5px}.series-puzzle .seq-box{font-size:.9rem;min-height:34px}}
`;

function create(container, ctx) {
  const puzzle = generatePuzzle(ctx.seed, ctx.difficulty);
  let index = 0, moves = 0, errors = 0, finished = false, disposed = false;
  const abort = new AbortController(), options = {signal:abort.signal};
  container.innerHTML = `<style>${styles}</style><section class="series-puzzle">
    <p class="game-note">Osserva il ritmo dei numeri. Scegli quello che manca al posto del punto interrogativo.</p>
    <div class="seq-steps" aria-hidden="true">${puzzle.rounds.map(() => '<i></i>').join('')}</div>
    <p class="seq-round"></p>
    <div class="seq-board" role="group" aria-label="Sequenza da completare"></div>
    <p class="seq-hint"></p>
    <div class="seq-choices" role="group" aria-label="Scegli la risposta"></div>
    <p class="seq-status" role="status"></p>
  </section>`;
  const root = container.querySelector('.series-puzzle');
  const steps = [...root.querySelectorAll('.seq-steps i')];
  const board = root.querySelector('.seq-board'), hint = root.querySelector('.seq-hint');
  const choices = root.querySelector('.seq-choices'), status = root.querySelector('.seq-status');
  const counter = root.querySelector('.seq-round');
  function choose(button, value) {
    if (finished || disposed || button.disabled) return;
    moves++;
    if (!isRoundSolved(puzzle.rounds[index], value)) {
      errors++;ctx.feedback?.('wrong');
      button.classList.add('wrong');button.disabled=true;
      status.textContent = 'Non è la regola giusta. Riprova!';
      status.className = 'seq-status error';
      return;
    }
    if (++index === puzzle.rounds.length) {
      finished = true;
      choices.querySelectorAll('button').forEach(button => {button.disabled = true;});
      steps.forEach(dot => {dot.classList.add('done');dot.classList.remove('current');});
      status.textContent = 'Tutte le serie completate!';
      status.className = 'seq-status good';
      ctx.complete({moves,errors});
      return;
    }
    ctx.feedback?.('correct');
    render();
    status.textContent = 'Corretto! Ecco la prossima serie.';
    status.className = 'seq-status good';
    choices.firstElementChild?.focus({preventScroll:true});
  }
  function render() {
    const round = puzzle.rounds[index];
    counter.textContent = `Serie ${index+1} / ${puzzle.rounds.length}`;
    steps.forEach((dot,i) => {dot.classList.toggle('done', i<index);dot.classList.toggle('current', i===index);});
    board.style.setProperty('--len', String(round.sequence.length));
    board.replaceChildren();
    round.sequence.forEach((value,i) => {
      const cell = document.createElement('span');
      cell.className = 'seq-box' + (value === null ? ' missing' : '');
      cell.textContent = value === null ? '?' : value;
      cell.setAttribute('aria-label', value === null ? `Posizione ${i+1}, numero mancante` : String(value));
      board.append(cell);
    });
    hint.textContent = 'Indizio: ' + round.hint;
    choices.replaceChildren();
    round.choices.forEach(value => {
      const button = document.createElement('button');
      button.type='button';button.className='game-action seq-answer';button.textContent=value;
      button.dataset.answer=String(value);
      button.setAttribute('aria-label', `Risposta ${value}`);
      button.addEventListener('click', () => choose(button, value), options);
      choices.append(button);
    });
  }
  render();
  return () => {disposed=true;abort.abort();container.replaceChildren();};
}

export const game = {
  id:'serie', title:'Serie', subtitle:'Ritmo e deduzione',
  description:'Scopri la regola e completa le sequenze di numeri.',
  icon:'···', accent:'#72a9c5', category:'numeri', create
};
