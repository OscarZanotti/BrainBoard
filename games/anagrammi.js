// Anagrammi — three clue-driven Italian words per session.
export const WORDS = [
  ['SOLE','La stella che illumina la Terra.'],['LUNA','Il satellite naturale della Terra.'],
  ['GATTO','Fa le fusa e ama dormire.'],['CANE','Abbaia e scodinzola.'],
  ['PESCE','Nuota e respira con le branchie.'],['DELFINO','Mammifero marino che salta tra le onde.'],
  ['RANA','Piccolo anfibio che gracida.'],['ZEBRA','Animale africano con strisce bianche e nere.'],
  ['LEONE','Il grande felino con la criniera.'],['ORSO','Grande mammifero che può andare in letargo.'],
  ['AQUILA','Rapace noto per la vista acuta.'],['FARFALLA','Insetto con due paia di ali colorate.'],
  ['TORTA','Dolce che spesso porta le candeline.'],['PIZZA','Piatto tondo di pasta spesso con pomodoro e mozzarella.'],
  ['MELA','Frutto che secondo la leggenda ispirò Newton.'],['PERA','Frutto dalla forma simile a una campana.'],
  ['LIMONE','Agrume giallo dal sapore aspro.'],['BANANA','Frutto giallo e allungato con la buccia da togliere.'],
  ['CAROTA','Ortaggio arancione che cresce sotto terra.'],['FAGIOLO','Legume che cresce in un baccello.'],
  ['LIBRO','Ha copertina e pagine da leggere.'],['PENNA','Scrive con l’inchiostro.'],
  ['MATITA','Scrive con la grafite e si può temperare.'],['QUADERNO','Raccoglie fogli per appunti o esercizi.'],
  ['TAVOLO','Mobile con un piano su cui appoggiare le cose.'],['SEDIA','Mobile su cui sedersi.'],
  ['DIVANO','Seduta imbottita per più persone.'],['LAMPADA','Oggetto che illumina una stanza.'],
  ['SPECCHIO','Riflette l’immagine di chi gli sta davanti.'],['PORTA','Si apre per entrare in una stanza.'],
  ['TRENO','Viaggia sui binari.'],['NAVE','Mezzo di trasporto che solca il mare.'],
  ['AEREO','Mezzo di trasporto dotato di ali.'],['BICI','Mezzo a due ruote azionato dai pedali.'],
  ['STRADA','Percorso su cui circolano i veicoli.'],['PONTE','Permette di attraversare un fiume senza bagnarsi.'],
  ['NEVE','Cade dal cielo in fiocchi bianchi.'],['PIOGGIA','Precipitazione in gocce d’acqua.'],
  ['NUVOLA','Massa visibile di goccioline nel cielo.'],['VENTO','L’aria in movimento.'],
  ['STELLA','Astro che brilla di luce propria.'],['PIANETA','Corpo celeste che orbita attorno a una stella.'],
  ['BOSCO','Terreno ricoperto da molti alberi.'],['FIUME','Corso d’acqua che scorre verso un altro corpo d’acqua.'],
  ['LAGO','Distesa d’acqua circondata da terra.'],['ISOLA','Terra completamente circondata dall’acqua.'],
  ['FIORE','Parte colorata di molte piante.'],['FOGLIA','Parte della pianta che cattura la luce.'],
  ['RADICE','Parte della pianta che assorbe acqua dal terreno.'],['GIARDINO','Spazio verde coltivato vicino a una casa.'],
  ['MUSICA','Arte che combina suoni e silenzi.'],['TAMBURO','Strumento a percussione con una membrana.'],
  ['FLAUTO','Strumento a fiato a forma di tubo.'],['CHITARRA','Strumento musicale con corde e manico.'],
  ['PENNELLO','Strumento con setole per dipingere.'],['QUADRO','Opera dipinta, spesso appesa a una parete.'],
  ['TEATRO','Luogo dove gli attori recitano sul palco.'],['CINEMA','Luogo dove guardare un film sul grande schermo.'],
  ['PALLA','Oggetto sferico utilizzato in molti giochi.'],['RETE','Intreccio di fili usato per dividere un campo di pallavolo.'],
  ['CANESTRO','Cerchio con rete in cui si lancia il pallone nel basket.'],['FISCHIO','Suono che produce l’arbitro per fermare il gioco.'],
  ['OROLOGIO','Strumento che indica l’ora.'],['CALENDARIO','Mostra giorni, settimane e mesi.'],
  ['CHIAVE','Serve ad aprire una serratura.'],['OMBRA','Sagoma scura che appare quando qualcosa blocca la luce.'],
  ['SABBIA','Minuscoli granelli che formano molte spiagge.'],['CONCHIGLIA','Guscio duro di molti molluschi marini.'],
  ['STIVALE','Calzatura che copre anche parte della gamba.'],['CAPPELLO','Indumento che si indossa sul capo.'],
  ['ZAINO','Borsa che si porta sulle spalle.'],['GUANTO','Indumento che copre la mano.']
];

