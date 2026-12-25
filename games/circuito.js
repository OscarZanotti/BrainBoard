import { paper, gridBoard, pointerCells, wordButton, reducedMotion, css, h, ink, raw, el, material } from '../ui/kit.js';

/* Circuito — rotate a constellation of two-port pieces into one continuous circuit. */
const N = 4;
const PORTS = [1, 2, 4, 8]; // north, east, south, west
const OPP = d => ((d << 2) | (d >> 2)) & 15;
const PATHS = [
  [0,1,5,6,10,9,13,14,15], [4,5,1,2,6,7,11,10,14,15],
  [8,4,5,6,10,11,7], [0,4,8,9,5,6,2,3],
  [12,8,9,5,6,10,11,15], [0,1,2,6,5,9,10,14,15]
];
function rng(seed) {
  let s = (Number(seed) >>> 0) || 0x81d100e5;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function rotate(mask, turns = 1) {
  for(let i=0;i<((turns%4)+4)%4;i++) mask = ((mask << 1) | (mask >> 3)) & 15;
  return mask;
}
function mirror(mask) {return (mask & 5) | ((mask & 2) << 2) | ((mask & 8) >> 2);}
function neighbor(i, d, N=4) {
  const r = Math.floor(i/N), c = i%N;
  if(d===1 && r>0) return i-N;
  if(d===2 && c<N-1) return i+1;
  if(d===4 && r<N-1) return i+N;
  if(d===8 && c>0) return i-1;
  return -1;
}
function direction(a,b,N=4) { return PORTS.find(d=>neighbor(a,d,N)===b) || 0; }
export function createPuzzle(seed,difficulty="normal") {
  const N=difficulty==="expert"?6:difficulty==="hard"?5:["beginner","easy"].includes(difficulty)?3:4;
  const bank=difficulty==="beginner"?[[0,1,2]]:difficulty==="expert"?[[0,1,2,3,4,5,11,10,9,8,14,15,16,17,23,22,21,20,19,18,24,25,26,27,33,34,35]]:difficulty==="easy"?[[0,1,4,5],[3,4,1,2],[6,3,4,7,8]]:difficulty==="hard"?[
    [0,1,6,5,10,15,16,11,12,17,22,23,18,13,8,3,4,9,14],
    [0,5,6,7,2,3,8,13,12,11,16,21,22,17,18,19,24],
    [20,15,10,5,6,11,16,21,22,17,12,7,2,3,8,13,18,23,24]
  ]:PATHS;
  const random=rng(seed);
  const route=bank[Math.floor(random()*bank.length)];
  const turns=Math.floor(random()*4), flip=random()<.5;
  const transform=i=>{
    let r=Math.floor(i/N), c=i%N;
    if(flip)c=N-1-c;
    for(let k=0;k<turns;k++) [r,c]=[c,N-1-r];
    return r*N+c;
  };
  const transformMask=mask=>rotate(flip?mirror(mask):mask,turns);
  const solution=Array(N*N).fill(0);
  const terminal=(i,preferred)=>[preferred,...PORTS].find(d=>!route.includes(neighbor(i,d,N)));
  const startPort=terminal(route[0],8), endPort=terminal(route.at(-1),2);
  route.forEach((i,j)=>{solution[transform(i)]=transformMask((j===0?startPort:direction(i,route[j-1],N)) | (j===route.length-1?endPort:direction(i,route[j+1],N)));});
  let source=transform(route[0]), target=transform(route.at(-1)), sourcePort=transformMask(startPort), targetPort=transformMask(endPort);
  if(random()<.5) { [source,target]=[target,source]; [sourcePort,targetPort]=[targetPort,sourcePort]; }
  const initial=solution.map(m=>m?rotate(m,Math.floor(random()*4)):0);
  const usable=solution.map((m,i)=>m?i:-1).filter(i=>i>=0);
  // Avoid accidentally solved or almost-solved boards.
  for(let j=0;j<usable.length && usable.filter(i=>initial[i]!==solution[i]).length<(difficulty==="beginner"?1:difficulty==="easy"?2:difficulty==="hard"?11:difficulty==="expert"?20:3);j++) {
    const i=usable[j]; if(initial[i]===solution[i])initial[i]=rotate(initial[i],1);
  }
  const puzzle={size:N,source,target,sourcePort,targetPort,initial,solution};
  if(isSolved(puzzle,initial)) initial[source]=rotate(initial[source],1);
  return puzzle;
}
export function energizedCells(puzzle, masks) {
  const N=puzzle.size;
  const lit=new Set();
  if(!(masks[puzzle.source]&puzzle.sourcePort))return lit;
  const queue=[puzzle.source];
  for(let j=0;j<queue.length;j++) {
    const i=queue[j]; if(lit.has(i))continue;
    lit.add(i);
    for(const d of PORTS) if(masks[i]&d) {
      const n=neighbor(i,d,N);
      if(n>=0 && masks[n]&OPP(d) && !lit.has(n))queue.push(n);
    }
  }
  return lit;
}
export function isSolved(puzzle, masks) {
  const N=puzzle.size;
  if(!Array.isArray(masks) || masks.length!==N*N || !masks.every((m,i)=>[0,1,2,3].some(t=>rotate(puzzle.solution[i],t)===m)))return false;
  if(!(masks[puzzle.source]&puzzle.sourcePort) || !(masks[puzzle.target]&puzzle.targetPort))return false;
  for(let i=0;i<masks.length;i++) if(masks[i]) for(const d of PORTS) if(masks[i]&d) {
    const n=neighbor(i,d,N);
    if((i===puzzle.source&&d===puzzle.sourcePort)||(i===puzzle.target&&d===puzzle.targetPort)){if(n>=0&&masks[n])return false;continue;}
    if(n===-1||!(masks[n]&OPP(d)))return false;
  }
  return energizedCells(puzzle,masks).size===masks.filter(Boolean).length;
}

// Interfaccia a matita del quaderno. La logica sopra (generatore, rotazione, validatore) è invariata.
// Ogni pezzo è un tratto di filo disegnato a matita (dritto o curvo) con un punto di saldatura;
// i fili percorsi dalla corrente si ripassano col colore dell'area e con un alone di evidenziatore.
const STYLE = `
.cip .circ-cell:disabled{cursor:default}
.cip .circ-lab{position:absolute;left:7%;top:3%;font:var(--title-w) calc(min(100cqw,100cqh)/var(--cols)*.3*var(--title-k))/1 var(--f-title);color:var(--ink);pointer-events:none}
.cip .circ-lab.e{left:auto;right:7%}
.cip .circ-lab.s{top:auto;bottom:3%}
.cip .circ-tools{align-items:center}
`;
const ARMS = { 1: [.5, 0], 2: [1, .5], 4: [.5, 1], 8: [0, .5] };

/** punti del filo dentro la cella: dritto se le porte sono opposte, altrimenti un quarto d'arco attorno allo spigolo */
function wirePts(mask, x, y, s) {
  const ds = PORTS.filter(d => mask & d);
  const P = d => [x + ARMS[d][0] * s, y + ARMS[d][1] * s];
  if (ds.length !== 2) return ds.map(P);
  const [a, b] = ds.map(P);
  if (a[0] === b[0] || a[1] === b[1]) return [a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], b];
  const C = [a[0] === x + s / 2 ? b[0] : a[0], a[1] === y + s / 2 ? b[1] : a[1]]; // lo spigolo tra le due porte
  const a0 = Math.atan2(a[1] - C[1], a[0] - C[0]); let a1 = Math.atan2(b[1] - C[1], b[0] - C[0]);
  if (a1 - a0 > Math.PI) a1 -= Math.PI * 2; if (a0 - a1 > Math.PI) a1 += Math.PI * 2;
  return Array.from({ length: 7 }, (_, k) => { const t = a0 + (a1 - a0) * k / 6; return [C[0] + Math.cos(t) * s / 2, C[1] + Math.sin(t) * s / 2]; });
}

