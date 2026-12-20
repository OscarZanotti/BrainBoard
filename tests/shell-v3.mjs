import assert from 'node:assert/strict';
const store=new Map(), listeners=new Map(), windowEvents=new Map(), elements=new Map();
const classes=()=>({add(){},remove(){},toggle(){}});
class FakeElement {
  constructor(){this.innerHTML='';this.textContent='';this.dataset={};this.attributes=new Map();this.classList=classes();this.value='';this.events=new Map();this.style={setProperty:(k,v)=>this.attributes.set(k,v),removeProperty:k=>this.attributes.delete(k)};}
  addEventListener(type,fn){this.events.set(type,fn)}
  setAttribute(k,v){this.attributes.set(k,String(v));}
  getAttribute(k){return this.attributes.get(k)??null;}
  removeAttribute(k){this.attributes.delete(k);}
  querySelector(){return new FakeElement()}
  querySelectorAll(){return []}
  focus(){}
}
const el=selector=>{if(!elements.has(selector))elements.set(selector,new FakeElement());return elements.get(selector)};
globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)};
globalThis.document={documentElement:el('html'),querySelector:el,querySelectorAll:()=>[],getElementById:id=>el('#'+id),addEventListener:(type,fn)=>{if(!listeners.has(type))listeners.set(type,[]);listeners.get(type).push(fn);}};
let hash='';globalThis.location={get hash(){return hash},set hash(value){hash=String(value).startsWith('#')?String(value):'#'+value}};
globalThis.window={addEventListener:(kind,cb)=>windowEvents.set(kind,cb),scrollTo:()=>{},scrollY:0};
globalThis.history={replaceState(_a,_b,url){location.hash=url;}};
const app=el('#app');
const navigate=route=>{location.hash=route;windowEvents.get('hashchange')?.()};
const click=(dataset)=>{const b=new FakeElement();b.dataset=dataset;for(const listener of listeners.get('click')||[])listener({target:{closest:selector=>selector==='button'?b:null},isTrusted:false});return b;};
await import('../app.js');
assert.match(app.innerHTML,/category-mosaic/);assert.match(app.innerHTML,/0\/17/);
const groups={logica:['torri','orbita','circuito','bilancia'],visuale:['sentiero','nonogram','mosaico'],numeri:['sudoku','somma','serie','frazioni'],memoria:['eco','duo','lampo'],parole:['anagrammi','lessico','alfabeto']};
for(const [id,games] of Object.entries(groups)){
 assert.match(app.innerHTML,new RegExp('data-nav="category/'+id+'"'));
 navigate('category/'+id);
 for(const game of games)assert.match(app.innerHTML,new RegExp('data-play="'+game+'"'));
 navigate('home');
}
navigate('category/memoria');click({play:'lampo',mode:'practice'});assert.equal(location.hash,'#practice/lampo');navigate('practice/lampo');for(const level of ['easy','normal','hard'])assert.match(app.innerHTML,new RegExp('data-difficulty="'+level+'"'));assert.doesNotMatch(app.innerHTML,/id="timer"/,'timer started before selecting a level');
const data=await import('../data.js');
navigate('category/memoria');let heart=click({favorite:'lampo'});assert.equal(heart.getAttribute('aria-pressed'),'true');assert.deepEqual(data.getFavorites(),['lampo']);
navigate('favorites');assert.match(app.innerHTML,/data-play="lampo"/);assert.doesNotMatch(app.innerHTML,/data-play="torri"/);click({favorite:'lampo'});assert.deepEqual(data.getFavorites(),[]);assert.match(app.innerHTML,/empty-state/);
const today=new Date(),date=n=>{const d=new Date(today);d.setDate(d.getDate()+n);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const yesterday=date(-1);navigate('calendar/'+yesterday);assert.match(app.innerHTML,/calendar-grid/);assert.match(app.innerHTML,new RegExp('data-date="'+yesterday+'"'));
const r=data.saveResult({gameId:'lampo',date:yesterday,mode:'daily',difficulty:'normal',moves:6,errors:1,time:40,accuracy:83});
navigate('calendar/'+yesterday);assert.match(app.innerHTML,new RegExp('data-result="'+r.id+'"'));
navigate('play/lampo/daily/normal/'+yesterday);assert.equal(location.hash,'#result/lampo/'+r.id);assert.match(app.innerHTML,/83%/);assert.equal(data.getResults().length,1);
navigate('home');assert.match(app.innerHTML,/0\/17/,'archive result not counted in today');
navigate('settings');assert.match(app.innerHTML,/Colore delle pedine/);click({theme:'lavender'});assert.equal(data.getSettings().theme,'lavender');assert.equal(el('html').getAttribute('data-theme'),'lavender');
click({setting:'motion'});assert.equal(data.getSettings().motion,false);assert.equal(el('html').getAttribute('data-motion'),'off');
click({setting:'music'});assert.equal(data.getSettings().music,true);
data.setProfile('<img src=x onerror=alert(1)>');navigate('profile');assert.match(app.innerHTML,/Tempo medio/);assert.match(app.innerHTML,/Per gioco/);assert.match(app.innerHTML,/Per categoria/);assert.doesNotMatch(app.innerHTML,/<img src=x onerror=alert/);
navigate('ranking');for(const id of Object.values(groups).flat())assert.match(app.innerHTML,new RegExp('<option value="'+id+'"'));
navigate('unknown');assert.match(app.innerHTML,/category-mosaic/);
console.log('PASS v0.3 — category navigation, favorites, archive date, daily result idempotence, settings, profile escaping, analytics and ranking (DOM stub).');
