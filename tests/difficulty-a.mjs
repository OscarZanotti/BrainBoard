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
 assert.equal(p.checkpoints.length,[2,3,5][tier]);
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
 assert.equal(swaps,[2,4,15][tier]);
 assert(mosaico.isSolved(m,tiles));
}
console.log('PASS: 2,880 puzzle variants across eight games and three difficulties.');

// A small DOM substitute exercises every module’s real create and click handlers,
// independent of browser layout.
class Element{
 constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.dataset={};this.events={};this.style={setProperty:(k,v)=>this.style[k]=v};this.attributes={};this.className="";this.disabled=false;this.textContent="";this.classList={add:(...args)=>{for(const a of args)this.classList.toggle(a,true)},toggle:(value,forced)=>{const s=new Set(this.className.split(/\s+/).filter(Boolean));const next=forced??!s.has(value);next?s.add(value):s.delete(value);this.className=[...s].join(' ');return next},contains:x=>this.className.split(/\s+/).includes(x)}}
 append(...nodes){for(const node of nodes)this.appendChild(node)}
 appendChild(node){this.children.push(node);node.parent=this;return node;}
 replaceChildren(...nodes){this.children=[];this.append(...nodes)}
 remove(){if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this)}
 setAttribute(name,value){this.attributes[name]=String(value)}
 addEventListener(name,fn){this.events[name]=fn}
 removeEventListener(name){delete this.events[name]}
 click(){if(!this.disabled)this.events.click?.({target:this})}
 querySelectorAll(s){return this.children.flatMap(x=>[...(s.startsWith('.')&&x.classList.contains(s.slice(1))?[x]:[]),...x.querySelectorAll(s)])}
 querySelector(s){return this.querySelectorAll(s)[0]??null}
 set innerHTML(html){
   this.children=[];
   const stack=[this];for(const match of html.replace(/<style>[\s\S]*?<\/style>/g,'').matchAll(/<(\/?)(\w+)([^>]*)>/g)){
    const [,closing,tag,attrs]=match;
    if(closing){if(stack.length>1)stack.pop();continue;}
    const node=new Element(tag);
    for(const a of attrs.matchAll(/([\w-]+)="([^"]*)"/g)){
      const [,key,value]=a;
      if(key==='class')node.className=value;
      else if(key.startsWith('data-'))node.dataset[key.slice(5)]=value;
      else node.setAttribute(key,value);
    }
    stack.at(-1).appendChild(node);
    if(!['br','img','input','hr','meta','link'].includes(tag))stack.push(node);
   }
 }
}
globalThis.document={createElement:tag=>new Element(tag)};
for(const id of ['torri','orbita','sentiero','nonogram','sudoku','circuito','bilancia','mosaico'])
for(const difficulty of ['easy','normal','hard']){
 const m={torri,orbita,sentiero,nonogram,sudoku,circuito,bilancia,mosaico}[id];
 const seed=42,puzzle=(m.generatePuzzle||m.createPuzzle)(seed,difficulty);
 let result, feedback=[];
 const root=new Element('main');
 const dispose=m.game.create(root,{seed,difficulty,complete:r=>result=r,feedback:k=>feedback.push(k)});
 const all=s=>root.querySelectorAll(s),click=(s,i=0)=>all(s)[i].click();
 switch(id){
    case 'torri':
      for(let i of puzzle.solution)click('.torri-cell',i);
      break;
    case 'orbita':
      for(let i=0;i<puzzle.solution.length;i++) if(!puzzle.givens[i]){
        click('.orbita-select',puzzle.solution[i]-1);click('.orbita-cell',i);
      }
      break;
    case 'sentiero':
      for(let i of puzzle.solution.slice(1))click('.sp-cell',i);
      break;
    case 'nonogram':
      for(let [i,v] of puzzle.solution.flat().entries())if(v)click('.ng-cell',i);
      break;
    case 'sudoku':
      for(let [i,v] of puzzle.solution.flat().entries())if(!puzzle.givens.flat()[i]){
        click('.sd-cell',i);click('.sd-key',v-1);
      }
      break;
    case 'circuito':
      for(let i=0;i<puzzle.solution.length;i++){
        let mask=puzzle.initial[i];
        while(mask!==puzzle.solution[i]){mask=m.rotate(mask);click('.circ-cell',i);}
      }
      click('.circ-check');
      break;
    case 'bilancia':
      for(let [i,v] of puzzle.solution.entries())click('.bil-choice',i*puzzle.solution.length+v-1);
      click('.bil-check');
      break;
    case 'mosaico':{
      let tiles=puzzle.initial.slice();
      for(let i=0;i<tiles.length;i++)if(tiles[i]!==puzzle.target[i]){
        const j=tiles.indexOf(puzzle.target[i]);click('.mos-button',i);click('.mos-button',j);
        tiles=m.swapTiles(tiles,i,j);
      }
      break;
    }
 }
 assert(result, id+' '+difficulty+' no completion');
 assert.equal(result.errors,0,id+' '+difficulty+' errors on correct sequence');
 dispose?.();

}

console.log("PASS: 24 complete gameplay paths (DOM substitute, all three difficulties).");
