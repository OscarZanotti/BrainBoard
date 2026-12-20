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
 const easy=difficulty==='easy',hard=difficulty==='hard';
 const pool=hard?ADVANCED_GROUPS:GROUPS;
 return {rounds:shuffle(pool,r).slice(0,easy?3:hard?7:5).map(([category,members,intruders])=>{
  const answer=intruders[Math.floor(r()*intruders.length)];
  return {category,answer,options:shuffle([...shuffle(members,r).slice(0,easy?2:hard?5:3),answer],r)};
 })};
}
export function isSolved(round,answer){return typeof answer==='string'&&answer===round.answer;}
const css=`
.lex-v2{width:100%;max-width:440px;margin:auto;display:flex;flex-direction:column;align-items:center;gap:15px;min-width:0}
.lex-v2 .lex-progress{display:flex;width:100%;gap:5px;height:7px}.lex-v2 .lex-progress span{flex:1;background:#e7dee1;border-radius:20px}.lex-v2 .lex-progress span.current{background:#e8a4ab}.lex-v2 .lex-progress span.finished{background:#a65865}
.lex-v2 .lex-prompt{width:100%;background:#fbeced;border:1px solid #f1cdd3;border-radius:18px;text-align:center;padding:17px 12px;color:#65363f;line-height:1.45}
.lex-v2 .lex-prompt small{display:block;color:#a65865;font-size:.73rem;font-weight:800;letter-spacing:.07em;margin-bottom:3px;text-transform:uppercase}
.lex-v2 .lex-prompt strong{font:750 clamp(1.05rem,4.7vw,1.35rem)/1.3 system-ui,sans-serif}
.lex-v2 .lex-grid{width:100%;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;max-width:420px}
.lex-v2 .lex-option{display:grid;place-items:center;min-height:70px;min-width:0;border:1px solid #ead3d8;background:#fffbfa;color:#54343b;border-radius:15px;padding:12px 7px;font:700 clamp(.87rem,4vw,1.1rem)/1.35 system-ui,sans-serif;text-align:center;overflow-wrap:anywhere;box-shadow:0 2px 0 #f1e2e4;touch-action:manipulation;transition:background .12s,transform .12s}
.lex-v2 .lex-option:not(:disabled):active{transform:translateY(2px);box-shadow:none;background:#f9e4e6}
.lex-v2 .lex-option.incorrect{opacity:1;border:1px dashed #b97c84;color:#8f4b52;background:#f8e6e9;text-decoration:line-through;box-shadow:none}
.lex-v2 .lex-option.correct{opacity:1;color:#245a3c;background:#dceee0;border:2px solid #88b995;box-shadow:none;text-decoration:none}
.lex-v2 .lex-option:focus-visible{outline:2px solid #a65865;outline-offset:1px}
.lex-v2 .lex-status{width:100%;min-height:2.4em;font-size:.86rem;font-weight:650;line-height:1.5;text-align:center;color:#6b5b63}
.lex-v2 .lex-status.bad{color:#a63d43}.lex-v2 .lex-status.good{color:#23613f}
.lex-v2 .lex-next{width:100%;min-height:46px;background:#a65865;border-color:#a65865}.lex-v2 .lex-next[hidden]{display:none}
@media(prefers-reduced-motion:reduce){.lex-v2 .lex-option{transition:none}}
`;
function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}
export const game={
 id:'lessico',title:'Lessico',subtitle:'Scova l’intruso',description:'Scegli la parola che non appartiene alla categoria.',icon:'≠',accent:'#a65865',category:'parole',
 create(container,ctx){
  const {rounds}=generatePuzzle(ctx.seed,ctx.difficulty);
  const root=el('section','lex-v2');let current=0,moves=0,errors=0,wrong=new Set(),solvedRound=false,done=false,message='',tone='';
  const st=el('style');st.textContent=css;root.append(st);
  root.append(el('p','game-note','Quasi tutte le parole appartengono alla categoria. Tocca l’unica che non c’entra!'));
  const progress=el('div','lex-progress');root.append(progress);
  const prompt=el('div','lex-prompt'),caption=el('small'),category=el('strong');prompt.append(caption,category);root.append(prompt);
  const grid=el('div','lex-grid');grid.setAttribute('role','group');grid.setAttribute('aria-label','Parole tra cui scegliere');root.append(grid);
  const status=el('p','lex-status');status.setAttribute('role','status');status.setAttribute('aria-live','polite');root.append(status);
  const next=el('button','primary-button lex-next','Prossima categoria →');next.type='button';root.append(next);
  let nodes=[];
  function prepare(){
    grid.replaceChildren();
    nodes=rounds[current].options.map((word,i)=>{const b=el('button','lex-option',word);b.type='button';b.addEventListener('click',()=>pick(i));grid.append(b);return b;});
    render();
  }
  function render(){
    const round=rounds[current];
    progress.replaceChildren(...rounds.map((_,i)=>el('span',i===current?'current':i<current?'finished':'')));
    progress.setAttribute('aria-label',`Round ${current+1} di ${rounds.length}`);
    caption.textContent=`Categoria ${current+1} di ${rounds.length}`;category.textContent=round.category;
    nodes.forEach((b,i)=>{const fail=wrong.has(i),correct=solvedRound&&isSolved(round,round.options[i]);b.classList.toggle('incorrect',fail);b.classList.toggle('correct',correct);b.disabled=fail||solvedRound||done;b.setAttribute('aria-label',round.options[i]+(fail?', appartiene alla categoria':correct?', intruso corretto':''));});
    status.className='lex-status'+(tone?' '+tone:'');status.textContent=message||'Quale parola è fuori categoria?';
    next.hidden=!solvedRound||done;
  }
  function pick(i){
    if(done||solvedRound||wrong.has(i))return;moves++;
    if(isSolved(rounds[current],rounds[current].options[i])){
      solvedRound=true;tone='good';message='✓ Hai trovato l’intruso!';
      if(current===rounds.length-1){done=true;render();ctx.complete({moves,errors});return;}
      ctx.feedback?.('correct');
    }else{errors++;ctx.feedback?.('wrong');wrong.add(i);tone='bad';message='Questa parola appartiene alla categoria, riprova.';}
    render();
  }
  next.addEventListener('click',()=>{if(!solvedRound||done)return;current++;wrong=new Set();solvedRound=false;message='';tone='';prepare();});
  container.replaceChildren(root);prepare();
  return ()=>{done=true;root.remove();};
 }
};
