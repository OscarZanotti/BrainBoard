import { paper, gridBoard, pointerCells, boxButton, later, wordButton, css, h, ink, raw, canDraw } from '../ui/kit.js';

const N=4;
const DIGITS=[1,2,3,4];

function rng(seed) {
  let state=(Number.isFinite(Number(seed))?Math.trunc(Number(seed)):0)>>>0;
  return function random() {
    state=(state+0x6d2b79f5)>>>0;
    let t=state;
    t=Math.imul(t^(t>>>15),t|1);
    t^=t+Math.imul(t^(t>>>7),t|61);
    return ((t^(t>>>14))>>>0)/4294967296;
  };
}

function shuffled(items, random) {
  const result=[...items];
  for(let i=result.length-1;i>0;i--) {
    const j=Math.floor(random()*(i+1));
    [result[i],result[j]]=[result[j],result[i]];
  }
  return result;
}
function groupOrder(random,N=4,step=2) {
  return shuffled(Array.from({length:N/step},(_,i)=>i),random).flatMap(group => shuffled(Array.from({length:step},(_,i)=>i),random).map(i=>group*step+i));
}
function allowed(board,r,c,value) {
  const N=board.length, bh=N===9?3:2,bw=N/bh;
  for(let i=0;i<N;i++) {
    if(i!==c && board[r][i]===value) return false;
    if(i!==r && board[i][c]===value) return false;
  }
  const br=Math.floor(r/bh)*bh,bc=Math.floor(c/bw)*bw;
  for(let i=br;i<br+bh;i++) for(let j=bc;j<bc+bw;j++) {
    if((i!==r || j!==c) && board[i][j]===value) return false;
  }
  return true;
}

export function countSolutions(givens,limit=2) {
  const board=givens.map(row=>[...row]);
  const N=board.length,DIGITS=Array.from({length:N},(_,i)=>i+1);
  let count=0;
  for(let r=0;r<N;r++) for(let c=0;c<N;c++) {
    if(board[r][c]!==0 && (!DIGITS.includes(board[r][c]) || !allowed(board,r,c,board[r][c]))) return 0;
  }
  function search() {
    if(count>=limit) return;
    let choice=null;
    for(let r=0;r<N;r++) for(let c=0;c<N;c++) if(!board[r][c]) {
      const candidates=DIGITS.filter(n=>allowed(board,r,c,n));
      if(!candidates.length) return;
      if(!choice || candidates.length<choice.candidates.length) choice={r,c,candidates};
    }
    if(!choice) {count++;return;}
    const {r,c,candidates}=choice;
    for(const n of candidates) {
      board[r][c]=n;
      search();
      if(count>=limit) break;
    }
    board[r][c]=0;
  }
  search();
  return count;
}

export function generatePuzzle(seed=0,difficulty="normal") {
  const N=difficulty==="expert"?9:difficulty==="hard"?6:4, DIGITS=Array.from({length:N},(_,i)=>i+1), bh=N===9?3:2,bw=N/bh;
  const random=rng(seed);
  const numberOrder=shuffled(DIGITS,random);
  const rows=groupOrder(random,N,bh),cols=groupOrder(random,N,bw);
  const solution=rows.map(r=>cols.map(c=>numberOrder[((r*bw+Math.floor(r/bh)+c)%N)]));
  const givens=solution.map(row=>[...row]);
  const order=shuffled(Array.from({length:N*N},(_,i)=>i),random);
  let count=N*N;
  const target=difficulty==="beginner"?13:difficulty==="easy"?11:difficulty==="hard"?16:difficulty==="expert"?34:8;
  for(const index of order) {
    if(count<=target) break;
    const r=Math.floor(index/N),c=index%N;
    const n=givens[r][c];
    givens[r][c]=0;
    if(countSolutions(givens)===1) count--;
    else givens[r][c]=n;
  }
  return {givens,solution};
}


