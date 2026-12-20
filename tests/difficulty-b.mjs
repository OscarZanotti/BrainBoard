import assert from 'node:assert/strict';
import * as sum from '../games/somma.js';
import * as series from '../games/serie.js';
import * as fraction from '../games/frazioni.js';
import * as echo from '../games/eco.js';
import * as pairs from '../games/duo.js';
import * as flash from '../games/lampo.js';
import * as letters from '../games/anagrammi.js';
import * as vocabulary from '../games/lessico.js';
import * as alphabetical from '../games/alfabeto.js';

const games = [sum,series,fraction,echo,pairs,flash,letters,vocabulary,alphabetical];
const profile={
  easy:{sum:3,tiles:6,seq:3,frac:3,echo:[2,3],grid:9,pairs:4,flash:3,side:3,ana:2,lex:3,options:3,alf:2,sort:3},
  normal:{sum:4,tiles:8,seq:5,frac:5,echo:[3,4,5],grid:9,pairs:6,flash:5,ana:3,lex:5,options:4,alf:3},
  hard:{sum:6,tiles:12,seq:7,frac:7,echo:[5,7,9,10],grid:16,pairs:8,flash:7,side:5,ana:4,lex:7,options:6,alf:4,sort:6}
};

for(let seed=0;seed<500;seed++){
  for(const [difficulty,p] of Object.entries(profile)){
    for(const g of games){
      assert.deepEqual(g.generatePuzzle(seed,difficulty),g.generatePuzzle(seed,difficulty),'seed determinism: '+g.game.id);
      if(difficulty==='normal')assert.deepEqual(g.generatePuzzle(seed,difficulty),g.generatePuzzle(seed),'legacy default: '+g.game.id);
    }
    const a=sum.generatePuzzle(seed,difficulty);
    assert.equal(a.rounds.length,p.sum);
    assert.ok(sum.isSolved(a,a.rounds.map(r=>r.solution)));
    a.rounds.forEach(r=>{
      assert.equal(r.values.length,p.tiles);assert.equal(new Set(r.values).size,p.tiles);assert.ok(sum.isRoundSolved(r,r.solution));
      assert.ok(r.count===(difficulty==='easy'?2:r.count)&&r.count<=4);
    });

    const b=series.generatePuzzle(seed,difficulty);
    assert.equal(b.rounds.length,p.seq);
    assert.ok(series.isSolved(b,b.rounds.map(r=>r.answer)));
    b.rounds.forEach(r=>{
      assert.equal(r.sequence.filter(x=>x===null).length,1);
      assert.ok(r.choices.length>=3&&new Set(r.choices).size===r.choices.length);
      assert.equal(r.choices.filter(x=>series.isRoundSolved(r,x)).length,1);
      const full=r.sequence.map(x=>x===null?r.answer:x),differences=full.slice(1).map((v,i)=>v-full[i]);
      if(r.type==='fibonacci')assert.ok(full.slice(2).every((v,i)=>v===full[i]+full[i+1]));
      if(r.type==='multiplyadd')assert.ok(full.slice(1).map((v,i)=>v-2*full[i]).every((v,_,x)=>v===x[0]));
      if(r.type==='stairs')assert.ok(differences.every((v,i)=>v===differences[0]+i));
      if(r.type==='triangular')assert.ok(differences.every((v,i)=>v===differences[0]*(i+1)));
      if(r.type==='interleave')assert.equal(full[2]-full[0],full[4]-full[2]),assert.equal(full[3]-full[1],full[5]-full[3]);
    });

    const c=fraction.generatePuzzle(seed,difficulty);
    assert.equal(c.rounds.length,p.frac);
    assert.ok(fraction.isSolved(c,c.rounds.map(r=>r.solution)));
    c.rounds.forEach(r=>{
      assert.equal(r.choices.length,difficulty==='easy'?2:difficulty==='hard'?4:3);
      assert.equal(r.choices.filter((_,i)=>fraction.isRoundSolved(r,i)).length,1);
      for(const f of [r.target,...r.choices])assert.ok(f.n>0&&f.n<f.d);
      r.choices.forEach((f,i)=>assert.ok(!r.choices.slice(i+1).some(g=>fraction.equivalent(f,g))));
    });

    const d=echo.generatePuzzle(seed,difficulty);
    assert.deepEqual(d.map(r=>r.length),p.echo);
    d.forEach(r=>{assert.equal(new Set(r).size,r.length);assert.ok(r.every(i=>i>=0&&i<p.grid));assert.ok(echo.isSolved(r,r));});

    const e=pairs.generatePuzzle(seed,difficulty);
    assert.equal(e.length,2*p.pairs);
    const matches=[];
    e.forEach((card,i)=>{const j=e.findIndex((_,j)=>pairs.isPair(e,i,j));assert.ok(j>=0);assert.equal(e.filter((_,j)=>pairs.isPair(e,i,j)).length,1);if(i<j)matches.push([i,j]);});
    assert.ok(pairs.isSolved(e,matches));

    const f=flash.generatePuzzle(seed,difficulty);
    assert.equal(f.length,p.flash);
    f.forEach(r=>{
      if(p.side)assert.equal(r.side,p.side);
      assert.equal(r.cells.length,r.side**2);assert.equal(r.cells.filter(c=>c.sign===r.odd.sign).length,1);
    });
    assert.ok(flash.isSolved(f,f.map(r=>r.target)));

    const g=letters.generatePuzzle(seed,difficulty);
    assert.equal(g.rounds.length,p.ana);
    g.rounds.forEach(r=>{
      assert.equal([...r.answer].sort().join(''),[...r.letters].sort().join(''));assert.notEqual(r.letters.join(''),r.answer);
      assert.ok(letters.isSolved(r,r.answer));
      if(difficulty==='easy')assert.ok(r.answer.length<=5);
      if(difficulty==='hard')assert.ok(r.answer.length>=8);
    });

    const h=vocabulary.generatePuzzle(seed,difficulty);
    assert.equal(h.rounds.length,p.lex);
    h.rounds.forEach(r=>{
      const group=(difficulty==='hard'?vocabulary.ADVANCED_GROUPS:vocabulary.GROUPS).find(x=>x[0]===r.category);
      assert.equal(r.options.length,p.options);assert.equal(new Set(r.options).size,p.options);
      assert.equal(r.options.filter(w=>vocabulary.isSolved(r,w)).length,1);assert.ok(group[2].includes(r.answer));assert.ok(r.options.filter(w=>w!==r.answer).every(w=>group[1].includes(w)));
    });

    const j=alphabetical.generatePuzzle(seed,difficulty);
    assert.equal(j.rounds.length,p.alf);
    j.rounds.forEach(r=>{
      if(p.sort)assert.equal(r.options.length,p.sort);assert.equal(new Set(r.options).size,r.options.length);
      assert.ok(alphabetical.isSolved(r,alphabetical.sortWords(r.options)));
      assert.ok(!alphabetical.isSolved(r,r.options));
    });
  }
}
console.log('PASS: 13.500 puzzle (9 giochi × 3 difficoltà × 500 seed), coerenza, determinismo e soluzioni.');
