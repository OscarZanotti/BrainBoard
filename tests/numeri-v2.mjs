import assert from 'node:assert/strict';
import * as somma from '../games/somma.js';
import * as serie from '../games/serie.js';
import * as frazioni from '../games/frazioni.js';

for (let seed=0; seed<1000; seed++) {
  for (const module of [somma,serie,frazioni]) {
    const puzzle=module.generatePuzzle(seed);
    assert.deepEqual(puzzle,module.generatePuzzle(seed),'seed reproducibility');
    assert.equal(module.game.category,'numeri');
  }

  const sum=somma.generatePuzzle(seed);
  assert.equal(sum.rounds.length,4);
  for (const round of sum.rounds) {
    assert.equal(round.values.length,8);
    assert.equal(new Set(round.values).size,8);
    assert.ok(round.count===2||round.count===3);
    assert.ok(somma.isRoundSolved(round,round.solution));
    assert.equal(somma.isRoundSolved(round,Array(round.count).fill(round.solution[0])),false);
    assert.equal(somma.isRoundSolved(round,[...round.solution.slice(1),999]),false);
    assert.equal(somma.isRoundSolved(round,[]),false);
  }
  assert.ok(somma.isSolved(sum,sum.rounds.map(r=>r.solution)));
  assert.equal(somma.isSolved(sum,sum.rounds.map(()=>[])),false);

  const seq=serie.generatePuzzle(seed);
  assert.equal(seq.rounds.length,5);
  for (const round of seq.rounds) {
    assert.equal(round.sequence.filter(v=>v===null).length,1);
    assert.equal(round.sequence[round.missingIndex],null);
    assert.equal(round.choices.length,4);
    assert.equal(new Set(round.choices).size,4);
    assert.equal(round.choices.filter(c=>serie.isRoundSolved(round,c)).length,1);
    const values=round.sequence.map(v=>v===null?round.answer:v);
    const diffs=values.slice(1).map((v,i)=>v-values[i]);
    if (['increase','decrease'].includes(round.type)) assert.ok(diffs.every(d=>d===diffs[0]));
    if (round.type==='alternate') assert.ok(diffs.every((d,i)=>d===diffs[i%2]));
    if (round.type==='double') assert.ok(values.slice(1).every((v,i)=>v===values[i]*2));
    if (round.type==='stairs') assert.ok(diffs.every((d,i)=>d===diffs[0]+i));
  }
  assert.ok(serie.isSolved(seq,seq.rounds.map(r=>r.answer)));

  const frac=frazioni.generatePuzzle(seed);
  assert.equal(frac.rounds.length,5);
  for (const round of frac.rounds) {
    assert.equal(round.choices.length,3);
    assert.equal(round.choices.filter((_,i)=>frazioni.isRoundSolved(round,i)).length,1);
    assert.ok(frazioni.isRoundSolved(round,round.solution));
    assert.equal(frazioni.isRoundSolved(round,999),false);
    for(const f of [round.target,...round.choices]) {
      assert.ok(Number.isInteger(f.n)&&Number.isInteger(f.d)&&f.n>0&&f.n<f.d&&f.d<=10);
    }
    for(let i=0;i<round.choices.length;i++)for(let j=i+1;j<round.choices.length;j++) {
      assert.equal(frazioni.equivalent(round.choices[i],round.choices[j]),false);
    }
  }
  assert.ok(frazioni.isSolved(frac,frac.rounds.map(r=>r.solution)));
}
console.log('PASS: 3000 puzzle deterministici numerici, 14000 turni e validazione delle soluzioni.');
