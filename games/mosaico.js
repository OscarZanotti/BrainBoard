/* Mosaico — reconstruct a nine-tile abstract print through short, satisfying swaps. */
const SIZE=3,TOTAL=9;
const PALETTE=[
 {name:'Corallo',letter:'C',bg:'#f6ddcd',ink:'#b5573c'},
 {name:'Salvia',letter:'S',bg:'#e0edd9',ink:'#47794a'},
 {name:'Indaco',letter:'I',bg:'#e6e5f9',ink:'#6559a2'},
 {name:'Sole',letter:'O',bg:'#f7edcc',ink:'#876317'},
];
const SHAPES=[{name:'cerchio',css:'circle'},{name:'rombo',css:'diamond'},{name:'triangolo',css:'triangle'},{name:'quadrato',css:'square'}];
const COMPOSITIONS=[
 [0,4,8,7,2,3,5,6,1],
 [2,3,7,6,1,5,4,8,0],
 [0,5,7,4,6,2,8,1,3],
 [3,0,6,7,4,1,2,8,5],
 [6,4,2,0,8,3,5,1,7],
];
function rng(seed){let s=(Number(seed)>>>0)||0xd701b012;return()=>{s=(s+0x6d2b79f5)>>>0;let x=Math.imul(s^(s>>>15),1|s);x^=x+Math.imul(x^(x>>>7),61|x);return ((x^(x>>>14))>>>0)/4294967296;};}
function shuffled(values,random){const a=values.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
export function swapTiles(values,a,b){const next=values.slice();[next[a],next[b]]=[next[b],next[a]];return next;}
export function countMatches(puzzle,tiles){return tiles.filter((id,i)=>id===puzzle.target[i]).length;}
export function isSolved(puzzle,tiles){return Array.isArray(tiles)&&tiles.length===puzzle.target.length&&countMatches(puzzle,tiles)===puzzle.target.length;}
export function createPuzzle(seed,difficulty="normal"){
 if(difficulty==="hard"){
   const random=rng(seed),size=4,total=16;
   const target=shuffled(Array.from({length:total},(_,i)=>i),random);
   const order=shuffled(Array.from({length:total},(_,i)=>i),random);
   const initial=target.slice();
   // One 16-cycle: all pieces dislocated and at least 15 swaps necessary.
   order.forEach((i,j)=>initial[i]=target[order[(j+1)%total]]);
   return {target,initial,size};
 }
 const random=rng(seed),composition=COMPOSITIONS[Math.floor(random()*COMPOSITIONS.length)], paletteMap=shuffled([0,1,2],random), shapeMap=shuffled([0,1,2],random);
 const rotation=Math.floor(random()*4), flip=random()<.5;
 const target=Array(TOTAL);
 composition.forEach((v,i)=>{let r=Math.floor(i/SIZE),c=i%SIZE;if(flip)c=SIZE-1-c;for(let t=0;t<rotation;t++)[r,c]=[c,SIZE-1-r];target[r*SIZE+c]=paletteMap[Math.floor(v/3)]*3+shapeMap[v%3];});
 const shuffledIndices=shuffled(Array.from({length:TOTAL},(_,i)=>i),random);
 // Four disjoint swaps alter eight tiles, solvable in exactly four optimal moves.
 let initial=target.slice();
 for(let k=0;k<(difficulty==="easy"?4:8);k+=2)initial=swapTiles(initial,shuffledIndices[k],shuffledIndices[k+1]);
 return {target,initial,size:SIZE};
}
const css=`
.mos-root{width:100%;max-width:430px;display:grid;gap:14px;justify-items:center;margin:auto}
.mos-root p{margin:0}.mos-root .mos-note{text-align:center;line-height:1.55}
.mos-root .mos-ref-card{display:flex;align-items:center;gap:14px;justify-content:center;width:100%;border:1px solid #e6ddd1;background:#fff9ef;padding:11px 12px;border-radius:17px;box-sizing:border-box}
.mos-root .mos-ref-meta{display:grid;gap:4px;min-width:80px;text-align:left;font-size:.81rem;line-height:1.35;color:#71695e}
.mos-root .mos-ref-meta strong{font-size:.92rem;color:#48423b}
.mos-root .mos-reference{flex:0 0 110px;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:3px;padding:4px;background:#d7cdbf;border-radius:10px}
.mos-root .mos-tile{background:var(--tile-bg)!important;color:var(--tile-ink)!important;position:relative;display:grid;place-items:center;aspect-ratio:1;min-width:0;width:100%;min-height:0;padding:0;box-sizing:border-box;overflow:hidden}
.mos-root .mos-reference .mos-tile{border-radius:4px;border:0}
.mos-root .mos-shape{width:46%;height:46%;display:block;background:currentColor;box-shadow:0 0 0 1px #0000000c}
.mos-root .mos-shape.square{border-radius:8%}.mos-root .mos-shape.circle{border-radius:50%}.mos-root .mos-shape.diamond{transform:rotate(45deg) scale(.8);border-radius:8%}.mos-root .mos-shape.triangle{clip-path:polygon(50% 0,100% 100%,0 100%);height:44%;box-shadow:none}
.mos-root .mos-letter{position:absolute;top:7%;left:8%;color:currentColor;font-size:.66rem;font-weight:800;line-height:1}
.mos-root .mos-reference .mos-letter{font-size:.46rem;left:6%;top:5%}
.mos-root .mos-board{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;width:100%;max-width:310px;margin:0;padding:8px;background:#d5cbbd;border-radius:19px;box-sizing:border-box}
.mos-root .mos-button{border:3px solid transparent;border-radius:12px;cursor:pointer;touch-action:manipulation;transition:opacity .15s,transform .12s,border .15s}
.mos-root .mos-button:not(:disabled):active{transform:scale(.94)}.mos-root .mos-button:focus-visible{outline:3px solid #425f52;outline-offset:2px}
.mos-root .mos-button.mos-matched{border-color:#6aac81}.mos-root .mos-button.mos-selected{border-color:#2d5a48;box-shadow:inset 0 0 0 2px #ffffffd0;transform:scale(.96)}
.mos-root .mos-tick{position:absolute;right:5%;top:5%;font-size:.62rem;color:#2c8651;font-weight:800;background:#fff;border-radius:50%;width:17px;height:17px;display:grid;place-items:center;line-height:1}
.mos-root .mos-status{text-align:center;line-height:1.4;font-size:.84rem;min-height:1.4em}
.mos-root .mos-status.success{font-weight:750;color:#28764a}.mos-root .mos-status.error{color:#aa4936}
.mos-root .mos-counter{font-size:.84rem;line-height:1.4;text-align:center}
.mos-root .mos-tools{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}
@media (max-width:340px){.mos-root .mos-board{gap:4px;padding:6px}.mos-root .mos-button{border-radius:8px}.mos-root .mos-ref-card{gap:8px}.mos-root .mos-reference{flex-basis:94px}}
@media (prefers-reduced-motion:reduce){.mos-root .mos-button{transition:none}}
`;
function tileHTML(id,matched=false,size=3){const palette=PALETTE[Math.floor(id/size)],shape=SHAPES[id%size];return `<span class="mos-shape ${shape.css}" aria-hidden="true"></span><span class="mos-letter" aria-hidden="true">${palette.letter}</span>${matched?'<span class="mos-tick" aria-hidden="true">✓</span>':''}`;}
function setTile(el,id,matched=false,size=3){const palette=PALETTE[Math.floor(id/size)];el.style.setProperty('--tile-bg',palette.bg);el.style.setProperty('--tile-ink',palette.ink);el.innerHTML=tileHTML(id,matched,size);}
function tileName(id,size=3){return `${PALETTE[Math.floor(id/size)].name}, ${SHAPES[id%size].name}`;}
function create(container,ctx){
 const puzzle=createPuzzle(ctx.seed,ctx.difficulty), SIZE=puzzle.size,TOTAL=SIZE*SIZE;let tiles=puzzle.initial.slice(),selected=-1,done=false,moves=0,errors=0;
 const root=document.createElement('section');root.className='mos-root';root.innerHTML=`<style>${css}</style><p class="game-note mos-note">Ricostruisci il mosaico come nel modello. Tocca due tessere per scambiarle: le tessere al posto giusto hanno un bordo verde e una spunta.</p><div class="mos-ref-card"><div class="mos-reference" role="group" aria-label="Mosaico da riprodurre"></div><div class="mos-ref-meta"><strong>Modello</strong><span>Riproduci ogni colore e ogni forma al suo posto.</span></div></div><div class="game-grid mos-board" role="group" aria-label="Mosaico da ricomporre"></div><span class="mos-counter" aria-live="polite"></span><p class="mos-status" role="status" aria-live="polite"></p><div class="game-tools mos-tools"><button type="button" class="game-action mos-reset">↶ Ripristina mosaico</button></div>`;
 container.appendChild(root);
 const ref=root.querySelector('.mos-reference'),grid=root.querySelector('.mos-board'),counter=root.querySelector('.mos-counter'),status=root.querySelector('.mos-status'),reset=root.querySelector('.mos-reset');
 const abort=new AbortController(),opts={signal:abort.signal};
 ref.style.gridTemplateColumns=grid.style.gridTemplateColumns=`repeat(${SIZE},minmax(0,1fr))`;
 puzzle.target.forEach((id,i)=>{const tile=document.createElement('span');tile.className='mos-tile';tile.setAttribute('role','img');tile.setAttribute('aria-label',`Riga ${Math.floor(i/SIZE)+1}, colonna ${i%SIZE+1}: ${tileName(id,SIZE)}`);setTile(tile,id,false,SIZE);ref.appendChild(tile);});
 const buttons=tiles.map((_,i)=>{const b=document.createElement('button');b.type='button';b.dataset.index=i;b.addEventListener('click',()=>select(i),opts);grid.appendChild(b);return b;});
 function render(message='',error=false){
  buttons.forEach((b,i)=>{
   const matched=tiles[i]===puzzle.target[i];b.className=`game-cell mos-tile mos-button${matched?' mos-matched':''}${selected===i?' mos-selected':''}`;b.disabled=done;setTile(b,tiles[i],matched,SIZE);
   b.setAttribute('aria-label',`Riga ${Math.floor(i/SIZE)+1}, colonna ${i%SIZE+1}: ${tileName(tiles[i],SIZE)}${matched?', corretta':''}`);b.setAttribute('aria-pressed',String(selected===i));
  });
  counter.textContent=`${countMatches(puzzle,tiles)}/${TOTAL} tessere al loro posto · ${moves} mosse`;
  status.textContent=message||(done?'Mosaico ricostruito!':selected>=0?'Scegli una seconda tessera per scambiarle.':'Tocca una tessera per iniziare.');
  status.classList.toggle('error',error);status.classList.toggle('success',done);reset.disabled=done||isSolved({target:puzzle.initial},tiles);
 }
 function select(i){
  if(done)return;
  if(selected===i){selected=-1;render('Selezione annullata.');return;}
  if(selected<0){selected=i;render();return;}
  const previous=countMatches(puzzle,tiles);tiles=swapTiles(tiles,selected,i);selected=-1;moves++;
  const now=countMatches(puzzle,tiles);const error=now<=previous;if(error)errors++;
  if(isSolved(puzzle,tiles)){done=true;render();ctx.complete({moves,errors});return;}
  ctx.feedback?.(error?"wrong":"correct");
  render(error?'Lo scambio non ha migliorato il mosaico.':'Ben fatto: hai avvicinato il mosaico al modello!',error);
 }
 reset.addEventListener('click',()=>{if(done)return;const changed=tiles.filter((t,i)=>t!==puzzle.initial[i]).length;if(!changed)return;tiles=puzzle.initial.slice();selected=-1;moves+=Math.ceil(changed/2);render('Mosaico ripristinato.');},opts);
 render();return ()=>{abort.abort();root.remove();};
}
export const game={id:'mosaico',title:'Mosaico',subtitle:'Ricostruisci la stampa',description:'Scambia le tessere per ricreare il modello di forme e colori.',icon:'◆',accent:'#8866a3',category:'visuale',create};
