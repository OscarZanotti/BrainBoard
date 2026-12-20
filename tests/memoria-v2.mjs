import assert from 'node:assert/strict';
import * as eco from '../games/eco.js';
import * as duo from '../games/duo.js';
import * as lampo from '../games/lampo.js';

for (let seed=0;seed<500;seed++) {
  const e = eco.generatePuzzle(seed);
  assert.deepEqual(e,eco.generatePuzzle(seed));
  assert.deepEqual(e.map(seq=>seq.length),[3,4,5]);
  for (const sequence of e) {
    assert.equal(new Set(sequence).size,sequence.length);
    assert.ok(sequence.every(x=>Number.isInteger(x)&&x>=0&&x<9));
    const prefix = [];
    for (const cell of sequence) {
      assert.equal(eco.isCorrectNext(sequence,prefix,(cell+1)%9),false);
      assert.equal(eco.isCorrectNext(sequence,prefix,cell),true);
      prefix.push(cell);
    }
    assert.ok(eco.isSolved(sequence,prefix));
    assert.equal(eco.isSolved(sequence,prefix.slice(0,-1)),false);
    assert.equal(eco.isCorrectNext(sequence,prefix,prefix[0]),false);
  }

  const d = duo.generatePuzzle(seed);
  assert.deepEqual(d,duo.generatePuzzle(seed));
  assert.equal(d.length,12);
  assert.equal(new Set(d.map(c=>c.id)).size,6);
  const solved = [];
  const counted = new Set();
  for(let i=0;i<d.length;i++) {
    if (counted.has(i)) continue;
    const match = d.findIndex((_,j)=>duo.isPair(d,i,j));
    assert.ok(match>=0);
    assert.equal(d.filter((_,j)=>duo.isPair(d,i,j)).length,1);
    assert.equal(duo.isPair(d,i,i),false);
    assert.equal(duo.isPair(d,i,-1),false);
    assert.equal(duo.isPair(d,i,d.findIndex(v=>v.id!==d[i].id)),false);
    solved.push([i,match]);
    counted.add(i);
    counted.add(match);
  }
  assert.ok(duo.isSolved(d,solved));
  assert.equal(duo.isSolved(d,solved.slice(1)),false);
  assert.equal(duo.isSolved(d,Array(6).fill(solved[0])),false);
  
  const l = lampo.generatePuzzle(seed);
  assert.deepEqual(l,lampo.generatePuzzle(seed));
  assert.deepEqual(l.map(r=>r.side),[3,3,4,4,4]);
  for(const round of l){
    assert.equal(round.cells.length,round.side**2);
    assert.equal(round.cells.filter(c=>c.sign===round.odd.sign).length,1);
    assert.equal(round.cells.filter(c=>c.sign===round.base.sign).length,round.side**2-1);
    assert.notEqual(round.odd.sign,round.base.sign);
    assert.ok(lampo.isCorrect(round, round.cells.findIndex(c=>c.sign!==round.base.sign)));
    assert.equal(lampo.isCorrect(round,(round.target+1)%round.cells.length),false);
  }
  assert.ok(lampo.isSolved(l,l.map(r=>r.target)));
  assert.equal(lampo.isSolved(l,l.map(r=>(r.target+1)%r.cells.length)),false);
}
for (const mod of [eco,duo,lampo]) {
  assert.equal(mod.game.category,'memoria');
  assert.equal(typeof mod.game.create,'function');
}
console.log('PASS: Eco, Duo e Lampo — 500 seed deterministici per gioco, soluzioni e validatori (1.500 puzzle).');
