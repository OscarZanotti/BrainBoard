import assert from 'node:assert/strict';
import {readFile,readdir,access} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import vm from 'node:vm';

// Dependency-free release checks. Run from any working directory with Node >=20.
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const expected=['torri','orbita','sentiero','nonogram','sudoku','circuito','bilancia','mosaico','somma','serie','frazioni','eco','duo','lampo','anagrammi','lessico','alfabeto'];
const file=path=>readFile(resolve(root,path),'utf8');
const imported=Object.create(null);
const source=await file('app.js');
const found=[...source.matchAll(/import\s*\{[^}]*\}\s*from\s*['"]\.\/games\/([^'"/]+)\.js['"]/g)].map(m=>m[1]);
assert.equal(new Set(found).size,expected.length,'app.js must import all 17 distinct games');
assert.deepEqual([...new Set(found)].sort(),[...expected].sort(),'catalog imports match release game set');
const gameFiles=(await readdir(resolve(root,'games'))).filter(x=>x.endsWith('.js')).map(x=>x.slice(0,-3));
assert.deepEqual(gameFiles.sort(),[...expected].sort(),'games directory matches release registration');
for(const id of expected){
  const mod=await import(pathToFileURL(resolve(root,'games',`${id}.js`)));
  imported[id]=mod;
  const {game}=mod;
  assert.ok(game,`${id}: missing named game export`);
  assert.equal(game.id,id,`${id}: incorrect id`);
  for(const key of ['title','subtitle','description','icon','accent']){
    assert.equal(typeof game[key],'string',`${id}.${key} must be a string`);
    assert.ok(game[key].trim().length,`${id}.${key} empty`);
  }
  assert.equal(typeof game.create,'function',`${id}: no create(container,ctx)`);
  const generatorNames=Object.keys(mod).filter(k=>typeof mod[k]==='function' && /^(?:generate|create)(?:Puzzle|Round|Rounds|Board|Game|Challenge|Level|Sequence|Deck)$/i.test(k));
  assert(generatorNames.length,`${id}: deterministic generator export not found`);
  const gen=mod[generatorNames[0]];
  for(const seed of [0,1,2,7,100,20261220,0xffffffff]){
    const puzzle=gen(seed);
    assert(puzzle!=null,`${id}: null puzzle for ${seed}`);
    assert.deepEqual(puzzle,gen(seed),`${id}: not deterministic for ${seed}`);
  }
}
console.log(`PASS: ${expected.length} game modules, metadata and sampled deterministic generators.`);

