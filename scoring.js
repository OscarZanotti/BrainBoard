// Punteggio (provvisorio, Chalk Edition). Modulo puro condiviso da PWA e Worker: il server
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
export const SCORING_VERSION = 1;
const LEVEL_FACTOR = [.65,.8,1,1.35,1.65];
const BASE_SECONDS = Object.freeze({torri:35,orbita:100,circuito:65,bilancia:70,sentiero:65,nonogram:100,mosaico:80,sudoku:100,somma:100,serie:100,frazioni:100,eco:70,duo:90,lampo:65,anagrammi:100,lessico:90,alfabeto:110,corone:110,eclissi:100,riquadri:80,scala:90,filo:60});
export const HINT_LIMITS = Object.freeze(Object.fromEntries(Object.keys(BASE_SECONDS).map(id=>[id,['eco','mosaico','lampo','duo'].includes(id)?2:3])));
export function hintLimit(id){return HINT_LIMITS[id]??3;}
const clamp=(v,min,max)=>Math.max(min,Math.min(max,Number.isFinite(Number(v))?Number(v):min));
export function referenceSeconds(gameId,difficulty){return (BASE_SECONDS[gameId]||90)*(LEVEL_FACTOR[DIFFICULTIES.indexOf(difficulty)]??1);}
// Tempo minimo plausibile per una partita vinta: 2% del tempo di riferimento, almeno 1,5 s, e almeno 0,12 s
// per mossa. Volutamente largo: un giocatore esperto e veloce non deve mai essere scartato (QA 21/12/2026:
// la prima soglia, 5%, scartava un Nonogram vinto in 4,9 s, tempo possibile anche per una persona).
export function minPlausibleSeconds(gameId,difficulty,moves=0){return Math.max(1.5,Math.round(referenceSeconds(gameId,difficulty)*.02*10)/10,Math.round(.12*(Number(moves)||0)*10)/10);}
export function scoreResult(r,{legacy=false}={}){
 const seconds=referenceSeconds(r.gameId,r.difficulty);
 const accuracy=clamp(r.accuracy,0,100), time=clamp(r.time,0,604800), errors=clamp(r.errors,0,1000000);
 const hints=clamp(r.hints,0,hintLimit(r.gameId)), checks=clamp(r.checks,0,MAX_CHECKS);
 const precision=Math.round(500*accuracy/100), speed=Math.round(300*seconds/(seconds+time));
 const bonus=legacy?0:(errors===0?100:0)+(hints===0?100:0);
 const penalty=hints*75+Math.max(0,checks-(r.gameId==='bilancia'?1:0))*25+Math.min(150,errors*10);
 return {score:Math.max(0,Math.min(1000,Math.round(precision+speed+bonus-penalty))),precision,speed,bonus,penalty};
}
