const N = 5;
const PATTERNS = [
  ["01110","11011","11111","01110","00100"],
  ["00100","01110","11111","00100","00100"],
  ["00100","01110","11111","10001","10001"],
  ["01110","10001","10001","10001","01110"],
  ["10001","01010","00100","01010","10001"],
  ["00100","01110","11111","01110","00100"],
  ["00100","00100","11111","10001","11111"],
  ["11111","00001","01111","01000","01111"],
  ["01110","11000","11100","11000","01110"],
  ["00100","01100","11111","01100","00100"],
  ["11111","10001","10101","10001","11111"],
  ["01110","11111","10101","11111","01110"],
  ["00100","10101","11111","01110","00100"],
  ["11000","11100","01110","00111","00011"],
  ["00100","01110","00100","11111","01010"],
  ["10000","11000","11100","11110","11111"],
  ["11111","10000","11110","00001","11111"],
  ["11011","11011","00100","11011","11011"],
];

export function clues(line) {
  const values = [];
  let run = 0;
  for (const cell of line) {
    if (cell) run++;
    else if (run) { values.push(run); run = 0; }
  }
  if (run) values.push(run);
  return values.length ? values : [0];
}

function allLines(size) {
  return Array.from({length: 2 ** size}, (_, mask) =>
    Array.from({length:size}, (_, i) => (mask >> i) & 1));
}
function clueKey(line) { return clues(line).join(","); }

// Exact bounded solver; uses row candidates and compatible column prefixes.
export function countSolutions(rows, cols, limit = 2) {
  const nr = rows.length, nc = cols.length;
  const rowCandidates = rows.map(clue => allLines(nc).filter(l => clueKey(l) === clue.join(",")));
  const columnCandidates = cols.map(clue => allLines(nr).filter(l => clueKey(l) === clue.join(",")));
  let count = 0;
  function search(rowIndex, columns) {
    if (count >= limit) return;
    if (rowIndex === nr) { count++; return; }
    for (const line of rowCandidates[rowIndex]) {
      const remaining = columns.map((candidates, column) =>
        candidates.filter(c => c[rowIndex] === line[column]));
      if (remaining.every(c => c.length)) search(rowIndex + 1, remaining);
      if (count >= limit) break;
    }
  }
  search(0, columnCandidates);
  return count;
}

function rotate(board) { const N=board.length; return board.map((_, r) => board.map((_, c) => board[N-1-c][r])); }
function clueData(solution) {
  return {
    rows: solution.map(clues),
    cols: solution[0].map((_, c) => clues(solution.map(row => row[c]))),
  };
}
const UNIQUE_PATTERNS = PATTERNS.map(pattern => pattern.map(row => [...row].map(Number))).filter(board => {
  const {rows, cols} = clueData(board);
  return countSolutions(rows, cols) === 1;
});

export function generatePuzzle(seed = 0, difficulty="normal") {
  const number = Number.isFinite(Number(seed)) ? Math.trunc(Number(seed)) >>> 0 : 0;
  // Mix the seed so successive challenges don't look like chronological rotations.
  let x = (number ^ 0x9e3779b9) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x21f0aaad) >>> 0;
  x = Math.imul(x ^ (x >>> 15), 0x735a2d97) >>> 0;
  x ^= x >>> 15;
  let solution;
  if(difficulty==="easy"||difficulty==="hard"){
    const N=difficulty==="easy"?4:7;
    let state=x>>>0;
    const random=()=>{state=(state+0x6d2b79f5)>>>0;let t=Math.imul(state^(state>>>15),1|state);t^=t+Math.imul(t^(t>>>7),61|t);return ((t^(t>>>14))>>>0)/4294967296;};
    // Generate a balanced solvable design, and bound the generation work.
    for(let i=0;i<60;i++){
      const candidate=Array.from({length:N},()=>Array.from({length:N},()=>random()<.58?1:0));
      const {rows,cols}=clueData(candidate);
      const filled=candidate.flat().filter(Boolean).length;
      if(filled>N*N*.35&&filled<N*N*.8&&countSolutions(rows,cols)===1){solution=candidate;break;}
    }
    if(!solution)solution=Array.from({length:N},(_,r)=>Array.from({length:N},(_,c)=>c<=r?1:0));
  } else solution = UNIQUE_PATTERNS[(x >>> 0) % UNIQUE_PATTERNS.length].map(row => [...row]);
  for (let n = 0; n < ((x >>> 12) & 3); n++) solution = rotate(solution);
  if ((x >>> 18) & 1) solution = solution.map(row => [...row].reverse());
  return {solution, ...clueData(solution)};
}

