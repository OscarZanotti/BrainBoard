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
function groupOrder(random) {
  return shuffled([0,1],random).flatMap(group => shuffled([0,1],random).map(i=>group*2+i));
}
function allowed(board,r,c,value) {
  for(let i=0;i<N;i++) {
    if(i!==c && board[r][i]===value) return false;
    if(i!==r && board[i][c]===value) return false;
  }
  const br=(r>>1)*2,bc=(c>>1)*2;
  for(let i=br;i<br+2;i++) for(let j=bc;j<bc+2;j++) {
    if((i!==r || j!==c) && board[i][j]===value) return false;
  }
  return true;
}

export function countSolutions(givens,limit=2) {
  const board=givens.map(row=>[...row]);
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

export function generatePuzzle(seed=0) {
  const random=rng(seed);
  const numberOrder=shuffled(DIGITS,random);
  const rows=groupOrder(random),cols=groupOrder(random);
  const solution=rows.map(r=>cols.map(c=>numberOrder[((r*2+Math.floor(r/2)+c)%N)]));
  const givens=solution.map(row=>[...row]);
  const order=shuffled(Array.from({length:16},(_,i)=>i),random);
  let count=16;
  for(const index of order) {
    if(count<=8) break;
    const r=index>>2,c=index%4;
    const n=givens[r][c];
    givens[r][c]=0;
    if(countSolutions(givens)===1) count--;
    else givens[r][c]=n;
  }
  return {givens,solution};
}

const STYLES=`
.sdp{width:100%;display:flex;flex-direction:column;align-items:center;gap:15px;min-width:0}
.sdp .sd-instruction{text-align:center;margin:0;line-height:1.4;max-width:340px;font-size:.85rem;opacity:.76}
.sdp .sd-grid.game-grid{display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr));grid-template-rows:repeat(4,minmax(0,1fr));gap:3px;width:min(100%,320px);aspect-ratio:1/1;border:2px solid #91b6b0;background:#91b6b0;border-radius:12px;padding:3px;box-sizing:border-box;margin:0;max-width:320px}
.sdp button.sd-cell.game-cell{width:100%;height:100%;min-width:0;min-height:0;aspect-ratio:1/1;display:grid;place-items:center;border:0;border-radius:4px;padding:0;margin:0;background:#f9fbfa;color:#118477;font:700 clamp(1.3rem,7vw,2rem)/1 system-ui,sans-serif;cursor:pointer;touch-action:manipulation;user-select:none;transition:background .12s}
.sdp button.sd-cell:nth-child(4n+2){border-right:4px solid #91b6b0}
.sdp button.sd-cell:nth-child(n+5):nth-child(-n+8){border-bottom:4px solid #91b6b0}
.sdp button.sd-cell.sd-given{background:#e2eeeb;color:#254d47;font-weight:800}
.sdp button.sd-cell.sd-related:not(.sd-selected){background:#eaf5f2}
.sdp button.sd-cell.sd-selected{outline:3px solid #118477;outline-offset:-3px;background:#d1ede6;position:relative;z-index:1}
.sdp button.sd-cell.sd-conflict{color:#b43b56;background:#f9e3e3}
.sdp button.sd-cell:focus-visible,.sdp button.sd-key:focus-visible{outline:2px solid #118477;outline-offset:-2px}
.sdp .sd-tools.game-tools{width:min(100%,320px);display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px}
.sdp button.sd-key.game-action{display:flex;align-items:center;justify-content:center;min-height:48px;min-width:0;border:1px solid #b5d7cf;border-radius:10px;background:#e4f3ef;color:#116c64;font:800 1.3rem/1 system-ui,sans-serif;padding:6px;cursor:pointer;touch-action:manipulation}
.sdp button.sd-key.sd-erase{grid-column:1/-1;background:transparent;color:inherit;font:700 .88rem/1 system-ui,sans-serif;min-height:40px}
.sdp button.sd-key:active{transform:scale(.96)}
.sdp .sd-status{text-align:center;font-size:.85rem;font-weight:700;font-variant-numeric:tabular-nums;margin:0}
`;
function el(tag,className,text) {
  const item=document.createElement(tag);
  if(className) item.className=className;
  if(text!==undefined) item.textContent=text;
  return item;
}

export const game={
  id:"sudoku",
  title:"Sudoku",
  subtitle:"Numeri e deduzione",
  description:"Completa il mini Sudoku usando i numeri da 1 a 4.",
  icon:"▥",
  accent:"#118477",
  create(container,ctx) {
    const {givens,solution}=generatePuzzle(ctx.seed);
    const board=givens.map(row=>[...row]);
    let moves=0,errors=0,solved=false;
    const firstEmpty=givens.flat().indexOf(0);
    let selected=[firstEmpty>>2,firstEmpty%4];
    const root=el("div","sdp");
    const css=el("style");css.textContent=STYLES;root.append(css);
    root.append(el("p","sd-instruction game-note","Inserisci i numeri da 1 a 4: ogni riga, colonna e riquadro 2 × 2 deve contenerli tutti una sola volta."));
    const grid=el("div","game-grid sd-grid");
    grid.setAttribute("role","group");grid.setAttribute("aria-label","Griglia Sudoku 4 per 4");
    const nodes=Array.from({length:N},()=>[]);
    for(let r=0;r<N;r++) for(let c=0;c<N;c++) {
      const cell=el("button","game-cell sd-cell");
      cell.type="button";
      if(givens[r][c]) cell.classList.add("sd-given");
      cell.addEventListener("click",()=>select(r,c));
      nodes[r][c]=cell;
      grid.append(cell);
    }
    root.append(grid);
    const tools=el("div","game-tools sd-tools");
    const keys=[];
    for(const number of DIGITS) {
      const key=el("button","game-action sd-key",String(number));
      key.type="button";
      key.setAttribute("aria-label",`Inserisci ${number}`);
      key.addEventListener("click",()=>enter(number));
      keys.push(key);tools.append(key);
    }
    const erase=el("button","game-action sd-key sd-erase","Cancella numero");erase.type="button";
    erase.addEventListener("click",()=>enter(0));
    keys.push(erase);tools.append(erase);
    root.append(tools);
    const status=el("p","sd-status");status.setAttribute("aria-live","polite");root.append(status);

    function render() {
      const [sr,sc]=selected;
      for(let r=0;r<N;r++)for(let c=0;c<N;c++) {
        const node=nodes[r][c], value=board[r][c];
        const focused=r===sr&&c===sc;
        node.textContent=value||"";
        node.classList.toggle("sd-selected",focused);
        node.classList.toggle("sd-related",r===sr||c===sc||((r>>1)===(sr>>1)&&(c>>1)===(sc>>1)));
        node.classList.toggle("sd-conflict",!!value&&!givens[r][c]&&!allowed(board,r,c,value));
        node.setAttribute("aria-pressed",String(focused));
        node.setAttribute("aria-label",`Riga ${r+1}, colonna ${c+1}: ${value||"vuota"}${givens[r][c]?", indizio fisso":""}`);
      }
      status.textContent=`${board.flat().filter(n=>n===0).length} caselle da completare`;
    }
    function select(r,c) {
      if(solved) return;
      selected=[r,c];render();
    }
    function enter(value) {
      if(solved) return;
      const [r,c]=selected;
      if(givens[r][c]) {ctx.notify?.("Questa casella è un indizio fisso.");return;}
      if(board[r][c]===value)return;
      board[r][c]=value;moves++;
      if(value&&value!==solution[r][c])errors++;
      render();
      if (board.every((row,r)=>row.every((value,c)=>value===solution[r][c]))) {
        solved=true;
        for(const node of [...nodes.flat(),...keys])node.disabled=true;
        status.textContent="Sudoku completato!";
        ctx.complete({moves,errors});
      }
    }
    function onKey(event) {
      if(event.altKey||event.metaKey||event.ctrlKey||solved) return;
      if(["1","2","3","4"].includes(event.key)) {event.preventDefault();enter(Number(event.key));}
      if(event.key==="Backspace"||event.key==="Delete") {event.preventDefault();enter(0);}
      const delta={ArrowUp:[-1,0],ArrowDown:[1,0],ArrowLeft:[0,-1],ArrowRight:[0,1]}[event.key];
      if(delta) {
        event.preventDefault();
        const r=(selected[0]+delta[0]+N)%N,c=(selected[1]+delta[1]+N)%N;
        select(r,c);nodes[r][c].focus();
      }
    }
    root.addEventListener("keydown",onKey);
    render();
    container.replaceChildren(root);
    return ()=>{root.removeEventListener("keydown",onKey);root.remove();};
  },
};
