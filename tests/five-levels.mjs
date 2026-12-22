import assert from 'node:assert/strict';
import {DIFFICULTIES,scoreResult} from '../scoring.js';
import {checkResult} from '../worker/validate.js'; // v0.6: il validatore vero del Worker (demo-progress.js rimosso)
const ids=['torri','orbita','sentiero','nonogram','sudoku','circuito','bilancia','mosaico','somma','serie','frazioni','eco','duo','lampo','anagrammi','lessico','alfabeto'];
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
    case 'alfabeto':p.rounds.forEach(r=>assert(m.isSolved(r,m.sortWords(r.options))));break;
  }
}
const r={gameId:'torri',difficulty:'normal',accuracy:100,time:30,errors:0,checks:0,hints:0};
const score=x=>scoreResult({...r,...x}).score;
assert(score({})>score({time:60}));assert(score({})>score({hints:1}));assert(score({})>score({errors:1}));assert(score({})>score({checks:1}));assert(score({})>score({accuracy:90}));assert(score({})<=1000);
const valid={...r,id:'example',date:'2026-12-21',mode:'practice',difficulty:'expert',moves:10,createdAt:'2026-12-21T15:00:00Z',hints:2,checks:3,scoringVersion:1};
const now=new Date('2026-12-21T16:00:00Z'), ok=checkResult({...valid,rulesVersion:2},now);
assert(ok.ok);assert.equal(ok.row.hints,2);assert.equal(ok.row.score,scoreResult(valid).score);
assert.equal(checkResult({...valid,rulesVersion:2,hints:4},now).reason,'assists');assert.equal(checkResult({...valid,rulesVersion:2,checks:6},now).reason,'assists');
console.log('PASS: 2550 generated puzzles across 17 games and 5 levels; scoring and sync validation.');
