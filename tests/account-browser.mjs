// Optional Chromium smoke test. Uses local static server and mocked API/Google;
// no external service or real user data. Requires Playwright and Chromium.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2','.webmanifest':'application/manifest+json'};
const server=createServer(async(req,res)=>{
  try{const p=resolve(root,'.'+new URL(req.url,'http://localhost').pathname.replace(/\/$/,'/index.html'));if(!p.startsWith(root+'/'))throw Error();res.writeHead(200,{'Content-Type':types[extname(p)]||'application/octet-stream'});res.end(await readFile(p));}catch{res.end('Not found');}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true,args:['--no-sandbox']});
const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'allow',isMobile:true,hasTouch:true,acceptDownloads:true});
const page=await context.newPage();
const id='78e05678-1234-1234-9876-123456789abc';
let accountStatus='guest',user={id,username:'Paper_Owl'},revision=0,results=[],settings={};
const pageErrors=[];page.on('pageerror',e=>pageErrors.push(e.message));
const hit=[];let offline=false;
await context.route('https://accounts.google.com/**',r=>{accountStatus='pending';return r.fulfill({status:302,headers:{location:origin+'/#profile'}});});
await context.route('**/api/**',async route=>{
  if(offline)return route.abort('internetdisconnected');
  const req=route.request(),path=new URL(req.url()).pathname.slice(5),method=req.method();
  const body=['POST','PUT','DELETE'].includes(method)?req.postDataJSON():null;
  hit.push(method+' '+path);
  let d,status=200;
  if(path==='session')d=accountStatus==='signed-in'?{status:accountStatus,user}:{status:accountStatus};
  else if(path==='auth/start'){assert.equal(body.age16,true);assert.equal(body.privacyRead,true);d={authorizationUrl:'https://accounts.google.com/mock-login'};}
  else if(path==='auth/register'){assert.equal(body.termsAccepted,true);assert.equal(body.username,'Paper_Owl');accountStatus='signed-in';d={status:accountStatus,user};}
  else if(path==='sync'){
    assert.equal(req.headers()['x-brainboard-account'],id);
    if(method==='PUT'){assert.equal(body.revision,revision);revision++;results=[...results,...body.results];settings={...settings,...body.settingsPatch};}
    d={revision,results,settings};
  }
  else if(path==='profile'){user={...user,username:body.username};d={user};}
  else if(path==='export')d={profile:user,results,settings};
  else if(path==='auth/logout'){accountStatus='guest';d={ok:true};}
  else if(path==='account'){assert.equal(body.confirm,'DELETE');accountStatus='guest';results=[];d={ok:true};}
  else {d={error:'not_found'};status=404;}
  return route.fulfill({status,contentType:'application/json',headers:{'Cache-Control':'no-store'},body:JSON.stringify(d)});
});
try {
  await page.goto(origin+'/#profile');
  const panel=page.locator('#account-panel');
  await panel.getByRole('button',{name:'Continua con Google'}).waitFor();
  await panel.getByRole('button',{name:'Privacy'}).click();await page.getByRole('heading',{name:'Informativa privacy'}).waitFor();
  await page.getByRole('button',{name:'English'}).click();await page.getByRole('heading',{name:'Privacy notice'}).waitFor();
  await page.getByRole('button',{name:'Profile'}).click();
  await panel.getByText('Ho almeno 16 anni.').click();
  await panel.getByText('Ho letto l’informativa privacy.').click();
  await panel.getByRole('button',{name:'Continua con Google'}).click();
  await panel.getByRole('button',{name:'Crea account / Continua'}).waitFor();
  await panel.locator('[name=username]').fill('Paper_Owl');
  for(const name of ['age16','privacyRead','termsAccepted'])await panel.locator('[name='+name+']').check();
  await panel.getByRole('button',{name:'Crea account / Continua'}).click();
  await panel.getByText('@Paper_Owl').waitFor();
  await page.waitForFunction(()=>document.querySelector('#account-panel').textContent.includes('Sincronizzato'));
  await page.evaluate(async()=>{const {saveResult,setSettings}=await import('/data.js');saveResult({gameId:'sudoku',date:'2026-12-21',mode:'practice',difficulty:'normal',moves:3,errors:0,accuracy:100,time:8});setSettings({material:'puntini'});});
  await page.waitForFunction(()=>document.querySelector('#account-panel').textContent.includes('Sincronizzato'));
  await new Promise(r=>setTimeout(r,1400));assert.equal(results.length,1);assert.equal(settings.material,'puntini');
  // Offline play retains an additional result and syncs it after reconnection.
  await page.evaluate(()=>navigator.serviceWorker.ready);
  offline=true;await context.setOffline(true);
  await page.evaluate(async()=>{const {saveResult}=await import('/data.js');saveResult({gameId:'lampo',date:'2026-12-21',mode:'practice',difficulty:'normal',moves:3,errors:0,accuracy:100,time:10});});
  await new Promise(r=>setTimeout(r,1200));
  offline=false;await context.setOffline(false);
  await panel.getByRole('button',{name:'Sincronizza ora'}).click();
  await new Promise(r=>setTimeout(r,900));assert.equal(results.length,2);
  await panel.locator('[name=username]').fill('Paper_Fox');
  await panel.getByRole('button',{name:'Aggiorna nome utente'}).click();
  await panel.getByText('@Paper_Fox').waitFor();
  const download=page.waitForEvent('download');await panel.getByRole('button',{name:'Scarica i miei dati'}).click();assert.equal((await download).suggestedFilename(),'brainboard-data.json');
  page.once('dialog',d=>d.accept());await panel.getByRole('button',{name:'Esci',exact:true}).click();
  await panel.getByRole('button',{name:'Continua con Google'}).waitFor();
  assert.equal(await page.evaluate(()=>localStorage.getItem('brainboard:account:active:v1')),null);
  assert.deepEqual(pageErrors,[]);
  console.log('PASS account browser: mobile viewport, bilingual legal navigation, two-step mocked sign-in, sync, offline reconnect, username, download and logout; no uncaught page errors.');
}finally{await browser.close();await new Promise(r=>server.close(r));}
