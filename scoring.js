// Punteggio. Modulo puro condiviso da PWA e Worker: il server
// ricalcola il punteggio con questa stessa funzione e non si fida di quello del client.
// Non protegge da risultati inventati (serve la validazione completa, roadmap): solo plausibilità.
export const DIFFICULTIES = Object.freeze(['beginner','easy','normal','hard','expert']);
export const LEVELS = Object.freeze({beginner:'Principiante',easy:'Facile',normal:'Normale',hard:'Difficile',expert:'Esperto'});
// Livelli numerati da 1 a 5; gli id testuali restano quelli salvati nei risultati.
export const levelNumber = id => DIFFICULTIES.indexOf(id) + 1 || 3;
export const levelName = id => levelNumber(id) + ' · ' + (LEVELS[id] || LEVELS.normal);
// Sfida del giorno: un livello da 1 a 5 a caso ma uguale per tutti, ricavato da data e gioco.
// Prima di DAILY_LEVELS_FROM le sfide restano «normali», così l'archivio non cambia.
export const DAILY_LEVELS_FROM = '2026-12-24';
export function dailyDifficulty(gameId, date) {
  if (typeof date !== 'string' || date < DAILY_LEVELS_FROM) return 'normal';
  let n = 2166136261;
  for (const c of 'livello|' + gameId + '|' + date) n = Math.imul(n ^ c.charCodeAt(0), 16777619);
  n ^= n >>> 15; n = Math.imul(n, 0x2c1b3c6d); n ^= n >>> 12; n = Math.imul(n, 0x297a2d39); n ^= n >>> 15;
  return DIFFICULTIES[(n >>> 0) % 5];
}
export const MAX_CHECKS = 5;
// Versione delle regole di gioco: 1 = fino al quaderno v0.4, 2 = Chalk Edition (nuove regole, 5 livelli).
export const RULES_VERSION = 2;
// Versione del punteggio: 0 = risultati più vecchi, 1 = precisione + velocità + bonus (fino alla v0.7),
// 2 = si parte da 1000 e si perdono punti (v0.8). Versioni diverse non si confrontano nei record.
export const SCORING_VERSION = 2;
export const START_SCORE = 1000, MIN_SCORE = 50, CLEAN_BONUS = 100, MAX_SCORE = START_SCORE + CLEAN_BONUS;
export const ERROR_COST = 30, HINT_STEP = 20, CHECK_COST = 25;
const REFERENCE_COST = 500; // punti persi chiudendo esattamente nel tempo di riferimento
export const MAX_HINTS = 999; // indizi illimitati: solo un tetto tecnico per i dati salvati
/** costo del prossimo indizio dopo averne usati n: 20, 40, 60… */
export const nextHintCost = used => HINT_STEP * (used + 1);
// Giochi che non segnalano ogni errore durante la partita (rivelerebbe la soluzione): si contano alla fine.
export const SILENT_ERRORS = Object.freeze(['sudoku','nonogram','orbita','alfabeto','mosaico']);
const LEVEL_FACTOR = [.65,.8,1,1.35,1.65];
const BASE_SECONDS = Object.freeze({torri:35,orbita:100,circuito:65,bilancia:70,sentiero:65,nonogram:100,mosaico:80,sudoku:100,somma:100,serie:100,frazioni:100,eco:70,duo:90,lampo:65,anagrammi:100,lessico:90,alfabeto:110,corone:110,eclissi:100,riquadri:80,scala:90,filo:60,
 // v0.12: stime, da ritarare con tempi reali
 codice:110,mine:100,travaso:110,indagine:170,incastro:110,specchi:100,ponti:110,parcheggio:80,simmetria:60,rotazioni:70,bersaglio:130,piramide:100,cifrario:170,linea:50,orologi:80,fusione:60,mappa:60,manca:70,indietro:50,bicchieri:50,scatola:70,racconto:70,ritratto:70,segreta:120,intreccio:100,cruciverba:170,contrari:60,proverbi:50});
