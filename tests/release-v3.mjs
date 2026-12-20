import assert from 'node:assert/strict';
import {readFile, readdir, access} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import vm from 'node:vm';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const file=p=>readFile(resolve(root,p),'utf8');
const ids=['torri','orbita','sentiero','nonogram','sudoku','circuito','bilancia','mosaico','somma','serie','frazioni','eco','duo','lampo','anagrammi','lessico','alfabeto'];
const source=await file('app.js');
const html=await file('index.html');
const paths=[...source.matchAll(/\bfrom\s*["'](\.\/[^"']+)["']/g)].map(m=>m[1]);
assert.deepEqual([...new Set(paths.filter(p=>p.startsWith('./games/')).map(p=>p.split('/').pop().replace('.js','')))].sort(),[...ids].sort());
assert.match(html,/href=["']\.\/theme\.css["']/);
for(const id of ids){
 const {game}=await import(pathToFileURL(resolve(root,'games',`${id}.js`)));
 assert.equal(game.id,id);assert.equal(typeof game.create,'function');
}
const assets=['./','./index.html','./styles.css','./theme.css','./app.js','./data.js','./audio.js','./stats.js','./manifest.webmanifest','./icon.svg','./icon-192.png','./icon-512.png',...ids.map(id=>`./games/${id}.js`)];
for(const p of assets)await access(resolve(root,p));
for(const p of paths)assert(assets.includes(p),`uncached import ${p}`);
const ignore=(await file('.assetsignore')).split(/\r?\n/).map(x=>x.trim());
assert(ignore.includes('/*'));assert(ignore.includes('!/games/*.js'));
for(const p of assets.filter(p=>p!=='./'&&!p.startsWith('./games/')))assert(ignore.includes('!/'+p.slice(2)),p);
assert(!ignore.includes('!/tests/'));assert(!ignore.includes('!/docs/'));
const sw=await file('sw.js');let installPaths=[],currentCache,claimed=false,skipped=false;
const events=new Map(),deleted=[];
const cache={addAll:async paths=>{installPaths=Array.from(paths)},put:async()=>{}};
const self={registration:{scope:'https://example.test/BrainBoard/'},addEventListener:(name,fn)=>events.set(name,fn),skipWaiting:async()=>{skipped=true},clients:{claim:async()=>{claimed=true}}};
const caches={open:async name=>{currentCache=name;return cache},keys:async()=>['brainboard-shell-v1','brainboard-shell-v2',currentCache,'another-app-cache'],delete:async name=>{deleted.push(name);return true},match:async req=>({cached:typeof req==='string'?req:req.url})};
vm.runInNewContext(sw,{self,caches,URL,Set,Promise,fetch:async()=>{throw new Error('offline')}});
let p;events.get('install')({waitUntil:v=>{p=v}});await p;
assert.equal(currentCache,'brainboard-shell-v3');assert.deepEqual(installPaths.sort(),assets.sort());assert(skipped);
events.get('activate')({waitUntil:v=>{p=v}});await p;assert.deepEqual(deleted,['brainboard-shell-v1','brainboard-shell-v2']);assert(claimed);
for(const asset of ['index.html','theme.css','audio.js','stats.js','games/lampo.js']){
 const url='https://example.test/BrainBoard/'+asset;
 events.get('fetch')({request:{method:'GET',mode:asset==='index.html'?'navigate':'cors',url},respondWith:v=>{p=v}});
 assert.equal((await p).cached,url);
}
const wrangler=JSON.parse(await file('wrangler.jsonc'));
assert.equal(wrangler.name,'brainboard');assert.equal(wrangler.workers_dev,true);assert.equal(wrangler.assets.directory,'.');
console.log(`PASS v0.3 — ${ids.length} game modules; ${assets.length} offline assets; Cloudflare allowlist; legacy cache cleanup.`);
