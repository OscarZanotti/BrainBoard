import {random, digest, seal, unseal, identity, verifyGoogle} from './crypto.js';
import {InputError, username, mergeProgress, MAX_BODY} from './progress.js';
import {LEGAL_VERSION, legalReady} from '../legal-config.js';

const COOKIE='__Host-bb_session';
const TEN_MIN=600, SESSION_TTL=30*24*60*60;
const common={'Cache-Control':'no-store, private','Pragma':'no-cache','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY'};
function json(data,status=200,extra={}) {return new Response(JSON.stringify(data),{status,headers:{...common,'Content-Type':'application/json; charset=utf-8',...extra}});}
function cookie(value,age) {return COOKIE+'='+value+'; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age='+age;}
const clearCookie=()=>cookie('',0);
function getCookie(req) {
  const entries=(req.headers.get('Cookie')??'').split(';').map(x=>x.trim()).filter(x=>x.startsWith(COOKIE+'='));
  return entries.length===1 ? entries[0].slice(COOKIE.length+1) : '';
}
function redirect(origin, error='', token=null) {
  const url=new URL('/',origin);
  if(error) url.searchParams.set('account_error',error);
  url.hash='profile';
  return new Response(null,{status:303,headers:{...common,Location:url.href,...(token!==null?{'Set-Cookie':token}:{})}});
}
function enabled(env, legalCheck) {
  return env.ACCOUNTS_ENABLED==='1' && legalCheck && env.DB &&
    typeof env.GOOGLE_CLIENT_ID==='string' && !!env.GOOGLE_CLIENT_ID &&
    typeof env.GOOGLE_CLIENT_SECRET==='string' && !!env.GOOGLE_CLIENT_SECRET &&
    typeof env.SESSION_SECRET==='string' && env.SESSION_SECRET.length>=43 &&
    typeof env.IDENTITY_SECRET==='string' && env.IDENTITY_SECRET.length>=43 &&
    env.SESSION_SECRET!==env.IDENTITY_SECRET;
}
const stmt=(db,sql,...args)=>db.prepare(sql).bind(...args);
const first=(db,sql,...args)=>stmt(db,sql,...args).first();
const run=(db,sql,...args)=>stmt(db,sql,...args).run();
const publicUser=row=>({id:row.id,username:row.username});
const snapshot=row=>({revision:row.revision,...JSON.parse(row.progress)});
async function body(req,limit=4096) {
  if (!/^application\/json(?:\s*;|$)/i.test(req.headers.get('Content-Type')??'')) throw new InputError('json_required',415);
  if (Number(req.headers.get('Content-Length'))>limit) throw new InputError('too_large',413);
  const reader=req.body?.getReader(); if(!reader) throw new InputError('invalid_json');
  const chunks=[]; let size=0;
  try {
    for(;;) { const {value,done}=await reader.read(); if(done)break; size+=value.length; if(size>limit){await reader.cancel();throw new InputError('too_large',413);} chunks.push(value); }
    const bytes=new Uint8Array(size);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length;}
    const out=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)); if(!out||typeof out!=='object'||Array.isArray(out))throw Error();return out;
  } catch(e){if(e instanceof InputError)throw e;throw new InputError('invalid_json');}
}
async function authenticate(req,db,now) {
  const raw=getCookie(req);
  if(!/^s\.[A-Za-z0-9_-]{43}$/.test(raw))return null;
  const hash=await digest(raw.slice(2));
  return first(db,'SELECT u.*, s.token_hash FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>? AND u.terms_version=? AND u.privacy_version=?',hash,now,LEGAL_VERSION,LEGAL_VERSION);
}
async function newSession(db,user,now) {
  const token=random();
  await db.batch([stmt(db,'DELETE FROM sessions WHERE token_hash IN (SELECT token_hash FROM sessions WHERE expires_at<=? LIMIT 100)',now),stmt(db,'INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)',await digest(token),user.id,now+SESSION_TTL)]);
  return cookie('s.'+token,SESSION_TTL);
}
function csrf(req,origin) {
  if(req.headers.get('Origin')!==origin || req.headers.get('Sec-Fetch-Site')==='cross-site')throw new InputError('forbidden',403);
}
export function createWorker({fetcher=fetch,now=()=>Math.floor(Date.now()/1000),legalCheck=legalReady()}={}) {
  return {async fetch(req,env) {
    const url=new URL(req.url),path=url.pathname, time=now();
    if(!path.startsWith('/api/')) return env.ASSETS?.fetch(req)??new Response('Not found',{status:404});
    const origin=env.APP_ORIGIN;
    // Exact origin eliminates Host-derived redirect URIs.
    const configured=enabled(env,legalCheck)&&typeof origin==='string'&&(origin.startsWith('https://')||/^http:\/\/localhost(?::\d+)?$/.test(origin))&&url.origin===origin;
    if(path==='/api/session'&&req.method==='GET'&&!configured)return json({status:'disabled'});
    if(!configured)return json({error:'accounts_disabled'},503);
    const db=env.DB;
    try {
      if(!['GET','HEAD'].includes(req.method))csrf(req,origin);
      const raw=getCookie(req);
      if(path==='/api/auth/start'&&req.method==='POST') {
        const input=await body(req);
        if(input.age16!==true||input.privacyRead!==true)throw new InputError('age_or_privacy_required');
        if(await authenticate(req,db,time))throw new InputError('already_signed_in',409);
        const state=random(),nonce=random(),verifier=random();
        const auth=new URL('https://accounts.google.com/o/oauth2/v2/auth');
        auth.search=new URLSearchParams({client_id:env.GOOGLE_CLIENT_ID,redirect_uri:origin+'/api/auth/callback',response_type:'code',scope:'openid',state,nonce,code_challenge:await digest(verifier),code_challenge_method:'S256',prompt:'select_account'}).toString();
        return json({authorizationUrl:auth.href},200,{'Set-Cookie':cookie('f.'+await seal(env.SESSION_SECRET,{type:'flow',state,nonce,verifier,exp:time+TEN_MIN}),TEN_MIN)});
      }
      if(path==='/api/auth/callback'&&req.method==='GET') {
        const flow=raw.startsWith('f.')?await unseal(env.SESSION_SECRET,raw.slice(2),'flow',time):null;
        if(!flow||url.searchParams.get('state')!==flow.state)return redirect(origin,'invalid_login');
        const code=url.searchParams.get('code');
        if(!code||code.length>4096||url.searchParams.has('error'))return redirect(origin,'login_cancelled',clearCookie());
        try {
          const resp=await fetcher('https://oauth2.googleapis.com/token',{method:'POST',redirect:'error',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({code,client_id:env.GOOGLE_CLIENT_ID,client_secret:env.GOOGLE_CLIENT_SECRET,redirect_uri:origin+'/api/auth/callback',grant_type:'authorization_code',code_verifier:flow.verifier})});
          if(!resp.ok)throw Error();
          const token=await resp.json();
          const googleKey=await identity(env.IDENTITY_SECRET,await verifyGoogle(token.id_token,env.GOOGLE_CLIENT_ID,flow.nonce,time,fetcher));
          const u=await first(db,'SELECT * FROM users WHERE google_key=?',googleKey);
          if(u&&u.terms_version===LEGAL_VERSION&&u.privacy_version===LEGAL_VERSION)return redirect(origin,'',await newSession(db,u,time));
          return redirect(origin,'',cookie('p.'+await seal(env.SESSION_SECRET,{type:'pending',googleKey,exp:time+TEN_MIN}),TEN_MIN));
        }catch{return redirect(origin,'login_failed',clearCookie());}
      }
      if(path==='/api/session'&&req.method==='GET') {
        const u=await authenticate(req,db,time);
        if(u)return json({status:'signed-in',user:publicUser(u),version:LEGAL_VERSION});
        const pending=raw.startsWith('p.')?await unseal(env.SESSION_SECRET,raw.slice(2),'pending',time):null;
        if(pending){const existing=await first(db,'SELECT username FROM users WHERE google_key=?',pending.googleKey);return json({status:'pending',username:existing?.username??'',version:LEGAL_VERSION});}
        return json({status:'guest',version:LEGAL_VERSION});
      }
      if(path==='/api/auth/register'&&req.method==='POST') {
        const pending=raw.startsWith('p.')?await unseal(env.SESSION_SECRET,raw.slice(2),'pending',time):null;
        if(!pending)throw new InputError('login_required',401);
        const input=await body(req);
        if(input.age16!==true||input.termsAccepted!==true||input.privacyRead!==true||input.version!==LEGAL_VERSION)throw new InputError('acceptance_required');
        const name=username(input.username);
        let u=await first(db,'SELECT * FROM users WHERE google_key=?',pending.googleKey);
        if(u) {
          const result=await run(db,'UPDATE users SET terms_version=?, privacy_version=?, accepted_at=?, age_attested=1 WHERE id=?',LEGAL_VERSION,LEGAL_VERSION,time,u.id);
          if(!result.meta.changes)throw new InputError('login_required',401);
        } else {
          await run(db,'INSERT INTO users(id,google_key,username,created_at,terms_version,privacy_version,accepted_at,age_attested,updated_at) VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT DO NOTHING',crypto.randomUUID(),pending.googleKey,name,time,LEGAL_VERSION,LEGAL_VERSION,time,1,time);
          u=await first(db,'SELECT * FROM users WHERE google_key=?',pending.googleKey);
          if(!u)throw new InputError('username_taken',409);
        }
        return json({status:'signed-in',user:publicUser(u),version:LEGAL_VERSION},200,{'Set-Cookie':await newSession(db,u,time)});
      }
      if(path==='/api/auth/logout'&&req.method==='POST') {
        await body(req);
        const u=await authenticate(req,db,time);
        if(u){if(req.headers.get('X-BrainBoard-Account')!==u.id)throw new InputError('account_mismatch',409);await run(db,'DELETE FROM sessions WHERE token_hash=?',u.token_hash);}
        return json({ok:true},200,{'Set-Cookie':clearCookie()});
      }
      const u=await authenticate(req,db,time);
      if(!u)throw new InputError('login_required',401);
      if(req.headers.get('X-BrainBoard-Account')!==u.id)throw new InputError('account_mismatch',409);
      if(path==='/api/profile'&&req.method==='POST') {
        const name=username((await body(req)).username);
        const result=await run(db,'UPDATE OR IGNORE users SET username=?,updated_at=? WHERE id=?',name,time,u.id);
        if(!result.meta.changes)throw new InputError('username_taken',409);
        return json({user:{id:u.id,username:name}});
      }
      if(path==='/api/sync'&&req.method==='GET')return json(snapshot(u));
      if(path==='/api/sync'&&req.method==='PUT') {
        const input=await body(req,MAX_BODY);
        if(input.revision!==u.revision)throw new InputError('revision_conflict',409);
        const next=mergeProgress(snapshot(u),input);
        const result=await run(db,'UPDATE users SET progress=?,revision=revision+1,updated_at=? WHERE id=? AND revision=?',JSON.stringify(next),time,u.id,u.revision);
        if(!result.meta.changes)throw new InputError('revision_conflict',409);
        return json({revision:u.revision+1,...next});
      }
      if(path==='/api/export'&&req.method==='GET')return json({schema:1,profile:publicUser(u),createdAt:new Date(u.created_at*1000).toISOString(),acceptedAt:new Date(u.accepted_at*1000).toISOString(),privacyVersion:u.privacy_version,termsVersion:u.terms_version,age16:true,...snapshot(u)},200,{'Content-Disposition':'attachment; filename="brainboard-data.json"'});
      if(path==='/api/account'&&req.method==='DELETE') {
        const input=await body(req);
        if(input.confirm!=='DELETE')throw new InputError('confirmation_required');
        // Explicit cascade in one transaction (also guaranteed by FK).
        await db.batch([stmt(db,'DELETE FROM sessions WHERE user_id=?',u.id),stmt(db,'DELETE FROM users WHERE id=?',u.id)]);
        return json({ok:true},200,{'Set-Cookie':clearCookie()});
      }
      return json({error:'not_found'},404);
    }catch(e){if(e instanceof InputError)return json({error:e.code},e.status);return json({error:'server_error'},500);}
  }};
}
export default createWorker();
