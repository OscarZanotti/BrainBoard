import { paper, wordButton, later, css, h, el, ink, raw, Pen, hashStr, material, canDraw } from '../ui/kit.js';
// Alfabeto — sort four/five familiar Italian words, with related initials for later rounds.
export const GROUPS=[
 ['Natura',['albero','bosco','collina','fiume','lago','montagna','prato','valle','neve','pioggia']],
 ['In casa',['armadio','letto','cucina','divano','finestra','tavolo','sedia','porta','cuscino','mensola']],
 ['In viaggio',['aereo','treno','barca','carrozza','valigia','mappa','strada','ponte','sentiero','traguardo']],
 ['Al mercato',['banana','mela','pera','carota','pomodoro','arancia','porro','limone','uva','fragola']],
 ['Artisti',['attore','ballerino','cantante','disegnatore','musicista','pittore','scultore','scrittore']],
 ['Cielo e mare',['onda','nuvola','stella','vento','mare','sole','luna','fulmine','sabbia','isola']],
 ['A scuola',['astuccio','matita','gomma','righello','zaino','lavagna','quaderno','libro','penna','gesso']],
 ['Animali',['zebra','cane','gatto','orso','leone','tigre','topo','rana','aquila','pesce']],
 ['In cucina',['mestolo','pentola','padella','forchetta','colino','cucchiaio','forno','tazza','piatto','frullatore']],
 ['Sport',['calcio','tennis','nuoto','ciclismo','basket','rugby','vela','scherma','pallavolo']],
 ['Parole con A',['acqua','ago','aquila','angolo','alba','amico','arpa','anello','altare','armadio']],
 ['Parole con B',['bacio','banco','barca','bastone','balena','bicchiere','biglia','biscotto','bosco','bottiglia']],
 ['Parole con C',['casa','cane','carota','cavallo','carta','culla','cielo','cesta','cesto','ciotola']],
 ['Parole con F',['fame','faro','fata','ferro','fetta','fico','filo','fiore','foglia','forno']],
 ['Parole con G',['gatto','gallo','gamba','garza','geco','gelo','gesso','giro','gomma','goccia']],
 ['Parole con L',['lago','lama','lana','latte','lente','letto','libro','lima','limone','luna']],
 ['Parole con M',['mago','mano','mappa','mare','mela','menta','miele','miglio','moneta','muro']],
 ['Parole con N',['naso','nastro','nave','nebbia','nido','neve','nome','noce','nodo','nuvola']],
 ['Parole con P',['pala','palla','pane','panda','pasta','pasto','patata','penna','pera','pesca']],
 ['Parole con R',['rana','ramo','rampa','raso','rete','riga','righello','riso','rosa','ruota']],
 ['Parole con S',['sacco','sasso','sale','salto','seme','serra','sedia','sole','suola','sugo']],
 ['Parole con T',['tacco','tazza','tenda','tetto','tela','terra','tigre','torre','torta','tubo']],
 ['Parole con V',['vaso','valle','vela','vento','verde','verso','vetro','viola','viso','volpe']]
];
const ADVANCED_GROUPS=[
 ['Parole con «cor»',['corallo','corazza','corda','cordone','coriandolo','cornice','corona','corrente','corteccia','cortile']],
 ['Parole con «pre»',['precedere','preciso','preda','preferito','prefisso','premessa','prendere','preparare','prestito','prezzo']],
 ['Parole con «sta»',['stabile','staccare','staffa','stagione','stalla','stampa','stanco','stanza','stato','stazione']],
 ['Parole con «con»',['conca','concerto','condotta','conferma','congedo','coniglio','connessione','conquista','consiglio','contorno']],
 ['Parole con «car»',['caramella','carbone','cardine','carezza','carico','carne','carota','carretto','carta','cartone']],
 ['Parole con «pro»',['prova','problema','procedura','prodotto','profilo','progetto','prolunga','promessa','pronome','proposta']],
 ['Parole con «tra»',['traccia','tradizione','traffico','traguardo','trama','tramonto','trancio','trappola','trattore','trave']]
];
function rng(seed){let s=Number(seed)>>>0;return ()=>{s=(s+0x6d2b79f5)>>>0;let x=s;x=Math.imul(x^(x>>>15),x|1);x^=x+Math.imul(x^(x>>>7),x|61);return ((x^(x>>>14))>>>0)/4294967296;};}
function shuffle(values,r){const a=[...values];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
export function sortWords(words){return [...words].sort((a,b)=>a.localeCompare(b,'it'));}
export function generatePuzzle(seed=0,difficulty='normal'){
 const r=rng(seed);
 const easy=['beginner','easy'].includes(difficulty),hard=['hard','expert'].includes(difficulty);
 const rounds=easy?shuffle(GROUPS.slice(0,10),r).slice(0,difficulty==='beginner'?1:2):hard?shuffle(ADVANCED_GROUPS,r).slice(0,difficulty==='expert'?5:4)
 :[shuffle(GROUPS.slice(0,10),r)[0],...shuffle(GROUPS.slice(10),r).slice(0,2)];
 return {rounds:rounds.map(([category,words],i)=>{
  let options=shuffle(words,r).slice(0,difficulty==='beginner'?2:easy?3:hard?6:i===0?4:5),answer=sortWords(options);
  if(options.every((w,i)=>w===answer[i]))[options[0],options[1]]=[options[1],options[0]];
  return {category,options,answer};
 })};
}
export function isSolved(round,words){return Array.isArray(words)&&words.length===round.answer.length&&words.every((w,i)=>w===round.answer[i]);}
// Interfaccia a matita del quaderno. La logica sopra (gruppi, generatore, ordinamento, validatore) è invariata.
// Le parole sono cartellini scritti a mano; quando la scelta è giusta la parola viene ricopiata
// a matita sulla riga numerata del quaderno e il cartellino viene barrato.
const STYLE = `
.alfp .pp-board{aspect-ratio:auto;container-type:inline-size;min-height:0;display:flex;flex-direction:column;align-items:stretch;gap:10px}
.alfp .alf-head{display:flex;justify-content:space-between;align-items:baseline;gap:8px;padding:0 4px;font:calc(16px*var(--note-k))/1 var(--f-note);color:var(--ink-soft)}
.alfp .alf-progress{display:flex;gap:6px;align-items:center}
.alfp .alf-progress span{width:4px;height:17px;border-radius:2px;background:var(--faint);transform:rotate(7deg)}
.alfp .alf-progress span.finished{background:var(--ai)}.alfp .alf-progress span.current{background:var(--ink)}
.alfp .alf-cat{position:relative;width:fit-content;max-width:100%;box-sizing:border-box;margin:0 auto;padding:2px 14px 6px;text-align:center;font:var(--title-w) calc(24px*var(--title-k))/1.15 var(--f-title);color:var(--ink)}
.alfp .alf-cat span{position:relative}
.alfp svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none}
.alfp svg path{vector-effect:non-scaling-stroke}
.alfp .alf-slots{display:flex;flex-direction:column;width:100%}
.alfp .alf-slot{position:relative;display:flex;align-items:flex-end;gap:10px;height:38px;padding:0 6px 5px 4px;box-sizing:border-box}
.alfp .alf-slot small{position:relative;width:26px;flex:none;text-align:right;font:calc(18px*var(--note-k))/1 var(--f-note);color:var(--ink-soft)}
.alfp .alf-slot.next small{color:var(--ai);font-weight:700}
.alfp .alf-word{position:relative;font:var(--title-w) calc(22px*var(--title-k))/1 var(--f-title);color:var(--ink);overflow-wrap:anywhere}
.alfp .alf-bank{display:flex;justify-content:center;flex-wrap:wrap;gap:8px 8px;width:100%;margin-top:6px}
.alfp .alf-option{position:relative;min-height:48px;min-width:64px;padding:6px 14px;font:var(--title-w) calc(20px*var(--title-k))/1 var(--f-title);color:var(--ink);transform:rotate(var(--rot,0deg));touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.alfp .alf-option span{position:relative}
.alfp .alf-option:not(:disabled):active{transform:rotate(var(--rot,0deg)) scale(.95)}
.alfp .alf-option:disabled{opacity:1;cursor:default}
.alfp .alf-option.used{color:var(--ink-soft);opacity:.55}
.alfp .alf-option.wrong:not(.used){color:var(--red)}
.alfp .alf-option:focus-visible{outline:2px dashed var(--ink);outline-offset:2px}
.alfp .alf-foot{display:flex;justify-content:center;min-height:58px;align-items:center}
.alfp .alf-next[hidden]{display:none}
@media (max-height:700px){.alfp .alf-slot{height:33px}.alfp .alf-option{min-height:44px}}
`;

function svgBox(parent) {
  const s = el('svg', { viewBox: '0 0 100 100', preserveAspectRatio: 'none', 'aria-hidden': 'true' });
  if (parent.prepend) parent.prepend(s); else parent.append(s);
  return s;
}
const pathOf = pts => 'M' + pts.map(([x, y]) => x.toFixed(1) + ' ' + y.toFixed(1)).join('L') + 'Z';

/** evidenzia un titolo dopo il layout, in pixel reali (niente deformazioni del tratteggio) */
function highlight(node, seed) {
  if (!canDraw()) return () => {};
  let alive = true;
  const un = later(() => (document.fonts?.ready || Promise.resolve()).then(() => {
    if (!alive || !node.isConnected) return;
    node.querySelector(':scope > svg')?.remove();
    const w = Math.max(20, node.offsetWidth), hh = Math.max(16, node.offsetHeight), m = material(), pen = new Pen(m.pen, seed);
    const s = el('svg', { viewBox: `0 0 ${w} ${hh}`, 'aria-hidden': 'true' });
    node.prepend(s);
    const y0 = hh * 0.5, y1 = hh * 0.92, poly = [[4, y0], [w - 4, y0 - 1], [w - 2, y1], [6, y1 + 1]];
    if (m.fill === 'hatch') raw(s, pen.hatch(poly, { angle: -55, gap: 3.4, zigzag: true, inset: 1 }), { color: 'var(--a)', w: 1.1, opacity: 0.6 });
    else if (m.fill === 'wash') el('path', { d: pathOf(poly.map(([x, y]) => [x + pen.rand(-2, 2), y + pen.rand(-2, 2)])), fill: 'var(--a)', opacity: 0.3 }, s);
    else raw(s, `M2 ${(y0 + y1) / 2}L${w - 2} ${(y0 + y1) / 2 + pen.rand(-1, 1)}`, { color: 'var(--a)', w: y1 - y0 + 2, opacity: 0.5, cap: 'butt', blend: 'multiply' });
  }));
  return () => { alive = false; un(); };
}

export const game={
 id:'alfabeto',title:'Alfabeto',subtitle:'Dalla A alla Z',description:'Trascina le parole nelle righe, dalla A alla Z.',icon:'A→Z',accent:'#557e99',category:'parole',
 create(container,ctx){
  css('alfabeto', STYLE + `
    .alfp .alf-slot{width:100%;text-align:left;touch-action:none;cursor:pointer}
    .alfp .alf-option{touch-action:none}
    .alfp .alf-option.selected,.alfp .alf-slot.selected{outline:2px dashed var(--ai);outline-offset:-3px}
    .alfp .alf-slot.drag-target{background:#ffffff16}
    .alfp .alf-ghost{position:fixed;z-index:1000;pointer-events:none;background:#203d34;border:1px dashed var(--ai);padding:6px 12px;color:var(--ink);border-radius:5px;transform:translate(-50%,-50%);white-space:nowrap}
    .alfp .alf-foot{display:flex;justify-content:center;gap:12px;flex-wrap:wrap}
  `);
  const {rounds}=generatePuzzle(ctx.seed,ctx.difficulty);
  let current=0,placed=[],moves=0,errors=0,solvedRound=false,done=false,chosen=null,drag=null,ghost=null,suppress=false;
  const p=paper(container,{cls:'alfp',category:'parole',note:'Trascina una parola sulla riga giusta, oppure selezionala e tocca la riga. Verifica: massimo 5 in tutta la partita.'});
  const head=h('div','alf-head'),caption=h('span','alf-caption'),progress=h('span','alf-progress',null,{'aria-hidden':'true'});head.append(caption,progress);
  const cat=h('p','alf-cat'),category=h('span','');cat.append(category);
  const slots=h('div','alf-slots',null,{role:'group','aria-label':'Righe in ordine alfabetico'});
  const bank=h('div','alf-bank',null,{role:'group','aria-label':'Parole tra cui scegliere'});
  p.board.append(head,cat,slots,bank);
  const foot=h('div','alf-foot'),check=wordButton('Verifica','alf-check',{cls:'alf-next'}),next=wordButton('Prossimo round →','alf-next',{cls:'alf-next'});
  foot.append(check,next);p.tools.append(foot);
  let nodes=[],list=[],unHi=()=>{};
  function prepare(){
    const round=rounds[current];placed=Array(round.options.length).fill(null);chosen=null;bank.replaceChildren();slots.replaceChildren();list=[];
    round.options.forEach((_,i)=>{
      const s=h('button','alf-slot',null,{type:'button'}),num=h('small','',(i+1)+'.'),word=h('span','alf-word','');s.dataset.slot=i;s.append(num,word);slots.append(s);list.push({s,word});
      s.addEventListener('click',()=>{if(suppress||done||solvedRound)return;if(chosen!==null)assign(chosen,i);else if(placed[i]){chosen=placed[i];render();}});
      s.addEventListener('pointerdown',e=>startDrag(e,placed[i]));
    });
    nodes=round.options.map((word,i)=>{
      const b=h('button','alf-option',null,{type:'button'});b.append(h('span','alf-w',word));
      b.addEventListener('click',()=>{if(suppress||done||solvedRound)return;chosen=chosen===word?null:word;render();});
      b.addEventListener('pointerdown',e=>startDrag(e,word));bank.append(b);return b;
    });
    unHi();unHi=highlight(cat,'alfcat'+current);render();
  }
  function startDrag(e,word){if(!word||done||solvedRound||e.button>0)return;drag={word,x:e.clientX,y:e.clientY,id:e.pointerId,started:false};try{e.currentTarget.setPointerCapture(e.pointerId);}catch{}}
  function moveDrag(e){
    if(!drag||drag.id!==e.pointerId)return;
    if(!drag.started&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<7)return;
    if(!drag.started){drag.started=true;ghost=h('div','alf-ghost',drag.word);p.root.append(ghost);}
    ghost.style.left=e.clientX+'px';ghost.style.top=e.clientY+'px';
    const target=document.elementFromPoint?.(e.clientX,e.clientY)?.closest?.('[data-slot]');
    list.forEach(({s})=>s.classList.toggle('drag-target',s===target));
  }
  function endDrag(e){
    if(!drag||drag.id!==e.pointerId)return;
    const d=drag;drag=null;ghost?.remove();ghost=null;list.forEach(({s})=>s.classList.remove('drag-target'));
    if(!d.started)return;
    suppress=true;setTimeout(()=>suppress=false,0);
    if(e.type==='pointercancel')return;
    const target=document.elementFromPoint?.(e.clientX,e.clientY)?.closest?.('[data-slot]');
    if(target&&slots.contains(target))assign(d.word,Number(target.dataset.slot));
    else if(document.elementFromPoint?.(e.clientX,e.clientY)?.closest?.('.alf-bank')){const i=placed.indexOf(d.word);if(i>=0){placed[i]=null;moves++;chosen=null;render();}}
  }
  p.root.addEventListener('pointermove',moveDrag);p.root.addEventListener('pointerup',endDrag);p.root.addEventListener('pointercancel',endDrag);
  function render(msg='',bad=false){
    const round=rounds[current];caption.textContent=`round ${current+1} di ${rounds.length}`;category.textContent=round.category;
    progress.replaceChildren(...rounds.map((_,i)=>h('span',i===current?'current':i<current?'finished':'')));
    slots.classList.toggle('solved',solvedRound);
    list.forEach(({s,word},i)=>{const v=placed[i];word.textContent=v||'···';s.classList.toggle('filled',!!v);s.classList.toggle('selected',!!v&&v===chosen);s.disabled=done||solvedRound;s.setAttribute('aria-label',`Riga ${i+1}: ${v||'vuota'}`);});
    nodes.forEach((b,i)=>{const v=round.options[i],used=placed.includes(v);b.classList.toggle('used',used);b.classList.toggle('selected',v===chosen);b.disabled=done||solvedRound||used;b.setAttribute('aria-label',v+(used?', inserita':''));});
    const filled=placed.filter(Boolean).length;
    p.say(msg||`${filled} di ${round.options.length} parole posizionate`,bad);
    next.hidden=!solvedRound||done;check.hidden=solvedRound||done;
    check.disabled=filled!==round.options.length||(ctx.remainingChecks?.()??1)===0;
  }
  function assign(v,i){
    if(done||solvedRound||!rounds[current].options.includes(v)||i<0||i>=placed.length)return;
    const old=placed.indexOf(v);if(old===i){chosen=null;render();return;}
    if(old>=0)placed[old]=placed[i];placed[i]=v;chosen=null;moves++;if(v!==rounds[current].answer[i])errors++;
    if(isSolved(rounds[current],placed)){
      solvedRound=true;ctx.feedback?.('correct');
      if(current===rounds.length-1){done=true;render('Tutte le liste in ordine!');ctx.complete({moves,errors});return;}
      render('Tutto in ordine!');return;
    }
    render();
  }
  check.addEventListener('click',()=>{
    if(done||solvedRound||placed.some(v=>!v)||ctx.verify?.()===false)return;
    moves++;const n=placed.filter((w,i)=>w===rounds[current].answer[i]).length;
    render(`${n} di ${placed.length} parole al posto giusto. ${ctx.remainingChecks?.()??0} verifiche rimaste.`,true);
  });
  next.addEventListener('click',()=>{if(solvedRound&&!done){current++;solvedRound=false;prepare();}});
  ctx.setHint?.(()=>{if(done||solvedRound)return false;const i=placed.findIndex((v,i)=>v!==rounds[current].answer[i]);if(i<0)return false;const v=rounds[current].answer[i];render(`Alla riga ${i+1} va «${v}».`);return true;});
  prepare();
  return ()=>{done=true;unHi();ghost?.remove();p.destroy();};
 }
};