// Use a deliberately simple DOM substitute to execute top-level application routing,
// rendering home/ranking/profile markup, and to exercise controls without a browser.
// This is not a layout or real DOM gameplay substitute.
const store=new Map();
const events=new Map();
const docEvents=new Map();
class FakeElement {
  constructor(){this.innerHTML='';this.textContent='';this.dataset={};this.style={};this.events=new Map();this.value='';}
  addEventListener(type,fn){this.events.set(type,fn)}
  setAttribute(){}
  removeAttribute(){}
  querySelector(){return new FakeElement()}
  querySelectorAll(){return []}
}
const elements=new Map();
const get=selector=>{if(!elements.has(selector))elements.set(selector,new FakeElement());return elements.get(selector)};
globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)};
globalThis.document={querySelector:get,querySelectorAll:()=>[],getElementById:id=>get('#'+id),addEventListener:(type,fn)=>docEvents.set(type,fn)};
let hashValue='';
globalThis.location={get hash(){return hashValue},set hash(value){const s=String(value);hashValue=s&&!s.startsWith('#')?'#'+s:s}};
globalThis.window={addEventListener:(type,fn)=>events.set(type,fn),scrollTo:()=>{}};
await import(pathToFileURL(resolve(root,'app.js'))+'?qa-smoke');
const app=get('#app');
const navigate=hash=>{globalThis.location.hash=hash;events.get('hashchange')?.()};
assert.ok(app.innerHTML.length>100,'home did not mount');
for(const id of expected){
  assert.match(app.innerHTML,new RegExp(`data-play=["']${id}["']`),`home does not offer ${id}`);
}
assert.match(app.innerHTML,/0\s*\/\s*17/,'initial progress denominator must count 17 puzzles');
assert.match(app.innerHTML,/Logica/i,'home is missing logic category');
assert.match(app.innerHTML,/Numeri/i,'home is missing numbers category');
assert.match(app.innerHTML,/Memoria/i,'home is missing memory category');
assert.match(app.innerHTML,/Parole/i,'home is missing words category');
const clickData=dataset=>docEvents.get('click')({target:{closest:()=>({dataset})}});
clickData({category:'memoria'});
for(const id of ['eco','duo','lampo'])assert.match(app.innerHTML,new RegExp(`data-play=["']${id}["']`));
assert.doesNotMatch(app.innerHTML,/data-play=["']frazioni["']/,'category filter shows unrelated game');
clickData({category:'all'});
assert.match(app.innerHTML,/data-play=["']frazioni["']/,'all category failed to restore complete catalog');
const {getProfile,setProfile,saveResult,getRanking,getResults,getStats}=await import(pathToFileURL(resolve(root,'data.js')));
assert.equal(getProfile().name,'Ospite');
setProfile('<img src=x onerror=alert(1)>');
const today=new Date();
const date=[today.getFullYear(),String(today.getMonth()+1).padStart(2,'0'),String(today.getDate()).padStart(2,'0')].join('-');
const base={gameId:'circuito',date,mode:'daily',moves:6,errors:1,time:40,accuracy:83};
const record=saveResult(base);
saveResult({...base,mode:'practice',time:20,errors:0,accuracy:100});
assert.equal(getRanking('circuito',date,'daily').length,1);
assert.equal(getRanking('circuito',date,'practice').length,1);
assert.equal(getStats().completed,2);
assert.equal(getStats().dailyCompleted,1);
assert.equal(getStats().totalGames,1);
assert.equal(getStats().streak,1);
assert.equal(getResults().length,2);
navigate('#home');
assert.match(app.innerHTML,/1\s*\/\s*17/,'daily completion incorrectly counts practice');
assert.doesNotMatch(app.innerHTML,/<img\s+src=x\s+onerror=alert\(1\)>/,'profile nickname not escaped');
navigate('#play/circuito/daily');
assert.equal(globalThis.location.hash,'#result/circuito/'+encodeURIComponent(record.id),'completed daily route should link to existing result');
navigate('#result/circuito/'+encodeURIComponent(record.id));
assert.match(app.innerHTML,/Ottimo lavoro!/,'result permalink did not resolve');
assert.match(app.innerHTML,/83%/,'result accuracy does not match stored record');
assert.equal(getRanking('circuito',date,'daily').length,1,'result replay duplicated the daily record');
navigate('#ranking');
for(const id of expected){
  assert.match(app.innerHTML,new RegExp(`<option[^>]*value=["']${id}["']`),`ranking selector missing ${id}`);
}
navigate('#profile');
assert.match(app.innerHTML,/Profilo/i,'profile failed to render');
assert.doesNotMatch(app.innerHTML,/<img\s+src=x\s+onerror=alert\(1\)>/,'profile form contains raw nickname');
navigate('#unknown');
assert.match(app.innerHTML,/data-play=/,'unknown route must return to the game catalog');
const fallback=saveResult({...base,mode:'practice',accuracy:undefined});
assert.equal(Math.round(fallback.accuracy),83,'fallback accuracy must treat errors as attempted moves');
console.log('PASS: app startup, 17 visible games, progress, ranking selector, mode separation, profile escaping, hash fallback (DOM-stub smoke).');

// Service-worker install manifest must cache entirely before claiming clients. Running
// its source in a VM catches syntax errors and verifies the exact requested paths.
const sw=await file('sw.js');
let installPaths=[],installedCache,skipped=false,claimed=false;
const registered=new Map(),deleted=[];
const cache={addAll:async paths=>{installPaths=Array.from(paths)},put:async()=>{}};
const self={registration:{scope:'https://example.test/BrainBoard/'},addEventListener:(name,fn)=>registered.set(name,fn),skipWaiting:async()=>{skipped=true},clients:{claim:async()=>{claimed=true}}};
const caches={open:async name=>{installedCache=name;return cache},keys:async()=>['brainboard-shell-v1',installedCache,'another-app-cache'],delete:async name=>{deleted.push(name);return true},match:async req=>({cached:typeof req==='string'?req:req.url})};
const fetch=async()=>{throw new Error('simulated offline')};
vm.runInNewContext(sw,{self,caches,URL,Set,Promise,fetch});
for(const e of ['install','activate','fetch'])assert(registered.has(e),`SW ${e} event missing`);
let installPromise;registered.get('install')({waitUntil:p=>{installPromise=p}});await installPromise;
assert.notEqual(installedCache,'brainboard-shell-v1','cache must be bumped for v0.2');
for(const required of ['./','./index.html','./styles.css','./app.js','./data.js','./manifest.webmanifest','./icon.svg','./icon-192.png','./icon-512.png',...expected.map(id=>`./games/${id}.js`)]){
  assert(installPaths.includes(required),`SW install missing ${required}`);
  if(required!=='./')await access(resolve(root,required));
}
assert(skipped,'SW must not leave the new worker waiting for old tabs indefinitely');
let activatePromise;registered.get('activate')({waitUntil:p=>{activatePromise=p}});await activatePromise;
assert.deepEqual(deleted,['brainboard-shell-v1'],'SW may remove only outdated BrainBoard caches');assert(claimed,'SW must claim clients after activation');
let response;registered.get('fetch')({request:{method:'GET',mode:'navigate',url:'https://example.test/BrainBoard/'},respondWith:p=>{response=p}});
assert.equal((await response).cached,'https://example.test/BrainBoard/index.html','offline navigation must reuse cached app shell');
registered.get('fetch')({request:{method:'GET',mode:'cors',url:'https://example.test/BrainBoard/games/circuito.js'},respondWith:p=>{response=p}});
assert.equal((await response).cached,'https://example.test/BrainBoard/games/circuito.js','offline game module must resolve from cache');
console.log(`PASS: service worker precaches ${installPaths.length} paths, cleans old cache only, and handles offline navigation/module fallback (VM simulation).`);

// Wrangler serves from the project root and .assetsignore is an allowlist. Check the
// exact known rule patterns and whether all public resources are allowed. This is a
// static config check; only deployment can verify remote HTTP delivery.
const wrangler=JSON.parse(await file('wrangler.jsonc'));
assert.equal(wrangler.name,'brainboard');assert.equal(wrangler.assets.directory,'.');
assert.equal(wrangler.workers_dev,true,'production workers.dev must stay enabled');
assert.equal(wrangler.preview_urls,false,'preview URLs intentionally disabled');
const ignore=(await file('.assetsignore')).split(/\r?\n/).map(x=>x.trim()).filter(x=>x&&!x.startsWith('#'));
assert(ignore.includes('/*'),'.assetsignore must default-deny root paths');
for(const p of ['index.html','styles.css','app.js','data.js','manifest.webmanifest','sw.js','icon.svg','icon-192.png','icon-512.png'])assert(ignore.includes('!/'+p),`.assetsignore missing allow ${p}`);
assert(ignore.includes('!/games/'),'.assetsignore must unignore games directory');
assert(ignore.includes('!/games/*.js'),'.assetsignore must allow all game JS files');
assert(!ignore.includes('!/tests/'),'test files must remain private from Worker hosting');
const manifest=JSON.parse(await file('manifest.webmanifest'));
assert.equal(manifest.display,'standalone');
assert.equal(manifest.start_url,'./');
assert.equal(manifest.scope,'./');
assert.deepEqual(manifest.icons.map(icon=>icon.sizes),['192x192','512x512']);
for(const icon of manifest.icons)await access(resolve(root,icon.src));
console.log('PASS: Cloudflare configuration, static assets allowlist and PWA manifest.');
console.log('INTEGRATION v0.2 PASS (local contract tests; no real browser layout/offline/remote claim).');
