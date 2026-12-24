import assert from 'node:assert/strict';
import {DIFFICULTIES,scoreResult} from '../scoring.js';
const ids=['torri','orbita','sentiero','nonogram','sudoku','circuito','bilancia','mosaico','somma','serie','frazioni','eco','duo','lampo','anagrammi','lessico','alfabeto','corone','eclissi','riquadri','scala','filo'];
const modules=Object.fromEntries(await Promise.all(ids.map(async id=>[id,await import('../games/'+id+'.js')])));
class Element{
 constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.dataset={};this.events={};this.style={setProperty:(k,v)=>this.style[k]=v};this.attributes={};this.className="";this.disabled=false;this.textContent="";this.classList={remove:(...a)=>a.forEach(k=>this.classList.toggle(k,false)),add:(...args)=>{for(const a of args)this.classList.toggle(a,true)},toggle:(value,forced)=>{const s=new Set(this.className.split(/\s+/).filter(Boolean));const next=forced??!s.has(value);next?s.add(value):s.delete(value);this.className=[...s].join(' ');return next},contains:x=>this.className.split(/\s+/).includes(x)}}
 append(...nodes){for(const node of nodes)this.appendChild(node)}
 appendChild(node){this.children.push(node);node.parent=this;return node;}
 replaceChildren(...nodes){this.children=[];this.append(...nodes)}
 remove(){if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this)}
 setAttribute(name,value){this.attributes[name]=String(value)}
 addEventListener(name,fn){this.events[name]=fn}
 removeEventListener(name){delete this.events[name]}
 click(){if(!this.disabled)this.events.click?.({target:this})}
 querySelectorAll(s){return this.children.flatMap(x=>[...(s.startsWith('.')&&x.classList.contains(s.slice(1))?[x]:[]),...x.querySelectorAll(s)])}
 getAttribute(k){return this.attributes[k]??null} removeAttribute(k){delete this.attributes[k]}
 focus(){}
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
globalThis.document={createElement:tag=>new Element(tag),createTextNode:value=>{const e=new Element("span");e.textContent=value;return e;}};

