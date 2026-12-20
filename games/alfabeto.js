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
const css=`
.alf-v2{width:100%;max-width:440px;display:flex;flex-direction:column;align-items:center;gap:13px;margin:auto;min-width:0}
.alf-v2 .alf-header{display:flex;flex-direction:column;gap:4px;text-align:center;width:100%;background:#e9f2f7;border:1px solid #d5e5ee;border-radius:16px;padding:15px 10px;color:#345a6f}
.alf-v2 .alf-header small{font-weight:750;color:#597f96;font-size:.73rem;text-transform:uppercase;letter-spacing:.07em}
.alf-v2 .alf-header strong{font-size:clamp(1rem,5vw,1.25rem);font-weight:750}
.alf-v2 .alf-label{font-size:.77rem;font-weight:700;color:#667987;align-self:flex-start;line-height:1.4;margin-bottom:-7px}
.alf-v2 .alf-slots{display:flex;flex-direction:column;gap:5px;width:100%}
.alf-v2 .alf-slot{display:flex;align-items:center;gap:12px;width:100%;min-height:43px;padding:7px 13px;border:1px dashed #c9dce6;border-radius:12px;background:#f8fafb;color:#8b9ca4;line-height:1;font-size:.95rem}
.alf-v2 .alf-slot.filled{background:#e1f1e9;color:#2c6548;border:1px solid #b5d7c3}
.alf-v2 .alf-slot.next{border:2px solid #6f9bb4;background:#eaf3f8;color:#4f7289;padding:6px 12px}
.alf-v2 .alf-slot small{display:grid;place-items:center;width:29px;height:29px;background:#e4edf2;color:#42677d;border-radius:8px;font-size:.83rem;font-weight:800;flex:none}
.alf-v2 .alf-slot.filled small{background:#bddac9;color:#2e6848}
.alf-v2 .alf-slot .alf-word{font-weight:700;overflow-wrap:anywhere}
.alf-v2 .alf-bank{display:flex;justify-content:center;gap:8px;flex-wrap:wrap;width:100%;min-height:45px}
.alf-v2 .alf-option{border:1px solid #c9dce6;background:#f2f8fb;color:#345a6f;min-height:44px;padding:11px 15px;border-radius:11px;font:700 .95rem/1.2 system-ui,sans-serif;touch-action:manipulation;box-shadow:0 2px 0 #e2ebf0;transition:transform .12s,background .12s}
.alf-v2 .alf-option.used{opacity:.42;box-shadow:none;text-decoration:line-through}
.alf-v2 .alf-option.wrong:not(.used){background:#f8e4e4;border:1px solid #d89c9e;color:#a34548;box-shadow:none}
.alf-v2 .alf-option:not(:disabled):active{transform:translateY(2px);box-shadow:none}
.alf-v2 .alf-option:focus-visible{outline:2px solid #5b86a0;outline-offset:1px}
.alf-v2 .alf-status{text-align:center;width:100%;font-size:.84rem;font-weight:650;line-height:1.45;min-height:2.5em;color:#5c7583}
.alf-v2 .alf-status.bad{color:#a63d43}.alf-v2 .alf-status.good{color:#23613f}
.alf-v2 .alf-next{width:100%;min-height:46px;background:#557e99;border-color:#557e99}.alf-v2 .alf-next[hidden]{display:none}
@media(max-width:350px){.alf-v2 .alf-option{padding:10px 12px;font-size:.87rem}.alf-v2 .alf-slot{min-height:41px}}
@media(prefers-reduced-motion:reduce){.alf-v2 .alf-option{transition:none}}
`;
function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}
export const game={
 id:'alfabeto',title:'Alfabeto',subtitle:'Dalla A alla Z',description:'Metti in ordine alfabetico le parole, una alla volta.',icon:'A→Z',accent:'#557e99',category:'parole',
 create(container,ctx){
  const {rounds}=generatePuzzle(ctx.seed,ctx.difficulty);
  const root=el('section','alf-v2');let current=0,placed=[],moves=0,errors=0,lastWrong=-1,solvedRound=false,done=false,message='',tone='';
  const st=el('style');st.textContent=css;root.append(st);
  root.append(el('p','game-note','Tocca le parole dalla prima all’ultima in ordine alfabetico. Se iniziano allo stesso modo, guarda la lettera successiva.'));
  const header=el('div','alf-header'),caption=el('small'),category=el('strong');header.append(caption,category);root.append(header);
  root.append(el('p','alf-label','Ordine alfabetico'));
  const slots=el('div','alf-slots');slots.setAttribute('aria-label','Parole in ordine');root.append(slots);
  root.append(el('p','alf-label','Parole disponibili'));
  const bank=el('div','alf-bank');bank.setAttribute('role','group');bank.setAttribute('aria-label','Parole tra cui scegliere');root.append(bank);
  const status=el('div','alf-status');status.setAttribute('role','status');status.setAttribute('aria-live','polite');root.append(status);
  const next=el('button','primary-button alf-next','Prossimo round →');next.type='button';root.append(next);
  let nodes=[],list=[];
  function prepare(){
    bank.replaceChildren();slots.replaceChildren();list=[];
    rounds[current].options.forEach((_,i)=>{
      const s=el('div','alf-slot'),num=el('small','',String(i+1)),word=el('span','alf-word','');s.append(num,word);slots.append(s);list.push({s,word});
    });
    nodes=rounds[current].options.map((word,i)=>{const b=el('button','alf-option',word);b.type='button';b.addEventListener('click',()=>pick(i));bank.append(b);return b;});
    render();
  }
  function render(){
    const round=rounds[current];caption.textContent=`Round ${current+1} di ${rounds.length}`;category.textContent=round.category;
    list.forEach(({s,word},i)=>{const value=placed[i];word.textContent=value||'—';s.classList.toggle('filled',!!value);s.classList.toggle('next',i===placed.length&&!solvedRound);s.setAttribute('aria-label',`Posizione ${i+1}: ${value||'vuota'}`);});
    nodes.forEach((b,i)=>{const used=placed.includes(round.options[i]);b.classList.toggle('used',used);b.classList.toggle('wrong',lastWrong===i);b.disabled=done||solvedRound||used;b.setAttribute('aria-label',round.options[i]+(used?', inserita':''));});
    status.className='alf-status'+(tone?' '+tone:'');status.textContent=message||`Ordinate ${placed.length} di ${round.options.length} parole`;
    next.hidden=!solvedRound||done;
  }
  function pick(i){
    const round=rounds[current],word=round.options[i];if(done||solvedRound||placed.includes(word))return;
    moves++;
    if(word!==round.answer[placed.length]){errors++;ctx.feedback?.('wrong');lastWrong=i;tone='bad';message='C’è una parola che viene prima. Riprova!';render();return;}
    placed.push(word);lastWrong=-1;tone='';message='';
    if(isSolved(round,placed)){
      solvedRound=true;tone='good';message='✓ Tutto in ordine!';
      if(current===rounds.length-1){done=true;render();ctx.complete({moves,errors});return;}
    }
    ctx.feedback?.('correct');
    render();
  }
  next.addEventListener('click',()=>{if(!solvedRound||done)return;current++;solvedRound=false;lastWrong=-1;placed=[];tone='';message='';prepare();});
  container.replaceChildren(root);prepare();
  return ()=>{done=true;root.remove();};
 }
};
