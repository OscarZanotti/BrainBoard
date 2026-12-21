import {mergeProgress,username} from './demo-progress.js';
import {LEGAL_VERSION} from './legal-config.js';
// Private visual demo ONLY. No authentication, cloud DB, tracking or network calls.
const KEY='brainboard-preview-local-demo-v1';
const empty=()=>({status:'guest',user:null,progress:{revision:0,results:[],settings:{}}});
let memory=empty();
function read(){try{return JSON.parse(localStorage.getItem(KEY))||memory;}catch{return memory;}}
function write(s){memory=s;try{localStorage.setItem(KEY,JSON.stringify(s));}catch{}}
function fail(code,status=400){throw Object.assign(new Error(code),{code,status});}
const session=s=>s.status==='signed-in'?{status:s.status,user:s.user}: {status:s.status};
export async function demoApi(path,method,payload,id){
 const s=read();
 if(path==='session')return session(s);
 if(path==='auth/start'){
  if(!payload.age16||!payload.privacyRead)fail('age_or_privacy_required');
  s.status=s.user?'signed-in':'pending';write(s);return session(s);
 }
 if(path==='auth/register'){
  if(s.status!=='pending'||!payload.age16||!payload.privacyRead||!payload.termsAccepted||payload.version!==LEGAL_VERSION)fail('acceptance_required');
  const name=username(payload.username);
  s.user={id:crypto.randomUUID(),username:name};s.status='signed-in';s.progress=empty().progress;write(s);return session(s);
 }
 if(path==='auth/logout'){s.status='guest';write(s);return {ok:true};}
 if(s.status!=='signed-in'||s.user?.id!==id)fail('login_required',401);
 if(path==='profile'){s.user.username=username(payload.username);write(s);return {user:s.user};}
 if(path==='sync'){
  if(method==='GET')return s.progress;
  if(payload.revision!==s.progress.revision)fail('revision_conflict',409);
  s.progress={revision:s.progress.revision+1,...mergeProgress(s.progress,payload)};write(s);return s.progress;
 }
 if(path==='export')return {preview:true,profile:s.user,...s.progress};
 if(path==='account'&&method==='DELETE'&&payload.confirm==='DELETE'){write(empty());return {ok:true};}
 fail('not_found',404);
}
