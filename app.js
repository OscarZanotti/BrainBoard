import { game as torri } from './games/torri.js';
import { game as orbita } from './games/orbita.js';
import { game as sentiero } from './games/sentiero.js';
import { game as nonogram } from './games/nonogram.js';
import { game as sudoku } from './games/sudoku.js';
import { game as circuito } from './games/circuito.js';
import { game as bilancia } from './games/bilancia.js';
import { game as mosaico } from './games/mosaico.js';
import { game as somma } from './games/somma.js';
import { game as serie } from './games/serie.js';
import { game as frazioni } from './games/frazioni.js';
import { game as eco } from './games/eco.js';
import { game as duo } from './games/duo.js';
import { game as lampo } from './games/lampo.js';
import { game as anagrammi } from './games/anagrammi.js';
import { game as lessico } from './games/lessico.js';
import { game as alfabeto } from './games/alfabeto.js';
import { getProfile,setProfile,getResults,saveResult,getRanking,getStats } from './data.js';

const categories = [
  {id:'logica', title:'Logica', games:[torri,orbita,circuito,bilancia]},
  {id:'visuale', title:'Logica visiva', filter:'Visiva', games:[sentiero,nonogram,mosaico]},
  {id:'numeri', title:'Numeri', games:[sudoku,somma,serie,frazioni]},
  {id:'memoria', title:'Memoria e attenzione', filter:'Memoria', games:[eco,duo,lampo]},
  {id:'parole', title:'Parole', games:[anagrammi,lessico,alfabeto]}
];
const games = categories.flatMap(c=>c.games);
let homeCategory='all';
const thumbnails={
 circuito:['┌','─','┐','│','┬','│','└','─','┘'],
 bilancia:['?','＝','●'],
 mosaico:['●','■','▲','▲','●','■','■','▲','●'],
 somma:['2','6','3','4'],
 serie:['2','4','?'],
 frazioni:['',''],
 eco:['●','○','○','○','●','○','○','○','●'],
 duo:['◆','●','●','◆'],
 lampo:['✳','✳','✳','✳','✦','✳','✳','✳','✳'],
 anagrammi:['R','A','M','E'],
 lessico:['A','B','?'],
 alfabeto:['C','A','B']
};
const app=document.querySelector('#app'), toast=document.querySelector('#toast');
let dispose=()=>{}, toastId, rankingGame='torri', rankingMode='daily', rankingOrder='accuracy', rankingPeriod='today';
const htmlEscape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function dateKey(d=new Date()){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');}
function seedFrom(text){let n=2166136261; for(const c of text){n=Math.imul(n^c.charCodeAt(0),16777619);}return n>>>0;}
function seconds(t){const n=Math.floor(Number(t)||0);return `${String(Math.floor(n/60)).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`;}
function pct(n){return Number.isFinite(n)?Math.round(n)+'%':'—';}
function notify(text){clearTimeout(toastId);toast.textContent=text;toastId=setTimeout(()=>toast.textContent='',2600);}
function navState(page){document.querySelectorAll('[data-nav]').forEach(b=>{if(b.dataset.nav===page)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});}
function go(where){if(location.hash==='#'+where)render();else location.hash=where;}
function replaceRoute(where){
 if(typeof globalThis.history?.replaceState==='function'){history.replaceState(null,'','#'+where);render();}
 else go(where);
}
const dailyResult=(id,date=dateKey())=>getResults().find(r=>r.gameId===id&&r.date===date&&r.mode==='daily');
const dailyDone=(id,date=dateKey())=>Boolean(dailyResult(id,date));
function stat(value,label){return `<div><strong>${htmlEscape(value)}</strong><small>${htmlEscape(label)}</small></div>`;}
function count(n){const x=Number(n);return Number.isFinite(x)?Math.max(0,Math.round(x)):0;}
function gameArt(g){
 const tiles=thumbnails[g.id];
 return `<span class="game-art ${htmlEscape(g.id)}" aria-hidden="true">${tiles?`<span class="mini-board">${tiles.map(tile=>`<i>${htmlEscape(tile)}</i>`).join('')}</span>`:''}</span>`;
}
function gameCard(g,record){
 return `<article class="catalog-card${record?' catalog-done':''}"><button type="button" class="catalog-launch" ${record?`data-result="${htmlEscape(record.id)}" data-game="${htmlEscape(g.id)}"`:`data-play="${htmlEscape(g.id)}" data-mode="daily"`} aria-label="${record?'Vedi risultato di':'Gioca la sfida giornaliera di'} ${htmlEscape(g.title)}" aria-describedby="desc-${g.id}">${gameArt(g)}<span class="catalog-copy"><strong class="game-name">${htmlEscape(g.title)}</strong><span class="game-desc" id="desc-${g.id}">${htmlEscape(g.description)}</span><span class="catalog-status ${record?'success-tag':''}">${record?'✓ '+seconds(record.time)+' · '+pct(record.accuracy):'Gioca oggi'} <span aria-hidden="true">→</span></span></span></button><button type="button" class="catalog-practice" data-play="${htmlEscape(g.id)}" data-mode="practice" aria-label="Allenati con ${htmlEscape(g.title)}"><span aria-hidden="true">↻</span> Allenati</button></article>`;
}
function renderHome(){
 const profile=getProfile(), stats=getStats(), today=dateKey();
 const results=new Map();
 for(const r of getResults()) if(r.date===today&&r.mode==='daily'&&!results.has(r.gameId))results.set(r.gameId,r);
 const completed=games.filter(g=>results.has(g.id)).length;
 const next=games.find(g=>!results.has(g.id));
 const visible=categories.filter(c=>homeCategory==='all'||homeCategory===c.id);
 const formatted=new Intl.DateTimeFormat('it-IT',{weekday:'long',day:'numeric',month:'long'}).format(new Date());
 app.innerHTML=`
 <section class="hero"><div class="hero-copy"><span class="eyebrow date-label">${htmlEscape(formatted)}</span><h1>${profile.name==='Ospite'?'Allena la mente.':('Ciao, '+htmlEscape(profile.name)+'.')}</h1><p>${games.length} minigiochi. Nuove sfide ogni giorno.</p><div class="progress-track" role="progressbar" aria-label="Sfide completate oggi" aria-valuenow="${completed}" aria-valuemin="0" aria-valuemax="${games.length}"><i style="width:${completed/games.length*100}%"></i></div><button class="primary-button" data-play="${next?.id||games[0].id}" data-mode="${next?'daily':'practice'}">${next?'Inizia la sfida':'Allenati ancora'} <span aria-hidden="true">→</span></button></div><div class="hero-art" aria-hidden="true"></div></section>
 <div class="stats-strip">${stat(completed+'/'+games.length,'Oggi')}${stat(stats.streak,'Giorni di fila')}${stat(pct(stats.averageAccuracy),'Correttezza')}</div>
 <section class="catalog"><div class="section-head catalog-heading"><div><h2>Esplora i giochi</h2><p>${games.length-completed} sfide da completare oggi</p></div></div>
 <div class="category-filters" role="group" aria-label="Filtra per categoria">${[{id:'all',title:'Tutti'},...categories].map(c=>`<button type="button" class="category-filter category-${c.id}" data-category="${c.id}" aria-pressed="${homeCategory===c.id}">${htmlEscape(c.filter||c.title)}</button>`).join('')}</div>
 <div class="catalog-groups">${visible.map(c=>{const done=c.games.filter(g=>results.has(g.id)).length;return `<section class="catalog-group category-${c.id}" aria-labelledby="category-title-${c.id}"><div class="group-head"><h3 id="category-title-${c.id}"><span class="category-dot" aria-hidden="true"></span>${htmlEscape(c.title)}</h3><span class="group-count" aria-label="${done} di ${c.games.length} completate">${done}/${c.games.length}</span></div><div class="catalog-grid">${c.games.map(g=>gameCard(g,results.get(g.id))).join('')}</div></section>`}).join('')}</div></section>
 <p class="mode-note">Allenati senza limiti. I risultati giornalieri e quelli di allenamento sono separati.</p>`;
}
function showGame(g,requestedMode){
 const date=dateKey(),mode=requestedMode==='practice'?'practice':'daily';
 const previous=mode==='daily'?dailyResult(g.id,date):null;
 if(previous){replaceRoute('result/'+g.id+'/'+encodeURIComponent(previous.id));return;}
 const seed=seedFrom(mode==='daily'?date+'|'+g.id:g.id+'|'+Date.now()+'|'+Math.random());
 app.innerHTML=`<section class="game-shell"><button class="secondary-button game-back" data-nav="home">← Tutti i giochi</button><div class="game-top"><div><div class="eyebrow">${mode==='daily'?'Sfida giornaliera':'Allenamento'}</div><h1>${htmlEscape(g.title)}</h1></div><span class="timer" id="timer" aria-label="Tempo trascorso">◷ 00:00</span></div><div class="panel game-content-panel"><div id="game-mount"></div></div><div class="actions install-note"><button class="secondary-button" data-play="${g.id}" data-mode="practice">${mode==='daily'?'Passa ad allenamento':'Nuovo allenamento'}</button></div><p class="mode-note">Il cronometro parte all’apertura. Solo la prima soluzione giornaliera entra nella classifica del giorno.</p></section>`;
 const start=performance.now(); let completed=false, cleanup, active=true, resultTimer;
 const interval=setInterval(()=>{const timer=document.querySelector('#timer');if(timer)timer.textContent='◷ '+seconds((performance.now()-start)/1000)},250);
 function end(result){
   if(completed||!active)return;completed=true;clearInterval(interval);
   const errors=count(result?.errors), moves=Math.max(errors,count(result?.moves));
   // A concurrent tab may already have completed today's challenge.
   const finalMode=mode==='daily'&&dailyDone(g.id,date)?'practice':mode;
   const record=saveResult({gameId:g.id,date,mode:finalMode,time:Math.max(.1,(performance.now()-start)/1000),moves,errors,accuracy:moves?Math.max(0,Math.round((moves-errors)*100/moves)):errors?0:100});
   resultTimer=setTimeout(()=>{if(active)replaceRoute('result/'+g.id+'/'+encodeURIComponent(record.id));},150);
 }
 try{cleanup=g.create(document.querySelector('#game-mount'),{seed,mode,complete:end,notify});}
 catch(e){clearInterval(interval);document.querySelector('#game-mount').textContent='Impossibile avviare il gioco. Riprova.';console.error(e);}
 dispose=()=>{active=false;clearInterval(interval);clearTimeout(resultTimer);if(typeof cleanup==='function')cleanup();};
}
function showResult(g,r){
 dispose();dispose=()=>{};
 app.innerHTML=`<section class="result-card"><div class="result-burst" aria-hidden="true">✓</div><span class="eyebrow">${r.mode==='daily'?'Sfida completata':'Allenamento completato'}</span><h1>Ottimo lavoro!</h1><p>Hai risolto ${htmlEscape(g.title)}. Il risultato è stato salvato sul dispositivo.</p><div class="stats-strip">${stat(seconds(r.time),'Tempo')}${stat(pct(r.accuracy),'Correttezza')}${stat(count(r.errors),'Errori')}</div><small>${count(r.moves)} mosse</small><div class="actions"><button class="primary-button" data-rank="${g.id}" data-rank-mode="${r.mode==='daily'?'daily':'practice'}">Vedi classifica</button><button class="secondary-button" data-nav="home">Tutti i giochi</button></div><button class="secondary-button" data-play="${g.id}" data-mode="practice">Gioca ancora</button></section>`;
}
function renderRanking(){
 const rows=getRanking(rankingGame,rankingPeriod==='today'?dateKey():null,rankingMode).slice();
 if(rankingOrder==='speed')rows.sort((a,b)=>a.time-b.time||b.accuracy-a.accuracy||a.errors-b.errors);
 const game=games.find(g=>g.id===rankingGame)||games[0];
 app.innerHTML=`<header class="page-head"><h1>Classifiche</h1><p>Confronta le tue partite, per velocità o correttezza.</p></header>
 <div class="tabs" aria-label="Modalità"><button data-ranking-mode="daily" aria-pressed="${rankingMode==='daily'}">Giornaliere</button><button data-ranking-mode="practice" aria-pressed="${rankingMode==='practice'}">Allenamento</button></div>
 <section class="panel"><div class="rank-controls"><label>Gioco<select id="rank-game">${categories.map(c=>`<optgroup label="${htmlEscape(c.title)}">${c.games.map(g=>`<option value="${htmlEscape(g.id)}" ${g.id===rankingGame?'selected':''}>${htmlEscape(g.title)}</option>`).join('')}</optgroup>`).join('')}</select></label><label>Periodo<select id="rank-period"><option value="today" ${rankingPeriod==='today'?'selected':''}>Oggi</option><option value="all" ${rankingPeriod==='all'?'selected':''}>Tutte le partite</option></select></label></div>
 <div class="tabs" aria-label="Ordinamento"><button data-order="accuracy" aria-pressed="${rankingOrder==='accuracy'}">Correttezza</button><button data-order="speed" aria-pressed="${rankingOrder==='speed'}">Velocità</button></div>
 <h2>${htmlEscape(game.title)}</h2><small>Classifica locale · ${rows.length} ${rows.length===1?'risultato':'risultati'}</small>
 ${rows.length?rows.slice(0,100).map((r,i)=>`<div class="ranking-row"><span class="rank-number">${i+1}°</span><div class="rank-detail"><b>${htmlEscape(r.name)}</b><p><small>${htmlEscape(String(r.date||'').split('-').reverse().join('/'))} · ${count(r.errors)} errori</small></p></div><div class="rank-score"><strong>${rankingOrder==='speed'?seconds(r.time):pct(r.accuracy)}</strong><br><small>${rankingOrder==='speed'?pct(r.accuracy):seconds(r.time)}</small></div></div>`).join(''):'<div class="empty-state"><h3>Nessuna partita ancora</h3><p>Completa un enigma per vedere il tuo risultato.</p><button class="primary-button" data-play="'+game.id+'" data-mode="'+rankingMode+'">Gioca</button></div>'}
 </section><p class="mode-note">In questa versione i risultati sono sul tuo dispositivo, non ancora condivisi con altri utenti.</p>`;
 document.querySelector('#rank-game').addEventListener('change',e=>{rankingGame=e.target.value;renderRanking();});
 document.querySelector('#rank-period').addEventListener('change',e=>{rankingPeriod=e.target.value;renderRanking();});
}
function renderProfile(){
 const profile=getProfile(),stats=getStats();
 app.innerHTML=`<header class="page-head"><h1>Profilo</h1><p>Il tuo spazio personale su BrainBoard.</p></header>
 <div class="stats-strip">${stat(stats.completed,'Partite finite')}${stat(stats.streak,'Giorni di fila')}${stat(stats.bestTime==null?'—':seconds(stats.bestTime),'Miglior tempo')}</div>
 <section class="panel"><h2>Nome giocatore</h2><form class="profile-form" id="profile-form"><label for="profile-name">Come ti chiami?</label><input id="profile-name" type="text" maxlength="40" value="${htmlEscape(profile.name==='Ospite'?'':profile.name)}" placeholder="Il tuo nickname"><button class="primary-button" type="submit">Salva profilo</button></form></section>
 <section class="panel"><h2>Installa BrainBoard</h2><p>Su iPhone apri l'app in Safari, tocca Condividi e scegli «Aggiungi alla schermata Home». Su Android usa il menu del browser.</p><p class="mode-note">Puoi giocare offline dopo il primo caricamento. I progressi rimangono nel browser.</p></section><p class="mode-note app-version">BrainBoard v0.2</p>`;
 document.querySelector('#profile-form').addEventListener('submit',e=>{e.preventDefault();setProfile(document.querySelector('#profile-name').value);notify('Profilo salvato');renderProfile();});
}
function render(){
 dispose();dispose=()=>{};window.scrollTo(0,0);
 const parts=location.hash.slice(1).split('/');const page=parts[0]||'home';
 navState(page==='play'||page==='result'?'home':page);
 if(page==='ranking')renderRanking();
 else if(page==='profile')renderProfile();
 else if(page==='play'){
   const g=games.find(x=>x.id===parts[1]);g?showGame(g,parts[2]):renderHome();
 }else if(page==='result'){
   const g=games.find(x=>x.id===parts[1]), r=g&&getResults().find(x=>x.gameId===g.id&&encodeURIComponent(x.id)===parts[2]);
   if(g&&r)showResult(g,r);else renderHome();
 }else renderHome();
}
document.addEventListener('click',e=>{
 const button=e.target.closest('button');if(!button)return;
 if(button.dataset.nav){go(button.dataset.nav);return;}
 if(button.dataset.category){if(!['all',...categories.map(c=>c.id)].includes(button.dataset.category))return;homeCategory=button.dataset.category;renderHome();const replacement=document.querySelector(`[data-category="${homeCategory}"]`);replacement?.focus?.({preventScroll:true});return;}
 if(button.dataset.result){go('result/'+button.dataset.game+'/'+encodeURIComponent(button.dataset.result));return;}
 if(button.dataset.play){const mode=button.dataset.mode||'daily';go('play/'+button.dataset.play+'/'+mode);return;}
 if(button.dataset.rank){rankingGame=button.dataset.rank;rankingMode=button.dataset.rankMode||'daily';rankingPeriod='today';go('ranking');return;}
 if(button.dataset.rankingMode){rankingMode=button.dataset.rankingMode;renderRanking();return;}
 if(button.dataset.order){rankingOrder=button.dataset.order;renderRanking();}
});
window.addEventListener('hashchange',render);
render();
if('serviceWorker' in navigator){navigator.serviceWorker.register('./sw.js').catch(e=>console.warn('Offline non disponibile',e));}
