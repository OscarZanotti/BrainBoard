import assert from 'node:assert/strict';
import * as circuito from '../games/circuito.js';
import * as bilancia from '../games/bilancia.js';
import * as mosaico from '../games/mosaico.js';

const variants = [new Set(),new Set(),new Set()];
for(let seed=0;seed<1000;seed++){
  const c=circuito.createPuzzle(seed);
  assert.deepEqual(c,circuito.createPuzzle(seed));
  assert(c.solution.filter(Boolean).length>=7);
  assert(circuito.isSolved(c,c.solution));
  assert(!circuito.isSolved(c,c.initial));
  const solved=c.initial.slice();
  for(let i=0;i<solved.length;i++){
    let rotations=0;
    while(solved[i]!==c.solution[i]&&rotations++<4) solved[i]=circuito.rotate(solved[i]);
    assert.equal(solved[i],c.solution[i]);
  }
  assert(circuito.isSolved(c,solved));
  assert.equal(circuito.energizedCells(c,solved).size,c.solution.filter(Boolean).length);
  variants[0].add(JSON.stringify(c.initial));

  const b=bilancia.createPuzzle(seed);
  assert.deepEqual(b,bilancia.createPuzzle(seed));
  assert.equal(b.clues.length,3);
  assert.equal(bilancia.countSolutions(b),1);
  assert(bilancia.isSolved(b,b.solution));
  assert(!bilancia.isSolved(b,[1,1,1,1]));
  assert(b.clues.every(clue=>bilancia.clueSatisfied(clue,b.solution)));
  variants[1].add(JSON.stringify(b.clues));

  const m=mosaico.createPuzzle(seed);
  assert.deepEqual(m,mosaico.createPuzzle(seed));
  assert.equal(new Set(m.target).size,9);
  assert.equal(new Set(m.initial).size,9);
  assert.equal(mosaico.countMatches(m,m.initial),1);
  assert(!mosaico.isSolved(m,m.initial));
  let tiles=m.initial.slice(),swaps=0;
  for(let i=0;i<tiles.length;i++)if(tiles[i]!==m.target[i]){
    const before=mosaico.countMatches(m,tiles);
    tiles=mosaico.swapTiles(tiles,i,tiles.indexOf(m.target[i]));
    assert(mosaico.countMatches(m,tiles)>before);swaps++;
  }
  assert.equal(swaps,4);
  assert(mosaico.isSolved(m,tiles));
  variants[2].add(JSON.stringify(m.initial));
}
assert(variants.every(s=>s.size>40),'Each game must offer many variant boards');
console.log(`PASS: 3000 cases, original deterministic logic puzzles; ${variants.map(s=>s.size).join('/')} distinct boards and clues (Circuito/Bilancia/Mosaico).`);