export const HINT_LIMITS = Object.freeze(Object.fromEntries(Object.keys(BASE_SECONDS).map(id=>[id,['eco','mosaico','lampo','duo'].includes(id)?2:3])));
export function hintLimit(id){return HINT_LIMITS[id]??3;}
const clamp=(v,min,max)=>Math.max(min,Math.min(max,Number.isFinite(Number(v))?Number(v):min));
const baseReference=(gameId,difficulty)=>(BASE_SECONDS[gameId]||90)*(LEVEL_FACTOR[DIFFICULTIES.indexOf(difficulty)]??1);
// Eccezioni dove il livello cambia la scala del puzzle: il Sudoku esperto è un 9×9 con circa 47 caselle vuote, gli altri
// livelli sono 4×4 e 6×6. Con il fattore comune (165 s) quasi ogni partita finiva al minimo. I 600 s sono una stima, da
// ritarare con tempi reali. Il punteggio si ricalcola dai dati salvati, quindi vale anche per le partite già giocate (v0.8+).
const REFERENCE_OVERRIDES=Object.freeze({sudoku:Object.freeze({expert:600})});
export function referenceSeconds(gameId,difficulty){return REFERENCE_OVERRIDES[gameId]?.[difficulty]??baseReference(gameId,difficulty);}
// Tempo minimo plausibile per una partita vinta: 2% del tempo di riferimento, almeno 1,5 s, e almeno 0,12 s
// per mossa. Volutamente largo: un giocatore esperto e veloce non deve mai essere scartato (QA 21/12/2026:
// la prima soglia, 5%, scartava un Nonogram vinto in 4,9 s, tempo possibile anche per una persona).
export function minPlausibleSeconds(gameId,difficulty,moves=0){return Math.max(1.5,Math.round(referenceSeconds(gameId,difficulty)*.02*10)/10,Math.round(.12*(Number(moves)||0)*10)/10);}
const freeChecks=id=>id==='bilancia'?1:0; // in Bilancia una verifica è obbligatoria per finire
/** costi della partita (punteggio 2); `live` è il punteggio mostrato mentre si gioca, senza bonus */
export function scoreCosts(r){
 const time=Math.round(clamp(r.time,0,604800)*1000)/1000, hints=clamp(r.hints,0,MAX_HINTS);
 const timeCost=Math.round(REFERENCE_COST*time/referenceSeconds(r.gameId,r.difficulty));
 const hintCost=HINT_STEP*hints*(hints+1)/2, errorCost=ERROR_COST*clamp(r.errors,0,1000000);
 const checkCost=CHECK_COST*Math.max(0,clamp(r.checks,0,MAX_CHECKS)-freeChecks(r.gameId));
 return {timeCost,hintCost,errorCost,checkCost,live:Math.max(MIN_SCORE,START_SCORE-timeCost-hintCost-errorCost-checkCost)};
}
export function scoreResult(r,{legacy=false}={}){
 if(r.scoringVersion===2){
  const {live,...costs}=scoreCosts(r), clean=clamp(r.hints,0,MAX_HINTS)===0&&clamp(r.errors,0,1000000)===0, bonus=clean?CLEAN_BONUS:0;
  return {score:live+bonus,...costs,bonus,clean};
 }
 const seconds=baseReference(r.gameId,r.difficulty); // punteggi precedenti: restano com'erano
 const accuracy=clamp(r.accuracy,0,100), time=clamp(r.time,0,604800), errors=clamp(r.errors,0,1000000);
 const hints=clamp(r.hints,0,hintLimit(r.gameId)), checks=clamp(r.checks,0,MAX_CHECKS);
 const precision=Math.round(500*accuracy/100), speed=Math.round(300*seconds/(seconds+time));
 const bonus=legacy?0:(errors===0?100:0)+(hints===0?100:0);
 const penalty=hints*75+Math.max(0,checks-freeChecks(r.gameId))*25+Math.min(150,errors*10);
 return {score:Math.max(0,Math.min(1000,Math.round(precision+speed+bonus-penalty))),precision,speed,bonus,penalty};
}
