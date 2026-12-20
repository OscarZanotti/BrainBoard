import assert from 'node:assert/strict';
import * as ana from '../games/anagrammi.js';
import * as lex from '../games/lessico.js';
import * as alf from '../games/alfabeto.js';
const variation=[new Set(),new Set(),new Set()];
for (let seed=0;seed<500;seed++){
  const a=ana.generatePuzzle(seed);
  assert.deepEqual(a,ana.generatePuzzle(seed));assert.equal(a.rounds.length,3);
  assert.equal(new Set(a.rounds.map(r=>r.answer)).size,3);
  variation[0].add(JSON.stringify(a));
  for (const r of a.rounds){
    assert.equal([...r.answer].sort().join(''),[...r.letters].sort().join(''));
    assert.notEqual(r.letters.join(''),r.answer);
    assert(r.clue.length>0);
    const used=new Set();
    const solution=[...r.answer].map(ch=>{const i=r.letters.findIndex((v,i)=>v===ch&&!used.has(i));assert(i>=0);used.add(i);return r.letters[i];});
    assert(ana.isSolved(r,solution));assert(!ana.isSolved(r,r.letters));
  }
  const l=lex.generatePuzzle(seed);
  assert.deepEqual(l,lex.generatePuzzle(seed));assert.equal(l.rounds.length,5);
  assert.equal(new Set(l.rounds.map(r=>r.category)).size,5);
  variation[1].add(JSON.stringify(l));
  for(const r of l.rounds){
    const g=lex.GROUPS.find(g=>g[0]===r.category);
    assert(g);
    assert.equal(new Set(r.options).size,4);
    assert.equal(r.options.filter(w=>lex.isSolved(r,w)).length,1);
    assert(r.options.filter(w=>w!==r.answer).every(w=>g[1].includes(w)));
    assert(g[2].includes(r.answer));assert(!g[1].includes(r.answer));
  }
  const z=alf.generatePuzzle(seed);assert.deepEqual(z,alf.generatePuzzle(seed));assert.equal(z.rounds.length,3);
  assert.equal(new Set(z.rounds.map(r=>r.category)).size,3);
  variation[2].add(JSON.stringify(z));
  for(const [i,r] of z.rounds.entries()){
    assert.equal(r.options.length,i===0?4:5);assert.equal(new Set(r.options).size,r.options.length);
    assert(!alf.isSolved(r,r.options));
    const path=[];
    for(const word of [...r.options].sort((a,b)=>a.localeCompare(b,'it')))path.push(word);
    assert(alf.isSolved(r,path));assert.deepEqual(path,r.answer);
  }
}
variation.forEach(set=>assert(set.size>400));
console.log('PASS: 1.500 sfide deterministiche di parole (5.500 round); soluzione e varietà verificate.');
