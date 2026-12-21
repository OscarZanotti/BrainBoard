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
 const easy=difficulty==='easy',hard=difficulty==='hard';
 const rounds=easy?shuffle(GROUPS.slice(0,10),r).slice(0,2):hard?shuffle(ADVANCED_GROUPS,r).slice(0,4)
 :[shuffle(GROUPS.slice(0,10),r)[0],...shuffle(GROUPS.slice(10),r).slice(0,2)];
 return {rounds:rounds.map(([category,words],i)=>{
  let options=shuffle(words,r).slice(0,easy?3:hard?6:i===0?4:5),answer=sortWords(options);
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
 id:'alfabeto',title:'Alfabeto',subtitle:'Dalla A alla Z',description:'Metti in ordine alfabetico le parole, una alla volta.',icon:'A→Z',accent:'#557e99',category:'parole',
 create(container,ctx){
  css('alfabeto', STYLE);
  const {rounds}=generatePuzzle(ctx.seed,ctx.difficulty);
  let current=0,placed=[],moves=0,errors=0,lastWrong=-1,solvedRound=false,done=false,message='',tone='';
  const p=paper(container,{cls:'alfp',category:'parole',note:'Tocca le parole in ordine alfabetico. Se iniziano allo stesso modo, guarda la lettera dopo.'});
  const head=h('div','alf-head'),caption=h('span','alf-caption'),progress=h('span','alf-progress',null,{'aria-hidden':'true'});head.append(caption,progress);
  const cat=h('p','alf-cat'),category=h('span','');cat.append(category);
  const slots=h('div','alf-slots',null,{role:'list','aria-label':'Parole in ordine'});
  const bank=h('div','alf-bank',null,{role:'group','aria-label':'Parole tra cui scegliere'});
  p.board.append(head,cat,slots,bank);
  const foot=h('div','alf-foot');
  const next=wordButton('prossimo round →','alf-next',{cls:'alf-next'});next.setAttribute('aria-label','Prossimo round');
  foot.append(next);p.tools.append(foot);
  let nodes=[],list=[],slotSeen=[],optSeen=[],unHi=()=>{};
  function prepare(){
    bank.replaceChildren();slots.replaceChildren();list=[];slotSeen=[];optSeen=[];
    rounds[current].options.forEach((_,i)=>{
      const s=h('div','alf-slot',null,{role:'listitem'}),num=h('small','',(i+1)+'.'),word=h('span','alf-word','');s.append(num,word);slots.append(s);list.push({s,word});slotSeen.push(null);
    });
    nodes=rounds[current].options.map((word,i)=>{
      const b=h('button','alf-option',null,{type:'button'});b.append(h('span','alf-w',word));
      b.style.setProperty('--rot',((hashStr('alf'+ctx.seed+current+i)%30)/10-1.5).toFixed(1)+'deg');
      b.addEventListener('click',()=>pick(i));bank.append(b);optSeen.push(null);return b;
    });
    
    unHi();unHi=highlight(cat,'alfcat'+current);
    render();
  }
  function paintSlot(i,state){
    if(slotSeen[i]===state)return;slotSeen[i]=state;
    const s=list[i].s;s.querySelector?.('svg')?.remove();
    if(!canDraw())return;
    const sv=svgBox(s),pen=new Pen(material().pen,'alfl'+current+'-'+i);
    const hot=state==='next'||state==='ok';ink(sv,pen.line(9,94,99,92,{passes:1,j:.4}),{color:hot?'var(--ai)':'var(--ink-soft)',scale:hot?1.8:1,opacity:hot?.9:.45});
  }
  function paintOpt(i,state){
    if(optSeen[i]===state)return;optSeen[i]=state;
    const b=nodes[i];b.querySelectorAll?.('svg').forEach(x=>x.remove());
    if(!canDraw())return;
    const sv=svgBox(b),pen=new Pen(material().pen,'alfo'+current+'-'+i);
    ink(sv,pen.rect(4,8,92,84,{passes:1,j:.5}),{opacity:state==='used'?.35:.75});
    const w=b.querySelector?.('.alf-w');
    if(state==='used'&&w)ink(svgBox(w),pen.line(-6,58,106,52,{passes:1,j:.3}),{color:'var(--ink)',scale:1.5,opacity:.8});
    if(state==='wrong'&&w)ink(svgBox(w),pen.curve([[0,112],[25,104],[50,114],[75,104],[100,112]],{passes:1,j:.3}),{color:'var(--red)',scale:1.5});
  }
  function render(){
    const round=rounds[current];caption.textContent=`round ${current+1} di ${rounds.length}`;category.textContent=round.category;
    progress.replaceChildren(...rounds.map((_,i)=>h('span',i===current?'current':i<current?'finished':'')));
    slots.classList.toggle('solved',solvedRound);
    list.forEach(({s,word},i)=>{const value=placed[i];word.textContent=value||'';s.classList.toggle('filled',!!value);const nx=i===placed.length&&!solvedRound;s.classList.toggle('next',nx);s.setAttribute('aria-label',`Posizione ${i+1}: ${value||'vuota'}`);paintSlot(i,solvedRound?'ok':nx?'next':value?'filled':'');});
    nodes.forEach((b,i)=>{const used=placed.includes(round.options[i]),bad=lastWrong===i&&!used;b.classList.toggle('used',used);b.classList.toggle('wrong',lastWrong===i);b.disabled=done||solvedRound||used;b.setAttribute('aria-label',round.options[i]+(used?', inserita':bad?', non è la prossima':''));paintOpt(i,used?'used':bad?'wrong':'');});
    p.say(message||`Ordinate ${placed.length} di ${round.options.length} parole`,tone==='bad');
    next.hidden=!solvedRound||done;
    if(!next.hidden)later(()=>next.ring());
  }
  function pick(i){
    const round=rounds[current],word=round.options[i];if(done||solvedRound||placed.includes(word))return;
    moves++;
    if(word!==round.answer[placed.length]){errors++;ctx.feedback?.('wrong');lastWrong=i;tone='bad';message='C’è una parola che viene prima. Riprova!';render();return;}
    placed.push(word);lastWrong=-1;tone='';message='';
    if(isSolved(round,placed)){
      solvedRound=true;tone='good';message='Tutto in ordine!';
      if(current===rounds.length-1){done=true;message='Tutte le liste in ordine!';render();ctx.complete({moves,errors});return;}
    }
    ctx.feedback?.('correct');
    render();
  }
  next.addEventListener('click',()=>{if(!solvedRound||done)return;current++;solvedRound=false;lastWrong=-1;placed=[];tone='';message='';prepare();});
  prepare();
  return ()=>{done=true;unHi();p.destroy();};
 }
};
