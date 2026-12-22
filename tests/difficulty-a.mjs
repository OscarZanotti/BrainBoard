import assert from 'node:assert/strict';
import * as torri from '../games/torri.js';
import * as orbita from '../games/orbita.js';
import * as sentiero from '../games/sentiero.js';
import * as nonogram from '../games/nonogram.js';
import * as sudoku from '../games/sudoku.js';
import * as circuito from '../games/circuito.js';
import * as bilancia from '../games/bilancia.js';
import * as mosaico from '../games/mosaico.js';

for(let seed=0;seed<120;seed++)for(const difficulty of ['easy','normal','hard']){
 const tier=['easy','normal','hard'].indexOf(difficulty);
 const t=torri.generatePuzzle(seed,difficulty);
 assert.deepEqual(t,torri.generatePuzzle(seed,difficulty));
 assert.equal(t.allowed.length,[9,16,36][tier]);
 assert.equal(torri.countSolutions(t.allowed),1);
 assert(torri.isSolved(new Set(t.solution),t.allowed));
 const o=orbita.generatePuzzle(seed,difficulty);
 assert.deepEqual(o,orbita.generatePuzzle(seed,difficulty));
 assert.equal(o.givens.length,[9,16,36][tier]);
 assert.equal(orbita.countSolutions(o),1);
 assert(orbita.isSolved(o.solution,o));
 assert(o.givens.some(v=>!v));
 const p=sentiero.createPuzzle(seed,difficulty);
 assert.deepEqual(p,sentiero.createPuzzle(seed,difficulty));
 assert.equal(p.size,[5,5,6][tier]);
 assert.equal(p.checkpoints.length,[4,3,5][tier]); // v0.6 Chalk: Facile ha 4 segnali e tutte le caselle libere da visitare
 assert.equal(p.solution.length+p.blocked.length,p.size*p.size,'Chalk: every free cell is on the route');
 assert(sentiero.isSolved(p,p.solution));
 const n=nonogram.generatePuzzle(seed,difficulty);
 assert.deepEqual(n,nonogram.generatePuzzle(seed,difficulty));
 assert.equal(n.solution.length,[4,5,7][tier]);
 assert.equal(nonogram.countSolutions(n.rows,n.cols),1);
 const s=sudoku.generatePuzzle(seed,difficulty);
 assert.deepEqual(s,sudoku.generatePuzzle(seed,difficulty));
 assert.equal(s.solution.length,[4,4,6][tier]);
 assert.equal(sudoku.countSolutions(s.givens),1);
 assert.equal(sudoku.countSolutions(s.solution),1);
 assert(s.givens.flat().some(v=>!v));
 const c=circuito.createPuzzle(seed,difficulty);
 assert.deepEqual(c,circuito.createPuzzle(seed,difficulty));
 assert.equal(c.size,[3,4,5][tier]);
 assert(circuito.isSolved(c,c.solution));
 assert(!circuito.isSolved(c,c.initial));
 const b=bilancia.createPuzzle(seed,difficulty);
 assert.deepEqual(b,bilancia.createPuzzle(seed,difficulty));
 assert.equal(b.solution.length,[3,4,5][tier]);
 assert.equal(bilancia.countSolutions(b),1);
 assert(bilancia.isSolved(b,b.solution));
 const m=mosaico.createPuzzle(seed,difficulty);
 assert.deepEqual(m,mosaico.createPuzzle(seed,difficulty));
 assert.equal(m.size,[3,3,4][tier]);
 assert(!mosaico.isSolved(m,m.initial));
 let tiles=m.initial.slice(), swaps=0;
 for(let i=0;i<tiles.length;i++) if(tiles[i]!==m.target[i]){tiles=mosaico.swapTiles(tiles,i,tiles.indexOf(m.target[i]));swaps++;}
 if(tier<2) assert.equal(swaps,[2,4][tier]); else assert(swaps>=8,'hard: many misplaced tiles (v0.6 Chalk: 12 tiles shuffled)');
 assert(mosaico.isSolved(m,tiles));
}
console.log('PASS: 2,880 puzzle variants across eight games and three difficulties.');

// v0.6: i percorsi di gioco nel DOM sostitutivo (prima 24, tre livelli) sono sostituiti da
// tests/gameplay-five-levels.mjs (85 percorsi, 17 giochi × 5 livelli, regole Chalk).