const STYLES = `
.ngp{width:100%;display:flex;flex-direction:column;align-items:center;gap:14px;min-width:0}
.ngp .ng-board{width:min(100%,360px);display:grid;grid-template-columns:minmax(43px,.82fr) minmax(0,5fr);grid-template-rows:minmax(46px,auto) auto;gap:5px;align-items:stretch}
.ngp .ng-corner{display:flex;align-items:center;justify-content:center;opacity:.5;font-size:.7rem;align-self:stretch}
.ngp .ng-cols{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;align-items:end}
.ngp .ng-col{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:1px;font-size:.81rem;font-weight:700;line-height:1.04rem;min-width:0}
.ngp .ng-rows{display:grid;grid-template-rows:repeat(5,minmax(0,1fr));gap:4px}
.ngp .ng-row{display:flex;gap:3px;align-items:center;justify-content:flex-end;font-size:.81rem;font-weight:700;line-height:1;padding-right:3px}
.ngp .ng-col.is-done,.ngp .ng-row.is-done{opacity:.42}
.ngp .ng-grid.game-grid{display:grid!important;grid-template-columns:repeat(5,minmax(0,1fr));grid-template-rows:repeat(5,minmax(0,1fr));gap:4px;width:100%;margin:0;padding:0;max-width:none;aspect-ratio:1/1}
.ngp button.ng-cell.game-cell{display:grid;place-items:center;aspect-ratio:1/1;min-width:0;width:100%;height:auto;border-radius:8px;border:1px solid rgba(123,128,157,.25);background:#f2f1f8;color:#565773;padding:0;margin:0;font:700 1.1rem/1 system-ui,sans-serif;cursor:pointer;touch-action:manipulation;user-select:none;transition:background .12s,transform .12s}
.ngp button.ng-cell:active{transform:scale(.92)}
.ngp button.ng-cell.is-filled{background:#7057cd;border-color:#7057cd;color:#fff}
.ngp button.ng-cell.is-empty{background:#e8e7f1;color:#77768c}
.ngp button.ng-cell:focus-visible,.ngp button.ng-mode:focus-visible{outline:2px solid #7057cd;outline-offset:2px}
.ngp .ng-tools.game-tools{width:min(100%,360px);display:grid;grid-template-columns:1fr 1fr;gap:8px}
.ngp button.ng-mode.game-action{display:flex;align-items:center;justify-content:center;gap:7px;min-height:44px;padding:8px 7px;border:1px solid rgba(123,128,157,.27);border-radius:11px;background:transparent;color:inherit;font:inherit;font-size:.87rem;font-weight:700;cursor:pointer;touch-action:manipulation}
.ngp button.ng-mode.is-active{background:#eee9ff;color:#5036ae;border-color:#7057cd}
.ngp .ng-swatch{display:inline-grid;place-items:center;width:16px;height:16px;font-weight:800;line-height:1;border-radius:4px}
.ngp .ng-swatch-fill{background:#7057cd}
.ngp .ng-counter,.ngp .ng-instruction{text-align:center;margin:0;line-height:1.4;font-size:.85rem}
.ngp .ng-counter{font-variant-numeric:tabular-nums;font-weight:700}
.ngp .ng-instruction{max-width:360px;opacity:.76}
`;

function el(tag, className, text) {
  const item = document.createElement(tag);
  if (className) item.className = className;
  if (text !== undefined) item.textContent = text;
  return item;
}

