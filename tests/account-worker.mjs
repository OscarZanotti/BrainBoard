import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {createWorker} from '../backend/worker.js';
import {b64, digest, seal, unseal} from '../backend/crypto.js';
import {LEGAL_VERSION} from '../legal-config.js';

const sqlite=new DatabaseSync(':memory:');
sqlite.exec('PRAGMA foreign_keys=ON;'+readFileSync(new URL('../migrations/0001_accounts.sql',import.meta.url),'utf8'));
const db={
  prepare(sql){return {bind(...params){return {sql,params,async first(){return sqlite.prepare(sql).get(...params)??null;},async run(){return {meta:{changes:Number(sqlite.prepare(sql).run(...params).changes)}};}};}};},
  async batch(statements){sqlite.exec('BEGIN');try{const results=statements.map(x=>({meta:{changes:Number(sqlite.prepare(x.sql).run(...x.params).changes)}}));sqlite.exec('COMMIT');return results;}catch(e){sqlite.exec('ROLLBACK');throw e;}}
};
const origin='https://brainboard.test';
let now=1797850000, subject='123456789012345', nonce='', expectedVerifierChallenge='', badSignature=false, badClaim=false, exchanged=new Set();
const pair=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
const jwk={...await crypto.subtle.exportKey('jwk',pair.publicKey),kid:'test-key',alg:'RS256',use:'sig'};
const baseJSON=x=>b64(new TextEncoder().encode(JSON.stringify(x)));
const env={DB:db,APP_ORIGIN:origin,ACCOUNTS_ENABLED:'1',GOOGLE_CLIENT_ID:'test-client',GOOGLE_CLIENT_SECRET:'test-google-secret',SESSION_SECRET:'s'.repeat(48),IDENTITY_SECRET:'i'.repeat(48)};
const worker=createWorker({legalCheck:true,now:()=>now,fetcher:async(url,init)=>{
  if(url.includes('/certs'))return Response.json({keys:[jwk]});
  assert.equal(url,'https://oauth2.googleapis.com/token');
  assert.equal(init.body.get('client_secret'),env.GOOGLE_CLIENT_SECRET);
  assert.equal(await digest(init.body.get('code_verifier')),expectedVerifierChallenge);
  const code=init.body.get('code');
  if(exchanged.has(code))return new Response(null,{status:400});exchanged.add(code);
  const header=baseJSON({alg:'RS256',kid:'test-key'}),payload=baseJSON({iss:'https://accounts.google.com',aud:badClaim?'wrong':env.GOOGLE_CLIENT_ID,exp:now+300,iat:now,sub:subject,nonce,email:'do-not-store@example.com',picture:'do-not-store'});
  const data=header+'.'+payload;
  const sig=badSignature?'AAAA':b64(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',pair.privateKey,new TextEncoder().encode(data)));
  return Response.json({id_token:data+'.'+sig,access_token:'never-store-google-token'});
}});
const client=()=>({cookie:'',id:null});
async function request(c,path,{method='GET',body,originHeader=origin,sendId=true,headers={}}={}){
  const h={...headers};if(c.cookie)h.Cookie=c.cookie;if(c.id&&sendId)h['X-BrainBoard-Account']=c.id;
  if(method!=='GET')h.Origin=originHeader;
  if(body!==undefined)h['Content-Type']='application/json';
  const r=await worker.fetch(new Request(origin+'/api/'+path,{method,headers:h,...(body===undefined?{}:{body:JSON.stringify(body)})}),env);
  assert.equal(r.headers.get('Cache-Control'),'no-store, private');
  const sc=r.headers.get('set-cookie');if(sc){assert.match(sc,/HttpOnly; Secure; SameSite=Lax/);c.cookie=sc.split(';')[0];}
  return {r,data:r.headers.get('content-type')?.includes('json')?await r.json():null};
}
const a=client(),b=client();
assert.equal((await request(a,'session')).data.status,'guest');
assert.equal((await request(a,'sync')).r.status,401);
assert.equal((await request(a,'auth/start',{method:'POST',body:{age16:false,privacyRead:true}})).r.status,400);
assert.equal((await request(a,'auth/start',{method:'POST',body:{age16:true,privacyRead:true},originHeader:'https://evil.test'})).r.status,403);
assert.equal((await worker.fetch(new Request(origin+'/api/session'),{...env,ACCOUNTS_ENABLED:'0'}).then(r=>r.json())).status,'disabled');
assert.equal((await createWorker({legalCheck:false}).fetch(new Request(origin+'/api/session'),env).then(r=>r.json())).status,'disabled');

let seq=0;
async function login(c,{wrongState=false,badSig=false,wrongAud=false}={}) {
  badSignature=badSig;badClaim=wrongAud;
  const start=await request(c,'auth/start',{method:'POST',body:{age16:true,privacyRead:true}});
  assert.equal(start.r.status,200);assert.match(c.cookie,/^__Host-bb_session=f\./);
  const auth=new URL(start.data.authorizationUrl);
  assert.equal(auth.origin,'https://accounts.google.com');assert.equal(auth.searchParams.get('scope'),'openid');assert.equal(auth.searchParams.get('code_challenge_method'),'S256');
  nonce=auth.searchParams.get('nonce');expectedVerifierChallenge=auth.searchParams.get('code_challenge');
  const code='code'+(++seq);
  const cb='auth/callback?state='+encodeURIComponent(wrongState?'wrong':auth.searchParams.get('state'))+'&code='+code;
  const res=await request(c,cb);
  assert.equal(res.r.status,303);assert.equal(new URL(res.r.headers.get('location')).origin,origin);
  return {cb,res};
}
await login(a,{wrongState:true});assert.equal((await request(a,'session')).data.status,'guest');
await login(a,{badSig:true});assert.equal((await request(a,'session')).data.status,'guest');
await login(a,{wrongAud:true});assert.equal((await request(a,'session')).data.status,'guest');
const callback=await login(a);assert.equal((await request(a,'session')).data.status,'pending');
assert.equal(sqlite.prepare('select count(*) n from users').get().n,0);
const accepted={username:'Pencil_42',age16:true,privacyRead:true,termsAccepted:true,version:LEGAL_VERSION};
assert.equal((await request(a,'auth/register',{method:'POST',body:{...accepted,age16:false}})).r.status,400);
assert.equal((await request(a,'auth/register',{method:'POST',body:{...accepted,version:'old'}})).r.status,400);
assert.equal((await request(a,'auth/register',{method:'POST',body:{...accepted,username:'<script>'}})).r.status,400);
const reg=await request(a,'auth/register',{method:'POST',body:accepted});
assert.equal(reg.data.status,'signed-in');a.id=reg.data.user.id;
assert.match(a.cookie,/^__Host-bb_session=s\./);
assert.equal((await request(a,callback.cb)).r.status,303); // stale callback cannot overwrite real session.
assert.equal((await request(a,'session')).data.user.id,a.id);
const stored=sqlite.prepare('select * from users').get();
assert.notEqual(stored.google_key,subject);assert.equal(stored.google_key.length,43);
const tokenHash=sqlite.prepare('select token_hash from sessions').get().token_hash;
assert.equal(tokenHash,await digest(a.cookie.split('=s.')[1]));
assert.notEqual(tokenHash,a.cookie.split('=s.')[1]);

subject='9876543210';await login(b);
assert.equal((await request(b,'auth/register',{method:'POST',body:{...accepted,username:'pencil_42'}})).r.status,409);
const regB=await request(b,'auth/register',{method:'POST',body:{...accepted,username:'Other_42'}});
b.id=regB.data.user.id;assert.notEqual(a.id,b.id);
assert.equal((await request(a,'sync',{sendId:false})).r.status,409);
assert.equal((await request(b,'sync',{headers:{'X-BrainBoard-Account':a.id},sendId:false})).r.status,409);
const row={id:'result-1',gameId:'sudoku',date:'2026-12-21',mode:'daily',difficulty:'normal',time:12,moves:5,errors:0,accuracy:100,createdAt:'2026-12-21T11:00:00Z',name:'never-store-this'};
const input={revision:0,results:[row],settingsPatch:{material:'puntini',favorites:['sudoku']}};
assert.equal((await request(a,'sync',{method:'PUT',body:input,originHeader:'https://evil.test'})).r.status,403);
assert.equal((await request(a,'sync',{method:'PUT',body:{...input,results:[{...row,gameId:'hacker'}]}})).r.status,400);
assert.equal((await request(a,'sync',{method:'PUT',body:{...input,settingsPatch:{tracking:true}}})).r.status,400);
let sync=await request(a,'sync',{method:'PUT',body:input});
assert.equal(sync.r.status,200);assert.equal(sync.data.revision,1);assert.equal(sync.data.results.length,1);assert.equal(sync.data.results[0].name,undefined);
assert.equal((await request(a,'sync',{method:'PUT',body:input})).r.status,409);
const duplicate={...row,id:'different-id'};
sync=await request(a,'sync',{method:'PUT',body:{revision:1,results:[duplicate,{...row,mode:'practice',id:'practice-1'}],settingsPatch:{sound:false}}});
assert.equal(sync.data.results.length,2);assert.equal(sync.data.settings.material,'puntini');assert.equal(sync.data.settings.sound,false);
assert.equal((await request(b,'sync')).data.results.length,0);
assert.equal((await request(a,'profile',{method:'POST',body:{username:'Other_42'}})).r.status,409);
assert.equal((await request(a,'profile',{method:'POST',body:{username:'New_42'}})).data.user.username,'New_42');
const exp=await request(a,'export');assert.equal(exp.data.results.length,2);assert.match(exp.r.headers.get('content-disposition'),/attachment/);
assert(!JSON.stringify(exp.data).includes('google_key'));assert(!JSON.stringify(exp.data).includes('never-store'));
assert(!JSON.stringify(sqlite.prepare('SELECT * FROM users').all()).includes('do-not-store'));
assert.equal((await request(a,'account',{method:'DELETE',body:{confirm:'no'}})).r.status,400);
const stale={...a};
assert.equal((await request(a,'account',{method:'DELETE',body:{confirm:'DELETE'}})).r.status,200);
assert.equal((await request(stale,'sync')).r.status,401);
assert.equal(sqlite.prepare('select count(*) n from users').get().n,1);
assert.equal(sqlite.prepare('select count(*) n from sessions where user_id=?').get(a.id).n,0);
const staleB={...b};assert.equal((await request(b,'auth/logout',{method:'POST',body:{}})).r.status,200);
assert.equal((await request(staleB,'sync')).r.status,401);
await login(b);assert.equal((await request(b,'session')).data.user.id,b.id);
now+=31*86400;assert.equal((await request(b,'sync')).r.status,401);
const sealed=await seal(env.SESSION_SECRET,{type:'pending',exp:now+1});assert.equal(await unseal(env.SESSION_SECRET,sealed+'x','pending',now),null);assert.equal(await unseal(env.SESSION_SECRET,sealed,'pending',now+2),null);
console.log('PASS account worker: OAuth state, PKCE, signed JWT/claims, age and document version, CSRF, session hash, account isolation, conflict, dedup, export, delete, logout and expiry (SQLite + mocked Google).');