export const ADVANCED_WORDS = [
  ['EQUINOZIO','Momento dell’anno in cui giorno e notte hanno durata pressoché uguale.'],
  ['CALEIDOSCOPIO','Tubo ottico che crea composizioni simmetriche riflettendo piccoli frammenti colorati.'],
  ['CONTRAPPUNTO','Tecnica musicale che intreccia più linee melodiche indipendenti.'],
  ['MERIDIANA','Segna l’ora mediante l’ombra proiettata dal Sole.'],
  ['SINFONIA','Composizione musicale generalmente articolata in più movimenti, destinata a orchestra.'],
  ['ILLUSTRAZIONE','Immagine che chiarisce o accompagna un testo.'],
  ['AVANGUARDIA','Movimento artistico che anticipa e sperimenta linguaggi nuovi.'],
  ['TRAMONTANA','Vento proveniente da nord.'],
  ['EUCALIPTO','Albero originario soprattutto dell’Australia, dalle foglie aromatiche.'],
  ['PENDOLARE','Chi si sposta abitualmente fra casa e luogo di lavoro o studio.'],
  ['PARALLELO','Circonferenza ideale della Terra perpendicolare al suo asse di rotazione.'],
  ['SOTTERRANEO','Situato sotto la superficie del terreno.'],
  ['RITROVAMENTO','Atto di rinvenire ciò che era stato perduto o sepolto.'],
  ['ACQUEDOTTO','Infrastruttura che convoglia l’acqua verso i luoghi di consumo.'],
  ['ELIOSFERA','Regione dello spazio influenzata dal vento solare.'],
  ['BATTISCOPA','Rivestimento posto alla base delle pareti interne.'],
  ['MIMETISMO','Adattamento che consente a un organismo di confondersi con l’ambiente.'],
  ['OSTINAZIONE','Insistenza nel mantenere una posizione o un proposito.'],
  ['PERISCOPIO','Dispositivo che permette di osservare oltre un ostacolo con un sistema ottico.'],
  ['CLAVICEMBALO','Antico strumento a tastiera con corde pizzicate.'],
  ['INTRECCIO','Disposizione di elementi che si intersecano o trama di una narrazione.']
];
function rng(seed) {
  let s=Number(seed)>>>0;
  return ()=>{s=(s+0x6d2b79f5)>>>0; let x=s; x=Math.imul(x^(x>>>15),x|1);x^=x+Math.imul(x^(x>>>7),x|61);return ((x^(x>>>14))>>>0)/4294967296;};
}
function shuffle(values,r) {
  const arr=[...values]; for(let i=arr.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]];}return arr;
}
export function generatePuzzle(seed=0,difficulty='normal') {
  const r=rng(seed);
  const easy=difficulty==='easy',hard=difficulty==='hard';
  const pool=easy?WORDS.filter(([word])=>word.length<=5):hard?ADVANCED_WORDS:WORDS;
  return {rounds:shuffle(pool,r).slice(0,easy?2:hard?4:3).map(([answer,clue])=>{
    let letters=shuffle([...answer],r);
    if(letters.join('')===answer) {
      const j=letters.findIndex(c=>c!==letters[0]);
      [letters[0],letters[j]]=[letters[j],letters[0]];
    }
    return {answer,clue,letters};
  })};
}
export function isSolved(round,letters) {
  return typeof letters==='string' ? letters.toUpperCase()===round.answer :
    Array.isArray(letters)&&letters.join('')===round.answer;
}
const css=`
.ana-v2{width:100%;max-width:440px;margin:auto;display:flex;flex-direction:column;align-items:center;gap:14px;min-width:0}
.ana-v2 .ana-dots{display:flex;align-items:center;gap:7px;justify-content:center}
.ana-v2 .ana-dot{width:9px;height:9px;background:#d9d5e0;border-radius:20px;transition:width .15s,background .15s}
.ana-v2 .ana-dot.now{background:#75588a;width:25px}.ana-v2 .ana-dot.past{background:#75588a}
.ana-v2 .ana-clue{background:#f1e8f4;border:1px solid #e4d7ec;border-radius:16px;padding:13px 15px;text-align:center;width:100%;line-height:1.55}
.ana-v2 .ana-clue small{display:block;color:#705482;font-weight:800;font-size:.73rem;margin-bottom:4px;letter-spacing:.065em;text-transform:uppercase}
.ana-v2 .ana-clue strong{font-size:clamp(.9rem,4vw,1.05rem);font-weight:680;line-height:1.45;color:#412d55}
.ana-v2 .ana-slots,.ana-v2 .ana-bank{display:grid;grid-template-columns:repeat(var(--count),minmax(0,1fr));gap:5px;width:100%;align-items:center;max-width:390px}
.ana-v2 .ana-slot,.ana-v2 .ana-tile{min-width:0;min-height:44px;height:clamp(46px,12vw,57px);display:grid;place-items:center;border:1px solid #dcd0e3;border-radius:9px;font:800 clamp(1rem,5vw,1.55rem)/1 system-ui,sans-serif;color:#553b68;padding:0;user-select:none;touch-action:manipulation}
.ana-v2 .ana-slot{background:#f8f6fa;border-style:dashed;color:#a89bb0}.ana-v2 .ana-slot.filled{background:#eaddef;border-style:solid;color:#553b68}
.ana-v2 .ana-tile{background:#f8f3fa;box-shadow:0 2px 0 #e7dbe9;transition:transform .12s,background .12s}
.ana-v2 .ana-tile:active:not(:disabled){transform:translateY(2px);box-shadow:none;background:#eaddef}
.ana-v2 .ana-tile.used{color:transparent;border-color:transparent;box-shadow:none;background:#f1edf3;opacity:1}
.ana-v2 .ana-slot:disabled{opacity:1}.ana-v2 .ana-slots.solved .ana-slot{background:#dceee0;border:1px solid #a9ccae;color:#24563c}
.ana-v2 .ana-slot:focus-visible,.ana-v2 .ana-tile:focus-visible{outline:2px solid #75588a;outline-offset:1px}
.ana-v2 .ana-subtitle{font-size:.77rem;font-weight:650;color:#82738b;margin-bottom:-9px;align-self:flex-start;max-width:390px}
.ana-v2 .ana-status{width:100%;text-align:center;min-height:2.4em;font-size:.85rem;font-weight:650;line-height:1.5;color:#6b5b78;margin:0}
.ana-v2 .ana-status.wrong{color:#a63d43}.ana-v2 .ana-status.good{color:#23613f}
.ana-v2 .ana-tools{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;width:100%;margin:0 auto}
.ana-v2 .ana-tools .game-action{min-height:46px}.ana-v2 .ana-tools .primary-button{background:#75588a;border-color:#75588a}
@media(max-width:420px){.ana-v2 .ana-slots,.ana-v2 .ana-bank{grid-template-columns:repeat(var(--small-count),minmax(0,1fr))}}
@media(max-width:350px){.ana-v2 .ana-slots,.ana-v2 .ana-bank{gap:3px}.ana-v2 .ana-slot,.ana-v2 .ana-tile{border-radius:6px;font-size:clamp(.96rem,5vw,1.3rem)}}
@media(prefers-reduced-motion:reduce){.ana-v2 .ana-tile,.ana-v2 .ana-dot{transition:none}}
`;
function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}
function button(cls,text,fn){const e=el('button',cls,text);e.type='button';e.addEventListener('click',fn);return e;}