function create(container, ctx) {
  css('circuito', STYLE);
  const puzzle = createPuzzle(ctx.seed, ctx.difficulty), masks = puzzle.initial.slice(), N = puzzle.size;
  const p = paper(container, { cls: 'cip', category: 'logica', aspect: 1, note: 'Tocca i pezzi per ruotarli. Collega A con B usando tutti i pezzi, senza fili scollegati. Si completa automaticamente.' });
  const sq = h('div', 'circ-board'); p.board.append(sq);
  const g = gridBoard(sq, N, 'circuito' + N, { cellClass: 'circ-cell', label: `Circuito ${N} per ${N}` });
  const buttons = g.cells;
  let moves = 0, errors = 0, done = false;
  buttons.forEach((b, i) => {
    b.dataset.index = i;
    if (i === puzzle.source || i === puzzle.target) { // la lettera sta accanto al morsetto
      const port = i === puzzle.source ? puzzle.sourcePort : puzzle.targetPort;
      b.append(h('span', 'circ-lab' + (port === 2 ? ' e' : '') + (port === 4 ? ' s' : ''), i === puzzle.source ? 'A' : 'B', { 'aria-hidden': 'true' }));
    }
  });
  const spin = new Set();
  function turn(i) {
    if (done || !masks[i]) return;
    const before = energizedCells(puzzle, masks).size;
    masks[i] = rotate(masks[i]); moves++; spin.add(i);
    if(isSolved(puzzle,masks)){done=true;render();ctx.complete({moves,errors});return;}
    render();
    if (energizedCells(puzzle, masks).size > before) ctx.feedback?.('correct');
  }
  const off = pointerCells(sq, g, { down: i => turn(i) });

  const tools = h('div', 'row-words circ-tools');
  const reset = wordButton('ripristina', 'cireset', { cls: 'small circ-reset' });
  const check = wordButton('verifica', 'cicheck', { cls: 'big circ-check' });
  reset.setAttribute('aria-label', 'Ripristina la posizione iniziale dei pezzi');
  check.setAttribute('aria-label', 'Verifica il circuito');
  tools.append(reset); p.tools.append(tools);

  const dirNames = { 1: 'alto', 2: 'destra', 4: 'basso', 8: 'sinistra' };
  const drawn = [];
  function drawCell(i, mask, isLit) {
    const key = mask + (isLit ? 'L' : '') + (done ? 'D' : '');
    if (drawn[i] === key) return;
    drawn[i] = key;
    g.mark(i, (mg, pen) => {
      const R = g.rect(i), s = R.s, sc = s / 60;
      if (!mask) {
        raw(mg, pen.hatch([[R.x + 4, R.y + 4], [R.x + s - 4, R.y + 4], [R.x + s - 4, R.y + s - 4], [R.x + 4, R.y + s - 4]], { gap: 5 * Math.max(1, sc * .8), angle: 45, inset: 2 }), { color: 'var(--ink-soft)', w: .8, opacity: .2 });
        return;
      }
      const pts = wirePts(mask, R.x, R.y, s), wire = pen.curve(pts, { passes: isLit ? 2 : 1, per: 3, j: .35 });
      const lw = Math.min(1.25, Math.max(.9, sc * .75)) / Math.sqrt(material().pen.width / 1.3);
      if (isLit) raw(mg, wire[0].d, { color: 'var(--a)', w: s * .2, opacity: material().fill === 'marker' ? .55 : .3, blend: 'multiply', cap: 'butt' });
      ink(mg, wire, { color: isLit ? 'var(--ai)' : 'var(--ink)', scale: lw * (isLit ? 1.8 : 1.3), opacity: isLit ? 1 : .8 });
      const mid = pts[Math.floor(pts.length / 2)], r = s * .075;
      if (isLit) el('circle', { cx: mid[0], cy: mid[1], r: r * .9, fill: 'var(--ai)', opacity: .9 }, mg);
      ink(mg, pen.circle(mid[0], mid[1], r, r, { passes: 1 }), { color: isLit ? 'var(--ai)' : 'var(--ink)', scale: lw, opacity: isLit ? 1 : .8 });
      for (const [cell, port] of [[puzzle.source, puzzle.sourcePort], [puzzle.target, puzzle.targetPort]]) {
        if (cell !== i) continue; // morsetto fisso sul bordo della tavola: da qui entra ed esce la corrente
        const [px, py] = [R.x + ARMS[port][0] * s, R.y + ARMS[port][1] * s];
        el('circle', { cx: px, cy: py, r: s * .09, fill: isLit && (mask & port) ? 'var(--ai)' : 'var(--paper)' }, mg);
        ink(mg, pen.circle(px, py, s * .09, s * .09, { passes: 1 }), { color: 'var(--ink)', scale: lw });
      }
      if (done && i === puzzle.target) ink(mg, pen.check(R.x + s * .66, R.y + s * .08, s * .22), { color: 'var(--ai)', scale: lw, trace: { dur: .3 } });
      if (spin.has(i) && mg.animate && !reducedMotion()) { // il pezzo gira di un quarto, come una manopola
        mg.style.transformOrigin = `${R.x + s / 2}px ${R.y + s / 2}px`;
        mg.animate([{ transform: 'rotate(-90deg)' }, { transform: 'rotate(0deg)' }], { duration: 170, easing: 'cubic-bezier(.3,.7,.4,1)' });
      }
    });
  }
  function render(message = '', error = false) {
    const lit = energizedCells(puzzle, masks);
    buttons.forEach((b, i) => {
      const mask = masks[i], isSource = i === puzzle.source, isTarget = i === puzzle.target;
      b.classList.toggle('circ-empty', !mask);
      b.classList.toggle('circ-lit', !!mask && lit.has(i));
      b.classList.toggle('circ-complete', done && !!mask);
      b.disabled = !mask || done;
      const connection = mask ? PORTS.filter(d => mask & d).map(d => dirNames[d]).join(' e ') : 'bloccata';
      const endpoint = isSource ? `, partenza A verso ${dirNames[puzzle.sourcePort]}` : isTarget ? `, arrivo B verso ${dirNames[puzzle.targetPort]}` : '';
      b.setAttribute('aria-label', `Riga ${Math.floor(i / N) + 1}, colonna ${i % N + 1}: ${connection}${endpoint}${lit.has(i) ? ', collegato' : ''}`);
      drawCell(i, mask, lit.has(i));
    });
    spin.clear();
    const total = puzzle.solution.filter(Boolean).length;
    p.root.classList.toggle('is-solved', done);
    p.say(message || (done ? 'Circuito completo!' : `${lit.has(puzzle.target) ? 'B riceve corrente · ' : ''}${lit.size} di ${total} pezzi collegati · ${moves} ${moves === 1 ? 'mossa' : 'mosse'}`), error);
    check.disabled = done; reset.disabled = done || masks.every((m, i) => m === puzzle.initial[i]);
  }
  ctx.setHint?.(()=>{const i=masks.findIndex((m,i)=>m!==puzzle.solution[i]);if(i<0)return false;masks[i]=puzzle.solution[i];moves++;if(isSolved(puzzle,masks)){done=true;render();ctx.complete({moves,errors});}else render(`Orientamento corretto nella riga ${Math.floor(i/N)+1}, colonna ${i%N+1}.`);return true;});
  reset.addEventListener('click', () => {
    if (done) return;
    const changed = masks.filter((m, i) => m !== puzzle.initial[i]).length; if (!changed) return;
    moves += changed; errors++; ctx.mistake?.(); masks.splice(0, masks.length, ...puzzle.initial); render('Circuito ripristinato.');
  });
  render();
  return () => { off(); p.destroy(); };
}

export const game={id:'circuito',title:'Circuito',subtitle:'Collega la corrente',description:'Ruota i pezzi e completa una catena di collegamenti.',icon:'ϟ',accent:'#36897c',category:'logica',create};
