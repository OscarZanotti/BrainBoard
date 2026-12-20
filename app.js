import { game as torri } from './games/torri.js';
import { game as orbita } from './games/orbita.js';
import { game as sentiero } from './games/sentiero.js';
import { game as nonogram } from './games/nonogram.js';
import { game as sudoku } from './games/sudoku.js';
import { getProfile,setProfile,getResults,saveResult,getRanking,getStats } from './data.js';

const games = [torri,orbita,sentiero,nonogram,sudoku];
const app=document.querySelector('#app'), toast=document.querySelector('#toast');
let dispose=()=>{}, toastId, rankingGame='torri', rankingMode='daily', rankingOrder='accuracy', rankingPeriod='today';
const htmlEscape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function dateKey(d=new Date()){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');}
function seedFrom(text){let n=2166136261; for(const c of text){n=Math.imul(n^c.charCodeAt(0),16777619);}return n>>>0;}
function seconds(t){const n=Math.floor(Number(t)||0);return `${String(Math.floor(n/60)).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`;}
function pct(n){return Number.isFinite(n)?Math.round(n)+'%':'—';}
function notify(text){clearTimeout(toastId);toast.textContent=text;toastId=setTimeout(()=>toast.textContent='',2600);}
function navState(page){document.querySelectorAll('[data-nav]').forEach(b=>{if(b.dataset.nav===page)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});}
function route(){const hash=location.hash.slice(1).split('/');return hash[0]||'home';}
function go(where){if(location.hash==='#'+where)render();else location.hash=where;}
const dailyDone=(id,date=dateKey())=>getResults().some(r=>r.gameId===id&&r.date===date&&r.mode==='daily');
function stat(value,label){return `<div><strong>${value}</strong><small>${label}</small></div>`;}
function renderHome(){
  const profile=getProfile(), stats=getStats(), completed=games.filter(g=>dailyDone(g.id)).length;
  const next=games.find(g=>!dailyDone(g.id));
  const formatted=new Intl.DateTimeFormat('it-IT',{weekday:'long',day:'numeric',month:'long'}).format(new Date());
  app.innerHTML=`
    <section class="hero"><div class="hero-copy"><span class="eyebrow date-label">${formatted}</span><h1>${profile.name==='Ospite'?'Allena la mente.':('Ciao, '+htmlEscape(profile.name)+'.')}</h1><p>Cinque piccoli enigmi. Una nuova sfida ogni giorno.</p><div class="progress-track" aria-hidden="true"><i style="width:${completed*20}%"></i></div><button class="primary-button" data-play="${next?.id||games[0].id}" data-mode="${next?'daily':'practice'}">${next?'Inizia la sfida':'Allenati ancora'} <span aria-hidden="true">→</span></button></div><div class="hero-art" aria-hidden="true"></div></section>
    <div class="stats-strip">${stat(completed+'/5','Oggi')}${stat(stats.streak,'Giorni di fila')}${stat(pct(stats.averageAccuracy),'Correttezza')}</div>
    <section><div class="section-head"><h2>Giochi di oggi</h2><small>${5-completed} da completare</small></div><div class="game-list">
    ${games.map(g=>{const done=dailyDone(g.id);return `<button class="game-card" data-play="${g.id}" data-mode="${done?'practice':'daily'}"><span class="game-art ${g.id}" aria-hidden="true"></span><span class="game-meta"><span class="game-tag ${done?'success-tag':''}">${done?'✓ Completato · Allenati':'Facile · Sfida giornaliera'}</span><span class="game-name">${g.title}</span><span class="game-desc">${g.description}</span></span><span class="card-arrow" aria-hidden="true">→</span></button>`}).join('')}</div></section>
    <p class="mode-note">Allenati senza limiti. I risultati giornalieri e quelli di allenamento sono separati.</p>`;
}
function showGame(g,requestedMode){
 const date=dateKey(),mode=requestedMode==='practice'||dailyDone(g.id,date)?'practice':'daily';
 const seed=seedFrom(mode==='daily'?date+'|'+g.id:g.id+'|'+Date.now()+'|'+Math.random());
 app.innerHTML=`<section class="game-shell"><button class="secondary-button game-back" data-nav="home">← Tutti i giochi</button><div class="game-top"><div><div class="eyebrow">${mode==='daily'?'Sfida giornaliera':'Allenamento'} · Facile</div><h1>${g.title}</h1></div><span class="timer" id="timer" aria-label="Tempo trascorso">◷ 00:00</span></div><div class="panel"><div id="game-mount"></div></div><div class="actions install-note"><button class="secondary-button" data-play="${g.id}" data-mode="practice">Nuovo allenamento</button></div><p class="mode-note">Il cronometro parte all’apertura. Solo la prima soluzione giornaliera entra nella classifica del giorno.</p></section>`;
 const start=performance.now(); let completed=false, cleanup;
 const interval=setInterval(()=>{const timer=document.querySelector('#timer');if(timer)timer.textContent='◷ '+seconds((performance.now()-start)/1000)},250);
 function end(result){
   if(completed)return;completed=true;clearInterval(interval);
   const moves=Math.max(0,Number(result.moves)||0),errors=Math.max(0,Number(result.errors)||0);
   const record=saveResult({gameId:g.id,date,mode,time:Math.max(.1,(performance.now()-start)/1000),moves,errors,accuracy:moves?Math.max(0,Math.round((moves-errors)*100/moves)):100});
   setTimeout(()=>{if(location.hash.startsWith('#play/'+g.id)) showResult(g,record);},150);
 }
 try{cleanup=g.create(document.querySelector('#game-mount'),{seed,mode,complete:end,notify});}
 catch(e){clearInterval(interval);document.querySelector('#game-mount').textContent='Impossibile avviare il gioco. Riprova.';console.error(e);}
 dispose=()=>{clearInterval(interval);if(typeof cleanup==='function')cleanup();};
}
function showResult(g,r){
 dispose();dispose=()=>{};
 app.innerHTML=`<section class="result-card"><div class="result-burst" aria-hidden="true">✓</div><span class="eyebrow">${r.mode==='daily'?'Sfida completata':'Allenamento completato'}</span><h1>Ottimo lavoro!</h1><p>Hai risolto ${g.title}. Il risultato è stato salvato sul dispositivo.</p><div class="stats-strip">${stat(seconds(r.time),'Tempo')}${stat(pct(r.accuracy),'Correttezza')}${stat(r.errors,'Errori')}</div><small>${r.moves} mosse</small><div class="actions"><button class="primary-button" data-rank="${g.id}" data-rank-mode="${r.mode}">Vedi classifica</button><button class="secondary-button" data-nav="home">Tutti i giochi</button></div><button class="secondary-button" data-play="${g.id}" data-mode="practice">Gioca ancora</button></section>`;
}
function renderRanking(){
 const rows=getRanking(rankingGame,rankingPeriod==='today'?dateKey():null,rankingMode).slice();
 if(rankingOrder==='speed')rows.sort((a,b)=>a.time-b.time||b.accuracy-a.accuracy||a.errors-b.errors);
 const game=games.find(g=>g.id===rankingGame)||games[0];
 app.innerHTML=`<header class="page-head"><h1>Classifiche</h1><p>Confronta le tue partite, per velocità o correttezza.</p></header>
 <div class="tabs" aria-label="Modalità"><button data-ranking-mode="daily" aria-pressed="${rankingMode==='daily'}">Giornaliere</button><button data-ranking-mode="practice" aria-pressed="${rankingMode==='practice'}">Allenamento</button></div>
 <section class="panel"><div class="rank-controls"><label>Gioco<select id="rank-game">${games.map(g=>`<option value="${g.id}" ${g.id===rankingGame?'selected':''}>${g.title}</option>`).join('')}</select></label><label>Periodo<select id="rank-period"><option value="today" ${rankingPeriod==='today'?'selected':''}>Oggi</option><option value="all" ${rankingPeriod==='all'?'selected':''}>Tutte le partite</option></select></label></div>
 <div class="tabs" aria-label="Ordinamento"><button data-order="accuracy" aria-pressed="${rankingOrder==='accuracy'}">Correttezza</button><button data-order="speed" aria-pressed="${rankingOrder==='speed'}">Velocità</button></div>
 <h2>${game.title}</h2><small>Classifica locale · ${rows.length} ${rows.length===1?'risultato':'risultati'}</small>
 ${rows.length?rows.slice(0,100).map((r,i)=>`<div class="ranking-row"><span class="rank-number">${i+1}°</span><div class="rank-detail"><b>${htmlEscape(r.name)}</b><p><small>${r.date.split('-').reverse().join('/')} · ${r.errors} errori</small></p></div><div class="rank-score"><strong>${rankingOrder==='speed'?seconds(r.time):pct(r.accuracy)}</strong><br><small>${rankingOrder==='speed'?pct(r.accuracy):seconds(r.time)}</small></div></div>`).join(''):'<div class="empty-state"><h3>Nessuna partita ancora</h3><p>Completa un enigma per vedere il tuo risultato.</p><button class="primary-button" data-play="'+game.id+'" data-mode="'+rankingMode+'">Gioca</button></div>'}
 </section><p class="mode-note">In questa versione i risultati sono sul tuo dispositivo, non ancora condivisi con altri utenti.</p>`;
 document.querySelector('#rank-game').addEventListener('change',e=>{rankingGame=e.target.value;renderRanking();});
 document.querySelector('#rank-period').addEventListener('change',e=>{rankingPeriod=e.target.value;renderRanking();});
}
function renderProfile(){
 const profile=getProfile(),stats=getStats();
 app.innerHTML=`<header class="page-head"><h1>Profilo</h1><p>Il tuo spazio personale su BrainBoard.</p></header>
 <div class="stats-strip">${stat(stats.completed,'Partite finite')}${stat(stats.streak,'Giorni di fila')}${stat(stats.bestTime==null?'—':seconds(stats.bestTime),'Miglior tempo')}</div>
 <section class="panel"><h2>Nome giocatore</h2><form class="profile-form" id="profile-form"><label for="profile-name">Come ti chiami?</label><input id="profile-name" type="text" maxlength="40" value="${htmlEscape(profile.name==='Ospite'?'':profile.name)}" placeholder="Il tuo nickname"><button class="primary-button" type="submit">Salva profilo</button></form></section>
 <section class="panel"><h2>Installa BrainBoard</h2><p>Su iPhone apri l'app in Safari, tocca Condividi e scegli «Aggiungi alla schermata Home». Su Android usa il menu del browser.</p><p class="mode-note">Puoi giocare offline dopo il primo caricamento. I progressi rimangono nel browser.</p></section>`;
 document.querySelector('#profile-form').addEventListener('submit',e=>{e.preventDefault();setProfile(document.querySelector('#profile-name').value);notify('Profilo salvato');renderProfile();});
}
function render(){
 dispose();dispose=()=>{};window.scrollTo(0,0);
 const parts=location.hash.slice(1).split('/');const page=parts[0]||'home';
 navState(page==='play'?'home':page);
 if(page==='ranking')renderRanking();
 else if(page==='profile')renderProfile();
 else if(page==='play'){
   const g=games.find(x=>x.id===parts[1]);g?showGame(g,parts[2]):renderHome();
 }else renderHome();
}
document.addEventListener('click',e=>{
 const button=e.target.closest('button');if(!button)return;
 if(button.dataset.nav){go(button.dataset.nav);return;}
 if(button.dataset.play){const mode=button.dataset.mode||'daily';go('play/'+button.dataset.play+'/'+mode);return;}
 if(button.dataset.rank){rankingGame=button.dataset.rank;rankingMode=button.dataset.rankMode||'daily';rankingPeriod='today';go('ranking');return;}
 if(button.dataset.rankingMode){rankingMode=button.dataset.rankingMode;renderRanking();return;}
 if(button.dataset.order){rankingOrder=button.dataset.order;renderRanking();}
});
window.addEventListener('hashchange',render);
render();
if('serviceWorker' in navigator){navigator.serviceWorker.register('./sw.js').catch(e=>console.warn('Offline non disponibile',e));}
