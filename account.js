import {getAccountScope, activateAccount, leaveAccount, getResults, getSettings, getProfile, getSyncMeta, setDataChangeListener, applyCloudSnapshot, getGuestResults, importGuestResults} from './data.js';
import {LEGAL_VERSION} from './legal-config.js';

const endpoint = new URL('./api/', import.meta.url);
const errors = {
  invalid_username:'Usa da 3 a 24 lettere, numeri, trattini o underscore.',
  username_taken:'Questo nome utente è già in uso.',
  age_or_privacy_required:'Conferma età e lettura della privacy.',
  acceptance_required:'Conferma tutti i campi richiesti.',
  login_required:'Accedi di nuovo per sincronizzare.',
  account_mismatch:'L’account è cambiato in un’altra scheda. Riapri il profilo.',
  accounts_disabled:'Account online non ancora disponibili.',
  capacity:'Limite del quaderno online raggiunto. I dati locali restano disponibili: esportali.',
  too_large:'Il quaderno è troppo grande per la sincronizzazione. Esporta i dati locali.',
  invalid_progress:'Alcune partite locali non sono compatibili con la sincronizzazione. Esporta i dati prima di procedere.',
  login_cancelled:'Accesso Google annullato.',
  invalid_login:'Accesso scaduto. Riprova.',
  login_failed:'Accesso Google non riuscito. Riprova.'
};
let state={status:'checking'}, busy=false, message='', syncStatus='', timer, currentSync=null, refreshPromise=null;
let onChange=()=>{}, canSwitch=()=>true, ready=false;
export const accountState=()=>({...state,busy});
const escape = s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function inform(text='') {message=text;const el=visibleCard()?.querySelector?.('[role=status]');if(el)el.textContent=message;}
function setBusy(next) {
  busy=next;
  for(const button of visibleCard()?.querySelectorAll?.('button[data-account], form button[type=submit]')||[])button.disabled=next;
}
async function api(path, method='GET', payload, id=null) {
  const headers={Accept:'application/json'};
  if(payload!==undefined)headers['Content-Type']='application/json';
  if(id)headers['X-BrainBoard-Account']=id;
  const res=await fetch(new URL(path,endpoint),{method,headers,credentials:'same-origin',cache:'no-store',redirect:'error',...(payload!==undefined?{body:JSON.stringify(payload)}:{})});
  if(!res.headers.get('content-type')?.includes('application/json'))throw Object.assign(new Error('not_available'),{code:'not_available'});
  const data=await res.json();
  if(!res.ok)throw Object.assign(new Error(data.error||'server_error'),{code:data.error||'server_error',status:res.status});
  return data;
}
function statusText(e) {return errors[e?.code]||'Connessione o servizio non disponibile. Riprova: i progressi locali restano sul dispositivo.';}
function dirty() {const m=getSyncMeta();return m.resultsDirty||Object.keys(m.settingsPatch).length>0;}
function visibleCard() {return typeof document!=='undefined' ? document.querySelector?.('#account-panel') : null;}
const links='<p class="account-links"><button type="button" class="account-link" data-nav="privacy">Privacy</button> · <button type="button" class="account-link" data-nav="terms">Termini d’uso</button></p>';
function check(name,label){return '<label class="account-check"><input type="checkbox" name="'+name+'" required> <span>'+label+'</span></label>';}
function button(action,label,cls=''){return '<button type="button" class="account-action '+cls+'" data-account="'+action+'" '+(busy?'disabled':'')+'>'+label+'</button>';}
const nameField=(value='')=>'<label class="account-label">Nome utente<input name="username" minlength="3" maxlength="24" pattern="[A-Za-z0-9][A-Za-z0-9_\\-]{2,23}" required autocomplete="nickname" value="'+escape(value)+'" placeholder="es. Quaderno_42"></label>';
export function accountPanel() {
  let markup='';
  const scope=getAccountScope();
  if(state.status==='pending') {
    markup='<p>Google ha confermato il tuo accesso. Scegli come firmare il quaderno.</p><form data-account-form="register">'+nameField(state.username)+check('age16','Ho almeno 16 anni.')+check('privacyRead','Ho letto l’informativa privacy.')+check('termsAccepted','Accetto i termini d’uso.')+'<button class="account-action primary" '+(busy?'disabled':'')+' type="submit">Crea account / Continua</button></form>'+button('cancel','Annulla');
  } else if(state.status==='signed-in'&&scope===state.user.id) {
    markup='<p class="account-identity">@'+escape(state.user.username)+'</p><p>'+escape(syncStatus||'Il quaderno è disponibile su questo dispositivo.')+'</p><form data-account-form="rename">'+nameField(state.user.username)+'<button class="account-action" '+(busy?'disabled':'')+' type="submit">Aggiorna nome utente</button></form><div class="account-actions">'+button('sync','Sincronizza ora','primary')+(getGuestResults().length?button('import','Importa partite da ospite'):'')+button('export','Scarica i miei dati')+button('local-export','Copia locale JSON')+button('logout','Esci')+button('delete','Elimina account','danger')+'</div>';
  } else if(state.status==='checking') {
    markup='<p>'+ (scope?'Quaderno offline. Controllo dell’accesso…':'Puoi giocare senza un account.')+'</p>'+button('refresh','Riprova');
  } else {
    markup='<p>'+(scope?'Quaderno salvato su questo dispositivo. Accedi con lo stesso account per sincronizzarlo.':'Gioca senza registrarti, oppure collega il quaderno ai tuoi dispositivi. Le partite restano private.')+'</p>';
    if(state.status==='guest'||state.status==='offline') markup+='<form data-account-form="start">'+check('age16','Ho almeno 16 anni.')+check('privacyRead','Ho letto l’informativa privacy.')+'<button type="submit" class="account-action primary" '+(busy?'disabled':'')+'>Continua con Google</button></form>';
    else markup+='<p class="note">La funzione online non è configurata su questa versione.</p>';
    if(scope)markup+='<div class="account-actions">'+button('local-export','Copia locale JSON')+button('refresh','Riprova accesso')+(state.status==='guest'?button('guest','Torna al quaderno ospite'):'')+button('erase-local','Rimuovi copia locale')+'</div>';
    else if(state.status==='offline'||state.status==='disabled')markup+=button('refresh','Verifica disponibilità');
  }
  return '<section id="account-panel" class="account-panel" aria-label="Account">'+markup+links+'<p class="account-status" role="status" aria-live="polite">'+escape(message)+'</p></section>';
}
export function mountAccountPanel() {
  const panel=visibleCard();
  if(!panel||panel.dataset?.bound)return;
  panel.dataset.bound='1';
  panel.addEventListener('submit',async e=>{
    const form=e.target.closest?.('[data-account-form]'); if(!form)return; e.preventDefault();
    if(busy)return;
    const values=new FormData(form), action=form.dataset.accountForm;
    await actionRun(async()=>{
      if(action==='start') {
        const d=await api('auth/start','POST',{age16:values.has('age16'),privacyRead:values.has('privacyRead')});
        const u=new URL(d.authorizationUrl);
        if(u.origin!=='https://accounts.google.com')throw Error('Unexpected login URL');
        location.assign(u.href);
      } else if(action==='register') {
        const d=await api('auth/register','POST',{username:values.get('username'),age16:values.has('age16'),termsAccepted:values.has('termsAccepted'),privacyRead:values.has('privacyRead'),version:LEGAL_VERSION});
        await acceptState(d); await synchronize();
      } else if(action==='rename'&&state.status==='signed-in') {
        const id=getAccountScope(),d=await api('profile','POST',{username:values.get('username')},id);
        if(getAccountScope()===id) {state={...state,user:d.user};activateAccount(id,d.user.username);onChange();inform('Nome utente aggiornato.');}
      }
    });
  });
  panel.addEventListener('click',async e=>{
    const b=e.target.closest?.('[data-account]');if(!b||busy)return;
    const action=b.dataset.account;
    await actionRun(async()=>{
      if(action==='refresh')await refresh();
      if(action==='erase-local'&&state.status!=='signed-in'&&getAccountScope()&&confirm('Rimuovere questa copia locale? I dati online non saranno eliminati. Esporta prima eventuali progressi non sincronizzati.')){download({schema:1,profile:getProfile(),settings:getSettings(),results:getResults()},'brainboard-local.json');leaveAccount({erase:true});onChange();inform('Copia locale rimossa.');}
      if(action==='guest'&&state.status==='guest'&&confirm('Tornare al quaderno ospite? La copia locale di questo account resterà separata fino al prossimo accesso.')){leaveAccount();onChange();inform('Quaderno ospite.');}
      if(action==='sync')await synchronize();
      if(action==='import'&&state.status==='signed-in'&&confirm('Copia le partite da ospite in questo account? I dati dell’ospite restano sul dispositivo.')) {
        const n=importGuestResults();inform(n+' partite copiate.');onChange();await synchronize();
      }
      if(action==='local-export')download({schema:1,profile:getProfile(),settings:getSettings(),results:getResults()},'brainboard-local.json');
      if(action==='export'&&state.status==='signed-in') {
        if(dirty())await synchronize();
        if(dirty()){inform('Alcuni dati non sono sincronizzati. Scarica anche la copia locale JSON.');return;}
        download(await api('export','GET',undefined,getAccountScope()),'brainboard-data.json');
      }
      if(action==='cancel') {await api('auth/logout','POST',{});state={status:'guest'};updateCard();inform('Accesso annullato.');}
      if(action==='logout'&&state.status==='signed-in') {
        if(dirty())await synchronize();
        if(dirty()){if(!confirm('La sincronizzazione non è riuscita. Vuoi scaricare una copia locale prima di uscire e rimuovere i dati non sincronizzati?'))return;download({schema:1,profile:getProfile(),settings:getSettings(),results:getResults()},'brainboard-local.json');}
        if(!confirm('Uscire? La copia locale di questo account sarà rimossa dal dispositivo. I dati sincronizzati resteranno online.'))return;
        await api('auth/logout','POST',{},getAccountScope());leaveAccount({erase:true});state={status:'guest'};syncStatus='';onChange();inform('Sei uscito. Puoi continuare come ospite.');
      }
      if(action==='delete'&&state.status==='signed-in') {
        if(!confirm('Eliminare definitivamente l’account e i dati online e locali di questo quaderno? Non potrai recuperarli.'))return;
        if(prompt('Per confermare, scrivi ELIMINA')!=='ELIMINA')return;
        await api('account','DELETE',{confirm:'DELETE'},getAccountScope());leaveAccount({erase:true});state={status:'guest'};syncStatus='';onChange();inform('Account eliminato.');
      }
    });
  });
}
function updateCard() {
  const panel=visibleCard();if(!panel)return;
  // Replace only the card, not the profile/statistics (or a running game).
  // Do not discard currently edited input on a background status update.
  if(!busy && panel.contains?.(document.activeElement) && document.activeElement?.matches?.('input')) {
    const status=panel.querySelector('[role=status]');if(status)status.textContent=message||syncStatus;return;
  }
  const holder=document.createElement('div');holder.innerHTML=accountPanel();
  panel.replaceWith(holder.firstElementChild);mountAccountPanel();
}
async function actionRun(fn) {
  if(busy)return;setBusy(true);
  try{await fn();}catch(e){inform(statusText(e));}finally{setBusy(false);}
}
function download(data,name) {
  const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
async function acceptState(next) {
  if(next.status==='signed-in') {
    if(getAccountScope()!==next.user.id&&!canSwitch())return false;
    const changed=getAccountScope()!==next.user.id||getProfile().name!==next.user.username;
    activateAccount(next.user.id,next.user.username);state=next;if(changed)onChange();
  } else state=next;
  updateCard();return true;
}
export async function refresh() {
  if(refreshPromise)return refreshPromise;
  refreshPromise=(async()=>{
    try {
      const next=await api('session');
      if(await acceptState(next) && next.status==='signed-in')await synchronize();
    }catch(e){state={status:e.code==='not_available'?'disabled':'offline'};syncStatus='Offline · progressi sul dispositivo';updateCard();}
  })();
  try{return await refreshPromise;}finally{refreshPromise=null;}
}
function schedule(){clearTimeout(timer);timer=setTimeout(()=>{if(!busy)synchronize().catch(()=>{});else schedule();},800);}
export async function synchronize() {
  if(currentSync)return currentSync;
  const id=getAccountScope(),user=state.user;
  if(state.status!=='signed-in'||!id||id!==user?.id)return false;
  currentSync=(async()=>{
    try {
      syncStatus='Sincronizzazione in corso…';updateCard();
      for(let attempt=0;attempt<3;attempt++) {
        const remote=await api('sync','GET',undefined,id);
        if(getAccountScope()!==id||state.user?.id!==id)return false;
        const meta=getSyncMeta(), sent={results:getResults(),settingsPatch:meta.settingsPatch};
        const existing=new Set(remote.results.map(r=>r.id));
        const additions=sent.results.filter(r=>!existing.has(r.id));
        let latest=remote;
        if(additions.length||Object.keys(sent.settingsPatch).length) {
          try{latest=await api('sync','PUT',{revision:remote.revision,results:additions,settingsPatch:sent.settingsPatch},id);}
          catch(e){if(e.code==='revision_conflict')continue;throw e;}
        }
        if(getAccountScope()!==id||state.user?.id!==id)return false;
        const before=JSON.stringify([getResults(),getSettings()]);
        applyCloudSnapshot(id,latest,sent,state.user.username);
        const changed=before!==JSON.stringify([getResults(),getSettings()]);
        syncStatus=dirty()?'Nuove modifiche in attesa.':'Sincronizzato · '+new Date().toLocaleTimeString('it-IT',{hour:'2-digit',minute:'2-digit'});
        message='';if(changed)onChange();updateCard();if(dirty())schedule();return true;
      }
      throw Error('revision_conflict');
    }catch(e){syncStatus=statusText(e);if(e.status===401||e.code==='account_mismatch')state={status:'guest'};updateCard();return false;}
  })();
  try{return await currentSync;}finally{currentSync=null;}
}
export function initAccounts({changed=()=>{},maySwitch=()=>true}={}) {
  if(ready||typeof window==='undefined'||typeof window.fetch!=='function'||typeof document.createElement!=='function')return;
  ready=true;onChange=changed;canSwitch=maySwitch;setDataChangeListener(schedule);
  const url=new URL(location.href), error=url.searchParams.get('account_error');
  if(error){message=errors[error]||'Accesso non riuscito.';url.searchParams.delete('account_error');history.replaceState(null,'',url.href);}
  window.addEventListener('online',()=>refresh());
  window.addEventListener('focus',()=>{if(!busy)refresh();});
  window.addEventListener('storage',e=>{if(e.key==='brainboard:account:active:v1'&&JSON.stringify(getAccountScope())!==e.newValue)location.reload();});
  refresh();
}