export const game={
 id:'anagrammi',title:'Anagrammi',subtitle:'Ricomponi le lettere',description:'Riordina le lettere e scopri le parole grazie ai loro indizi.',icon:'Aa',accent:'#75588a',category:'parole',
 create(container,ctx) {
  const {rounds}=generatePuzzle(ctx.seed,ctx.difficulty);
  const root=el('section','ana-v2');let roundIndex=0,selected=[],moves=0,errors=0,solvedRound=false,done=false,statusMessage='',tone='';
  const style=el('style');style.textContent=css;root.append(style);
  const note=el('p','game-note','Tocca le lettere per formare la parola dell’indizio. Tocca una lettera già inserita per toglierla.');root.append(note);
  const dots=el('div','ana-dots');root.append(dots);
  const clue=el('div','ana-clue'),clueCaption=el('small'),clueText=el('strong');clue.append(clueCaption,clueText);root.append(clue);
  root.append(el('div','ana-subtitle','La tua parola'));
  const slots=el('div','ana-slots');slots.setAttribute('role','group');slots.setAttribute('aria-label','Lettere della tua risposta');root.append(slots);
  root.append(el('div','ana-subtitle','Tocca le lettere'));
  const bank=el('div','ana-bank');bank.setAttribute('role','group');bank.setAttribute('aria-label','Lettere disponibili');root.append(bank);
  const status=el('p','ana-status');status.setAttribute('role','status');status.setAttribute('aria-live','polite');root.append(status);
  const tools=el('div','game-tools ana-tools');
  const clear=button('game-action','Svuota',()=>{if(solvedRound||done||!selected.length)return;selected=[];moves++;statusMessage='';tone='';render();});
  const check=button('primary-button','Verifica',submit);
  tools.append(clear,check);root.append(tools);
  let tileNodes=[],slotNodes=[];
  function prepare(){
    const round=rounds[roundIndex],count=round.letters.length;
    const columns=count>6?Math.min(6,Math.ceil(count/2)):count,smallColumns=count>5?Math.min(5,Math.ceil(count/2)):count;
    for(const node of [bank,slots]){node.style.setProperty('--count',columns);node.style.setProperty('--small-count',smallColumns);}
    bank.replaceChildren();slots.replaceChildren();tileNodes=[];slotNodes=[];
    for(let i=0;i<count;i++){
      const n=button('ana-tile',round.letters[i],()=>pick(i));tileNodes.push(n);bank.append(n);
      const s=button('ana-slot','',()=>remove(i));slotNodes.push(s);slots.append(s);
    }
    render();
  }
  function render(){
    const round=rounds[roundIndex];
    dots.replaceChildren(...rounds.map((_,i)=>el('span','ana-dot '+(i===roundIndex?'now':i<roundIndex?'past':''))));
    dots.setAttribute('aria-label',`Parola ${roundIndex+1} di ${rounds.length}`);
    clueCaption.textContent=`Indizio · ${round.letters.length} lettere`;clueText.textContent=round.clue;
    slots.classList.toggle('solved',solvedRound);
    tileNodes.forEach((b,i)=>{const used=selected.includes(i);b.classList.toggle('used',used);b.disabled=used||solvedRound||done;b.setAttribute('aria-label',`${round.letters[i]}, lettera ${i+1}${used?', utilizzata':''}`);});
    slotNodes.forEach((b,i)=>{const letter=selected[i]===undefined?'':round.letters[selected[i]];b.textContent=letter||'·';b.classList.toggle('filled',!!letter);b.disabled=(!letter)||solvedRound||done;b.setAttribute('aria-label',`Posizione ${i+1}: ${letter||'vuota'}${letter&&!solvedRound?', rimuovi lettera':''}`);});
    status.className='ana-status'+(tone?' '+tone:'');status.textContent=statusMessage || `Trovate ${roundIndex} di ${rounds.length} parole`;
    check.textContent=solvedRound?'Prossima parola →':'Verifica';check.disabled=done||(!solvedRound&&selected.length!==round.letters.length);clear.disabled=done||solvedRound||!selected.length;
  }
  function pick(i){if(done||solvedRound||selected.includes(i))return;selected.push(i);moves++;statusMessage='';tone='';render();}
  function remove(i){if(done||solvedRound||selected[i]===undefined)return;selected.splice(i,1);moves++;statusMessage='';tone='';render();}
  function submit(){
    if(done)return;
    if(solvedRound){roundIndex++;selected=[];solvedRound=false;statusMessage='';tone='';prepare();return;}
    const round=rounds[roundIndex];if(selected.length!==round.letters.length)return;
    moves++;
    if(!isSolved(round,selected.map(i=>round.letters[i]))) {errors++;ctx.feedback?.('wrong');tone='wrong';statusMessage='Non è la parola dell’indizio. Prova a riordinare le lettere.';render();return;}
    solvedRound=true;tone='good';statusMessage='✓ Parola corretta!';
    if(roundIndex===rounds.length-1){done=true;render();ctx.complete({moves,errors});return;}ctx.feedback?.('correct');render();
  }
  function onKey(event){if(done||solvedRound||event.ctrlKey||event.metaKey||event.altKey)return;const letter=event.key.toUpperCase();if(event.key==='Backspace'&&selected.length){event.preventDefault();remove(selected.length-1);}else if(/^[A-Z]$/.test(letter)){const i=rounds[roundIndex].letters.findIndex((v,i)=>v===letter&&!selected.includes(i));if(i>=0){event.preventDefault();pick(i);}}}
  root.addEventListener('keydown',onKey);container.replaceChildren(root);prepare();
  return ()=>{done=true;root.removeEventListener('keydown',onKey);root.remove();};
 }
};
