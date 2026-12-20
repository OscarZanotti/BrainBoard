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
import {getProfile,setProfile,getResults,saveResult,getRanking,getStats,getSettings,setSettings,getFavorites,toggleFavorite} from './data.js';
import {renderAnalytics} from './stats.js';
import {initAudio,updateAudio,feedback} from './audio.js';

const categories = [
  {id:'logica', title:'Logica', subtitle:'Ragiona e deduci', games:[torri,orbita,circuito,bilancia]},
  {id:'visuale', title:'Logica visiva', subtitle:'Osserva e collega', games:[sentiero,nonogram,mosaico]},
  {id:'numeri', title:'Numeri', subtitle:'Conta e confronta', games:[sudoku,somma,serie,frazioni]},
  {id:'memoria', title:'Memoria', subtitle:'Ricorda e concentrati', games:[eco,duo,lampo]},
  {id:'parole', title:'Parole', subtitle:'Gioca con il linguaggio', games:[anagrammi,lessico,alfabeto]}
];
const games = categories.flatMap(c=>c.games);
const thumbnails={
 circuito:['┌','─','┐','│','┬','│','└','─','┘'], bilancia:['?','＝','●'],
 mosaico:['●','■','▲','▲','●','■','■','▲','●'], somma:['2','6','3','4'],
 serie:['2','4','?'], frazioni:['',''], eco:['●','○','○','○','●','○','○','○','●'],
 duo:['◆','●','●','◆'], lampo:['✳','✳','✳','✳','✦','✳','✳','✳','✳'],
 anagrammi:['R','A','M','E'], lessico:['A','B','?'], alfabeto:['C','A','B']
};
const themes=[
 {id:'sage',title:'Salvia',bg:'#f3f5ee',piece:'#47765f'},
 {id:'rose',title:'Petalo',bg:'#fff0ef',piece:'#a64c65'},
 {id:'lavender',title:'Lavanda',bg:'#f5f0fc',piece:'#74599c'},
 {id:'ocean',title:'Marea',bg:'#edf5f8',piece:'#316d94'},
 {id:'sand',title:'Sabbia',bg:'#f9f0e2',piece:'#8a603e'}
];
const levels={easy:'Facile',normal:'Normale',hard:'Difficile'};
const app=document.querySelector('#app'), toast=document.querySelector('#toast');
let dispose=()=>{}, toastId, rankingGame='torri', rankingMode='daily', rankingOrder='accuracy', rankingPeriod='today', rankingDifficulty='normal', rankingDate=null;
let analyticsOpts={mode:'all',difficulty:'all',period:'all'};
let previousRoute='', returnRoute='home', transitionTimer;

