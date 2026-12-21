import { paper, wordButton, later, css, h, el, ink, raw, Pen, hashStr, material, canDraw } from '../ui/kit.js';
// Lessico — identify the one word that does not belong to a clearly named category.
export const GROUPS=[
 ['Animali domestici',['cane','gatto','criceto','coniglio','pappagallo'],['leone','balena','coccodrillo']],
 ['Frutta',['mela','pera','banana','pesca','ciliegia','fragola'],['carota','cipolla','patata']],
 ['Ortaggi',['carota','cipolla','zucchina','melanzana','peperone'],['banana','fragola','ciliegia']],
 ['Agrumi',['limone','arancia','mandarino','pompelmo','cedro'],['uva','mela','ciliegia']],
 ['Pesci',['tonno','salmone','trota','sardina','merluzzo'],['delfino','balena','polpo']],
 ['Insetti',['formica','farfalla','mosca','ape','libellula'],['ragno','lumaca','gambero']],
 ['Uccelli',['passero','aquila','gazza','pinguino','struzzo'],['farfalla','pipistrello','scoiattolo']],
 ['Mammiferi',['leone','gatto','cavallo','delfino','orso'],['rana','aquila','salmone']],
 ['Mezzi di trasporto',['treno','bici','nave','automobile','aereo'],['semaforo','ponte','stazione']],
 ['Strumenti musicali',['piano','flauto','violino','tamburo','chitarra'],['spartito','concerto','melodia']],
 ['Strumenti da cucina',['forbici','cucchiaio','forchetta','mestolo','colino'],['sedia','pennello','cuscino']],
 ['Mobili di casa',['tavolo','sedia','armadio','cassettiera','divano'],['candela','forchetta','sapone']],
 ['Indumenti',['maglia','pantaloni','giacca','camicia','gonna'],['zaino','specchio','ombrello']],
 ['Calzature',['sandalo','stivale','ciabatta','scarpa','mocassino'],['cappello','guanto','sciarpa']],
 ['Oggetti per scrivere',['matita','penna','gessetto','pennarello'],['gomma','quaderno','righello']],
 ['Forme geometriche',['cerchio','quadrato','triangolo','rombo','rettangolo'],['mela','albero','tavolo']],
 ['Colori',['verde','rosso','giallo','viola','blu'],['dolce','rotondo','caldo']],
 ['Mesi dell’anno',['gennaio','marzo','aprile','agosto','ottobre','dicembre'],['lunedì','autunno','domani']],
 ['Giorni della settimana',['lunedì','martedì','mercoledì','giovedì','venerdì','sabato','domenica'],['marzo','luglio','estate']],
 ['Stagioni',['primavera','estate','autunno','inverno'],['luglio','notte','martedì']],
 ['Direzioni cardinali',['nord','sud','est','ovest'],['alto','centro','destra']],
 ['Parti del corpo',['gomito','ginocchio','naso','orecchio','polso'],['guanto','scarpa','anello']],
 ['Sensi umani',['vista','udito','gusto','tatto','olfatto'],['salto','sonno','forza']],
 ['Edifici',['casa','scuola','chiesa','museo','ospedale'],['strada','albero','prato']],
 ['Sport con una palla',['calcio','basket','tennis','pallavolo','rugby'],['nuoto','sci','ciclismo']],
 ['Sport invernali',['sci','slittino','snowboard','biathlon','curling'],['surf','vela','pallavolo']],
 ['Imbarcazioni',['canoa','traghetto','gondola','barca','sottomarino'],['tram','treno','bici']],
 ['Programmi e forme audiovisive',['film','documentario','cartone','telegiornale'],['romanzo','poesia','quaderno']],
 ['Pietanze dolci',['gelato','torta','biscotto','budino','ciambella'],['risotto','minestra','frittata']],
 ['Formaggi',['provolone','mozzarella','gorgonzola','pecorino','parmigiano'],['pera','farina','pomodoro']],
 ['Cereali',['riso','orzo','avena','mais','grano'],['lenticchia','cece','pisello']],
 ['Legumi',['cece','fagiolo','lenticchia','pisello','fava'],['riso','orzo','mais']],
 ['Animali del mare',['polpo','squalo','delfino','medusa','granchio'],['tigre','cervo','talpa']],
 ['Alberi',['quercia','faggio','abete','pino','betulla'],['tulipano','muschio','margherita']],
 ['Fiori',['rosa','tulipano','margherita','girasole','garofano'],['pino','lamponi','quercia']],
 ['Elementi del meteo',['pioggia','neve','grandine','vento','nebbia'],['sabbia','conchiglia','radice']],
 ['Materiali da costruzione',['mattone','cemento','legno','acciaio','calcestruzzo'],['caffè','farina','cioccolato']],
 ['Merci da libreria',['romanzo','dizionario','atlante','fumetto','manuale'],['forno','sciarpa','bicchiere']],
 ['Animali con quattro zampe',['cavallo','asino','zebra','giraffa','cane'],['serpente','polpo','ape']],
 ['Strumenti di misura',['termometro','bilancia','righello','metro','cronometro'],['piuma','tovaglia','sciarpa']],
 ['Unità di tempo',['secondo','minuto','ora','giorno','settimana'],['metro','litro','grammo']],
 ['Pianeti del Sistema Solare',['Mercurio','Venere','Terra','Marte','Giove','Saturno','Nettuno'],['Sole','Luna','Sirio']],
 ['Città italiane',['Roma','Milano','Torino','Firenze','Bologna','Napoli'],['Parigi','Berlino','Madrid']],
 ['Regioni italiane',['Lombardia','Piemonte','Toscana','Lazio','Sicilia','Sardegna'],['Bari','Genova','Venezia']],
 ['Nazioni europee',['Italia','Francia','Spagna','Grecia','Germania'],['Brasile','Giappone','Kenya']],
 ['Continenti',['Africa','Asia','Europa','America','Oceania'],['Sicilia','Giappone','Sahara']],
 ['Professioni',['medico','insegnante','fornaio','cuoco','architetto'],['ospedale','scuola','ristorante']],
 ['Verbi di movimento',['correre','camminare','saltare','nuotare','volare'],['pensare','dormire','ascoltare']]
];
export const ADVANCED_GROUPS=[
 ['Figure retoriche',['metafora','iperbole','anafora','ossimoro','sineddoche'],['endecasillabo','distico','esametro']],
 ['Strumenti a corda',['violino','violoncello','viola','arpa','mandolino','chitarra'],['oboe','clarinetto','trombone']],
 ['Strumenti a fiato',['oboe','fagotto','clarinetto','flauto','trombone','sassofono'],['arpa','viola','clavicembalo']],
 ['Dinosauri non aviani',['triceratopo','stegosauro','diplodoco','velociraptor','iguanodonte'],['pterodattilo','ittiosauro','mammut']],
 ['Minerali cristallini',['quarzo','calcite','mica','granato','feldspato'],['ambra','resina','gomma']],
 ['Capoluoghi regionali italiani',['Aosta','Torino','Genova','Ancona','Bari','Potenza'],['Brescia','Rimini','Siena']],
 ['Lingue romanze',['francese','italiano','rumeno','catalano','spagnolo','portoghese'],['greco','tedesco','ungherese']],
 ['Tempi verbali dell’indicativo',['presente','imperfetto','passato prossimo','trapassato remoto','futuro anteriore','passato remoto'],['gerundio','infinito','participio']],
 ['Costellazioni zodiacali',['Toro','Gemelli','Leone','Vergine','Sagittario','Capricorno'],['Orione','Cassiopea','Pegaso']],
 ['Lune di Giove',['Io','Europa','Ganimede','Callisto','Amaltea'],['Titano','Encelado','Tritone']],
 ['Unità di misura della lunghezza',['metro','pollice','miglio','yard','ångström','parsec'],['joule','watt','bar']],
 ['Poligoni',['pentagono','ettagono','ottagono','parallelogramma','trapezio'],['ellisse','sfera','cilindro']],
 ['Sistemi del corpo umano',['circolatorio','digestivo','respiratorio','endocrino','nervoso'],['idraulico','pneumatico','binario']],
 ['Fenomeni ottici',['rifrazione','riflessione','diffrazione','interferenza','dispersione'],['magnetismo','convezione','gravità']]
];
// Keep the standard deck unchanged for archived daily challenges.
function rng(seed){let s=Number(seed)>>>0;return ()=>{s=(s+0x6d2b79f5)>>>0;let x=s;x=Math.imul(x^(x>>>15),x|1);x^=x+Math.imul(x^(x>>>7),x|61);return ((x^(x>>>14))>>>0)/4294967296;};}
function shuffle(values,r){const arr=[...values];for(let i=arr.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]];}return arr;}
export function generatePuzzle(seed=0,difficulty='normal') {
 const r=rng(seed);
 const easy=['beginner','easy'].includes(difficulty),hard=['hard','expert'].includes(difficulty);
 const pool=hard?ADVANCED_GROUPS:GROUPS;
 return {rounds:shuffle(pool,r).slice(0,difficulty==='beginner'?2:easy?3:difficulty==='expert'?9:hard?7:5).map(([category,members,intruders])=>{
  const answer=intruders[Math.floor(r()*intruders.length)];
  return {category,answer,options:shuffle([...shuffle(members,r).slice(0,easy?2:hard?5:3),answer],r)};
 })};
}
export function isSolved(round,answer){return typeof answer==='string'&&answer===round.answer;}
// Interfaccia a matita del quaderno. La logica sopra (categorie, generatore, validatore) è invariata.
// La categoria è un titolo evidenziato; le parole sono cartellini scritti a mano:
// quella che appartiene alla categoria viene barrata, l’intruso viene cerchiato con la spunta.
const STYLE = `
.lexp .pp-board{aspect-ratio:auto;container-type:inline-size;min-height:0;display:flex;flex-direction:column;align-items:stretch;gap:12px}
.lexp .lex-head{display:flex;justify-content:space-between;align-items:baseline;gap:8px;padding:0 4px;font:calc(16px*var(--note-k))/1 var(--f-note);color:var(--ink-soft)}
.lexp .lex-progress{display:flex;gap:6px;align-items:center}
.lexp .lex-progress span{width:4px;height:17px;border-radius:2px;background:var(--faint);transform:rotate(7deg)}
.lexp .lex-progress span.finished{background:var(--ai)}.lexp .lex-progress span.current{background:var(--ink)}
.lexp .lex-prompt{position:relative;width:fit-content;max-width:100%;box-sizing:border-box;margin:0 auto;padding:4px 14px 8px;text-align:center;font:var(--title-w) calc(25px*var(--title-k))/1.15 var(--f-title);color:var(--ink);text-wrap:balance}
.lexp .lex-prompt span{position:relative}
.lexp svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none}
.lexp svg path{vector-effect:non-scaling-stroke}
.lexp .lex-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 10px;width:100%}
.lexp .lex-option{position:relative;min-width:0;min-height:62px;display:grid;place-items:center;padding:8px 10px;font:var(--title-w) calc(21px*var(--title-k))/1.15 var(--f-title);color:var(--ink);text-align:center;overflow-wrap:anywhere;transform:rotate(var(--rot,0deg));touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.lexp .lex-option span{position:relative}
.lexp .lex-option .lex-tick{position:absolute;right:-6px;top:-12px;width:28px;height:28px}
.lexp .lex-option:not(:disabled):active{transform:rotate(var(--rot,0deg)) scale(.96)}
.lexp .lex-option:disabled{opacity:1;cursor:default}
.lexp .lex-option.incorrect{color:var(--ink-soft)}
.lexp .lex-option.correct{color:var(--ai)}
.lexp .lex-option:focus-visible{outline:2px dashed var(--ink);outline-offset:2px}
.lexp .lex-foot{display:flex;justify-content:center;min-height:58px;align-items:center}
.lexp .lex-next[hidden]{display:none}
@media (max-height:700px){.lexp .lex-option{min-height:52px;padding:6px 8px}.lexp .lex-grid{gap:6px 8px}}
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
 id:'lessico',title:'Lessico',subtitle:'Scova l’intruso',description:'Scegli la parola che non appartiene alla categoria.',icon:'≠',accent:'#a65865',category:'parole',
 create(container,ctx){
  css('lessico', STYLE);
  const {rounds}=generatePuzzle(ctx.seed,ctx.difficulty);
  let current=0,moves=0,errors=0,wrong=new Set(),solvedRound=false,done=false,message='',tone='';
  const p=paper(container,{cls:'lexp',category:'parole',note:'Quasi tutte le parole appartengono alla categoria. Tocca l’unica che non c’entra.'});
  const head=h('div','lex-head'),caption=h('span','lex-caption'),progress=h('span','lex-progress');head.append(caption,progress);
  const prompt=h('p','lex-prompt'),category=h('span','lex-cat');prompt.append(category);
  const grid=h('div','lex-grid',null,{role:'group','aria-label':'Parole tra cui scegliere'});
  p.board.append(head,prompt,grid);
  const foot=h('div','lex-foot');
  const next=wordButton('prossima categoria →','lex-next',{cls:'lex-next'});next.setAttribute('aria-label','Prossima categoria');
  foot.append(next);p.tools.append(foot);
  let nodes=[],seen=[],unHi=()=>{};
  function prepare(){
    grid.replaceChildren();seen=[];
    nodes=rounds[current].options.map((word,i)=>{
      const b=h('button','lex-option',null,{type:'button'});b.append(h('span','lex-w',word));
      b.style.setProperty('--rot',((hashStr('lex'+ctx.seed+current+i)%30)/10-1.5).toFixed(1)+'deg');
      b.addEventListener('click',()=>pick(i));grid.append(b);seen.push(null);return b;
    });
    
    unHi();unHi=highlight(prompt,'lexcat'+current);
    render();
  }
  function paint(i,state){
    if(seen[i]===state)return;seen[i]=state;
    const b=nodes[i];b.querySelectorAll?.('svg').forEach(x=>x.remove());b.querySelector?.('.lex-tick')?.remove();
    if(!canDraw())return;
    const sv=svgBox(b),pen=new Pen(material().pen,'lexo'+current+'-'+i);
    if(state==='ok'){
      ink(sv,pen.circle(50,50,49,44,{passes:2,j:.6}),{color:'var(--ai)',scale:1.9});
      const t=h('span','lex-tick',null,{'aria-hidden':'true'});b.append(t);
      ink(el('svg',{viewBox:'0 0 30 30'},t),pen.check(4,4,22),{color:'var(--ai)',scale:1.6});
    }else{
      ink(sv,pen.rect(4,8,92,84,{passes:1,j:.5}),{opacity:state==='no'?.3:.6,scale:1});
      if(state==='no'){const w=b.querySelector?.('.lex-w');if(w)ink(svgBox(w),pen.line(-4,58,104,50,{passes:2,j:.3}),{color:'var(--ink)',scale:1.7,opacity:.85});}
    }
  }
  ctx.setHint?.(()=>{if(done||solvedRound)return false;const r=rounds[current];p.say(`La parola da escludere inizia con «${r.answer.slice(0,2)}».`);return true;});
  function render(){
    const round=rounds[current];
    progress.replaceChildren(...rounds.map((_,i)=>h('span',i===current?'current':i<current?'finished':'')));
    progress.setAttribute('aria-label',`Round ${current+1} di ${rounds.length}`);
    caption.textContent=`categoria ${current+1} di ${rounds.length}`;category.textContent=round.category;
    nodes.forEach((b,i)=>{const fail=wrong.has(i),correct=solvedRound&&isSolved(round,round.options[i]);b.classList.toggle('incorrect',fail);b.classList.toggle('correct',correct);b.disabled=fail||solvedRound||done;b.setAttribute('aria-label',round.options[i]+(fail?', appartiene alla categoria':correct?', intruso corretto':''));paint(i,correct?'ok':fail?'no':'');});
    p.say(message||'Quale parola è fuori categoria?',tone==='bad');
    next.hidden=!solvedRound||done;
    if(!next.hidden)later(()=>next.ring());
  }
  function pick(i){
    if(done||solvedRound||wrong.has(i))return;moves++;
    if(isSolved(rounds[current],rounds[current].options[i])){
      solvedRound=true;tone='good';message='Hai trovato l’intruso!';
      if(current===rounds.length-1){done=true;message='Tutti gli intrusi scovati!';render();ctx.complete({moves,errors});return;}
      ctx.feedback?.('correct');
    }else{errors++;ctx.feedback?.('wrong');wrong.add(i);tone='bad';message='Questa appartiene alla categoria: riprova.';}
    render();
  }
  next.addEventListener('click',()=>{if(!solvedRound||done)return;current++;wrong=new Set();solvedRound=false;message='';tone='';prepare();});
  prepare();
  return ()=>{done=true;unHi();p.destroy();};
 }
};
