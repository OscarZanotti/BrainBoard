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
  const N=difficulty==="easy"?3:difficulty==="hard"?5:4;
  const bank=difficulty==="easy"?[[0,1,4,5],[3,4,1,2],[6,3,4,7,8]]:difficulty==="hard"?[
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
  route.forEach((i,j)=>{solution[transform(i)]=transformMask((j===0?8:direction(i,route[j-1],N)) | (j===route.length-1?2:direction(i,route[j+1],N)));});
  let source=transform(route[0]), target=transform(route.at(-1)), sourcePort=transformMask(8), targetPort=transformMask(2);
  if(random()<.5) { [source,target]=[target,source]; [sourcePort,targetPort]=[targetPort,sourcePort]; }
  const initial=solution.map(m=>m?rotate(m,Math.floor(random()*4)):0);
  const usable=solution.map((m,i)=>m?i:-1).filter(i=>i>=0);
  // Avoid accidentally solved or almost-solved boards.
  for(let j=0;j<usable.length && usable.filter(i=>initial[i]!==solution[i]).length<(difficulty==="easy"?2:difficulty==="hard"?11:3);j++) {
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
    if(n===-1) {if(!((i===puzzle.source&&d===puzzle.sourcePort)||(i===puzzle.target&&d===puzzle.targetPort)))return false;}
    else if(!(masks[n]&OPP(d)))return false;
  }
  return energizedCells(puzzle,masks).size===masks.filter(Boolean).length;
}
const css=`
.circ-root{width:100%;max-width:430px;display:grid;gap:14px;justify-items:center;margin:auto}
.circ-note{margin:0;text-align:center;line-height:1.55}
.circ-root .circ-board{width:100%;max-width:352px;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px;border-radius:20px;padding:8px;background:#d4e5e0;box-sizing:border-box}
.circ-root .circ-cell{display:block;position:relative;padding:0;min-width:0;width:100%;aspect-ratio:1;border:1px solid #c5d6d2;background:#f7fbfa;color:#667d7b;border-radius:13px;overflow:hidden;touch-action:manipulation;cursor:pointer;opacity:1;transition:background .16s,transform .12s,border .16s}
.circ-root .circ-cell:not(:disabled):active{transform:scale(.94)}
.circ-root .circ-cell:focus-visible{outline:3px solid #146a6d;outline-offset:2px}
.circ-root .circ-cell.circ-empty{background:#bdcfca;border:1px dashed #aec3bd;cursor:default}
.circ-root .circ-cell.circ-lit{background:#e2f5e1;color:#328951;border-color:#82c690}
.circ-root .circ-cell.circ-complete{background:#d2f3da;border-color:#52a46b;color:#146f3a}
.circ-root .circ-arm{position:absolute;background:currentColor;display:block;z-index:1}
.circ-root .circ-arm.n{width:12%;height:50%;top:0;left:44%}.circ-root .circ-arm.e{height:12%;width:50%;right:0;top:44%}.circ-root .circ-arm.s{width:12%;height:50%;bottom:0;left:44%}.circ-root .circ-arm.w{height:12%;width:50%;left:0;top:44%}
.circ-root .circ-core{position:absolute;z-index:2;left:42%;top:42%;width:16%;height:16%;border-radius:50%;background:currentColor;box-shadow:0 0 0 2px #ffffff42}
.circ-root .circ-label{position:absolute;z-index:3;top:4px;left:4px;border-radius:8px;font-size:.68rem;line-height:1.15;padding:2px 6px;font-weight:800;background:#fff2ca;color:#956618}
.circ-root .circ-label.circ-target{background:#d8e6ff;color:#375aa0}
.circ-root .circ-ports{display:flex;justify-content:center;align-items:center;gap:12px;flex-wrap:wrap;font-size:.8rem;color:inherit}
.circ-root .circ-dot{display:inline-block;width:10px;height:10px;background:#328951;border-radius:50%;margin-right:4px}
.circ-root .circ-tools{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}
.circ-root .circ-status{text-align:center;line-height:1.4;margin:0;font-size:.86rem;min-height:1.4em}
.circ-root .circ-status.error{color:#ab4436}.circ-root .circ-status.success{color:#28764a;font-weight:700}
@media (max-width:340px){.circ-root .circ-board{gap:4px}.circ-root .circ-cell{border-radius:8px}.circ-root .circ-label{font-size:.58rem;padding:2px 4px;left:2px;top:2px}}
@media (prefers-reduced-motion:reduce){.circ-root .circ-cell{transition:none}}
`;
function create(container,ctx) {
  const puzzle=createPuzzle(ctx.seed,ctx.difficulty), masks=puzzle.initial.slice(),N=puzzle.size;
  const root=document.createElement('section'); root.className='circ-root';
  root.innerHTML=`<style>${css}</style><p class="game-note circ-note">Tocca i pezzi per ruotarli. Collega il punto <strong>A</strong> al punto <strong>B</strong> usando tutti i pezzi, senza estremità scollegate. Poi verifica.</p><div class="game-grid circ-board" role="group" style="grid-template-columns:repeat(${N},minmax(0,1fr))" aria-label="Circuito ${N} per ${N}"></div><div class="circ-ports"><span><i class="circ-dot"></i><strong>Illuminato</strong> = corrente</span><span class="circ-count" aria-live="polite"></span></div><div class="circ-tools game-tools"><button type="button" class="game-action circ-reset">↶ Ripristina</button><button type="button" class="game-action primary-button circ-check">Verifica circuito</button></div><p class="circ-status" role="status" aria-live="polite"></p>`;
  container.appendChild(root);
  const board=root.querySelector('.circ-board'),status=root.querySelector('.circ-status'),count=root.querySelector('.circ-count');
  const check=root.querySelector('.circ-check'),reset=root.querySelector('.circ-reset');
  const abort=new AbortController(), options={signal:abort.signal};
  let moves=0,errors=0,done=false;
  const buttons=masks.map((_,i)=>{
    const b=document.createElement('button');b.type='button'; b.dataset.index=i;
    b.addEventListener('click',()=>{if(done||!masks[i])return;const before=energizedCells(puzzle,masks).size;masks[i]=rotate(masks[i]);moves++;render();if(energizedCells(puzzle,masks).size>before)ctx.feedback?.("correct");},options);
    board.appendChild(b);return b;
  });
  const dirNames={1:'alto',2:'destra',4:'basso',8:'sinistra'};
  function render(message='',error=false) {
    const lit=energizedCells(puzzle,masks);
    buttons.forEach((b,i)=>{
      const mask=masks[i],isSource=i===puzzle.source,isTarget=i===puzzle.target;
      b.className=`game-cell circ-cell${!mask?' circ-empty':lit.has(i)?' circ-lit':''}${done&&mask?' circ-complete':''}`;
      b.disabled=!mask||done;
      b.innerHTML=(mask?PORTS.filter(d=>mask&d).map(d=>`<span aria-hidden="true" class="circ-arm ${({1:'n',2:'e',4:'s',8:'w'})[d]}"></span>`).join('')+'<span aria-hidden="true" class="circ-core"></span>':'')+(isSource?'<span class="circ-label" aria-hidden="true">A</span>':isTarget?'<span class="circ-label circ-target" aria-hidden="true">B</span>':'');
      const connection=mask?PORTS.filter(d=>mask&d).map(d=>dirNames[d]).join(' e '):'bloccata';
      const endpoint=isSource?`, partenza A verso ${dirNames[puzzle.sourcePort]}`:isTarget?`, arrivo B verso ${dirNames[puzzle.targetPort]}`:'';
      b.setAttribute('aria-label',`Riga ${Math.floor(i/N)+1}, colonna ${i%N+1}: ${connection}${endpoint}${lit.has(i)?', collegato':''}`);
    });
    const total=puzzle.solution.filter(Boolean).length;
    count.textContent=`${lit.size}/${total} pezzi collegati · ${moves} mosse`;
    status.textContent=message||(done?'Circuito completo!':lit.has(puzzle.target)?'B riceve corrente. Controlla tutti i collegamenti.':'Ruota i pezzi per collegare il circuito.');
    status.classList.toggle('error',error);status.classList.toggle('success',done);
    check.disabled=done;reset.disabled=done||masks.every((m,i)=>m===puzzle.initial[i]);
  }
  check.addEventListener('click',()=>{
    if(done)return;moves++;
    if(isSolved(puzzle,masks)){done=true;render();ctx.complete({moves,errors});}
    else{errors++;ctx.feedback?.('wrong');render('Manca almeno un collegamento. Continua a ruotare i pezzi.',true);}
  },options);
  reset.addEventListener('click',()=>{if(done)return;const changed=masks.filter((m,i)=>m!==puzzle.initial[i]).length;if(!changed)return;moves+=changed;masks.splice(0,masks.length,...puzzle.initial);render('Circuito ripristinato.');},options);
  render();return ()=>{abort.abort();root.remove();};
}
export const game={id:'circuito',title:'Circuito',subtitle:'Collega la corrente',description:'Ruota i pezzi e completa una catena di collegamenti.',icon:'ϟ',accent:'#36897c',category:'logica',create};