export const game = {
  id: "nonogram",
  title: "Nonogram",
  subtitle: "Logica visiva",
  description: "Colora le caselle seguendo gli indizi e scopri la figura nascosta.",
  icon: "▦",
  accent: "#7057cd",
  create(container, ctx) {
    const {solution, rows, cols} = generatePuzzle(ctx.seed,ctx.difficulty);
    const N=solution.length;
    const grid = Array.from({length:N}, () => Array(N).fill(0));
    // 0 = unknown, 1 = colored, 2 = explicitly empty.
    let mode = 1, moves = 0, errors = 0, solved = false;
    const root = el("div", "ngp");
    const style = el("style");
    style.textContent = STYLES;
    root.append(style);
    const instruction = el("p", "ng-instruction game-note",
      "I numeri indicano gruppi consecutivi di caselle colorate, separati da almeno una casella vuota.");
    root.append(instruction);
    const board = el("div", "ng-board");
    const corner = el("div", "ng-corner", `${N} × ${N}`);
    board.style.gridTemplateColumns=`minmax(${N>5?58:43}px,1fr) minmax(0,${N}fr)`;
    const colBox = el("div","ng-cols");
    colBox.style.gridTemplateColumns=`repeat(${N},minmax(0,1fr))`;
    const colElems = cols.map((clue, c) => {
      const node = el("div","ng-col");
      node.setAttribute("aria-label", `Indizi colonna ${c+1}: ${clue.join(", ")}`);
      clue.forEach(n => node.append(el("span","",String(n))));
      colBox.append(node);
      return node;
    });
    const rowBox = el("div","ng-rows");
    rowBox.style.gridTemplateRows=`repeat(${N},minmax(0,1fr))`;
    const rowElems = rows.map((clue, r) => {
      const node = el("div","ng-row");
      node.setAttribute("aria-label", `Indizi riga ${r+1}: ${clue.join(", ")}`);
      clue.forEach(n => node.append(el("span","",String(n))));
      rowBox.append(node);
      return node;
    });
    const cells = el("div","game-grid ng-grid");
    cells.style.gridTemplateColumns=cells.style.gridTemplateRows=`repeat(${N},minmax(0,1fr))`;
    cells.setAttribute("role","group");
    cells.setAttribute("aria-label","Griglia Nonogram");
    board.append(corner,colBox,rowBox,cells);
    root.append(board);

    const tools = el("div","game-tools ng-tools");
    const paint = el("button","game-action ng-mode");
    const empty = el("button","game-action ng-mode");
    paint.type = empty.type = "button";
    paint.append(el("span","ng-swatch ng-swatch-fill"),el("span","","Colora"));
    empty.append(el("span","ng-swatch","×"),el("span","","Segna vuoto"));
    tools.append(paint,empty);
    root.append(tools);
    const counter = el("div","ng-counter");
    counter.setAttribute("aria-live","polite");
    root.append(counter);
    const target = solution.flat().filter(Boolean).length;
    const rowCandidates=rows.map(clue=>allLines(N).filter(line=>clueKey(line)===clue.join(",")));
    const colCandidates=cols.map(clue=>allLines(N).filter(line=>clueKey(line)===clue.join(",")));
    const canFit=(line,candidates)=>candidates.some(candidate=>line.every((v,i)=>!v||(v===1)===Boolean(candidate[i])));
    const cellNodes = Array.from({length:N}, () => []);

    function updateMode(next) {
      mode = next;
      paint.classList.toggle("is-active",mode === 1);
      empty.classList.toggle("is-active",mode === 2);
      paint.setAttribute("aria-pressed",String(mode === 1));
      empty.setAttribute("aria-pressed",String(mode === 2));
    }
    function render() {
      let colored = 0;
      for(let r=0;r<N;r++) {
        for(let c=0;c<N;c++) {
          const value=grid[r][c], node = cellNodes[r][c];
          node.classList.toggle("is-filled",value===1);
          node.classList.toggle("is-empty",value===2);
          node.textContent=value===2?"×":"";
          node.setAttribute("aria-label",`Riga ${r+1}, colonna ${c+1}: ${["non assegnata","colorata","vuota"][value]}`);
          if (value===1) colored++;
        }
        rowElems[r].classList.toggle("is-done", clueKey(grid[r].map(x => x===1)) === rows[r].join(","));
      }
      for(let c=0;c<N;c++) {
        colElems[c].classList.toggle("is-done", clueKey(grid.map(row => row[c]===1)) === cols[c].join(","));
      }
      counter.textContent=`${colored} di ${target} caselle colorate`;
    }
    function play(r,c,action) {
      if(solved) return;
      grid[r][c] = grid[r][c]===action ? 0 : action;
      moves++;
      if ((grid[r][c]===1 && solution[r][c]===0) || (grid[r][c]===2 && solution[r][c]===1)) errors++;
      render();
      if(grid.every((row,r)=>row.every((v,c)=>(v===1)===Boolean(solution[r][c])))) {
        solved=true;
        paint.disabled=empty.disabled=true;
        for(const node of cellNodes.flat()) node.disabled=true;
        counter.textContent="Figura completata!";
        ctx.complete({moves,errors});
      } else if(grid[r][c]){
        const row=grid[r],col=grid.map(line=>line[c]);
        if(!canFit(row,rowCandidates[r])||!canFit(col,colCandidates[c]))ctx.feedback?.("wrong");
        else if(clueKey(row.map(v=>v===1))===rows[r].join(",")||clueKey(col.map(v=>v===1))===cols[c].join(","))ctx.feedback?.("correct");
      }
    }
    for(let r=0;r<N;r++) for(let c=0;c<N;c++) {
      const button=el("button","game-cell ng-cell");
      button.type="button";
      button.addEventListener("click",()=>play(r,c,mode));
      button.addEventListener("contextmenu",event=>{event.preventDefault();play(r,c,2);});
      cellNodes[r][c]=button;
      cells.append(button);
    }
    paint.addEventListener("click",()=>updateMode(1));
    empty.addEventListener("click",()=>updateMode(2));
    updateMode(1);
    render();
    container.replaceChildren(root);
    return () => { root.remove(); };
  },
};