// Interfaccia a matita del quaderno. La logica sopra (generatore, contatore, regola) è invariata.
const STYLE = `
.sdp .sd-cell.sel{z-index:1}
.sdp .keys{--k:var(--sdk)}
.sdp .sd-pencil-notes{display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr);position:absolute;inset:8%;font:13px/1 var(--f-note);color:var(--ink-soft);align-items:center;text-align:center}
.sdp .sd-pencil-notes small{font-size:clamp(10px,2.4vmin,16px)}
.sdp .sd-notes[aria-pressed=true]{color:var(--ai);background:#ffffff12}
.sdp .sd-erase{font:calc(15px*var(--note-k))/1 var(--f-note);color:var(--ink-soft);padding:0 2px}
`;

export const game={
  id:"sudoku",
  title:"Sudoku",
  subtitle:"Numeri e deduzione",
  description:"Completa la griglia con tutti i numeri.",
  icon:"▥",
  accent:"#118477",
  create(container,ctx) {
    css('sudoku', STYLE);
    const {givens,solution}=generatePuzzle(ctx.seed,ctx.difficulty);
    const N=solution.length, bh=N===9?3:2,bw=N/bh;
    const board=givens.map(row=>[...row]);
    let moves=0,errors=0,solved=false,noteMode=false;const notes=Array.from({length:N*N},()=>new Set());
    let sel=givens.flat().indexOf(0);
    const p=paper(container,{cls:'sdp',category:'numeri',note:`Ogni riga, colonna e riquadro ${bh} × ${bw} contiene i numeri da 1 a ${N}, una volta sola.`});
    const sq=h('div','sd-board');p.board.append(sq);
    const g=gridBoard(sq,N,'sudoku'+N,{cellClass:'sd-cell',label:`Griglia Sudoku ${N} per ${N}`,heavy:(i,d)=>d==='v'?i%bw===0:i%bh===0});
    g.cells.forEach((b,i)=>{if(givens[Math.floor(i/N)][i%N])b.classList.add('given');});
    const off=pointerCells(sq,g,{down:i=>{if(!solved){sel=i;render();}}});
    const keys=h('div','keys');keys.style.setProperty('--sdk',N+1);
    const keyBtns=[];
    for(let v=1;v<=N;v++){
      const k=h('button','key sd-key',String(v),{type:'button','aria-label':`Inserisci ${v}`});
      k.addEventListener('click',()=>enter(v));keys.append(k);keyBtns.push(k);
    }
    const er=h('button','key sd-key sd-erase','gomma',{type:'button','aria-label':'Cancella numero'});
    er.addEventListener('click',()=>enter(0));keys.append(er);keyBtns.push(er);
    const noteBtn=wordButton('Note','sd-notes',{cls:'sd-notes',ring:false});
    noteBtn.setAttribute('aria-pressed','false');
    function toggleNotes(){if(solved)return;noteMode=!noteMode;noteBtn.setAttribute('aria-pressed',String(noteMode));noteBtn.ring(noteMode);}
    noteBtn.addEventListener('click',toggleNotes);
    p.tools.append(keys,noteBtn);
    const unLater=later(()=>keyBtns.forEach((k,i)=>boxButton(k,'sdkey'+i)));

    function render(){
      const sr=Math.floor(sel/N),sc=sel%N;
      g.cells.forEach((b,i)=>{
        const r=Math.floor(i/N),c=i%N,v=board[r][c];
        b.textContent=v||'';
        if(!v&&notes[i].size){const marks=h('span','sd-pencil-notes');for(let n=1;n<=N;n++)marks.append(h('small','',notes[i].has(n)?String(n):''));b.append(marks);}
        const bad=!!v&&!givens[r][c]&&!allowed(board,r,c,v);
        b.classList.toggle('bad',bad);b.classList.toggle('sel',i===sel);
        b.setAttribute('aria-pressed',String(i===sel));
        b.setAttribute('aria-label',`Riga ${r+1}, colonna ${c+1}: ${v||'vuota'}${!v&&notes[i].size?', note '+[...notes[i]].join(', '):''}${givens[r][c]?', indizio fisso':''}`);
        g.mark(i,(mg,pen)=>{
          const R=g.rect(i);
          if(i===sel&&!solved) ink(mg,pen.circle(R.x+R.s/2,R.y+R.s/2,R.s*.4,R.s*.38,{passes:1}),{color:'var(--ai)',scale:1.4});
          else if(!solved&&(r===sr||c===sc)) raw(mg,pen.hatch([[R.x,R.y],[R.x+R.s,R.y],[R.x+R.s,R.y+R.s],[R.x,R.y+R.s]],{gap:7,angle:50,inset:3}),{color:'var(--a)',w:1,opacity:.28});
          if(bad) ink(mg,pen.curve([[R.x+R.s*.3,R.y+R.s*.82],[R.x+R.s*.45,R.y+R.s*.77],[R.x+R.s*.6,R.y+R.s*.84],[R.x+R.s*.72,R.y+R.s*.78]],{passes:1}),{color:'var(--red)'});
        });
      });
      if(!solved) p.say(`${board.flat().filter(v=>!v).length} caselle da completare`);
    }
    function enter(v){
      if(solved) return;
      const r=Math.floor(sel/N),c=sel%N;
      if(givens[r][c]){p.say('Questa casella è un indizio fisso.',true);ctx.notify?.('Questa casella è un indizio fisso.');return;}
      if(noteMode&&v){if(board[r][c])return;const ns=notes[sel];if(ns.has(v))ns.delete(v);else ns.add(v);render();return;}
      if(!v&&!board[r][c]&&notes[sel].size){notes[sel].clear();render();return;}
      if(board[r][c]===v) return;
      notes[sel].clear();
      board[r][c]=v;moves++;
      if(v&&v!==solution[r][c]) errors++;
      render();
      if(board.every((row,r)=>row.every((x,c)=>x===solution[r][c]))){
        solved=true;keyBtns.forEach(k=>k.disabled=true);g.cells.forEach(b=>b.disabled=true);render();
        p.say('Sudoku completato!');ctx.complete({moves,errors});
      }else if(v){
        if(!allowed(board,r,c,v)){ctx.feedback?.('wrong');p.say(`Il ${v} si ripete: controlla riga, colonna e riquadro.`,true);}
        else{
          const lines=[board[r],board.map(row=>row[c])];
          if(lines.some(line=>line.every(Boolean)&&new Set(line).size===N)) ctx.feedback?.('correct');
        }
      }
    }
    function onKey(e){
      if(solved||e.altKey||e.metaKey||e.ctrlKey) return;
      if(e.key.toLowerCase()==='n'){e.preventDefault();toggleNotes();return;}
      if(/^[1-9]$/.test(e.key)&&+e.key<=N){e.preventDefault();enter(+e.key);}
      if(e.key==='Backspace'||e.key==='Delete'){e.preventDefault();enter(0);}
      const d={ArrowUp:-N,ArrowDown:N,ArrowLeft:-1,ArrowRight:1}[e.key];
      if(d){e.preventDefault();sel=(sel+d+N*N)%(N*N);render();g.cells[sel].focus?.();}
    }
    p.root.addEventListener('keydown',onKey);
    ctx.setHint?.(()=>{let i=sel;if(givens[Math.floor(i/N)][i%N]||board[Math.floor(i/N)][i%N]===solution[Math.floor(i/N)][i%N])i=board.flat().findIndex((v,i)=>v!==solution.flat()[i]);if(i<0)return false;const r=Math.floor(i/N),c=i%N;sel=i;render();p.say(`Riga ${r+1}, colonna ${c+1}: prova il ${solution[r][c]}.`);return true;});
    render();
    return ()=>{unLater();off();p.root.removeEventListener?.('keydown',onKey);p.destroy();};
  },
};