// Drive the actual game modules through their DOM click handlers. Timers are
// virtual so memory sequences can be tested without waiting four seconds.
let timers=new Map(),seq=0;
globalThis.setTimeout=(f,delay)=>{timers.set(++seq,{f,delay});return seq;};
globalThis.clearTimeout=i=>timers.delete(i);
function advanceTimers(delay){for(const [i,t] of [...timers])if(t.delay===delay){timers.delete(i);t.f();}}
for(const id of ids)for(const difficulty of DIFFICULTIES){
 const m=modules[id],seed=42,puzzle=(m.generatePuzzle||m.createPuzzle)(seed,difficulty);
 const root=new Element('main');let result,hint,checks=0;
 const cleanup=m.game.create(root,{seed,difficulty,complete:r=>result=r,feedback:()=>{},setHint:f=>hint=f,verify:()=>++checks<=5,remainingChecks:()=>5-checks,remainingHints:()=>3});
 assert.equal(typeof hint,'function',id+' hint');
 const all=s=>root.querySelectorAll(s),click=(s,i=0)=>{const a=all(s);assert(a[i],id+' '+difficulty+' missing '+s+' '+i);a[i].click();};
 switch(id){
 case 'torri':for(const i of puzzle.solution)click('.torri-cell',i);break;
 case 'orbita':for(let i=0;i<puzzle.solution.length;i++)if(!puzzle.givens[i]){click('.orbita-select',puzzle.solution[i]-1);click('.orbita-cell',i);}break;
 case 'sentiero':for(const i of puzzle.solution.slice(1))click('.sp-cell',i);break;
 case 'nonogram':for(const [i,v] of puzzle.solution.flat().entries())if(v)click('.ng-cell',i);break;
 case 'sudoku':
   {const i=puzzle.givens.flat().indexOf(0);click('.sd-cell',i);click('.sd-notes');click('.sd-key',0);assert(all('.sd-pencil-notes').length>0);click('.sd-notes');}
   for(const [i,v] of puzzle.solution.flat().entries())if(!puzzle.givens.flat()[i]){click('.sd-cell',i);click('.sd-key',v-1);}break;
 case 'circuito':for(let i=0;i<puzzle.solution.length;i++){let mask=puzzle.initial[i];while(mask!==puzzle.solution[i]){mask=m.rotate(mask);click('.circ-cell',i);}}break;
 case 'bilancia':{const order=puzzle.solution.map((_,i)=>i).sort((a,b)=>puzzle.solution[b]-puzzle.solution[a]);order.forEach((v,i)=>{click('.scale-token',v);click('.scale-place',i===0?0:2*i-1);});assert(!result,'must confirm');const button=all('.big').find(b=>b.querySelector('.word-t')?.textContent==='Verifica');assert(button);button.click();assert.equal(checks,1);break;}
 case 'mosaico':{advanceTimers(6500);let tiles=puzzle.initial.slice();for(let i=0;i<tiles.length;i++)if(tiles[i]!==puzzle.target[i]){let j=tiles.indexOf(puzzle.target[i],i+1);if(j<0)j=tiles.indexOf(puzzle.target[i]);click('.mos-button',i);click('.mos-button',j);tiles=m.swapTiles(tiles,i,j);}break;}
 case 'somma':for(const r of puzzle.rounds)for(const i of r.solution)click('.smp-tile',i);break;
 case 'serie':for(const r of puzzle.rounds)click('.srp-choice',r.choices.indexOf(r.answer));break;
 case 'frazioni':for(const r of puzzle.rounds)click('.frp-choice',r.solution);break;
 case 'eco':for(const round of puzzle){click('.ecp-ctl');advanceTimers(4000);for(const i of round)click('.ecp-cell',i);}break;
 case 'duo':puzzle.forEach((c,i)=>{const j=puzzle.findIndex((_,j)=>m.isPair(puzzle,i,j));if(j>i){click('.duo-tile',i);click('.duo-tile',j);}});break;
 case 'lampo':for(const round of puzzle){click('.lampo-cell',round.target);advanceTimers(380);}break;
 case 'anagrammi':puzzle.rounds.forEach((r,ri)=>{let used=new Set();for(const char of r.answer){const i=r.letters.findIndex((v,i)=>v===char&&!used.has(i));used.add(i);click('.ana-tile',i);}if(ri<puzzle.rounds.length-1)click('.ana-check');});break;
 case 'lessico':puzzle.rounds.forEach((r,ri)=>{click('.lex-option',r.options.indexOf(r.answer));if(ri<puzzle.rounds.length-1)click('.lex-next');});break;
 case 'corone':for(const i of puzzle.solution){click('.cr-cell',i);click('.cr-cell',i);}break;
 case 'eclissi':puzzle.solution.forEach((v,i)=>{if(!puzzle.givens[i])for(let k=0;k<v;k++)click('.ec-cell',i);});break;
 case 'riquadri':for(const q of puzzle.solution){click('.rq-cell',q.r*puzzle.size+q.c);click('.rq-cell',(q.r+q.h-1)*puzzle.size+q.c+q.w-1);}break;
 case 'scala':for(const r of puzzle.rungs){click('.sc-tile',r.at);click('.sc-key',r.keys.indexOf(r.letter));}break;
 case 'filo':puzzle.rounds.forEach((r,ri)=>{click('.fl-option',r.options.indexOf(r.answer));if(ri<puzzle.rounds.length-1)click('.fl-more');});break;
 case 'alfabeto':puzzle.rounds.forEach((r,ri)=>{r.answer.forEach((w,i)=>{click('.alf-option',r.options.indexOf(w));click('.alf-slot',i);});if(ri<puzzle.rounds.length-1)click('.alf-next',1);});break;
 }
 assert(result,id+' '+difficulty+' not completed');
 assert.equal(result.errors,0,id+' '+difficulty+' errors on correct sequence');
 cleanup?.();timers.clear();
}
console.log('PASS: 110 complete game paths, hint registration, automatic completion and Sudoku notes.');
