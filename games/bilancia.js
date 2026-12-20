/* Bilancia — four unique weights, three facts, one answer. A compact deduction puzzle. */
const TOKENS=[
 {name:'Cerchio',symbol:'●',color:'#39798b',bg:'#e0f0f3'},
 {name:'Rombo',symbol:'◆',color:'#a35b36',bg:'#f6e5d7'},
 {name:'Stella',symbol:'★',color:'#a47b28',bg:'#fbefcc'},
 {name:'Quadrato',symbol:'■',color:'#705b9c',bg:'#eee8f9'},
 {name:'Luna',symbol:'☾',color:'#407d68',bg:'#def1e7'}
];
function rng(seed) {
 let s=(Number(seed)>>>0)||0xe67142;
 return ()=>{s=(s+0x6d2b79f5)>>>0; let x=Math.imul(s^(s>>>15),1|s);x^=x+Math.imul(x^(x>>>7),61|x);return ((x^(x>>>14))>>>0)/4294967296;};
}
function shuffled(values,random){const a=values.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
export function clueSatisfied(clue, values){
 const {type,a,b,c}=clue;
 if(!values[a]||!values[b]||(type==='sum'&&!values[c]))return false;
 if(type==='lt')return values[a]<values[b];
 if(type==='next')return values[a]+1===values[b];
 if(type==='double')return values[a]*2===values[b];
 if(type==='sum')return values[a]+values[b]===values[c];
 return false;
}
export function isSolved(puzzle,weights){
 const size=puzzle.solution.length;
 return Array.isArray(weights)&&weights.length===size&&weights.every(x=>Number.isInteger(x)&&x>=1&&x<=size)&&new Set(weights).size===size&&puzzle.clues.every(c=>clueSatisfied(c,weights));
}
export function countSolutions(puzzle){
 let count=0;
 const size=puzzle.solution.length;
 function enumerate(a){if(a.length===size){if(isSolved(puzzle,a))count++;return;}for(let n=1;n<=size;n++)if(!a.includes(n))enumerate([...a,n]);}
 enumerate([]);return count;
}
export function createPuzzle(seed,difficulty="normal"){
 if(difficulty==="easy"||difficulty==="hard"){
   const random=rng(seed),size=difficulty==="easy"?3:5;
   const order=shuffled(Array.from({length:size},(_,i)=>i),random);
   const solution=[];order.forEach((shape,i)=>solution[shape]=i+1);
   if(size===3)return {solution,clues:shuffled([{type:"lt",a:order[0],b:order[1]},{type:"lt",a:order[1],b:order[2]}],random)};
   // Construct a pool of true relations and remove redundant clues until irreducible.
   const pool=[];
   for(let a=0;a<size;a++)for(let b=0;b<size;b++)if(a!==b){
     for(const type of ["lt","next","double"])if(clueSatisfied({type,a,b},solution))pool.push({type,a,b});
   }
   // Add all unique true sums (commutative terms in canonical order).
   for(let a=0;a<size;a++)for(let b=a+1;b<size;b++)for(let c=0;c<size;c++)if(c!==a&&c!==b&&clueSatisfied({type:"sum",a,b,c},solution))pool.push({type:"sum",a,b,c});
   let clues=shuffled(pool,random);
   for(const clue of clues.slice()){
     const trial=clues.filter(c=>c!==clue);
     if(trial.length>=3&&countSolutions({solution,clues:trial})===1)clues=trial;
   }
   return {solution,clues};
 }
 const random=rng(seed), order=shuffled([0,1,2,3],random), [a,b,c,d]=order;
 const patterns=[
   [{type:'lt',a,b},{type:'next',a:b,b:c},{type:'lt',a:c,b:d}],
   [{type:'lt',a,b},{type:'sum',a,b,c},{type:'lt',a:c,b:d}],
   [{type:'double',a,b},{type:'lt',a:b,b:c},{type:'lt',a:c,b:d}],
   [{type:'lt',a,b},{type:'lt',a:b,b:c},{type:'sum',a,b:c,c:d}],
 ];
 const solution=[];order.forEach((shape,i)=>solution[shape]=i+1);
 let clues=shuffled(patterns[Math.floor(random()*patterns.length)],random);
 let puzzle={clues,solution};
 // Every puzzle is constructed to be unique; keep a structural assertion fallback.
 if(countSolutions(puzzle)!==1)puzzle={clues:shuffled([{type:'lt',a,b},{type:'lt',a:b,b:c},{type:'lt',a:c,b:d}],random),solution};
 return puzzle;
}
const css=`
.bil-root{width:100%;max-width:430px;display:grid;gap:14px;justify-items:center;margin:auto}
.bil-root p{margin:0}.bil-root .bil-note{text-align:center;line-height:1.55}
.bil-root .bil-clues{display:grid;gap:7px;width:100%;padding:0;margin:0;list-style:none}
.bil-root .bil-clue{border:1px solid #e6ddd1;background:#fff9ef;padding:8px 10px;border-radius:13px;font-size:.86rem;display:flex;align-items:center;gap:8px;color:#62584a;line-height:1.4;min-height:44px}
.bil-root .bil-clue-no{display:grid;place-items:center;flex:0 0 23px;height:23px;border-radius:50%;font-weight:750;color:#ae7c3e;background:#f3e7d2;font-size:.75rem}
.bil-root .bil-chip{font-weight:700;white-space:nowrap;color:var(--token-color)}
.bil-root .bil-table{width:100%;display:grid;gap:7px}
.bil-root .bil-row{display:flex;align-items:center;gap:9px;padding:7px;background:#fff;border:1px solid #dddeda;border-radius:13px}
.bil-root .bil-object{flex:0 0 auto;min-width:76px;display:flex;align-items:center;gap:7px;line-height:1.2;font-size:.73rem;font-weight:700;color:#3e4749}
.bil-root .bil-glyph{display:grid;place-items:center;flex:0 0 28px;height:28px;border-radius:9px;background:var(--token-bg);color:var(--token-color);font-size:1.13rem}
.bil-root .bil-choices{flex:1;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px}
.bil-root .bil-choice{border:1px solid #dfe0df;background:#fafbfa;color:#576162;border-radius:10px;font-size:1rem;font-weight:750;min-width:0;height:clamp(35px,10vw,44px);padding:0;cursor:pointer;touch-action:manipulation;transition:background .12s,transform .12s}
.bil-root .bil-choice:not(:disabled):active{transform:scale(.94)}.bil-root .bil-choice:focus-visible{outline:3px solid #805d26;outline-offset:2px}
.bil-root .bil-choice.bil-selected{border-color:var(--token-color);background:var(--token-bg);color:var(--token-color);box-shadow:inset 0 0 0 1px var(--token-color)}
.bil-root .bil-choice.bil-duplicate{box-shadow:inset 0 0 0 1px #be5b49;border-color:#be5b49}
.bil-root .bil-row.bil-complete{border-color:#8ec3a4;background:#f6fff8}
.bil-root .bil-counter,.bil-root .bil-status{font-size:.84rem;text-align:center;line-height:1.4;min-height:1.4em}
.bil-root .bil-status.error{color:#ae4936}.bil-root .bil-status.success{color:#28764a;font-weight:700}
.bil-root .bil-tools{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}
@media (max-width:340px){.bil-root .bil-row{gap:5px;padding:6px}.bil-root .bil-object{gap:4px;min-width:69px}.bil-root .bil-choices{gap:3px}.bil-root .bil-choice{border-radius:8px}}
@media (prefers-reduced-motion:reduce){.bil-root .bil-choice{transition:none}}
`;
function chip(i){const {name,symbol,color}=TOKENS[i];return `<span class="bil-chip" style="--token-color:${color}">${symbol} ${name}</span>`;}
function hint(clue){
 const {type,a,b,c}=clue;
 if(type==='lt')return `${chip(a)} pesa meno di ${chip(b)}.`;
 if(type==='next')return `${chip(b)} pesa 1 unità più di ${chip(a)}.`;
 if(type==='double')return `${chip(b)} pesa il doppio di ${chip(a)}.`;
 return `${chip(a)} e ${chip(b)} insieme pesano quanto ${chip(c)}.`;
}
function create(container,ctx){
 const puzzle=createPuzzle(ctx.seed,ctx.difficulty),size=puzzle.solution.length,weights=Array(size).fill(0);
 const root=document.createElement('section');root.className='bil-root';root.innerHTML=`<style>${css}</style><p class="game-note bil-note">Assegna un peso da <strong>1 a ${size}</strong> a ogni forma, senza ripetere alcun peso. Usa i ${puzzle.clues.length} indizi e verifica la tua risposta.</p><ol class="bil-clues" aria-label="Indizi della bilancia">${puzzle.clues.map((c,i)=>`<li class="bil-clue"><span class="bil-clue-no" aria-hidden="true">${i+1}</span><span>${hint(c)}</span></li>`).join('')}</ol><div class="bil-table" role="group" aria-label="Assegna i pesi"></div><p class="bil-counter" aria-live="polite"></p><div class="game-tools bil-tools"><button type="button" class="game-action bil-reset">Azzera</button><button type="button" class="game-action primary-button bil-check">Verifica i pesi</button></div><p class="bil-status" role="status" aria-live="polite"></p>`;
 container.appendChild(root);
 const table=root.querySelector('.bil-table'),counter=root.querySelector('.bil-counter'),status=root.querySelector('.bil-status'),check=root.querySelector('.bil-check'),reset=root.querySelector('.bil-reset');
 const abort=new AbortController(), opts={signal:abort.signal};let done=false,moves=0,errors=0;
 const rows=TOKENS.slice(0,size).map((token,i)=>{
  const row=document.createElement('div');row.className='bil-row';row.style.setProperty('--token-color',token.color);row.style.setProperty('--token-bg',token.bg);
  row.innerHTML=`<span class="bil-object"><span aria-hidden="true" class="bil-glyph">${token.symbol}</span>${token.name}</span><div class="bil-choices" role="group" aria-label="Peso ${token.name}"></div>`;
  const choices=row.querySelector('.bil-choices');
  choices.style.gridTemplateColumns=`repeat(${size},minmax(0,1fr))`;
  const buttons=Array.from({length:size},(_,i)=>i+1).map(n=>{
   const b=document.createElement('button');b.type='button';b.className='bil-choice';b.textContent=n;b.dataset.shape=i;b.dataset.weight=n;
   b.setAttribute('aria-label',`${token.name}, peso ${n}`);b.addEventListener('click',()=>{if(done)return;weights[i]=weights[i]===n?0:n;moves++;if(weights[i]&&weights.filter(w=>w===n).length>1)ctx.feedback?.("wrong");render();},opts);choices.appendChild(b);return b;
  });
  table.appendChild(row);return {row,buttons};
 });
 const duplicate=()=>weights.filter(Boolean).length!==new Set(weights.filter(Boolean)).size;
 function render(message='',error=false){
  const dup=duplicate(),filled=weights.filter(Boolean).length;
  rows.forEach(({row,buttons},i)=>{row.classList.toggle('bil-complete',done);buttons.forEach((b,j)=>{const selected=weights[i]===j+1;b.classList.toggle('bil-selected',selected);b.classList.toggle('bil-duplicate',selected&&weights.filter(w=>w===j+1).length>1);b.setAttribute('aria-pressed',String(selected));b.disabled=done;});});
  counter.textContent=`${filled}/${size} pesi assegnati · ${moves} mosse`;
  status.textContent=message||(done?'Bilancia in equilibrio!':dup?'Hai assegnato lo stesso peso a più forme.':filled===size?'Tutti i pesi assegnati. Verifica gli indizi.':'Scegli un peso per ogni forma.');
  status.classList.toggle('error',error||dup&&!done);status.classList.toggle('success',done);
  check.disabled=done||filled!==size;reset.disabled=done||filled===0;
 }
 check.addEventListener('click',()=>{
  if(done||weights.some(w=>!w))return;moves++;
  if(isSolved(puzzle,weights)){done=true;render();ctx.complete({moves,errors});}
  else{errors++;ctx.feedback?.("wrong");const valid=puzzle.clues.filter(c=>clueSatisfied(c,weights)).length;render(duplicate()?'Ogni peso va usato una sola volta.':`${valid}/${puzzle.clues.length} indizi rispettati. Rileggili e riprova.`,true);}
 },opts);
 reset.addEventListener('click',()=>{if(done)return;const filled=weights.filter(Boolean).length;if(!filled)return;moves+=filled;weights.fill(0);render('Pesi azzerati.');},opts);
 render();return ()=>{abort.abort();root.remove();};
}
export const game={id:'bilancia',title:'Bilancia',subtitle:'Deduzione in equilibrio',description:'Deduci il peso di ogni forma dagli indizi.',icon:'⚖',accent:'#aa773f',category:'logica',create};