const htmlEscape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function dateKey(d=new Date()){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');}
function parseDay(key){
 if(typeof key!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(key))return null;
 const [y,m,d]=key.split('-').map(Number);
 if(y<1900||y>9999)return null;
 const date=new Date(y,m-1,d,12);
 return dateKey(date)===key?date:null;
}
function playableDay(key){return parseDay(key)&&key<=dateKey()?key:dateKey();}
function monthLabel(date){return new Intl.DateTimeFormat('it-IT',{month:'long',year:'numeric'}).format(date);}
function fullDate(key){return new Intl.DateTimeFormat('it-IT',{weekday:'long',day:'numeric',month:'long'}).format(parseDay(key)||new Date());}
function seedFrom(text){let n=2166136261; for(const c of text){n=Math.imul(n^c.charCodeAt(0),16777619);}return n>>>0;}
function seconds(t){if(t==null)return '—';const n=Math.max(0,Math.floor(Number(t)||0));return `${String(Math.floor(n/60)).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`;}
function pct(n){return Number.isFinite(n)?Math.round(n)+'%':'—';}
function count(n){const x=Number(n);return Number.isFinite(x)?Math.max(0,Math.round(x)):0;}
function notify(text){clearTimeout(toastId);toast.textContent=text;toastId=setTimeout(()=>toast.textContent='',2600);}
function navState(page){document.querySelectorAll('[data-nav]').forEach(b=>{if(b.dataset.nav===page)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});}
function go(where){if(location.hash==='#'+where)render();else location.hash=where;}
function replaceRoute(where){
 if(typeof globalThis.history?.replaceState==='function'){history.replaceState(null,'','#'+where);render();}
 else go(where);
}
const dailyResult=(id,date=dateKey())=>getResults().find(r=>r.gameId===id&&r.date===date&&r.mode==='daily');
function dailyMap(date=dateKey()){
 const records=new Map();
 for(const r of getResults()) if(r.date===date&&r.mode==='daily'&&!records.has(r.gameId)&&games.some(g=>g.id===r.gameId))records.set(r.gameId,r);
 return records;
}
function stat(value,label){return `<div><strong>${htmlEscape(value)}</strong><small>${htmlEscape(label)}</small></div>`;}
function gameArt(g){
 const tiles=thumbnails[g.id];
 return `<span class="game-art ${htmlEscape(g.id)}" aria-hidden="true">${tiles?`<span class="mini-board">${tiles.map(tile=>`<i>${htmlEscape(tile)}</i>`).join('')}</span>`:''}</span>`;
}
function gameCard(g,record,date=dateKey(),favorites=getFavorites()){
 const favorite=favorites.includes(g.id);
 return `<article class="catalog-card${record?' catalog-done':''}">
 <button type="button" class="catalog-launch" ${record?`data-result="${htmlEscape(record.id)}" data-game="${htmlEscape(g.id)}"`:`data-play="${htmlEscape(g.id)}" data-mode="daily" data-date="${date}"`} aria-label="${record?'Vedi risultato di':'Gioca la sfida giornaliera di'} ${htmlEscape(g.title)}">${gameArt(g)}<span class="catalog-copy"><strong class="game-name">${htmlEscape(g.title)}</strong><span class="game-desc">${htmlEscape(g.description)}</span><span class="catalog-status ${record?'success-tag':''}">${record?'✓ '+seconds(record.time)+' · '+pct(record.accuracy):date===dateKey()?'Gioca oggi':'Gioca'} <span aria-hidden="true">→</span></span></span></button>
 <div class="catalog-actions"><button type="button" class="catalog-practice" data-play="${g.id}" data-mode="practice" aria-label="Allenati con ${htmlEscape(g.title)}"><span aria-hidden="true">↻</span> Allenati</button><button type="button" class="favorite-toggle" data-favorite="${g.id}" aria-pressed="${favorite}" aria-label="${favorite?'Rimuovi dai':'Aggiungi ai'} preferiti: ${htmlEscape(g.title)}"><span aria-hidden="true">${favorite?'♥':'♡'}</span></button></div></article>`;
}
function cards(items,date=dateKey()){
 const records=dailyMap(date), favorites=getFavorites();
 return `<div class="catalog-grid">${items.map(g=>gameCard(g,records.get(g.id),date,favorites)).join('')}</div>`;
}
function backLink(route,label){return `<button class="back-link secondary-button" data-nav="${route}">← ${htmlEscape(label)}</button>`;}
function detailHeading(title,subtitle,back='home',label='Giochi'){
 return `<div class="detail-heading">${backLink(back,label)}<header class="page-head"><h1>${htmlEscape(title)}</h1>${subtitle?`<p>${htmlEscape(subtitle)}</p>`:''}</header></div>`;
}
function renderHome(){
 const profile=getProfile(),stats=getStats(),today=dateKey(),records=dailyMap(today);
 const completed=records.size, next=games.find(g=>!records.has(g.id)), favorites=getFavorites();
 app.innerHTML=`
 <header class="home-heading"><span class="eyebrow date-label">${htmlEscape(fullDate(today))}</span><h1>${profile.name==='Ospite'?'Tempo per te.':('Ciao, '+htmlEscape(profile.name)+'.')}</h1></header>
 <section class="daily-card">
   <div class="daily-copy"><span class="eyebrow">Le sfide di oggi</span><h2>${completed===games.length?'Tutte risolte!':'Un piccolo passo, ogni giorno.'}</h2><p>${completed}/${games.length} completate</p>
   <div class="progress-track daily-progress" role="progressbar" aria-label="Sfide completate oggi" aria-valuenow="${completed}" aria-valuemin="0" aria-valuemax="${games.length}"><i style="width:${completed/games.length*100}%"></i></div>
   <div class="actions"><button class="primary-button" data-play="${next?.id||games[0].id}" data-mode="${next?'daily':'practice'}">${next?'Gioca '+htmlEscape(next.title):'Allenati ancora'} <span aria-hidden="true">→</span></button><button class="secondary-button" data-nav="calendar">Calendario</button></div></div>
   <div class="daily-orbit" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
 </section>
 <div class="stats-strip">${stat(stats.streak,'Giorni di fila')}${stat(stats.completed,'Partite finite')}${stat(pct(stats.averageAccuracy),'Correttezza')}</div>
 <section aria-labelledby="category-title"><div class="section-head"><h2 id="category-title">Esplora</h2><small>${games.length} giochi</small></div>
 <div class="category-mosaic">${categories.map(c=>{
    const done=c.games.filter(g=>records.has(g.id)).length;
    return `<button type="button" class="category-tile category-${c.id}" data-nav="category/${c.id}"><span class="category-illustration">${gameArt(c.games[0])}${gameArt(c.games[c.games.length-1])}</span><span class="tile-copy"><strong>${htmlEscape(c.title)}</strong><small>${done}/${c.games.length} oggi</small></span><span class="tile-arrow" aria-hidden="true">↗</span></button>`;
 }).join('')}<button type="button" class="category-tile category-favorites" data-nav="favorites"><span class="category-illustration favorite-art" aria-hidden="true">♥</span><span class="tile-copy"><strong>Preferiti</strong><small>${favorites.length} ${favorites.length===1?'gioco':'giochi'}</small></span><span class="tile-arrow" aria-hidden="true">↗</span></button></div></section>`;
}
function renderCategory(category){
 const records=dailyMap(),completed=category.games.filter(g=>records.has(g.id)).length;
 app.innerHTML=`${detailHeading(category.title,category.subtitle)}<div class="section-head"><h2>Giochi della sezione</h2><small>${completed}/${category.games.length} oggi</small></div>${cards(category.games)}<p class="mode-note">Una nuova sfida al giorno, allenamento libero a tre livelli.</p>`;
}
function renderFavorites(){
 const list=getFavorites(), items=games.filter(g=>list.includes(g.id));
 app.innerHTML=`${detailHeading('Preferiti',items.length?`${items.length} ${items.length===1?'gioco scelto':'giochi scelti'} da te.`:'I tuoi giochi, a portata di mano.')}${items.length?cards(items):'<div class="empty-state"><div class="result-burst" aria-hidden="true">♡</div><h2>Segui il tuo gusto</h2><p>Tocca il cuore accanto a un gioco per aggiungerlo qui.</p><button class="primary-button" data-nav="home">Esplora i giochi</button></div>'}`;
}
function renderCalendar(requested){
 const selected=playableDay(requested),date=parseDay(selected),today=dateKey(),records=dailyMap(selected);
 const y=date.getFullYear(),m=date.getMonth();
 const monthStart=new Date(y,m,1,12), firstWeekday=(monthStart.getDay()+6)%7, length=new Date(y,m+1,0,12).getDate();
 const datesCompleted=new Map();
 for(const r of getResults())if(r.mode==='daily'&&games.some(g=>g.id===r.gameId)){
   if(!datesCompleted.has(r.date))datesCompleted.set(r.date,new Set());
   datesCompleted.get(r.date).add(r.gameId);
 }
 let cells='';
 for(let i=0;i<firstWeekday;i++)cells+='<span class="calendar-blank" aria-hidden="true"></span>';
 for(let day=1;day<=length;day++){
    const current=dateKey(new Date(y,m,day,12)),done=datesCompleted.get(current)?.size||0;
    cells+=`<button type="button" class="calendar-day${current===selected?' calendar-selected':''}${current===today?' calendar-today':''}${done===games.length?' calendar-complete':''}" aria-label="${htmlEscape(fullDate(current))}, ${done} di ${games.length} sfide" aria-pressed="${current===selected}" ${current>today?'disabled':`data-nav="calendar/${current}"`}><span>${day}</span><span class="day-progress" aria-hidden="true">${current<=today&&done?`<i style="--day-progress:${done/games.length*100}%"></i>`:''}</span></button>`;
 }
 const previous=dateKey(new Date(y,m-1,1,12)),next=dateKey(new Date(y,m+1,1,12));
 const weekdays=['Lun','Mar','Mer','Gio','Ven','Sab','Dom'];
 app.innerHTML=`<header class="page-head"><h1>Calendario</h1><p>Le sfide del giorno, anche quelle che ti sei perso.</p></header>
 <section class="panel calendar-panel"><div class="calendar-header"><button class="secondary-button" data-nav="calendar/${previous}" aria-label="Mese precedente" ${y===1900&&m===0?'disabled':''}>‹</button><h2>${htmlEscape(monthLabel(date))}</h2><button class="secondary-button" ${next>today?'disabled':`data-nav="calendar/${next}"`} aria-label="Mese successivo">›</button></div>
 <div class="calendar-grid" role="group" aria-label="Giorni del mese">${weekdays.map(x=>`<span class="calendar-weekday" aria-hidden="true">${x}</span>`).join('')}${cells}</div>
 ${selected!==today?`<button class="secondary-button" data-nav="calendar/${today}">Torna a oggi</button>`:''}</section>
 <section class="calendar-challenges"><div class="section-head"><div><h2>${selected===today?'Oggi':htmlEscape(fullDate(selected))}</h2><small>${records.size}/${games.length} completate</small></div></div>${cards(games,selected)}</section>`;
}
function normalizeLevel(value){return Object.hasOwn(levels,value)?value:'normal';}
function practiceControls(g,difficulty){
 return `<div class="difficulty-controls"><label>Livello · Cambia per iniziare una nuova partita</label><div class="tabs" role="group" aria-label="Difficoltà">${Object.entries(levels).map(([id,label])=>`<button type="button" data-play="${g.id}" data-mode="practice" data-difficulty="${id}" aria-pressed="${id===difficulty}" ${id===difficulty?'disabled':''}>${label}</button>`).join('')}</div></div>`;
}
function renderPractice(g){
 const category=categories.find(c=>c.games.includes(g)),back=returnRoute==='favorites'?'favorites':returnRoute.startsWith('calendar')?returnRoute:category?'category/'+category.id:'home',label=returnRoute==='favorites'?'Preferiti':back.startsWith('calendar')?'Calendario':category?.title||'Giochi';
 const notes={easy:'Per prendere confidenza.',normal:'Il livello delle sfide quotidiane.',hard:'Più elementi, meno margine di errore.'};
 app.innerHTML=`<section class="game-shell practice-setup">${backLink(back,label)}<div class="practice-art">${gameArt(g)}</div><header class="page-head"><span class="eyebrow">Allenamento</span><h1>${htmlEscape(g.title)}</h1><p>Scegli il tuo livello.</p></header><div class="practice-levels">${Object.entries(levels).map(([id,label])=>`<button class="level-option level-${id}" data-play="${g.id}" data-mode="practice" data-difficulty="${id}"><span class="level-dots" aria-hidden="true">${[1,2,3].map(i=>`<i class="${i<=['easy','normal','hard'].indexOf(id)+1?'filled':''}"></i>`).join('')}</span><span><strong>${label}</strong><small>${notes[id]}</small></span><span aria-hidden="true">→</span></button>`).join('')}</div></section>`;
}
function showGame(g,requestedMode,requestedDifficulty,requestedDate){
 const mode=requestedMode==='practice'?'practice':'daily',difficulty=mode==='daily'?'normal':normalizeLevel(requestedDifficulty);
 const date=mode==='daily'?playableDay(requestedDate):dateKey();
 const previous=mode==='daily'?dailyResult(g.id,date):null;
 if(previous){replaceRoute('result/'+g.id+'/'+encodeURIComponent(previous.id));return;}
 const category=categories.find(c=>c.games.includes(g));
 const seed=seedFrom(mode==='daily'?date+'|'+g.id:g.id+'|'+difficulty+'|'+Date.now()+'|'+Math.random());
 const back=returnRoute==='favorites'?'favorites':returnRoute.startsWith('calendar')?(mode==='daily'?'calendar/'+date:returnRoute):(category?'category/'+category.id:'home');
 const backTitle=back.startsWith('calendar')?'Calendario':back==='favorites'?'Preferiti':category?.title||'Giochi';
 app.innerHTML=`<section class="game-shell">${backLink(back,backTitle)}
 <div class="game-top"><div><div class="eyebrow">${mode==='daily'?(date===dateKey()?'Sfida di oggi':htmlEscape(fullDate(date)))+' · Normale':'Allenamento libero'}</div><h1>${htmlEscape(g.title)}</h1></div><span class="timer" id="timer" aria-label="Tempo trascorso">◷ 00:00</span></div>
 ${mode==='practice'?practiceControls(g,difficulty):''}
 <div class="panel game-content-panel"><div id="game-mount" data-audio-variant="${g.id}"></div></div>
 <div class="actions install-note"><button class="secondary-button" data-play="${g.id}" data-mode="practice" data-difficulty="${difficulty}">${mode==='daily'?'Passa ad allenamento':'Nuovo allenamento'}</button></div>
 <p class="mode-note">${mode==='daily'?'La sfida del giorno ha la stessa difficoltà per tutti. Il primo risultato è quello che conta.':'Sperimenta liberamente. I risultati restano separati per livello.'}</p></section>`;
 const motionAllowed=()=>getSettings().motion&&!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const start=performance.now(); let completed=false,cleanup,active=true,resultTimer,feedbackTimer;
 const interval=setInterval(()=>{const timer=document.querySelector('#timer');if(timer)timer.textContent='◷ '+seconds((performance.now()-start)/1000)},250);
 function end(result){
   if(completed||!active)return;completed=true;clearInterval(interval);
   const errors=count(result?.errors),moves=Math.max(errors,count(result?.moves));
   const finalMode=mode==='daily'&&dailyResult(g.id,date)?'practice':mode;
   const record=saveResult({gameId:g.id,date,mode:finalMode,difficulty,time:Math.max(.1,(performance.now()-start)/1000),moves,errors,accuracy:moves?Math.max(0,Math.round((moves-errors)*100/moves)):errors?0:100});
   gameFeedback('complete');
   document.querySelector('#game-mount')?.classList?.add('game-completed');
   resultTimer=setTimeout(()=>{if(active)replaceRoute('result/'+g.id+'/'+encodeURIComponent(record.id));},motionAllowed()?420:40);
 }
 function gameFeedback(kind){
   feedback(kind,g.id);
   const mount=document.querySelector('#game-mount'),settings=getSettings();
   if(mount&&['correct','wrong'].includes(kind)&&motionAllowed()){
     clearTimeout(feedbackTimer);mount.removeAttribute('data-feedback');void mount.offsetWidth;mount.setAttribute('data-feedback',kind);
     feedbackTimer=setTimeout(()=>mount.removeAttribute('data-feedback'),360);
   }
   if(settings.haptics&&typeof globalThis.navigator?.vibrate==='function'&&['correct','wrong','complete'].includes(kind)){try{navigator.vibrate(kind==='complete'?[18,45,24]:kind==='wrong'?[12,35,12]:10);}catch{}}
 }
 try{cleanup=g.create(document.querySelector('#game-mount'),{seed,mode,difficulty,complete:end,notify,feedback:gameFeedback});}
 catch(e){clearInterval(interval);document.querySelector('#game-mount').textContent='Impossibile avviare il gioco. Riprova.';console.error(e);}
 dispose=()=>{active=false;clearInterval(interval);clearTimeout(resultTimer);clearTimeout(feedbackTimer);if(typeof cleanup==='function')cleanup();};
}
function showResult(g,r){
 const difficulty=normalizeLevel(r.difficulty),related=getResults().filter(x=>x.gameId===r.gameId&&x.mode===r.mode&&normalizeLevel(x.difficulty)===difficulty&&x.id!==r.id);
 const best=related.length?Math.min(...related.map(x=>x.time)):null;
 const personalBest=best===null||r.time<best;
 const title=personalBest&&best!==null?'Nuovo record!':'Ottimo lavoro!';
 app.innerHTML=`<section class="result-card"><div class="result-burst" aria-hidden="true">✓</div><span class="eyebrow">${r.mode==='daily'?'Sfida completata':'Allenamento completato'} · ${levels[difficulty]}</span><h1>${title}</h1><p>Hai risolto ${htmlEscape(g.title)}.</p>
 <div class="stats-strip">${stat(seconds(r.time),'Tempo')}${stat(pct(r.accuracy),'Correttezza')}${stat(count(r.errors),'Errori')}</div>
 <small>${count(r.moves)} mosse${best!==null&&!personalBest?' · Miglior tempo '+seconds(best):''}</small>
 <div class="actions"><button class="primary-button" data-play="${g.id}" data-mode="practice" data-difficulty="${difficulty}">Gioca ancora</button><button class="secondary-button" data-nav="${r.mode==='daily'&&r.date!==dateKey()?'calendar/'+r.date:'home'}">${r.mode==='daily'&&r.date!==dateKey()?'Calendario':'Tutti i giochi'}</button></div>
 <button class="secondary-button" data-rank="${g.id}" data-rank-mode="${r.mode==='daily'?'daily':'practice'}" data-rank-difficulty="${difficulty}" data-rank-date="${htmlEscape(r.date)}">Vedi classifica personale</button></section>`;
}
function renderRanking(){
 app.removeAttribute('data-enter');
 const rows=getRanking(rankingGame,rankingPeriod==='today'?dateKey():rankingPeriod==='picked'?rankingDate:null,rankingMode,rankingDifficulty).slice();
 if(rankingOrder==='speed')rows.sort((a,b)=>a.time-b.time||b.accuracy-a.accuracy||a.errors-b.errors);
 const game=games.find(g=>g.id===rankingGame)||games[0];
 app.innerHTML=`${detailHeading('Classifiche','Confronta le tue partite sul dispositivo.','profile','Profilo')}
 <div class="tabs" role="group" aria-label="Modalità"><button data-ranking-mode="daily" aria-pressed="${rankingMode==='daily'}">Giornaliere</button><button data-ranking-mode="practice" aria-pressed="${rankingMode==='practice'}">Allenamento</button></div>
 <section class="panel"><div class="rank-controls"><label>Gioco<select id="rank-game">${categories.map(c=>`<optgroup label="${htmlEscape(c.title)}">${c.games.map(g=>`<option value="${g.id}" ${g.id===rankingGame?'selected':''}>${htmlEscape(g.title)}</option>`).join('')}</optgroup>`).join('')}</select></label>
 <label>Periodo<select id="rank-period"><option value="today" ${rankingPeriod==='today'?'selected':''}>Oggi</option>${rankingDate&&rankingDate!==dateKey()?`<option value="picked" ${rankingPeriod==='picked'?'selected':''}>${htmlEscape(fullDate(rankingDate))}</option>`:''}<option value="all" ${rankingPeriod==='all'?'selected':''}>Tutte le partite</option></select></label>
 ${rankingMode==='practice'?`<label>Livello<select id="rank-difficulty">${Object.entries(levels).map(([id,label])=>`<option value="${id}" ${id===rankingDifficulty?'selected':''}>${label}</option>`).join('')}</select></label>`:''}</div>
 <div class="tabs" role="group" aria-label="Ordinamento"><button data-order="accuracy" aria-pressed="${rankingOrder==='accuracy'}">Correttezza</button><button data-order="speed" aria-pressed="${rankingOrder==='speed'}">Velocità</button></div>
 <h2>${htmlEscape(game.title)}</h2><small>Classifica locale · ${levels[rankingDifficulty]} · ${rows.length} ${rows.length===1?'risultato':'risultati'}</small>
 ${rows.length?rows.slice(0,100).map((r,i)=>`<button class="ranking-row rank-entry" data-result="${htmlEscape(r.id)}" data-game="${rankingGame}"><span class="rank-number">${i+1}°</span><span class="rank-detail"><b>${htmlEscape(r.name)}</b><small>${htmlEscape(String(r.date||'').split('-').reverse().join('/'))} · ${count(r.errors)} errori</small></span><span class="rank-score"><strong>${rankingOrder==='speed'?seconds(r.time):pct(r.accuracy)}</strong><small>${rankingOrder==='speed'?pct(r.accuracy):seconds(r.time)}</small></span></button>`).join(''):`<div class="empty-state"><h3>Nessuna partita ancora</h3><p>Completa un enigma per vedere il tuo risultato.</p><button class="primary-button" data-play="${game.id}" data-mode="${rankingMode}" data-difficulty="${rankingDifficulty}" data-date="${rankingPeriod==='picked'?rankingDate||dateKey():dateKey()}">Gioca</button></div>`}
 </section><p class="mode-note">Non sono ancora disponibili classifiche globali.</p>`;
 document.querySelector('#rank-game')?.addEventListener('change',e=>{rankingGame=e.target.value;renderRanking();});
 document.querySelector('#rank-period')?.addEventListener('change',e=>{rankingPeriod=e.target.value;renderRanking();});
 document.querySelector('#rank-difficulty')?.addEventListener('change',e=>{rankingDifficulty=normalizeLevel(e.target.value);renderRanking();});
}
function renderProfile(){
 app.removeAttribute('data-enter');
 const profile=getProfile(),stats=getStats();
 app.innerHTML=`<header class="page-head"><h1>Il tuo profilo</h1><p>Il tuo percorso, un gioco alla volta.</p></header>
 <section class="panel profile-intro"><div class="profile-avatar" aria-hidden="true">${htmlEscape(profile.name.slice(0,1).toUpperCase())}</div><form class="profile-form" id="profile-form"><label for="profile-name">Nickname</label><input id="profile-name" type="text" maxlength="40" value="${htmlEscape(profile.name==='Ospite'?'':profile.name)}" placeholder="Il tuo nome"><button class="primary-button" type="submit">Salva profilo</button></form></section>
 <div class="actions profile-actions"><button class="secondary-button" data-nav="ranking"><span class="nav-icon icon-ranking" aria-hidden="true"></span> Classifiche personali</button><button class="secondary-button" data-nav="settings"><span class="nav-icon icon-settings" aria-hidden="true"></span> Impostazioni</button></div>
 <div class="section-head"><h2>Le tue statistiche</h2></div>
 ${renderAnalytics(categories,analyticsOpts)}
 <section class="panel"><h2>BrainBoard sul tuo telefono</h2><p>Su iPhone, in Safari, tocca Condividi e scegli «Aggiungi alla schermata Home». Su Android usa il menu del browser.</p><p class="mode-note">I progressi rimangono nel browser; puoi giocare offline dopo il primo caricamento.</p></section><p class="mode-note app-version">BrainBoard v0.3</p>`;
 document.querySelector('#profile-form')?.addEventListener('submit',e=>{e.preventDefault();setProfile(document.querySelector('#profile-name').value);notify('Profilo salvato');renderProfile();});
 for(const type of ['mode','period','difficulty']){
    document.querySelector('#analytics-'+type)?.addEventListener('change',e=>{analyticsOpts[type]=e.target.value;const scroll=globalThis.window?.scrollY||0;renderProfile();document.querySelector('#analytics-'+type)?.focus?.({preventScroll:true});window.scrollTo(0,scroll);});
 }
}
function luminance(color){
 if(!/^#[\da-f]{6}$/i.test(color||''))return .5;
 const [r,g,b]=color.slice(1).match(/.{2}/g).map(s=>parseInt(s,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
 return .2126*r+.7152*g+.0722*b;
}
function applySettings(){
 const s=getSettings(),root=document.documentElement;
 if(!root)return;
 const theme=themes.find(t=>t.id===s.theme)||themes[0];
 root.setAttribute('data-theme',theme.id);root.setAttribute('data-motion',s.motion?'on':'off');root.setAttribute('data-bg-dark',luminance(s.background||theme.bg)<.32?'true':'false');
 for(const [key,value] of [['--bb-bg',s.background],['--bb-piece',s.pieces]]){
    if(value)root.style.setProperty(key,value);else root.style.removeProperty(key);
 }
 if(s.pieces){
   root.style.setProperty('--bb-piece-text',luminance(s.pieces)>.179?'#000000':'#ffffff');
   root.style.setProperty('--bb-piece-ink',luminance(s.pieces)>.27?'#36453e':s.pieces);
 }else{
   root.style.removeProperty('--bb-piece-text');root.style.removeProperty('--bb-piece-ink');
 }
 if(s.background)root.style.setProperty('--bb-bg-text',luminance(s.background)>.179?'#000000':'#ffffff');else root.style.removeProperty('--bb-bg-text');
 document.querySelector('meta[name="theme-color"]')?.setAttribute('content',s.background||theme.bg);
}
function switchRow(key,label,hint,s){
 return `<div class="setting-row"><div><strong>${label}</strong><small>${hint}</small></div><button class="toggle" role="switch" type="button" data-setting="${key}" aria-label="${label}" aria-checked="${Boolean(s[key])}"><i aria-hidden="true"></i></button></div>`;
}
function renderSettings(){
 app.removeAttribute('data-enter');
 const s=getSettings(), theme=themes.find(t=>t.id===s.theme)||themes[0];
 app.innerHTML=`${detailHeading('Impostazioni','Fai tuo il momento di gioco.','profile','Profilo')}
 <section class="panel settings-panel"><h2>Colori</h2><div class="swatch-grid" role="group" aria-label="Tema colore">${themes.map(t=>`<button type="button" class="theme-swatch" data-theme="${t.id}" aria-pressed="${t.id===s.theme}" style="--swatch:${t.bg};--swatch-piece:${t.piece}"><span class="swatch-preview" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span>${t.title}</span></button>`).join('')}</div>
 <div class="color-row"><label for="setting-background">Colore dello sfondo</label><input id="setting-background" type="color" data-color="background" value="${s.background||theme.bg}" aria-label="Colore dello sfondo"></div>
 <div class="color-row"><label for="setting-pieces">Colore delle pedine</label><input id="setting-pieces" type="color" data-color="pieces" value="${s.pieces||theme.piece}" aria-label="Colore delle pedine"></div>
 ${s.background||s.pieces?'<button class="secondary-button" data-reset-colors>Ripristina i colori del tema</button>':''}
 <div class="settings-preview" aria-label="Anteprima delle pedine"><div class="game-grid" style="--cols:3"><span class="game-cell" aria-hidden="true">1</span><span class="game-cell selected" aria-hidden="true">2</span><span class="game-cell" aria-hidden="true">3</span></div></div></section>
 <section class="panel settings-panel"><h2>Suono e movimento</h2>${switchRow('sound','Suoni di gioco','Piccole gocce e risposte sonore.',s)}
 <div class="setting-row"><label for="setting-volume">Volume effetti</label><input id="setting-volume" type="range" min="0" max="1" step=".05" value="${s.volume}" data-volume="volume"></div>
 ${switchRow('music','Musica ambient','Una melodia originale e rilassante.',s)}
 <div class="setting-row"><label for="setting-musicVolume">Volume musica</label><input id="setting-musicVolume" type="range" min="0" max="1" step=".05" value="${s.musicVolume}" data-volume="musicVolume"></div>
 ${switchRow('motion','Animazioni','Transizioni leggere tra sezioni.',s)}${typeof globalThis.navigator?.vibrate==='function'?switchRow('haptics','Vibrazione','Feedback tattile se supportato dal dispositivo.',s):''}</section>
 <p class="mode-note">I suoni e le preferenze sono salvati su questo dispositivo.</p>`;
 for(const input of document.querySelectorAll('[data-color]')){
    input.addEventListener('input',e=>{setSettings({[e.target.dataset.color]:e.target.value});applySettings();});
    input.addEventListener('change',()=>renderSettings());
 }
 for(const input of document.querySelectorAll('[data-volume]'))input.addEventListener('input',e=>{setSettings({[e.target.dataset.volume]:Number(e.target.value)});updateAudio();});
}
function render(){
 dispose();dispose=()=>{};window.scrollTo(0,0);
 const route=location.hash.slice(1)||'home',parts=route.split('/'),page=parts[0];
 navState(page==='category'||page==='practice'||page==='play'||page==='result'?'home':page==='ranking'?'profile':page);
 if(page==='ranking')renderRanking();
 else if(page==='profile')renderProfile();
 else if(page==='settings')renderSettings();
 else if(page==='favorites')renderFavorites();
 else if(page==='calendar')renderCalendar(parts[1]);
 else if(page==='category'){const category=categories.find(c=>c.id===parts[1]);category?renderCategory(category):renderHome();}
 else if(page==='practice'){const g=games.find(x=>x.id===parts[1]);g?renderPractice(g):renderHome();}
 else if(page==='play'){const g=games.find(x=>x.id===parts[1]);g?showGame(g,parts[2],parts[3],parts[4]):renderHome();if(location.hash.slice(1)!==route)return;}
 else if(page==='result'){
   const g=games.find(x=>x.id===parts[1]),r=g&&getResults().find(x=>x.gameId===g.id&&encodeURIComponent(x.id)===parts[2]);
   if(g&&r)showResult(g,r);else renderHome();
 }else renderHome();
 const navOrder=['home','calendar','favorites','profile'];
 const oldPage=previousRoute.split('/')[0],back=(oldPage==='play'||oldPage==='practice')&&page!=='result'||oldPage==='category'&&page==='home'||oldPage==='settings'&&page==='profile'||navOrder.includes(oldPage)&&navOrder.includes(page)&&navOrder.indexOf(oldPage)>navOrder.indexOf(page);
 if(previousRoute&&previousRoute!==route&&getSettings().motion&&!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches){app.removeAttribute('data-enter');void app.offsetWidth;app.setAttribute('data-enter',back?'back':'forward');}
 if(previousRoute&&previousRoute!==route)app.focus?.({preventScroll:true});
 previousRoute=route;
 if(!['practice','play','result','ranking','settings'].includes(page))returnRoute=route;
}
document.addEventListener('click',e=>{
 if(e.target.closest('.skip-link')){e.preventDefault();app.focus({preventScroll:true});return;}
 const button=e.target.closest('button');if(!button||button.disabled)return;
 const d=button.dataset;
 if(d.nav){go(d.nav);return;}
 if(d.favorite){
   if(!games.some(g=>g.id===d.favorite))return;
   const added=toggleFavorite(d.favorite).includes(d.favorite);
   if(location.hash.startsWith('#favorites')&&!added){const scroll=globalThis.window?.scrollY||0;renderFavorites();window.scrollTo(0,scroll);}
   else{button.setAttribute('aria-pressed',String(added));const g=games.find(x=>x.id===d.favorite);button.setAttribute('aria-label',(added?'Rimuovi dai':'Aggiungi ai')+' preferiti: '+g.title);button.innerHTML=`<span aria-hidden="true">${added?'♥':'♡'}</span>`;}
   notify(added?'Aggiunto ai preferiti':'Rimosso dai preferiti');return;
 }
 if(d.result){go('result/'+d.game+'/'+encodeURIComponent(d.result));return;}
 if(d.play){const mode=d.mode==='practice'?'practice':'daily';if(mode==='practice'&&!d.difficulty){go('practice/'+d.play);return;}go('play/'+d.play+'/'+mode+'/'+(mode==='daily'?'normal':normalizeLevel(d.difficulty))+'/'+(mode==='daily'?playableDay(d.date):dateKey()));return;}
 if(d.rank){rankingGame=d.rank;rankingMode=d.rankMode||'daily';rankingDifficulty=rankingMode==='daily'?'normal':normalizeLevel(d.rankDifficulty);rankingDate=playableDay(d.rankDate);rankingPeriod=rankingDate===dateKey()?'today':'picked';go('ranking');return;}
 if(d.rankingMode){rankingMode=d.rankingMode;rankingDifficulty='normal';renderRanking();return;}
 if(d.order){rankingOrder=d.order;renderRanking();return;}
 if(d.theme&&themes.some(t=>t.id===d.theme)){setSettings({theme:d.theme,background:null,pieces:null});applySettings();renderSettings();document.querySelector(`[data-theme="${d.theme}"]`)?.focus?.({preventScroll:true});return;}
 if(d.resetColors!==undefined){setSettings({background:null,pieces:null});applySettings();renderSettings();return;}
 if(['sound','music','motion','haptics'].includes(d.setting)){
   const current=getSettings();setSettings({[d.setting]:!current[d.setting]});applySettings();updateAudio();button.setAttribute('aria-checked',String(!current[d.setting]));if(d.setting==='sound'&&!current.sound)feedback('tap');
 }
});
window.addEventListener('hashchange',render);
applySettings();
initAudio(getSettings);
render();
if('serviceWorker' in navigator){navigator.serviceWorker.register('./sw.js').catch(e=>console.warn('Offline non disponibile',e));}
