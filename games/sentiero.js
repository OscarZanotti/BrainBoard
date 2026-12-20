// Sentiero — a small original waypoint maze. No external dependencies.
const N = 5;
const routes = [
  [0, 1, 6, 7, 12, 11, 16, 17, 18, 23, 24],
  [0, 5, 10, 11, 6, 7, 8, 13, 18, 19, 24],
  [0, 1, 2, 7, 12, 17, 16, 21, 22, 23, 24],
  [0, 5, 6, 11, 12, 13, 8, 9, 14, 19, 24],
  [0, 1, 6, 11, 10, 15, 20, 21, 16, 17, 22, 23, 24],
];

const adjacent = (a, b, N=5) =>
  Math.abs(Math.floor(a / N) - Math.floor(b / N)) + Math.abs(a % N - b % N) === 1;

function seededRandom(seed) {
  let s = (Number(seed) >>> 0) || 0xa21525d1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let x = Math.imul(s ^ (s >>> 15), 1 | s);
    x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

export function createPuzzle(seed,difficulty="normal") {
  const N=difficulty==="hard"?6:5;
  const bank=difficulty==="hard"?[
    [0,1,2,8,7,6,12,13,14,15,9,10,16,22,21,20,19,25,24,30,31,32,33,27,28,34,35],
    [0,6,12,18,19,13,7,8,14,20,26,25,24,30,31,32,33,27,21,15,9,3,4,10,16,22,28,34,35]
  ]:routes;
  const random = seededRandom(seed);
  const route = bank[Math.floor(random() * bank.length)].slice();
  const turn = Math.floor(random() * 4);
  const mirror = random() < 0.5;
  const transform = (i) => {
    let r = Math.floor(i / N), c = i % N;
    if (mirror) c = N - 1 - c;
    for (let k = 0; k < turn; k++) [r, c] = [c, N - 1 - r];
    return r * N + c;
  };
  const solution = route.map(transform);
  if (random() < 0.5) solution.reverse();
  const checkpoints = (difficulty==="hard"?[.15,.30,.48,.65,.82]:difficulty==="easy"?[.30,.65]:[0.23, 0.49, 0.74]).map(p => solution[Math.round(p * (solution.length - 1))]);
  const available = Array.from({length: N * N}, (_, i) => i).filter(i => !solution.includes(i));
  for (let i = available.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [available[i], available[j]] = [available[j], available[i]];
  }
  return {size: N, start: solution[0], finish: solution.at(-1), checkpoints, blocked: available.slice(0,difficulty==="easy"?10:difficulty==="hard"?5:6), solution};
}

// Pure route validation; useful for deterministic QA and future server validation.
export function isSolved(puzzle, path) {
  const N=puzzle.size;
  return path.length > 1 && path[0] === puzzle.start && path.at(-1) === puzzle.finish &&
    path.every((i, j) => Number.isInteger(i) && i >= 0 && i < N*N && !puzzle.blocked.includes(i) && (!j || adjacent(path[j-1], i,N))) &&
    new Set(path).size === path.length &&
    puzzle.checkpoints.every((i, j) => path.includes(i) && (!j || path.indexOf(puzzle.checkpoints[j-1]) < path.indexOf(i)));
}

const styles = `
.sp-root{--sp:#087e76;--sp-deep:#075a55;--sp-soft:#e4f6f0;width:100%;margin-inline:auto;max-width:440px}
.sp-root .sp-grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:7px;max-width:380px;margin:16px auto;width:100%}
.sp-root .sp-cell{position:relative;display:grid;place-items:center;min-height:0;min-width:0;aspect-ratio:1/1;width:100%;height:auto;padding:0;border:1px solid #dfe5e7;border-radius:12px;background:#fff;color:#28434a;font-size:clamp(16px,5vw,25px);font-weight:750;line-height:1;cursor:pointer;touch-action:manipulation;user-select:none;transition:background .13s,border-color .13s,transform .13s;outline-offset:3px;box-shadow:none}
.sp-root .sp-cell:active:not(:disabled){transform:scale(.94)}
.sp-root .sp-cell.sp-blocked{background:#e8ebee;color:#8f9b9d;border:1px solid #e8ebee;cursor:default;font-size:18px;opacity:1}
.sp-root .sp-cell.sp-reachable{border:2px solid #80c4b8;background:#f1fbf7}
.sp-root .sp-cell.sp-waypoint{background:#fff3dc;border:1px solid #f1cf94;color:#895b13}
.sp-root .sp-cell.sp-finish{background:#e8eaff;border:1px solid #c9cdef;color:#5257a6}
.sp-root .sp-cell.sp-trail{background:#d8f1e8;border:1px solid #b5dacf;color:var(--sp-deep)}
.sp-root .sp-cell.sp-current{background:var(--sp);color:#fff;border:2px solid var(--sp-deep);box-shadow:0 3px 8px #087e7626}
.sp-root .sp-cell.sp-wrong{outline:2px solid #dc634d}
.sp-root .sp-progress{display:flex;justify-content:center;align-items:center;gap:4px;margin:0 auto 8px;font-size:14px;color:#627377}
.sp-root .sp-node{display:grid;place-items:center;min-width:24px;height:28px;padding:0 4px;border-radius:100px;border:1px solid #dfe5e7;background:#f1f3f5;color:#687b80;font-weight:700}
.sp-root .sp-node.sp-done{background:var(--sp);color:white;border-color:var(--sp)}
.sp-root .sp-node.sp-next{border-color:var(--sp);color:var(--sp-deep);background:var(--sp-soft)}
.sp-root .sp-status{text-align:center;font-size:.88rem;min-height:2.6em;line-height:1.35;color:#64757a;margin:.35rem 0 0}
.sp-root .sp-status.sp-invalid{color:#b24c37}
.sp-root .sp-note{margin:0;text-align:center;line-height:1.5}
.sp-root .sp-tools{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:8px}
.sp-root .sp-tools button:disabled{opacity:.42;cursor:default}
@media (max-width:340px){.sp-root .sp-grid{gap:4px}.sp-root .sp-cell{border-radius:8px}}
@media(prefers-reduced-motion:reduce){.sp-root .sp-cell{transition:none}}
`;

export const game = {
  id:'sentiero',
  title:'Sentiero',
  subtitle:'Trova la strada, un passo alla volta',
  description:'Attraversa il reticolo raccogliendo i segnali in ordine, senza tornare sulle caselle già visitate.',
  icon:'➜',
  accent:'#087e76',
  create(container, ctx) {
    const puzzle = createPuzzle(ctx.seed, ctx.difficulty);
    const N=puzzle.size, steps=puzzle.checkpoints.length;
    let path = [puzzle.start], moves = 0, errors = 0, done = false, wrong = null;
    const root = document.createElement('section');
    root.className = 'sp-root';
    root.innerHTML = `<style>${styles}</style><p class="game-note sp-note">Parti da <strong>●</strong> e visita <strong>${Array.from({length:steps},(_,i)=>i+1).join(", ")}</strong> in ordine. Muoviti di una casella in orizzontale o verticale, quindi raggiungi la bandierina.</p><div class="sp-progress" aria-label="Sequenza degli obiettivi"></div><div class="game-grid sp-grid" style="grid-template-columns:repeat(${N},minmax(0,1fr));gap:${N>5?4:7}px" aria-label="Griglia del Sentiero"></div><div class="sp-status" role="status" aria-live="polite"></div><div class="game-tools sp-tools"><button type="button" class="game-action sp-undo">↶ Indietro</button><button type="button" class="game-action sp-restart">Ricomincia percorso</button></div>`;
    container.appendChild(root);
    const grid = root.querySelector('.sp-grid');
    const progress = root.querySelector('.sp-progress');
    const status = root.querySelector('.sp-status');
    const undoButton = root.querySelector('.sp-undo');
    const restartButton = root.querySelector('.sp-restart');
    const cells = Array.from({length: N*N}, (_, i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.addEventListener('click', () => moveTo(i));
      grid.appendChild(button);
      return button;
    });
    const nextCheckpoint = () => puzzle.checkpoints.findIndex(i => !path.includes(i));
    const setStatus = (message, invalid=false) => {
      status.textContent = message;
      status.classList.toggle('sp-invalid', invalid);
    };
    const defaultStatus = () => {
      if (done) return 'Percorso completato!';
      const next = nextCheckpoint();
      return next >= 0 ? `Prossimo segnale: ${next+1}.` : 'Tutti i segnali raccolti. Raggiungi il traguardo!';
    };
    function draw(message, invalid=false) {
      const current = path.at(-1), next = nextCheckpoint();
      cells.forEach((button, i) => {
        const block = puzzle.blocked.includes(i), waypoint = puzzle.checkpoints.indexOf(i), visited = path.includes(i);
        const reachable = adjacent(i, current,N) && !block && !visited && (waypoint < 0 || waypoint === next) && (i !== puzzle.finish || next < 0);
        const classNames = ['game-cell','sp-cell'];
        if (block) classNames.push('sp-blocked');
        if (reachable) classNames.push('sp-reachable');
        if (waypoint >= 0) classNames.push('sp-waypoint');
        if (i===puzzle.finish) classNames.push('sp-finish');
        if (visited) classNames.push('sp-trail');
        if (i===current) classNames.push('sp-current');
        if (i===wrong) classNames.push('sp-wrong');
        button.className = classNames.join(' ');
        button.disabled = block || done;
        let glyph = '', label = '';
        if (block) {glyph='▪'; label='Ostacolo';}
        else if (i===current) {glyph=waypoint>=0 ? '✓' : '●'; label='Posizione attuale';}
        else if (waypoint>=0) {glyph=visited?'✓':String(waypoint+1); label=`Segnale ${waypoint+1}${visited?', raccolto':''}`;}
        else if (i===puzzle.finish) {glyph='⚑'; label='Traguardo';}
        else if (i===puzzle.start) {glyph='○'; label='Partenza';}
        else if (visited) {glyph='•'; label='Percorso';}
        else if (reachable) {glyph='·'; label='Disponibile';}
        button.textContent = glyph;
        button.setAttribute('aria-label',`Riga ${Math.floor(i/N)+1}, colonna ${i%N+1}${label?', '+label:''}`);
      });
      progress.replaceChildren();
      for(let j=0;j<=steps;j++) {
        if(j){let separator=document.createElement('span'); separator.textContent='→'; progress.appendChild(separator);}
        const node=document.createElement('span');
        const collected=j<steps?path.includes(puzzle.checkpoints[j]):done;
        node.className=`sp-node${collected?' sp-done':((j===next || (j===steps&&next===-1&&!done))?' sp-next':'')}`;
        node.textContent=collected?'✓':j===steps?'⚑':String(j+1);
        progress.appendChild(node);
      }
      undoButton.disabled = done || path.length===1;
      restartButton.disabled = done || path.length===1;
      setStatus(message || defaultStatus(), invalid);
    }
    function reject(i, message) {
      moves++; errors++;ctx.feedback?.("wrong");
      wrong=i;
      draw(message,true);
    }
    function undo() {
      if(done||path.length===1)return;
      path.pop(); moves++; wrong=null; draw();
    }
    function moveTo(i) {
      if(done || puzzle.blocked.includes(i))return;
      const current=path.at(-1);
      wrong=null;
      if(i===current)return;
      if(i===path.at(-2)){undo();return;}
      if(!adjacent(i,current,N)){reject(i,'Tocca una casella adiacente alla tua posizione.');return;}
      if(path.includes(i)){reject(i,'Non puoi ripassare sul sentiero: usa Indietro.');return;}
      const next=nextCheckpoint(), waypoint=puzzle.checkpoints.indexOf(i);
      if(waypoint>=0&&waypoint!==next){reject(i,`Raccogli prima il segnale ${next+1}.`);return;}
      if(i===puzzle.finish&&next>=0){reject(i,'Raccogli tutti i segnali prima del traguardo.');return;}
      path.push(i); moves++;
      if(isSolved(puzzle,path)) {done=true; draw(); ctx.complete({moves,errors}); return;}
      if(waypoint>=0)ctx.feedback?.("correct");
      draw();
    }
    undoButton.addEventListener('click',undo);
    restartButton.addEventListener('click',()=>{
      if(done||path.length===1)return;
      moves++; path=[puzzle.start]; wrong=null; draw('Percorso ricominciato. Tocca una casella adiacente.');
    });
    draw();
    return ()=>{root.remove();};
  }
};
