import assert from 'node:assert/strict';
import {DIFFICULTIES,scoreResult,scoreCosts,referenceSeconds,nextHintCost} from '../scoring.js';
import {dailyDifficulty,DAILY_LEVELS_FROM,levelName,levelNumber} from '../scoring.js';
import {checkResult} from '../worker/validate.js'; // v0.6: il validatore vero del Worker (demo-progress.js rimosso)
const ids=['torri','orbita','sentiero','nonogram','sudoku','circuito','bilancia','mosaico','somma','serie','frazioni','eco','duo','lampo','anagrammi','lessico','alfabeto','corone','eclissi','riquadri','scala','filo'];
const modules=Object.fromEntries(await Promise.all(ids.map(async id=>[id,await import('../games/'+id+'.js')])));
for(const id of ids)for(const d of DIFFICULTIES)for(let seed=0;seed<30;seed++){
  const m=modules[id],gen=m.generatePuzzle||m.createPuzzle,p=gen(seed,d);
  assert.deepEqual(p,gen(seed,d),id+' deterministic '+d);
  switch(id){
    case 'torri':assert.equal(m.countSolutions(p.allowed),1);assert(m.isSolved(new Set(p.solution),p.allowed));break;
    case 'orbita':assert.equal(m.countSolutions(p),1);assert(m.isSolved(p.solution,p));break;
    case 'sentiero':assert(m.isSolved(p,p.solution),id+' '+d+' '+seed);assert.equal(p.solution.length+p.blocked.length,p.size*p.size);break;
    case 'nonogram':assert.equal(m.countSolutions(p.rows,p.cols),1);break;
    case 'sudoku':assert.equal(m.countSolutions(p.givens),1);assert.equal(m.countSolutions(p.solution),1);break;
    case 'circuito':assert(m.isSolved(p,p.solution),id+' '+d+' '+seed);assert(!m.isSolved(p,p.initial));break;
    case 'bilancia':{const order=p.solution.map((_,i)=>i).sort((a,b)=>p.solution[b]-p.solution[a]);assert.equal(m.countSolutions(p),1);assert(m.solvedScales(p,order));assert(!m.solvedScales(p,order.reverse()));break;}
    case 'mosaico':assert(m.isSolved(p,p.target));assert(!m.isSolved(p,p.initial));break;
    case 'somma':assert(m.isSolved(p,p.rounds.map(r=>r.solution)));break;
    case 'serie':assert(m.isSolved(p,p.rounds.map(r=>r.answer)));break;
    case 'frazioni':assert(m.isSolved(p,p.rounds.map(r=>r.solution)));break;
    case 'eco':p.forEach(r=>assert(m.isSolved(r,r)));break;
    case 'duo':{const pairs=[];p.forEach((card,i)=>{const j=p.findIndex((_,j)=>m.isPair(p,i,j));assert(j>=0);if(j>i)pairs.push([i,j]);});assert(m.isSolved(p,pairs));break;}
    case 'lampo':assert(m.isSolved(p,p.map(r=>r.target)));break;
    case 'anagrammi':p.rounds.forEach(r=>assert(m.isSolved(r,r.answer)));break;
    case 'lessico':p.rounds.forEach(r=>assert(m.isSolved(r,r.answer)));break;
    case 'corone':assert.equal(m.countSolutions(p.zones),1);assert(m.isSolved(new Set(p.solution),p.zones));assert.equal(new Set(p.zones).size,p.size);assert.equal(p.size,5+DIFFICULTIES.indexOf(d));break;
    case 'eclissi':assert.equal(m.countSolutions(p),1);assert(m.isSolved(p.solution,p));assert(p.givens.every((v,i)=>!v||v===p.solution[i]));break;
    case 'riquadri':assert.equal(m.countSolutions(p),1);assert(m.isSolved(p.solution,p));break;
    case 'scala':p.rungs.forEach((r,i)=>{assert(m.isSolved(r.from,r.answer,r.answer));assert(r.keys.includes(r.letter));assert.equal(new Set(r.keys).size,r.keys.length);assert.equal(r.from,i?p.rungs[i-1].answer:p.start);});assert.equal(new Set([p.start,...p.rungs.map(r=>r.answer)]).size,p.rungs.length+1);break;
    case 'filo':p.rounds.forEach(r=>{assert(r.options.includes(r.answer));assert.equal(new Set(r.options).size,r.options.length);assert.equal(r.words.length,5);assert(m.isSolved(r,r.answer));});break;
    case 'alfabeto':p.rounds.forEach(r=>assert(m.isSolved(r,m.sortWords(r.options))));break;
  }
}
// Livello del giorno: deterministico, da 1 a 5, ben distribuito; prima della v0.7 l'archivio resta «normale».
assert.deepEqual(DIFFICULTIES.map(levelNumber),[1,2,3,4,5]);assert.equal(levelName('expert'),'5 · Esperto');
{
 const seen=Object.fromEntries(DIFFICULTIES.map(d=>[d,0])), day=n=>new Date(Date.UTC(2026,11,24+n)).toISOString().slice(0,10);
 for(const id of ids)for(let n=0;n<200;n++){const d=dailyDifficulty(id,day(n));assert.equal(d,dailyDifficulty(id,day(n)));seen[d]++;}
 for(const d of DIFFICULTIES)assert(seen[d]>ids.length*200*.17&&seen[d]<ids.length*200*.23,'level spread '+JSON.stringify(seen));
 for(const id of ids)assert.equal(dailyDifficulty(id,'2026-12-23'),'normal');assert.equal(DAILY_LEVELS_FROM,'2026-12-24');
}
const r={gameId:'torri',difficulty:'normal',accuracy:100,time:30,errors:0,checks:0,hints:0};
const score=x=>scoreResult({...r,...x}).score;
assert(score({})>score({time:60}));assert(score({})>score({hints:1}));assert(score({})>score({errors:1}));assert(score({})>score({checks:1}));assert(score({})>score({accuracy:90}));assert(score({})<=1000);
// Punteggio 2 (v0.8): 1000 a scalare; 500 punti persi al tempo di riferimento, indizi 20·40·60, errori 30, minimo 50, bonus 100.
{
 const s2=x=>scoreResult({...r,scoringVersion:2,...x});
 // Sudoku esperto (9×9): 10 minuti senza aiuti valgono quanto il riferimento degli altri giochi, 15 minuti non sono al minimo; le partite col vecchio punteggio non cambiano
 assert.deepEqual([300,600,900].map(time=>s2({gameId:'sudoku',difficulty:'expert',time}).score),[850,600,350]);
 assert.equal(referenceSeconds('sudoku','hard'),135);
 assert.equal(scoreResult({gameId:'sudoku',difficulty:'expert',time:165,errors:0,accuracy:100,hints:0,checks:0,scoringVersion:1}).speed,150);
 for(const id of ids)for(const d of DIFFICULTIES)assert.equal(s2({gameId:id,difficulty:d,time:referenceSeconds(id,d)}).score,600,id+' '+d);
 assert.equal(s2({time:0}).score,1100);assert.equal(s2({time:0,checks:1}).score,1075);assert.equal(s2({time:0,checks:1,gameId:'bilancia'}).score,1100);
 assert.deepEqual([0,1,2].map(nextHintCost),[20,40,60]);assert.deepEqual([1,2,3].map(hints=>s2({time:0,hints}).hintCost),[20,60,120]);
 const e=s2({time:0,errors:2});assert.deepEqual([e.score,e.clean,e.bonus],[940,false,0]);
 assert.equal(s2({time:9999,errors:50,hints:80}).score,50);assert.equal(s2({time:9999}).score,150);
 assert.equal(scoreCosts({...r,time:17.5}).live,750);assert.equal(s2({time:17.5,errors:0,hints:1}).score,730);
}
const valid={...r,id:'example',date:'2026-12-21',mode:'practice',difficulty:'expert',moves:10,createdAt:'2026-12-21T15:00:00Z',hints:2,checks:3,scoringVersion:1};
const now=new Date('2026-12-21T16:00:00Z'), ok=checkResult({...valid,rulesVersion:2},now);
assert(ok.ok);{const v2=checkResult({...valid,rulesVersion:2,scoringVersion:2,hints:40},now);assert(v2.ok);assert.equal(v2.row.score,50);assert.equal(checkResult({...valid,rulesVersion:2,scoringVersion:2,hints:1000},now).reason,'assists');}assert.equal(ok.row.hints,2);assert.equal(ok.row.score,scoreResult(valid).score);
assert.equal(checkResult({...valid,rulesVersion:2,hints:4},now).reason,'assists');assert.equal(checkResult({...valid,rulesVersion:2,checks:6},now).reason,'assists');
const later=new Date('2027-01-10T12:00:00Z');
for(const id of ids){const date='2027-01-05',level=dailyDifficulty(id,date),base={...valid,gameId:id,date,mode:'daily',rulesVersion:2,time:200,hints:0,createdAt:'2027-01-05T10:00:00Z'};
 for(const d of DIFFICULTIES)assert.equal(checkResult({...base,difficulty:d},later).ok,d===level||d==='normal',id+' '+d);}
console.log('PASS: 3300 generated puzzles across 22 games and 5 levels; scoring and sync validation.');
