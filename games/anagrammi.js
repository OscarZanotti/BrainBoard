import { paper, wordButton, later, css, h, el, ink, raw, Pen, hashStr, material, canDraw } from '../ui/kit.js';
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
  const easy=['beginner','easy'].includes(difficulty),hard=['hard','expert'].includes(difficulty);
  const pool=easy?WORDS.filter(([word])=>word.length<=5):hard?ADVANCED_WORDS:WORDS;
  return {rounds:shuffle(pool,r).slice(0,difficulty==='beginner'?1:easy?2:difficulty==='expert'?5:hard?4:3).map(([answer,clue])=>{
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
// Interfaccia a matita del quaderno. La logica sopra (parole, generatore, validatore) è invariata.
// Le lettere sono tessere di carta ritagliate e scritte a mano; la risposta si scrive a matita
// nelle caselle del quaderno. Disegni in SVG 100×100 con tratto che non si deforma.
const STYLE = `
.anap .pp-board{aspect-ratio:auto;container-type:inline-size;min-height:0;display:flex;flex-direction:column;align-items:center;gap:12px}
.anap .ana-head{width:100%;display:flex;justify-content:space-between;align-items:baseline;gap:8px;padding:0 4px;font:calc(16px*var(--note-k))/1 var(--f-note);color:var(--ink-soft)}
.anap .ana-dots{display:flex;gap:6px;align-items:center}
.anap .ana-dot{width:4px;height:17px;border-radius:2px;background:var(--faint);transform:rotate(7deg)}
.anap .ana-dot.past{background:var(--ai)}.anap .ana-dot.now{background:var(--ink)}
.anap .ana-clue{position:relative;width:100%;box-sizing:border-box;margin:0;padding:6px 10px 10px 18px;text-align:left;font:calc(17px*var(--num-k,1)*.95)/1.4 var(--f-body);color:var(--ink);text-wrap:balance}
.anap .ana-clue svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none}
.anap svg path{vector-effect:non-scaling-stroke}
.anap .ana-slots,.anap .ana-bank{display:grid;grid-template-columns:repeat(var(--count),minmax(0,56px));justify-content:center;gap:5px;width:100%}
.anap .ana-slot,.anap .ana-tile{position:relative;min-width:0;height:52px;display:grid;place-items:center;padding:0;font:var(--title-w) calc(27px*var(--title-k))/1 var(--f-title);touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.anap .ana-slot svg,.anap .ana-tile svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none}
.anap .ana-slot span,.anap .ana-tile span{position:relative}
.anap .ana-slot{color:var(--ink)}
.anap .ana-slots.solved .ana-slot{color:var(--ai)}
.anap .ana-slot:disabled{opacity:1;cursor:default}
.anap .ana-tile{color:var(--ink);transform:rotate(var(--rot,0deg))}
.anap .ana-tile:not(:disabled):active{transform:rotate(var(--rot,0deg)) translateY(2px) scale(.96)}
.anap .ana-tile.used span{visibility:hidden}
.anap .ana-tile.used svg{opacity:.2}
.anap .ana-tile:disabled{opacity:1;cursor:default}
.anap .ana-slot:focus-visible,.anap .ana-tile:focus-visible{outline:2px dashed var(--ink);outline-offset:1px}
.anap .ana-gap{height:2px}
.anap .ana-tools{display:flex;justify-content:center;align-items:center;gap:14px;flex-wrap:wrap}
@media (max-width:370px){.anap .ana-slots,.anap .ana-bank{gap:3px}.anap .ana-slot,.anap .ana-tile{height:48px}}
`;

function svgBox(parent) {
  const s = el('svg', { viewBox: '0 0 100 100', preserveAspectRatio: 'none', 'aria-hidden': 'true' });
  if (parent.prepend) parent.prepend(s); else parent.append(s);
  return s;
}
const pathOf = pts => 'M' + pts.map(([x, y]) => x.toFixed(1) + ' ' + y.toFixed(1)).join('L') + 'Z';
/** campitura secondo il materiale: tratteggio a pastello, acquerello, evidenziatore */
function tint(g, poly, pen, o = {}) {
  const m = material(), color = o.color || 'var(--a)';
  if (m.fill === 'hatch') raw(g, pen.hatch(poly, { angle: o.angle ?? -38, gap: o.gap ?? 7, zigzag: true, inset: 1 }), { color, w: 1.1, opacity: o.opacity ?? 0.6 });
  else if (m.fill === 'wash') el('path', { d: pathOf(poly.map(([x, y]) => [x + pen.rand(-2, 2), y + pen.rand(-2, 2)])), fill: color, opacity: 0.25 }, g);
  else pen.hatch(poly, { angle: o.angle ?? -4, gap: 30, inset: 2 }).split('M').filter(Boolean)
    .forEach(d => raw(g, 'M' + d, { color, w: o.mw ?? 16, opacity: 0.45, cap: 'butt', blend: 'multiply' }));
}

export const game={
 id:'anagrammi',title:'Anagrammi',subtitle:'Ricomponi le lettere',description:'Riordina le lettere e scopri le parole grazie ai loro indizi.',icon:'Aa',accent:'#75588a',category:'parole',
 create(container,ctx) {
  css('anagrammi', STYLE);
  const {rounds}=generatePuzzle(ctx.seed,ctx.difficulty);
  let roundIndex=0,selected=[],moves=0,errors=0,solvedRound=false,done=false,statusMessage='',tone='',wrongShown=false;
  const p=paper(container,{cls:'anap',category:'parole',note:'Tocca le lettere per scrivere la parola dell’indizio. Tocca una lettera scritta per toglierla.'});
  const head=h('div','ana-head'),caption=h('span','ana-caption'),dots=h('span','ana-dots');head.append(caption,dots);
  const clue=h('p','ana-clue');
  const slots=h('div','ana-slots',null,{role:'group','aria-label':'Lettere della tua risposta'});
  const bank=h('div','ana-bank',null,{role:'group','aria-label':'Lettere disponibili'});
  p.board.append(head,clue,slots,h('div','ana-gap'),bank);
  const tools=h('div','ana-tools');
  const clear=wordButton('svuota','ana-clear',{cls:'small ana-clear'});
  const check=wordButton('verifica','ana-check',{cls:'ana-check'});
  clear.setAttribute('aria-label','Svuota la risposta');
  clear.addEventListener('click',()=>{if(solvedRound||done||!selected.length)return;selected=[];moves++;statusMessage='';tone='';render();});
  check.addEventListener('click',submit);
  tools.append(clear,check);p.tools.append(tools);
  let tileNodes=[],slotNodes=[],slotState=[],clueSvg=null;
  const label=(b,t)=>{const s=b.querySelector?.('.word-t');if(s)s.textContent=t;else b.textContent=t;};
  function prepare(){
    const round=rounds[roundIndex],count=round.letters.length;
    const columns=count<=7?count:Math.ceil(count/2);
    for(const node of [bank,slots])node.style.setProperty('--count',String(columns));
    bank.replaceChildren();slots.replaceChildren();tileNodes=[];slotNodes=[];slotState=[];
    for(let i=0;i<count;i++){
      const n=h('button','ana-tile',null,{type:'button'});n.append(h('span','',round.letters[i]));
      n.style.setProperty('--rot',((hashStr('ana'+ctx.seed+roundIndex+i)%60)/10-3).toFixed(1)+'deg');
      n.addEventListener('click',()=>pick(i));tileNodes.push(n);bank.append(n);
      const s=h('button','ana-slot',null,{type:'button'});const st=h('span','');s.append(st);s.letterNode=st;
      s.addEventListener('click',()=>remove(i));slotNodes.push(s);slots.append(s);slotState.push(null);
    }
    if(canDraw())tileNodes.forEach((n,i)=>{
      const sv=svgBox(n),pen=new Pen(material().pen,'tile'+roundIndex+i);
      el('path',{d:pathOf([[8,8],[93,6],[95,92],[6,94]]),fill:'var(--paper)',stroke:'none'},sv);
      ink(sv,pen.line(12,96,97,93,{passes:1,j:.4}),{opacity:.35,scale:2.2});
      ink(sv,pen.line(97,12,96,93,{passes:1,j:.4}),{opacity:.35,scale:2.2});
      ink(sv,pen.rect(7,7,87,86,{passes:1,j:.6}),{scale:1.05,opacity:.9});
    });
    clueSvg?.remove?.();clueSvg=null;
    if(canDraw()){
      clueSvg=svgBox(clue);const pen=new Pen(material().pen,'clue'+roundIndex);
      ink(clueSvg,pen.line(1,4,1,96,{passes:1,j:.4}),{color:'var(--ai)',scale:1.6,opacity:.75});
      ink(clueSvg,pen.line(4,99,70,98,{passes:1,j:.5}),{color:'var(--ink-soft)',scale:1,opacity:.45});
    }
    render();
  }
  function paintSlot(i,state){
    if(slotState[i]===state)return;slotState[i]=state;
    const b=slotNodes[i];b.querySelector?.('svg')?.remove();
    if(!canDraw())return;
    const sv=svgBox(b),pen=new Pen(material().pen,'slot'+roundIndex+i);
    if(state==='ok')tint(sv,[[6,8],[94,8],[94,90],[6,90]],pen,{angle:-50,gap:11,opacity:.35});
    if(state==='ok'&&i===slotNodes.length-1)ink(sv,pen.check(78,-18,34),{color:'var(--ai)',scale:1.6});
    if(state==='bad'&&i===slotNodes.length-1)ink(sv,pen.cross(92,0,9,{w:1.2}),{color:'var(--red)',scale:1.6});
    ink(sv,pen.rect(6,8,88,84,{passes:1,j:.5}),{opacity:.28,scale:.9});
    const col=state==='bad'?'var(--red)':state==='next'?'var(--ai)':state==='ok'?'var(--ai)':'var(--ink-soft)';
    if(state==='bad')ink(sv,pen.curve([[12,90],[30,84],[50,92],[70,84],[88,90]],{passes:1,j:.4}),{color:col,scale:1.6});
    else ink(sv,pen.line(12,88,88,88,{passes:1,j:.5}),{color:col,scale:state==='next'?2.2:1.4,opacity:state===''?.6:1});
  }
  function render(){
    const round=rounds[roundIndex];
    dots.replaceChildren(...rounds.map((_,i)=>h('span','ana-dot '+(i===roundIndex?'now':i<roundIndex?'past':''))));
    dots.setAttribute('aria-label',`Parola ${roundIndex+1} di ${rounds.length}`);
    caption.textContent=`indizio ${roundIndex+1}/${rounds.length} · ${round.letters.length} lettere`;
    setClue(round.clue);
    slots.classList.toggle('solved',solvedRound);
    tileNodes.forEach((b,i)=>{const used=selected.includes(i);b.classList.toggle('used',used);b.disabled=used||solvedRound||done;b.setAttribute('aria-label',`${round.letters[i]}, lettera ${i+1}${used?', utilizzata':''}`);});
    const full=selected.length===round.letters.length;
    slotNodes.forEach((b,i)=>{
      const letter=selected[i]===undefined?'':round.letters[selected[i]];
      b.letterNode.textContent=letter;b.classList.toggle('filled',!!letter);
      b.disabled=(!letter)||solvedRound||done;
      b.setAttribute('aria-label',`Posizione ${i+1}: ${letter||'vuota'}${letter&&!solvedRound?', rimuovi lettera':''}`);
      paintSlot(i,solvedRound?'ok':i===selected.length?'next':letter?'filled':'');
    });
    p.say(statusMessage || `Trovate ${roundIndex} di ${rounds.length} parole`, tone==='wrong');
    label(check,solvedRound?'prossima parola →':'verifica');check.setAttribute('aria-label',solvedRound?'Prossima parola':'Verifica la parola');
    check.disabled=done||(!solvedRound&&(selected.length!==round.letters.length||(ctx.remainingChecks?.()??1)===0));clear.disabled=done||solvedRound||!selected.length;
    check.hidden=done;
    later(()=>check.ring());
  }
  let clueText=null;
  function setClue(t){if(!clueText){clueText=h('span','ana-clue-t');clue.append(clueText);}clueText.textContent=t;}
  function pick(i){if(done||solvedRound||selected.includes(i))return;selected.push(i);moves++;statusMessage='';tone='';wrongShown=false;const round=rounds[roundIndex];if(isSolved(round,selected.map(i=>round.letters[i]))){submit(true);return;}render();}
  function remove(i){if(done||solvedRound||selected[i]===undefined)return;selected.splice(i,1);moves++;statusMessage='';tone='';wrongShown=false;render();}
  function submit(auto=false){
    if(done)return;
    if(solvedRound){roundIndex++;selected=[];solvedRound=false;statusMessage='';tone='';wrongShown=false;prepare();return;}
    const round=rounds[roundIndex];if(selected.length!==round.letters.length)return;
    if(auto!==true){if(ctx.verify?.()===false)return;moves++;}
    if(!isSolved(round,selected.map(i=>round.letters[i]))) {errors++;ctx.feedback?.('wrong');tone='wrong';wrongShown=true;const n=selected.filter((v,i)=>round.letters[v]===round.answer[i]).length;statusMessage=`${n} di ${round.letters.length} lettere nella posizione giusta. ${ctx.remainingChecks?.()??0} verifiche rimaste.`;render();return;}
    solvedRound=true;tone='good';statusMessage='Parola corretta!';wrongShown=false;
    if(roundIndex===rounds.length-1){done=true;statusMessage='Tutte le parole ritrovate!';render();ctx.complete({moves,errors});return;}ctx.feedback?.('correct');render();
  }
  function onKey(event){if(done||solvedRound||event.ctrlKey||event.metaKey||event.altKey)return;const letter=event.key.toUpperCase();if(event.key==='Backspace'&&selected.length){event.preventDefault();remove(selected.length-1);}else if(event.key==='Enter'&&selected.length===rounds[roundIndex].letters.length){event.preventDefault();submit();}else if(/^[A-Z]$/.test(letter)){const i=rounds[roundIndex].letters.findIndex((v,i)=>v===letter&&!selected.includes(i));if(i>=0){event.preventDefault();pick(i);}}}
  ctx.setHint?.(()=>{if(done||solvedRound)return false;const round=rounds[roundIndex],i=round.answer.split('').findIndex((v,i)=>v!==round.letters[selected[i]]);if(i<0)return false;p.say(`In posizione ${i+1} va la lettera ${round.answer[i]}.`);return true;});
  p.root.addEventListener('keydown',onKey);prepare();
  return ()=>{done=true;p.root.removeEventListener?.('keydown',onKey);p.destroy();};
 }
};
