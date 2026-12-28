// BrainBoard v0.7 — shell «lavagna» (Chalk Edition) con account facoltativo: lavagna, segnalibri, cartelline, pagine dei giochi, partita.
// Router su location.hash (route invariate dalla v0.3), markup in stringhe con escaping e delega degli
// eventi; il disegno a matita è un passaggio successivo (ui/shell-draw.js) che non serve alla logica.
import { CATALOG, loadGame, loadedGame } from './games/catalog.js';
import { clearDeviceData, getProfile, setProfile, getResults, saveResult, getRanking, getStats, getSettings, setSettings, getFavorites, toggleFavorite, getStreak, getPlayedDate, summarizeResults, isCurrent } from './data.js';
import { renderAnalytics, renderGameAnalytics, bindCharts } from './stats.js';
import { initAudio, updateAudio, feedback } from './audio.js';
import { MATERIALS, applyMaterial } from './ui/materials.js';
import { setMaterial, canDraw } from './ui/kit.js';
import { decorate } from './ui/shell-draw.js';
import { notebookIcon } from './ui/notebook-icons.js';
import { initChalkboard, resetDrawing, wipeBoard } from './ui/chalkboard.js';
import {LEVELS as levels, levelName, levelNumber, dailyDifficulty, nextHintCost, scoreCosts, MAX_CHECKS, MIN_SCORE, SILENT_ERRORS, START_SCORE} from './scoring.js';
import { dateKey, parseDay, playableDay, normalizeView, weekStart, addDays, monthDays, monthOffset, calendarStep, calendarRoute } from './calendar.js';
import { initSync, account, refresh, acceptGuest, declineGuest, login, register, changeUsername, logout, deleteAccount, acceptTerms, setCountry, countryStats, exportUrl, USERNAME_RE } from './sync.js';
import { countryName, countryOptions } from './ui/countries.js';
import { dailyPath, pathStatus } from './daily.js';
import { initLang, lang, setLang, locale, t, LANGS } from './ui/i18n.js';
import { shareText } from './ui/share.js';
import { startFlip, runFlip, endFlip, whenFlat } from './ui/flip.js';

await initLang(); // prima di tutto: in italiano non scarica nulla

const categories = [
  { id: 'logica', title: 'Logica', short: 'Logica', lobe: 'lobo frontale', subtitle: 'Ragiona e deduci', games: CATALOG.logica },
  { id: 'visuale', title: 'Logica visiva', short: 'Visiva', lobe: 'lobo occipitale', subtitle: 'Osserva e collega', games: CATALOG.visuale },
  { id: 'numeri', title: 'Numeri', short: 'Numeri', lobe: 'lobo parietale', subtitle: 'Conta e confronta', games: CATALOG.numeri },
  { id: 'memoria', title: 'Memoria', short: 'Memoria', lobe: 'lobo temporale', subtitle: 'Ricorda e concentrati', games: CATALOG.memoria },
  { id: 'parole', title: 'Parole', short: 'Parole', lobe: 'area di Broca', subtitle: 'Gioca con il linguaggio', games: CATALOG.parole },
].filter(c => lang() === 'it' || c.id !== 'parole'); // i giochi di parole hanno contenuti solo in italiano
const games = categories.flatMap(c => c.games);
const categoryOf = g => categories.find(c => c.games.includes(g));
const levelWord = id => 'livello ' + levelNumber(id);
const VERSION = 'v0.11';

const $ = s => document.querySelector(s);
const app = $('#app'), tabsEl = $('#tabs'), bookmarksEl = $('#bookmarks'), toastEl = $('#toast'), book = $('#book');
let dispose = () => {}, toastId = 0, previousRoute = '', firstRender = true, M = MATERIALS.chalk;
let rankingGame = 'torri', rankingMode = 'daily', rankingOrder = 'score', rankingPeriod = 'today', rankingDifficulty = 'normal', rankingDate = null;
const analyticsOpts = { mode: 'all', difficulty: 'all', period: 'all' };
const CATEGORY_PAGES = new Set(['calendar', 'statistics', 'ranking', 'favorites']);
const hasCategoryStrip = page => CATEGORY_PAGES.has(page) && (page !== 'favorites' || getFavorites().length > 0);
let activeCategory = null;
const selectedCategory = () => categories.find(c => c.id === activeCategory);
const visibleCategories = () => selectedCategory() ? [selectedCategory()] : categories;
const categoryTitle = () => selectedCategory()?.title || 'Tutte le categorie';
let deleteOpen = false, accountBusy = false, clearOpen = false;

/* ---------------- utilità ---------------- */
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const MONTHS = lang() === 'en' ? ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] : ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const WD = lang() === 'en' ? ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] : ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
const WEEK = lang() === 'en' ? ['M', 'T', 'W', 'T', 'F', 'S', 'S'] : ['L', 'M', 'M', 'G', 'V', 'S', 'D'];
const longDate = key => { const d = parseDay(key) || new Date(); return `${WD[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`; };
const shortDate = key => { const d = parseDay(key) || new Date(); return `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`; };
function seedFrom(text) { let n = 2166136261; for (const c of text) n = Math.imul(n ^ c.charCodeAt(0), 16777619); return n >>> 0; }
const fmt = t => { if (t == null || !Number.isFinite(Number(t))) return '—'; const n = Math.max(0, Math.round(Number(t))); return `${Math.floor(n / 60)}:${pad(n % 60)}`; };
const pct = n => Number.isFinite(n) ? Math.round(n) + '%' : '—';
const count = n => { const x = Number(n); return Number.isFinite(x) ? Math.max(0, Math.round(x)) : 0; };
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const motionAllowed = () => getSettings().motion && !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function notify(text) {
  clearTimeout(toastId); toastEl.textContent = text; toastEl.classList?.add('show');
  toastId = setTimeout(() => { toastEl.classList?.remove('show'); toastEl.textContent = ''; }, 2600);
}
function go(where) { if (location.hash === '#' + where) render(); else location.hash = where; }
function replaceRoute(where) {
  if (typeof globalThis.history?.replaceState === 'function') { history.replaceState(null, '', '#' + where); render(); }
  else go(where);
}
const dailyResult = (id, date = dateKey()) => getResults().find(r => r.gameId === id && r.date === date && r.mode === 'daily');
function dailyMap(date = dateKey(), results = getResults()) {
  const records = new Map();
  for (const r of results) if (r.date === date && r.mode === 'daily' && !records.has(r.gameId) && games.some(g => g.id === r.gameId)) records.set(r.gameId, r);
  return records;
}

/* ---------------- la sfida di oggi: 5 giochi, un totale ---------------- */
const todayPath = (date = dateKey(), results = getResults()) => pathStatus(dailyPath(categories, date), date, results);
const points = n => new Intl.NumberFormat(locale(), { useGrouping: 'always' }).format(n);
async function share(text) {
  const how = await shareText(text);
  if (how === 'copied') notify('Risultato copiato: incollalo dove vuoi');
  else if (how === 'failed') notify('Condivisione non riuscita');
}
function pathShareText(p, date) {
  const en = lang() === 'en', name = id => t(games.find(g => g.id === id).title);
  return [`BrainBoard · ${shortDate(date)}`, `${en ? 'Total' : 'Totale'}: ${points(p.total)} pt (${p.done}/${p.items.length})`,
    ...p.items.map(x => `${x.result ? '✓' : '·'} ${name(x.id)}${x.result ? ` ${x.result.score}${x.result.clean ? ' ★' : ''}` : ''}`)].join('\n');
}
function resultShareText(g, r) {
  const en = lang() === 'en';
  return [`BrainBoard · ${t(g.title)}`, `${r.mode === 'daily' ? (en ? 'Challenge of ' : 'Sfida del ') + shortDate(r.date) : en ? 'Practice' : 'Allenamento'} · ${en ? 'level' : 'livello'} ${levelNumber(r.difficulty)}`,
    `${r.score} pt · ${fmt(r.time)}${r.clean ? (en ? ' · ★ no help' : ' · ★ senza aiuti') : ''}`].join('\n');
}

/* ---------------- pezzi di pagina ---------------- */
const word = (label, attrs = '', cls = '') => `<button type="button" class="word ${cls}" data-ink="ring" ${attrs}><span class="word-t">${label}</span></button>`;
const rule = (seed = '') => `<svg class="hrule" data-ink="rule" data-seed="${esc(seed)}" aria-hidden="true" focusable="false"></svg>`;
function crumbs(list) {
  const items = [{ t: 'lavagna', r: 'home' }, ...list];
  return `<nav class="crumbs" aria-label="Percorso">${items.map((it, i) => (i ? '<span aria-hidden="true">›</span>' : '') + (it.r ? `<button type="button" data-nav="${esc(it.r)}">${esc(it.t)}</button>` : `<span aria-current="page">${esc(it.t)}</span>`)).join('')}</nav>`;
}
const title = (text, area, sub) => `<h1 class="ptitle"${area ? ` data-ink="title" data-area="${area}"` : ''}>${esc(text)}</h1>${sub ? `<p class="psub">${sub}</p>` : ''}`;
const icon = (g, area, cls = 'ic') => `<svg class="${cls}" data-ink="icon" data-game="${g.id}" data-area="${area}" viewBox="0 0 64 64" aria-hidden="true" focusable="false"></svg>`;
const emptyNote = (text, sub = '') => `<div class="empty"><svg class="empty-art" data-ink="heart" data-seed="vuoto" aria-hidden="true"></svg><p class="h2">${text}</p>${sub ? `<p class="body">${sub}</p>` : ''}</div>`;

/** cinque gessetti: quelli pieni dicono il livello */
const pips = id => `<span class="pips" aria-hidden="true">${[1, 2, 3, 4, 5].map(n => `<i${n <= levelNumber(id) ? ' class="on"' : ''}></i>`).join('')}</span>`;

/* ---------------- linguette ---------------- */
const BOOKMARKS = [
  { id: 'cover', nav: 'home', name: 'Lavagna', color: '#e7d7b8' },
  { id: 'calendar', nav: 'calendar', name: 'Calendario', color: '#eaddae' },
  { id: 'preferiti', nav: 'favorites', name: 'Preferiti', color: '#e9c2ca' },
  { id: 'friends', nav: 'friends', name: 'Amici', color: '#c7dfcc' },
  { id: 'ranking', nav: 'ranking', name: 'Classifica', color: '#f0d7ae' },
  { id: 'profilo', nav: 'profile', name: 'Profilo', color: '#d3cfe8' },
  { id: 'statistics', nav: 'statistics', name: 'Statistiche', color: '#c9dce9' },
];
function renderTabs() {
  bookmarksEl.innerHTML = BOOKMARKS.map(t => `<button type="button" class="bookmark" data-nav="${t.nav}" data-tab="${t.id}" aria-label="${esc(t.name)}" title="${esc(t.name)}" style="--bc:${t.color};--tilt:${[-1.2,.7,-.5,1.1,-.8,.5,-1][BOOKMARKS.indexOf(t)]}deg">${notebookIcon(t.id)}</button>`).join('');
  const filters = [{id:'all', title:'Tutte le categorie'}, ...categories];
  tabsEl.innerHTML = filters.map((c, i) => {
    const col = c.id === 'all' ? '#e5e6d3' : `var(--a-${c.id})`;
    return `<button type="button" class="tab" data-category-filter="${c.id}" title="${esc(c.title)}" aria-label="${esc(c.title)}" aria-pressed="false" style="--tc:${col};--r:${((i * 37 % 7) - 3) * .25}deg">${notebookIcon(c.id)}</button>`;
  }).join('');
}
function markTab(id) {
  for (const b of bookmarksEl.querySelectorAll?.('button[data-tab]') || []) {
    const on = b.dataset.tab === id;
    b.classList.toggle('on', on);
    if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  }
  for (const b of tabsEl.querySelectorAll?.('button[data-category-filter]') || []) {
    const on = b.dataset.categoryFilter === (activeCategory || 'all');
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', String(on));
  }
}

/* ---------------- copertina ---------------- */
const LBL = { logica: [62, 24], numeri: [196, 18], visuale: [338, 30], parole: [58, 414], memoria: [200, 418] };
function renderCover() {
  const profile = getProfile(), today = dateKey(), results = getResults(), records = dailyMap(today, results);
  const p = todayPath(today, results), n = p.done, st = getStreak(results);
  const areas = categories.map((c, k) => {
    const done = c.games.filter(g => records.has(g.id)).length, [lx, ly] = LBL[c.id];
    return `<button type="button" class="area-label${done === c.games.length ? ' full' : ''}" data-area="${c.id}" data-done="${done}" data-total="${c.games.length}" data-nav="category/${c.id}" style="left:${lx / 4}%;top:${ly / 4.4}%;--ld:${(.08 + k * .04).toFixed(2)}s" aria-label="${esc(c.title)}: ${done} di ${c.games.length} sfide fatte oggi. Apri la cartellina"><span class="area-name">${notebookIcon(c.id, 'area-symbol')}<b>${esc(c.title)}</b></span><i>${done === c.games.length ? '★ ' : ''}${done}/${c.games.length} oggi</i></button>`;
  }).join('');
  return `<section class="cover-in" aria-label="Lavagna principale">
    <header class="board-heading">
      <div class="label"><h1>BrainBoard</h1><div class="greeting-row"><p class="welcome-message" ${profile.name === 'Ospite' ? '' : 'translate="no" '}title="${esc(profile.name)}">${profile.name === 'Ospite' ? 'Ciao' : t('Bentornato')}, ${esc(profile.name)}!</p><span class="welcome-streak${st === 0 ? ' empty-streak' : ''}" aria-label="Serie di ${plural(st, 'giorno', 'giorni')}">${notebookIcon('flame', 'streak-fire')}<span>${plural(st, 'giorno', 'giorni')}</span></span></div><svg class="logo-rule" data-ink="rule" data-seed="brainboard" aria-hidden="true"></svg></div>
      <button type="button" class="cover-date" data-nav="${calendarRoute(today)}" aria-label="Apri il calendario: ${esc(longDate(today))}">${notebookIcon('calendar', 'date-icon')}<span>${esc(longDate(today))}</span></button>
    </header>
    <div class="board-layout">
      <aside class="home-notes" aria-label="Progressi quotidiani">
        <div class="daily-summary">
          <h2 class="h2 daily-title">La sfida di oggi</h2>
          <div class="cover-stats" role="group" aria-label="Oggi ${n} sfide su ${p.items.length}.">
            <div class="cstat"><span class="v">${n}<small>/${p.items.length}</small></span><span class="k">${n ? points(p.total) + ' pt' : 'sfide risolte'}</span></div>
            <svg data-ink="boxes" data-n="${n}" data-total="${p.items.length}" width="160" height="30" viewBox="0 0 160 30" aria-hidden="true" focusable="false"></svg>
          </div>
        </div>
        <button type="button" class="cover-hint word" data-ink="ring" data-nav="daily"><span class="word-t">${n === 0 ? 'Inizia' : p.next ? 'Continua' : 'Vedi il totale'}</span></button>
      </aside>
      <div class="stage" data-ink="brain"><svg class="brain" viewBox="0 0 400 440" aria-hidden="true" focusable="false"></svg>${areas}</div>
    </div>
  </section>`;

}

/* ---------------- sezione: cartelline ---------------- */
function renderCategory(c) {
  const records = dailyMap(), favs = getFavorites(), done = c.games.filter(g => records.has(g.id)).length;
  const folders = c.games.map((g, i) => {
    const d = records.get(g.id), fav = favs.includes(g.id), lv = levelNumber(dailyDifficulty(g.id, dateKey()));
    return `<button type="button" class="folder" data-nav="practice/${g.id}" data-ink="chalkcard" data-i="${i}" data-area="${c.id}" data-game="${g.id}" aria-label="${esc(g.title)}: ${esc(g.subtitle)}. ${d ? 'Sfida di oggi fatta in ' + fmt(d.time) : 'Sfida di oggi da fare, livello ' + lv}${fav ? ', preferito' : ''}">
      <span class="ftab">${esc(g.title)}</span>
      <span class="fbody">${icon(g, c.id)}<span class="ftext"><span class="fsub">${esc(g.subtitle)}</span><span class="fstat${d ? ' ok' : ''}">${d ? `sfida fatta · ${fmt(d.time)}` : `sfida di oggi · livello ${lv}`}</span></span><svg class="fmark" data-ink="fmark" data-kind="${d ? 'done' : fav ? 'fav' : 'none'}" data-game="${g.id}" data-area="${c.id}" viewBox="0 0 46 46" aria-hidden="true" focusable="false"></svg></span>
    </button>`;
  }).join('');
  return `${crumbs([{ t: c.title }])}${title(c.title, c.id, `${esc(c.lobe)} · ${done} di ${c.games.length} fatti oggi`)}<div class="folders">${folders}</div>
  <p class="note">Una sfida nuova al giorno, uguale per tutti, a un livello a sorpresa da 1 a 5; allenamento libero a ogni livello.</p>`;
}

/* ---------------- la sfida di oggi ---------------- */
function renderDaily() {
  const today = dateKey(), p = todayPath(today);
  const folders = p.items.map(({ id, result: d }, i) => {
    const g = games.find(x => x.id === id), c = categoryOf(g), lv = levelNumber(dailyDifficulty(id, today));
    const what = d ? `${d.score} pt · ${fmt(d.time)}` : `${c.title} · livello ${lv}`;
    return `<button type="button" class="folder" ${d ? `data-result="${esc(d.id)}"` : `data-play="${id}" data-mode="daily" data-date="${today}"`} data-ink="chalkcard" data-i="${i}" data-area="${c.id}" data-game="${id}" aria-label="${esc(g.title)}: ${d ? 'sfida fatta, ' + d.score + ' punti' : 'sfida di oggi da fare, livello ' + lv}">
      <span class="ftab">${esc(g.title)}</span>
      <span class="fbody">${icon(g, c.id)}<span class="ftext"><span class="fsub">${esc(g.subtitle)}</span><span class="fstat${d ? ' ok' : ''}">${d?.clean ? '★ ' : ''}${what}</span></span><svg class="fmark" data-ink="fmark" data-kind="${d ? 'done' : 'none'}" data-game="${id}" data-area="${c.id}" viewBox="0 0 46 46" aria-hidden="true" focusable="false"></svg></span>
    </button>`;
  }).join('');
  return `${crumbs([{ t: 'Sfida di oggi' }])}${title('La sfida di oggi', null, 'cinque giochi, uguali per tutti')}
  <div class="path-total${p.next ? '' : ' complete'}"><b>${points(p.total)} <small>pt</small></b><span>${p.next ? `${p.done} di ${p.items.length} fatte` : 'Sfida completata!'}</span></div>
  <div class="row-words">${p.next ? word(p.done ? 'Continua' : 'Inizia', `data-play="${p.next}" data-mode="daily" data-date="${today}"`, 'big') : ''}${p.done ? word('Condividi', 'data-share="path"', p.next ? '' : 'big') : ''}</div>
  <div class="folders path-folders">${folders}</div>
  <p class="note">Il totale somma i punti dei cinque giochi. Le sfide degli altri giochi restano disponibili, fuori dal totale.</p>
  <div class="row-words">${word('Altre sfide di oggi', `data-nav="${calendarRoute(today, 'day')}"`, 'small')}</div>`;
}

/* ---------------- pagina del gioco ---------------- */
function gameStats(g, results) {
  const mine = results.filter(r => r.gameId === g.id), daily = mine.filter(r => r.mode === 'daily');
  const all = summarizeResults(mine), d = summarizeResults(daily), today = new Date();
  const last = Array.from({ length: 14 }, (_, i) => {
    const day = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (13 - i), 12);
    const r = daily.find(x => x.date === dateKey(day));
    return r ? Math.round(r.time * 10) / 10 : null;
  });
  // i record per livello confrontano solo partite con regole e punteggio attuali; le precedenti restano nello storico
  const byLevel = Object.keys(levels).map(k => ({ k, ...summarizeResults(mine.filter(r => r.mode === 'practice' && r.difficulty === k && isCurrent(r))) }));
  return { all, daily: d, last, byLevel };
}
function renderPractice(g) {
  const c=categoryOf(g),today=dateKey(),d=dailyResult(g.id,today),fav=getFavorites().includes(g.id);
  const todayPart = d
    ? `<p class="done-line"><svg data-ink="check" data-area="${c.id}" data-seed="${g.id}" aria-hidden="true" focusable="false"></svg><span>fatta in ${fmt(d.time)}<small>${d.errors ? plural(d.errors, 'errore', 'errori') : 'nessun errore'} · ${pct(d.accuracy)}</small></span></p>${word('rivedi', `data-result="${esc(d.id)}" data-game="${g.id}" aria-label="Rivedi il risultato della sfida di oggi"`, 'small')}`
    : `${word('Gioca la sfida', `data-play="${g.id}" data-mode="daily" data-date="${today}" data-seed="gioca"`, 'big')}<span class="psub aside">${pips(dailyDifficulty(g.id, today))}livello ${levelNumber(dailyDifficulty(g.id, today))} su 5, uguale per tutti oggi</span>`;
  return `${crumbs([{ t: c.title, r: 'category/' + c.id }, { t: g.title }])}
  <div class="gp-head"><div>${title(g.title, c.id, esc(g.subtitle))}</div><button type="button" class="heart" data-favorite="${g.id}" data-ink="heart" aria-pressed="${fav}" aria-label="${fav ? 'Togli dai' : 'Aggiungi ai'} preferiti: ${esc(g.title)}"><svg aria-hidden="true" focusable="false"></svg></button></div>
  <p class="body gp-desc">${esc(g.description)}</p>
  ${rule('a' + g.id)}
  <h2 class="h2">Sfida di oggi</h2>
  <div class="today-play">${todayPart}</div>
  <div class="world" id="world-box" hidden></div>
  ${rule('b' + g.id)}
  <div class="game-board-links">
    ${word('Allenamento', `data-nav="training/${g.id}"`, 'big')}
    ${word('Statistiche', `data-nav="statistics/${g.id}"`, 'big')}
    ${word('Classifica', `data-rank="${g.id}" data-rank-mode="daily" data-rank-difficulty="normal" data-rank-date="${today}"`, 'big')}
  </div>`;
}
function renderTraining(g) {
  const c=categoryOf(g), st=gameStats(g,getResults());
  return `${crumbs([{t:c.title,r:'category/'+c.id},{t:g.title,r:'practice/'+g.id},{t:'Allenamento'}])}
  ${title('Allenamento',c.id,esc(g.title))}
  <div class="training-levels">${Object.keys(levels).map(k=>{
    const row=st.byLevel.find(l=>l.k===k);
    return `<div class="training-level" data-area="${c.id}">${pips(k)}${word(levelName(k),`data-box data-play="${g.id}" data-mode="practice" data-difficulty="${k}"`,'big')}<span>${row.completed?plural(row.completed,'partita','partite')+' · record '+row.bestScore+' pt':'Nessun record ancora'}</span></div>`;
  }).join('')}</div>
  <div class="row-words">${word('Torna al gioco',`data-nav="practice/${g.id}"`)}${word('Statistiche',`data-nav="statistics/${g.id}"`)}</div>`;
}

/* ---------------- partita ---------------- */
function showGame(g, requestedMode, requestedDifficulty, requestedDate) {
  const mode = requestedMode === 'practice' ? 'practice' : 'daily', date = mode === 'daily' ? playableDay(requestedDate) : dateKey();
  const difficulty = mode === 'daily' ? dailyDifficulty(g.id, date) : (Object.hasOwn(levels, requestedDifficulty) ? requestedDifficulty : 'normal');
  const previous = mode === 'daily' ? dailyResult(g.id, date) : null;
  if (previous) { replaceRoute('result/' + g.id + '/' + encodeURIComponent(previous.id)); return false; }
  const c = categoryOf(g);
  const seed = seedFrom(mode === 'daily' ? date + '|' + g.id : g.id + '|' + difficulty + '|' + Date.now() + '|' + Math.random());
  const sub = mode === 'daily' ? (date === dateKey() ? 'sfida di oggi' : 'sfida del ' + shortDate(date)) + ' · ' + levelWord(difficulty) : 'allenamento · ' + levelWord(difficulty);
  setPage('play', c.id, `<header class="play-head">
    <button type="button" class="word back" data-ink="ring" data-back="${esc(mode === 'daily' && date !== dateKey() ? 'calendar/' + date + '/day' : 'practice/' + g.id)}" aria-label="Torna indietro: esci dalla partita"><span class="word-t">‹ indietro</span></button>
    <div class="play-title"><b>${esc(g.title)}</b><i>${esc(sub)}</i></div>
    <div class="play-meters"><div class="timer" id="timer" role="timer" aria-label="Tempo trascorso"><svg data-ink="clock" viewBox="0 0 20 20" aria-hidden="true" focusable="false"></svg><span id="timer-v">0:00</span></div><div class="live-score"><span id="score-pop" class="score-pop" aria-hidden="true"></span><span id="score-v">${START_SCORE} pt</span></div></div>
  </header>
  <div class="play-assist"><button id="game-hint" type="button" class="assist-button" disabled>Indizio · −${nextHintCost(0)}</button><span id="game-checks" hidden>Verifiche · 0/${MAX_CHECKS}</span></div>
  <div id="game-mount" class="play-mount" data-area="${c.id}" data-audio-variant="${g.id}"></div>`);
  const mount = app.querySelector('#game-mount');
  const hintButton=app.querySelector('#game-hint'), checkLabel=app.querySelector('#game-checks');
  const scoreLabel=app.querySelector('#score-v'), popLabel=app.querySelector('#score-pop');
  let hints=0, checks=0, seenErrors=0, hintAction=null, hintAt=-1e9, popTimer;
  // Punteggio in diretta: stessa formula del risultato. Gli errori dei giochi «silenziosi» si aggiungono solo alla fine.
  function refreshScore(){
    const text=scoreCosts({gameId:g.id,difficulty,time:elapsed(),hints,checks,errors:seenErrors}).live+' pt';
    if(scoreLabel&&scoreLabel.textContent!==text)scoreLabel.textContent=text;
  }
  const spent=()=>{const x=scoreCosts({gameId:g.id,difficulty,time:0,hints,checks,errors:seenErrors});return x.hintCost+x.checkCost+x.errorCost;};
  function charge(change){ // applica il cambio e mostra i punti persi accanto al punteggio
    const before=spent();change();const lost=spent()-before;refreshScore();
    if(lost<=0||!popLabel)return;
    clearTimeout(popTimer);popLabel.classList.remove('show');void popLabel.offsetWidth;
    popLabel.textContent='−'+lost;popLabel.classList.add('show');
    popTimer=setTimeout(()=>popLabel.classList.remove('show'),1200);
  }
  const mistake=()=>{if(active&&!completed)charge(()=>{seenErrors++;});};
  function refreshAssist(){const cost=nextHintCost(hints);hintButton.textContent='Indizio · −'+cost;hintButton.setAttribute('aria-label','Usa un indizio: costa '+cost+' punti');hintButton.disabled=completed||!hintAction;checkLabel.textContent='Verifiche · '+checks+'/'+MAX_CHECKS;}
  function useHint(action=hintAction){
    if(completed||!active||typeof action!=='function'||performance.now()-hintAt<500)return false; // un doppio tocco non paga due volte
    let used=true;
    charge(()=>{hints++;if(action()===false){hints--;used=false;}});
    if(used)hintAt=performance.now();
    refreshAssist();return used;
  }
  function verify(){
    if(completed||!active||checks>=MAX_CHECKS){notify('Hai esaurito le 5 verifiche.');return false;}
    charge(()=>{checks++;});checkLabel.hidden=false;refreshAssist();return true;
  }
  hintButton.addEventListener('click',()=>useHint());
  // Cronometro: si ferma quando l'app va in secondo piano (telefonata, cambio app, schermo bloccato).
  let played = 0, runningFrom = null, completed = false, cleanup, active = true, resultTimer, feedbackTimer;
  function elapsed() { return (played + (runningFrom === null ? 0 : performance.now() - runningFrom)) / 1000; }
  function pauseClock() { if (runningFrom !== null) { played += performance.now() - runningFrom; runningFrom = null; } }
  function resumeClock() { if (started && active && !completed && runningFrom === null && !document.hidden) runningFrom = performance.now(); }
  let started = false;
  const onVisibility = () => document.hidden ? pauseClock() : resumeClock();
  document.addEventListener('visibilitychange', onVisibility);
  const interval = setInterval(() => { const t = app.querySelector('#timer-v'); const v = fmt(Math.floor(elapsed())); if (t && t.textContent !== v) t.textContent = v; if (!completed) refreshScore(); }, 250);
  function end(result) {
    if (completed || !active) return; pauseClock(); completed = true; clearInterval(interval); refreshAssist();
    const errors = count(result?.errors), moves = Math.max(errors, count(result?.moves));
    const finalMode = mode === 'daily' && dailyResult(g.id, date) ? 'practice' : mode;
    const record = saveResult({ gameId: g.id, date, mode: finalMode, difficulty, time: Math.max(.1, elapsed()), moves, errors, hints, checks, accuracy: moves ? Math.max(0, Math.round((moves - errors) * 100 / moves)) : errors ? 0 : 100 });
    gameFeedback('complete');
    mount?.classList?.add('game-completed');
    resultTimer = setTimeout(() => { if (active) replaceRoute('result/' + g.id + '/' + encodeURIComponent(record.id)); }, motionAllowed() ? Math.min(1800, Math.max(520, Number(result?.holdMs)||0)) : 40);
  }
  function gameFeedback(kind) {
    feedback(kind, g.id);
    if (kind === 'wrong' && !SILENT_ERRORS.includes(g.id)) mistake();
    const settings = getSettings();
    if (mount && ['correct', 'wrong'].includes(kind) && motionAllowed() && canDraw()) {
      clearTimeout(feedbackTimer); mount.removeAttribute('data-feedback'); void mount.offsetWidth; mount.setAttribute('data-feedback', kind);
      feedbackTimer = setTimeout(() => mount.removeAttribute('data-feedback'), 360);
    }
    if (settings.haptics && typeof globalThis.navigator?.vibrate === 'function' && ['correct', 'wrong', 'complete'].includes(kind)) { try { navigator.vibrate(kind === 'complete' ? [18, 45, 24] : kind === 'wrong' ? [12, 35, 12] : 10); } catch {} }
  }
  function begin(game) {
    if (!active) return;
    mount?.replaceChildren?.();
    started = true; played = 0; runningFrom = null; whenFlat(resumeClock); // il tempo parte quando il gioco è sulla lavagna e la lavagna è ferma
    try { cleanup = game.create(mount, { seed, mode, difficulty, category: c.id, complete: end, notify, feedback: gameFeedback, setHint: fn=>{hintAction=fn;refreshAssist();}, useHint, verify, remainingChecks:()=>MAX_CHECKS-checks, remainingHints:()=>Infinity, mistake }); }
    catch (e) { clearInterval(interval); if (mount) mount.textContent = 'Impossibile avviare il gioco. Riprova.'; console.error(e); }
  }
  const module = loadedGame(g.id);
  if (module) begin(module);
  else loadGame(g.id).then(m => whenFlat(() => begin(m)), e => {
    if (!active) return; clearInterval(interval); console.warn('Gioco non caricato', e);
    if (mount) mount.innerHTML = `<div class="empty"><p class="h2">Il gioco non si è caricato</p><p class="body">Controlla la connessione e riprova.</p><div class="row-words">${word('riprova', 'data-retry="1"')}</div></div>`;
  });
  dispose = () => { active = false; document.removeEventListener?.('visibilitychange', onVisibility); clearTimeout(popTimer); clearInterval(interval); clearTimeout(resultTimer); clearTimeout(feedbackTimer); if (typeof cleanup === 'function') { try { cleanup(); } catch (e) { console.error(e); } } };
  return true;
}

/* ---------------- risultato (vittoria) ---------------- */
const cleanMark = r => r.clean ? '<span class="clean-mark" role="img" aria-label="senza aiuti">★</span> ' : '';
function scoreBreakdown(r) {
  if (r.scoringVersion !== 2) return `Precisione ${r.precision} · velocità ${r.speed} · bonus +${r.bonus} · penalità −${r.penalty} (punteggio precedente)`;
  const parts = [[r.timeCost, 'tempo'], [r.hintCost, 'indizi'], [r.errorCost, 'errori'], [r.checkCost, 'verifiche']].filter(([n]) => n > 0).map(([n, k]) => `${k} −${n}`);
  if (r.score - r.bonus === MIN_SCORE) parts.push('minimo garantito ' + MIN_SCORE);
  if (r.bonus) parts.push('senza aiuti +' + r.bonus);
  return [START_SCORE, ...parts].join(' · ');
}
/** dopo una sfida del percorso di oggi: a che punto si è e il gioco seguente */
function pathNext(g, r) {
  const today = dateKey(); if (r.mode !== 'daily' || r.date !== today) return '';
  const p = todayPath(today); if (!p.items.some(x => x.id === g.id)) return '';
  return `<p class="path-line">${p.next ? `${p.done} di ${p.items.length} fatte` : 'Sfida completata!'} · ${points(p.total)} pt</p>
      <div class="row-words">${p.next ? word('Prossima sfida', `data-play="${p.next}" data-mode="daily" data-date="${today}"`, 'big') : word('Vedi il totale', 'data-nav="daily"', 'big')}</div>`;
}
function renderResult(g, r) {
  const c = categoryOf(g), difficulty = Object.hasOwn(levels, r.difficulty) ? r.difficulty : 'normal';
  const related = getResults().filter(x => x.gameId === r.gameId && x.mode === r.mode && x.difficulty === difficulty && x.rulesVersion === r.rulesVersion && x.scoringVersion === r.scoringVersion && x.id !== r.id);
  const best = related.length ? Math.max(...related.map(x => x.score)) : null, record = best !== null && r.score > best;
  const what = r.mode === 'daily' ? (r.date === dateKey() ? 'sfida di oggi' : `sfida di ${esc(longDate(r.date))}`) + ' · ' + levelWord(difficulty) : `allenamento ${levelWord(difficulty)}`;
  const nums = [[r.score + ' pt', 'punteggio'], [fmt(r.time), 'tempo'], [count(r.moves), 'mosse'], [count(r.errors), count(r.errors) === 1 ? 'errore' : 'errori'], [pct(r.accuracy), 'correttezza'], [r.hints, 'indizi'], [r.checks, 'verifiche']]
    .map(([v, k]) => `<div><b>${esc(v)}</b>${k}</div>`).join('');
  return `${crumbs([{ t: c.title, r: 'category/' + c.id }, { t: g.title, r: 'practice/' + g.id }])}
  <section class="win-page" aria-label="Partita completata: ${esc(g.title)}">
    <div class="win-card" tabindex="-1"><span class="tape" aria-hidden="true"></span>
      <svg class="art" data-ink="win" data-seed="${esc(r.id.slice(-3))}" viewBox="0 0 220 150" aria-hidden="true" focusable="false"></svg>
      <p class="fatto">${record ? 'Record!' : 'Fatto!'}</p>
      <p class="win-game">${esc(g.title)}</p>
      <p class="psub">${what}</p>
      ${r.clean ? '<p class="clean-badge">★ Senza aiuti</p>' : ''}
      <div class="nums">${nums}</div>
      <p class="caption">${scoreBreakdown(r)}</p>
      ${best !== null ? `<p class="caption">${record ? 'Nuovo record! Precedente: ' + best + ' pt' : 'Il tuo record: ' + best + ' pt'}</p>` : ''}
      ${pathNext(g, r)}
      <div class="row-words">${word('Condividi', `data-share="result" data-id="${esc(r.id)}" data-game="${g.id}"`)}${word(r.mode === 'daily' ? 'allenati' : 'ancora', `data-play="${g.id}" data-mode="practice" data-difficulty="${difficulty}"`)}${word('alla pagina', `data-nav="practice/${g.id}"`)}</div>
      <button type="button" class="linkish" data-rank="${g.id}" data-rank-mode="${r.mode === 'daily' ? 'daily' : 'practice'}" data-rank-difficulty="${difficulty}" data-rank-date="${esc(r.date)}">vedi la classifica personale</button>
    </div>
  </section>`;
}

/* ---------------- calendario ---------------- */
function renderCalendar(requested, requestedView) {
  const selected = playableDay(requested), view = normalizeView(requestedView), date = parseDay(selected), today = dateKey();
  const shownCategories = visibleCategories(), shownGames = shownCategories.flatMap(c => c.games);
  const ids = new Set(shownGames.map(g => g.id)), allResults = getResults();
  const results = allResults.filter(r => ids.has(r.gameId)), records = dailyMap(selected, results), y=date.getFullYear(), m=date.getMonth();
  const playedDays = new Set(results.map(getPlayedDate));
  const doneByDate = new Map();
  for (const r of results) if (r.mode === 'daily') {
    if (!doneByDate.has(r.date)) doneByDate.set(r.date, new Set()); doneByDate.get(r.date).add(r.gameId);
  }
  const names={day:'Giorno',week:'Settimana',month:'Mese',year:'Anno'};
  const cap=s=>s[0].toUpperCase()+s.slice(1);
  const from=weekStart(date), to=addDays(from,6);
  const heading=view==='day' ? cap(longDate(selected))+' '+y
    : view==='week' ? shortDate(dateKey(from))+' – '+shortDate(dateKey(to))+' '+to.getFullYear()
    : view==='year' ? String(y) : cap(MONTHS[m])+' '+y;
  const tabs=Object.entries(names).map(([v,label])=>`<button type="button" data-nav="${calendarRoute(selected,v)}" aria-pressed="${v===view}" class="cal-view-tab">${label}</button>`).join('');
  const step=(delta)=>{
    const target=calendarStep(selected,view,delta,today);
    return `<button type="button" class="cal-step" aria-label="${names[view]} ${delta<0?'precedente':view==='week'?'successiva':'successivo'}" ${target?'data-nav="'+calendarRoute(target,view)+'"':'disabled'}>${delta<0?'‹':'›'}</button>`;
  };
  const cell=(d,week=false)=>{
    const ds=dateKey(d), n=doneByDate.get(ds)?.size||0, played=playedDays.has(ds), future=ds>today;
    return `<button type="button" class="day${week?' week-day':''}" data-date="${ds}"${played?' data-played="1"':''}${ds===today?' data-today="1"':''}${ds===selected?' data-selected="1"':''} aria-label="${esc(longDate(ds))}${played?', giocato':''}: ${n} di ${shownGames.length} sfide" ${future?'disabled':`data-nav="${calendarRoute(ds,'day')}"`}><span class="dn">${d.getDate()}</span>${played?'<span class="day-cross" aria-hidden="true">×</span>':''}<span class="n">${week?(future?'—':n+'/'+shownGames.length):n||''}</span></button>`;
  };
  const weekdays='<div class="cal-wds" aria-hidden="true">'+WEEK.map(x=>`<span class="cal-wd">${x}</span>`).join('')+'</div>';
  let visual='';
  if(view==='month'){
    const off=monthOffset(date), n=monthDays(date), cells=Array.from({length:off},()=>'<span class="day-blank" aria-hidden="true"></span>').concat(Array.from({length:n},(_,i)=>cell(new Date(y,m,i+1,12))));
    while(cells.length%7)cells.push('<span class="day-blank" aria-hidden="true"></span>');
    visual=`<section class="month-board" aria-label="Giorni di ${MONTHS[m]} ${y}">${weekdays}<div class="cal-grid month-grid" data-ink="chalkgrid" data-rows="${cells.length/7}" data-seed="${y}-${m}">${cells.join('')}</div></section>`;
  } else if(view==='week'){
    visual=`<section class="week-board" aria-label="Giorni della settimana">${weekdays}<div class="cal-grid week-grid" data-ink="chalkgrid" data-rows="1" data-seed="${dateKey(from)}">${Array.from({length:7},(_,i)=>cell(addDays(from,i),true)).join('')}</div></section>`;
  } else if(view==='year'){
    visual='<div class="year-board" aria-label="Mesi dell’anno">'+MONTHS.map((name,i)=>{
      const start=new Date(y,i,1,12), key=dateKey(start), future=key>today, n=monthDays(start), off=monthOffset(start);
      const dates=Array.from({length:n},(_,day)=>dateKey(new Date(y,i,day+1,12)));
      const nPlayed=dates.filter(d=>playedDays.has(d)).length;
      const mini=Array.from({length:off},()=>'<i class="mini-blank"></i>').concat(dates.map(ds=>`<i class="mini-day${playedDays.has(ds)?' played':''}${ds===today?' today':''}${ds>today?' future':''}">${playedDays.has(ds)?'×':ds.slice(-2).replace(/^0/,'')}</i>`));
      while(mini.length<42)mini.push('<i class="mini-blank"></i>');
      return `<button type="button" class="year-month${i===m?' selected':''}" aria-label="${cap(name)} ${y}, ${plural(nPlayed,'giorno giocato','giorni giocati')}" ${future?'disabled':`data-nav="${calendarRoute(playableDay(dateKey(new Date(y,i,i===m?date.getDate():1,12)),today),'month')}"`}><span class="month-name">${cap(name)}</span><span class="mini-week" aria-hidden="true">${WEEK.map(x=>'<span>'+x+'</span>').join('')}</span><span class="mini-grid" aria-hidden="true">${mini.join('')}</span><span class="month-played">${plural(nPlayed,'giorno giocato','giorni giocati')}</span></button>`;
    }).join('')+'</div>';
  }
  const st=getStreak(allResults);
  const detail=shownCategories.map(c=>{
    const items=c.games.map(g=>{
      const r=records.get(g.id);
      return r
        ? `<li><button type="button" data-result="${esc(r.id)}" data-game="${g.id}" data-area="${c.id}"><span class="mk ok" aria-hidden="true">✓</span><span>${esc(g.title)}</span><span class="t">${fmt(r.time)} · ${pct(r.accuracy)}</span></button></li>`
        : `<li><button type="button" data-play="${g.id}" data-mode="daily" data-date="${selected}" data-area="${c.id}"><span class="mk" aria-hidden="true">·</span><span>${esc(g.title)}</span><span class="t go">liv. ${levelNumber(dailyDifficulty(g.id, selected))} · gioca</span></button></li>`;
    }).join('');
    return `<section class="cal-category" data-area="${c.id}"><h3>${notebookIcon(c.id)}${esc(c.title)}</h3><ul>${items}</ul></section>`;
  }).join('');
  return `${crumbs([{t:'Calendario'}])}
  <header class="calendar-header"><div>${title('Calendario', selectedCategory()?.id, esc(categoryTitle()))}</div><span class="streak-label">${st>0?notebookIcon('flame','streak-fire'):''}${plural(st,'giorno','giorni')} di serie generale</span></header>
  ${selectedCategory() ? `<div class="category-shortcut">${word('apri i giochi di ' + esc(categoryTitle()), 'data-nav="category/' + activeCategory + '"', 'small')}</div>` : ''}
  <div class="cal-toolbar"><nav class="cal-view-tabs" aria-label="Vista calendario">${tabs}</nav><button type="button" class="cal-today" data-nav="${calendarRoute(today,view)}">Oggi</button></div>
  <div class="cal-head">${step(-1)}<h2 class="cal-period">${esc(heading)}</h2>${step(1)}</div>
  ${view!=='day'?'<p class="calendar-legend"><span>×</span> giorno giocato</p>':''}
  ${visual}
  ${view==='year'?'':`<section class="cal-detail"><header class="cal-detail-heading"><h2 class="h2">${view==='day'?'Sfide del giorno':selected===today?'Sfide di oggi':cap(longDate(selected))}</h2><b>${records.size}/${shownGames.length}</b></header><div class="day-meter" style="--game-count:${shownGames.length}" aria-label="${records.size} sfide risolte su ${shownGames.length}">${shownGames.map(g=>`<i data-area="${categoryOf(g).id}" class="${records.has(g.id)?'solved':''}"></i>`).join('')}</div><div class="cal-categories">${detail}</div></section>`}`;
}

/* ---------------- preferiti ---------------- */
function renderFavorites() {
  const list = getFavorites(), items = visibleCategories().flatMap(c=>c.games).filter(g => list.includes(g.id)), records = dailyMap();
  const rows = items.map(g => {
    const c = categoryOf(g), d = records.get(g.id);
    return `<li><button type="button" class="fav-open" data-nav="practice/${g.id}">${icon(g, c.id)}<span class="fav-t"><b>${esc(g.title)}</b><span>${esc(c.title)} · ${d ? 'fatta oggi in ' + fmt(d.time) : 'sfida di oggi · livello ' + levelNumber(dailyDifficulty(g.id, dateKey()))}</span></span></button><button type="button" class="heart small" data-favorite="${g.id}" data-ink="heart" aria-pressed="true" aria-label="Togli dai preferiti: ${esc(g.title)}"><svg aria-hidden="true" focusable="false"></svg></button></li>`;
  }).join('');
  return `${crumbs([{ t: 'Preferiti' }])}${title('Preferiti', null, items.length ? `${plural(items.length, 'gioco', 'giochi')} col cuore` : list.length ? 'Nessun preferito in questa categoria' : 'i giochi col cuore')}
  ${items.length ? `<ul class="favs">${rows}</ul>` : `${emptyNote(list.length?'Nessun preferito in questa categoria':'Ancora nessun cuore', list.length?'Tocca tutte le categorie per vedere gli altri.':'Tocca il cuore nella pagina di un gioco per ritrovarlo qui.')}<div class="row-words">${word('scegli un gioco', 'data-nav="home"')}</div>`}`;
}

/* ---------------- classifica personale ---------------- */
function renderRanking() {
  const shown=visibleCategories(), available=shown.flatMap(c=>c.games);
  if(!available.some(g=>g.id===rankingGame)) rankingGame=available[0].id;
  const rows = getRanking(rankingGame, rankingPeriod === 'today' ? dateKey() : rankingPeriod === 'picked' ? rankingDate : null, rankingMode, rankingMode === 'daily' ? null : rankingDifficulty).slice();
  if (rankingOrder === 'accuracy') rows.sort((a,b)=>b.accuracy-a.accuracy||b.score-a.score);
  if (rankingOrder === 'speed') rows.sort((a, b) => a.time - b.time || b.accuracy - a.accuracy || a.errors - b.errors);
  const game = games.find(g => g.id === rankingGame) || games[0], c = categoryOf(game);
  const options = shown.map(cat => `<optgroup label="${esc(cat.title)}">${cat.games.map(g => `<option value="${g.id}" ${g.id === rankingGame ? 'selected' : ''}>${esc(g.title)}</option>`).join('')}</optgroup>`).join('');
  const list = rows.length ? `<ol class="rank-list">${rows.slice(0, 100).map((r, i) => `<li><button type="button" class="rank-row" data-result="${esc(r.id)}" data-game="${rankingGame}"><span class="rank-n">${i + 1}°</span><span class="rank-d"><b${r.name === 'Ospite' ? '' : ' translate="no"'}>${esc(r.name)}</b><small>${esc(shortDate(r.date))} · liv. ${levelNumber(r.difficulty)} · ${plural(count(r.errors), 'errore', 'errori')}</small></span><span class="rank-s"><strong>${cleanMark(r)}${rankingOrder === 'speed' ? fmt(r.time) : rankingOrder==='accuracy'?pct(r.accuracy):r.score+' pt'}</strong><small>${rankingOrder === 'score' ? fmt(r.time)+' · '+pct(r.accuracy) : r.score+' pt'}</small></span></button></li>`).join('')}</ol>`
    : `${emptyNote('Nessuna partita ancora', 'Completa un enigma per scrivere qui il tuo primo risultato.')}<div class="row-words">${word('gioca', `data-play="${game.id}" data-mode="${rankingMode}" data-difficulty="${rankingDifficulty}" data-date="${rankingPeriod === 'picked' ? rankingDate || dateKey() : dateKey()}"`)}</div>`;
  return `${crumbs([{ t: 'Classifica' }], false)}${title('Classifica', null, 'le tue partite, su questo dispositivo')}
  <div class="fields"><label class="field"><span>gioco</span><select id="rank-game">${options}</select></label></div>
  <div class="row-words left" role="group" aria-label="Modalità">${word('giornaliere', `data-box data-ranking-mode="daily" aria-pressed="${rankingMode === 'daily'}"`)}${word('allenamento', `data-box data-ranking-mode="practice" aria-pressed="${rankingMode === 'practice'}"`)}</div>
  <div class="fields">

    <label class="field"><span>periodo</span><select id="rank-period"><option value="today" ${rankingPeriod === 'today' ? 'selected' : ''}>oggi</option>${rankingDate && rankingDate !== dateKey() ? `<option value="picked" ${rankingPeriod === 'picked' ? 'selected' : ''}>${esc(longDate(rankingDate))}</option>` : ''}<option value="all" ${rankingPeriod === 'all' ? 'selected' : ''}>tutte le partite</option></select></label>
    ${rankingMode === 'practice' ? `<label class="field"><span>livello</span><select id="rank-difficulty">${Object.keys(levels).map(id => `<option value="${id}" ${id === rankingDifficulty ? 'selected' : ''}>${levelName(id)}</option>`).join('')}</select></label>` : ''}
  </div>
  <div class="row-words left" role="group" aria-label="Ordinamento">${word('punti', `data-box data-order="score" aria-pressed="${rankingOrder==='score'}"`, 'small')}${word('correttezza', `data-box data-order="accuracy" aria-pressed="${rankingOrder === 'accuracy'}"`, 'small')}${word('velocità', `data-box data-order="speed" aria-pressed="${rankingOrder === 'speed'}"`, 'small')}</div>
  ${rule('rk')}
  <h2 class="h2" data-area="${c.id}">${esc(game.title)} <small>${(rankingMode === 'daily' ? 'sfide del giorno' : levelWord(rankingDifficulty))} · ${plural(rows.length, 'risultato', 'risultati')}</small></h2>
  ${list}<div class="row-words">${word('Torna al gioco',`data-nav="practice/${game.id}"`,'small')}${word('Statistiche',`data-nav="statistics/${game.id}"`,'small')}</div><p class="note">Classifiche globali: non ancora disponibili.</p>`;
}

/* ---------------- amici e statistiche ---------------- */
function renderFriends() {
  const today = dateKey(), records = dailyMap(today);
  const rows = categories.map(c => {
    const done = c.games.filter(g => records.has(g.id)).length;
    return `<section class="cal-category" data-area="${c.id}"><h3>${notebookIcon(c.id)}${esc(c.title)} <small>${done}/${c.games.length}</small></h3><div class="friends-columns" aria-hidden="true"><span>Gioco</span><span>Tu</span><span>Amici</span></div><ul class="friend-score-list">${c.games.map(g => {
      const r = records.get(g.id);
      return `<li><button type="button" class="friend-game-link" data-nav="practice/${g.id}">${esc(g.title)} ›</button><span aria-label="Tu: ${r ? r.score + ' pt · ' + fmt(r.time) + ' · ' + pct(r.accuracy) : 'nessun risultato'}">${r ? r.score + ' pt · ' + fmt(r.time) + ' · ' + pct(r.accuracy) : '—'}</span><span aria-label="Nessun risultato degli amici">—</span></li>`;
    }).join('')}</ul></section>`;
  }).join('');
  return `${crumbs([{ t: 'Amici' }], false)}${title('Amici', null, 'gioca e confrontati')}
  <section class="friends-comparison"><h2 class="h2">Confronto di oggi</h2><p class="note">I tuoi risultati nelle sfide giornaliere, pronti per il confronto.</p><div class="cal-categories">${rows}</div></section>
  <div class="friends-note">
    <h2 class="h2">Nessun amico ancora</h2>
    <p class="body">Qui troverai i risultati dei tuoi amici per ogni gioco.</p>
    <p class="note">Amici e confronto tra account non sono ancora disponibili: per ora i risultati restano tuoi.</p>
    <div class="row-words left">${word('il mio profilo', 'data-nav="profile"', 'small')}</div>
  </div>`;
}
function renderStatistics(gameId) {
  const g=games.find(x=>x.id===gameId);
  const c=g&&categoryOf(g);
  const shown=g?[{...c,games:[g]}]:visibleCategories();
  const st = getStreak();
  return `${crumbs([{ t: 'Statistiche' }], false)}${title('Statistiche', c?.id||selectedCategory()?.id, esc(g?.title||categoryTitle()))}
  <div class="stats-calendar">
    <p class="body">${st > 0 ? notebookIcon('flame', 'streak-fire') + ' ' : ''}serie generale di ${plural(st, 'giorno', 'giorni')}</p>
    ${word('calendario', 'data-nav="calendar"', 'small')}
  </div>
  ${rule('st1')}
  ${g ? renderGameAnalytics(g, analyticsOpts) : renderAnalytics(shown, analyticsOpts)}
  ${g?`<div class="row-words">${word('Torna al gioco',`data-nav="practice/${g.id}"`)}${word('Allenamento',`data-nav="training/${g.id}"`)}</div>`:''}`;
}

/* ---------------- profilo e impostazioni ---------------- */
/* ---------------- account (facoltativo, v0.5) ---------------- */
const ACCOUNT_ERRORS = {
  username_taken: 'Questo nome utente è già preso: prova con un altro.',
  username_reserved: 'Questo nome utente non è disponibile: prova con un altro.',
  username_invalid: 'Da 3 a 20 caratteri: lettere minuscole, numeri, punto e trattino basso (non all\'inizio o alla fine).',
  no_pending_signup: 'La registrazione è scaduta: accedi di nuovo con Google.',
  age_required: 'Per creare un account devi avere almeno 16 anni.',
  terms_required: 'Per creare un account devi accettare i termini.',
  confirm_required: 'Il nome scritto non corrisponde.',
  offline: 'Sei offline: riprova quando torna la connessione.',
};
const accountError = e => ACCOUNT_ERRORS[e?.code] || 'Qualcosa non ha funzionato: riprova tra poco.';
const syncLine = a => {
  const when = a.lastSync ? new Date(a.lastSync) : null;
  const t = when && Number.isFinite(+when) ? `${dateKey(when) === dateKey() ? 'oggi' : shortDate(dateKey(when))} alle ${pad(when.getHours())}:${pad(when.getMinutes())}` : '';
  const q = a.queued ? ` · ${plural(a.queued, 'partita', 'partite')} in attesa` : '';
  if (a.status === 'syncing') return 'sincronizzo…' + q;
  if (a.status === 'offline') return 'offline: invio appena torna la rete' + q;
  if (a.status === 'error') return 'sincronizzazione non riuscita, riprovo più tardi' + q;
  return (t ? 'sincronizzato ' + t : 'pronto a sincronizzare') + q;
};
// informative: italiano oggi; inglese quando l'interfaccia sarà in inglese (<html lang="en">)
function legalHref(kind) {
  const en = /^en\b/i.test(globalThis.document?.documentElement?.getAttribute?.('lang') || '');
  return kind === 'privacy' ? (en ? 'legal/privacy-en.html' : 'legal/privacy-it.html') : (en ? 'legal/terms-en.html' : 'legal/termini-it.html');
}
const legalLinks = (cls = 'linkish', newTab = false) => {
  const t = newTab ? ' target="_blank" rel="noopener"' : '';
  return `<a class="${cls}" href="${legalHref('privacy')}"${t}>informativa privacy</a><a class="${cls}" href="${legalHref('terms')}"${t}>termini d'uso</a>`;
};
function accountSection(errorRoute) {
  const a = account(), legal = legalLinks();
  if (a.available !== true) return `${rule('pr4')}<div class="row-words left">${legal}</div>`;
  const err = errorRoute ? '<p class="note" role="alert">Accesso non riuscito. Puoi riprovare quando vuoi.</p>' : '';
  if (!a.user) return `${rule('pr4')}
  <h2 class="h2" id="account">Account <small>facoltativo</small></h2>
  <p class="body">Accedi per salvare i progressi anche online e ritrovarli su un altro telefono. Senza account la lavagna funziona lo stesso, solo su questo dispositivo.</p>${err}
  ${a.pending ? `<div class="row-words left">${word('completa la registrazione', 'data-nav="account-new"')}</div>` : `<div class="row-words left">${word('Accedi con Google', 'data-account="login" data-seed="google"', 'google')}</div>`}
  <p class="note">Da Google riceviamo solo un codice anonimo: niente email, nome o foto.</p>
  <div class="row-words left">${legal}</div>`;
  const u = a.user;
  const terms = u.termsOutdated ? `<div class="terms-box" data-ink="box" data-seed="termini" role="region" aria-label="Termini aggiornati"><p class="h2">Termini aggiornati</p>
    <p class="body">Abbiamo aggiornato i termini d'uso e l'informativa privacy. Leggili e accettali per continuare a usare l'account; il gioco funziona comunque.</p>
    <p class="note legal-links">${legalLinks('', true).replace('</a><a', '</a> · <a')}</p>
    <p class="note" id="terms-msg" role="alert"></p>
    <div class="row-words left">${word('accetto i nuovi termini', 'data-account="accept-terms"')}</div></div>` : '';
  return `${rule('pr4')}
  <h2 class="h2" id="account">Account <small>salvato online</small></h2>${terms}
  <form class="nametag" id="account-form" data-ink="box" data-seed="account" novalidate><label for="account-name">nome utente</label><span class="name-row"><input id="account-name" type="text" maxlength="20" autocomplete="username" autocapitalize="none" spellcheck="false" value="${esc(u.username)}" aria-describedby="account-msg"><button type="submit" class="word small" data-ink="ring"><span class="word-t">salva</span></button></span></form>
  <p class="note" id="account-msg" role="status" aria-live="polite"></p>
  <label class="field wide country-field"><span>Il tuo Paese (facoltativo)</span><select id="account-country" aria-describedby="country-note"><option value="">Preferisco non dirlo</option>${countryOptions().map(([c, n]) => `<option value="${c}"${u.country === c ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
  <p class="caption" id="country-note">Serve solo per le statistiche per Paese, mostrate in forma aggregata e solo con almeno 5 giocatori. Puoi toglierlo quando vuoi.</p>
  <p class="body" id="sync-line">${esc(syncLine(a))}</p>
  ${a.guestOffer ? `<div class="terms-box guest-box" data-ink="box" data-seed="ospite" role="region" aria-labelledby="guest-title"><p class="h2" id="guest-title">Partite giocate senza account</p>
    <p class="body">Su questo dispositivo ci sono ${plural(a.guestOffer, 'partita', 'partite')} giocate prima di accedere. Vuoi aggiungerle al tuo account? Se è un telefono condiviso e non sono tue, scegli «no».</p>
    <div class="row-words left">${word('sì, aggiungile', 'data-account="guest-accept"', 'small')}${word('no, tienile solo qui', 'data-account="guest-decline"', 'small')}</div></div>` : ''}
  <div class="row-words left">${word('esporta i miei dati', 'data-account="export"', 'small')}${word('esci', 'data-account="logout"', 'small')}${word('elimina account', `data-account="delete-open" aria-expanded="${deleteOpen}" aria-controls="delete-form"`, 'small')}</div>
  ${deleteOpen ? `<form class="danger-box" id="delete-form" data-ink="box" data-seed="elimina" novalidate>
    <p class="body">Elimina per sempre l'account, i risultati e le impostazioni salvati online. Le partite su questo telefono restano. <b>Non si può annullare.</b></p>
    <label class="field wide"><span>per confermare scrivi <b>${esc(u.username)}</b></span><input id="delete-confirm" type="text" maxlength="20" autocomplete="off" autocapitalize="none" spellcheck="false"></label>
    <p class="note" id="delete-msg" role="alert"></p>
    <div class="row-words left"><button type="submit" class="word small danger" data-ink="ring" data-color="var(--red)"><span class="word-t">elimina per sempre</span></button>${word('annulla', 'data-account="delete-close"', 'small')}</div>
  </form>` : ''}
  <div class="row-words left">${legal}</div>`;
}
function deviceSection() {
  const online = account().user;
  return `${rule('pr5')}
  <h2 class="h2" id="device-data">Dati su questo dispositivo</h2>
  <p class="body">Risultati, impostazioni e nome della lavagna stanno in questo browser.</p>
  <div class="row-words left">${word('cancella i dati da questo dispositivo', `data-device="clear-open" aria-expanded="${clearOpen}" aria-controls="clear-box"`, 'small wrap')}</div>
  ${clearOpen ? `<div class="danger-box" id="clear-box" data-ink="box" data-seed="cancella" role="group" aria-labelledby="clear-title">
    <p class="h2" id="clear-title">Cancellare tutto da qui?</p>
    <p class="body">Da questo dispositivo spariscono risultati, statistiche, preferiti, impostazioni, nome della lavagna e coda di sincronizzazione. <b>Non si può annullare.</b></p>
    <p class="body">${online ? 'Prima esci dall\'account: <b>l\'account e i dati salvati online restano</b> e li ritrovi accedendo di nuovo.' : 'Se hai un account, i dati salvati online restano.'}</p>
    <div class="row-words left"><button type="button" class="word small danger" data-ink="ring" data-color="var(--red)" data-device="clear-confirm"><span class="word-t">cancella tutto</span></button>${word('annulla', 'data-device="clear-close"', 'small')}</div>
  </div>` : ''}`;
}
/** «Oggi nel mondo»: tempi mediani per Paese della sfida di oggi (solo dati aggregati, ≥ 5 giocatori) */
let worldToken = 0;
async function fillWorld(gameId) {
  const token = ++worldToken, date = dateKey();
  if (!games.some(g => g.id === gameId) || account().available !== true) return;
  const data = await countryStats(gameId, date);
  const box = app.querySelector('#world-box');
  if (token !== worldToken || !box || pageView !== 'practice' || !data) return;
  const rows = [...(data.countries || []).map(c => ({ ...c, label: countryName(c.country) || c.country })), ...(data.others ? [{ ...data.others, label: 'altri Paesi' }] : [])];
  if (!rows.length) return;
  const mine = account().user?.country;
  box.innerHTML = `<span class="tape" aria-hidden="true"></span><h2 class="h2">Oggi nel mondo <small>tempo mediano della sfida</small></h2>
    <ol class="world-list">${rows.slice(0, 8).map(r => `<li${r.country && r.country === mine ? ' class="mine"' : ''}><span class="wc">${esc(r.label)}${r.country && r.country === mine ? ' <i>(il tuo Paese)</i>' : ''}</span><span class="wt">${fmt(r.medianTime)}</span><span class="wp">${plural(r.players, 'giocatore', 'giocatori')} · ${pct(r.averageAccuracy)}</span></li>`).join('')}</ol>
    <p class="caption">solo Paesi con almeno ${count(data.minPlayers)} giocatori; nessun nome</p>`;
  box.hidden = false; box.setAttribute('data-ink', 'box'); box.setAttribute('data-seed', 'mondo');
  if (canDraw()) decorate(box, M, { animate: motionAllowed() });
}
async function clearDevice() {
  if (account().user) { try { await logout(); } catch { /* offline: il cookie scadrà da solo; si cancella comunque il locale */ } }
  clearDeviceData();
  clearOpen = false; deleteOpen = false;
  applySettings(); updateAudio(); renderTabs();
  notify('Dati cancellati da questo dispositivo');
  rerender();
  markTab('profilo');
}
function renderAccountNew() {
  const a = account();
  const head = `${crumbs([{ t: 'Profilo', r: 'profile' }, { t: 'Nuovo account' }], false)}${title('Nuovo account', null, 'due conferme e un nome, poi si gioca')}`;
  const foot = `<div class="row-words left">${legalLinks()}</div>`;
  if (a.user) return `${head}<p class="body">Hai già un account: <b>${esc(a.user.username)}</b>.</p><div class="row-words left">${word('al profilo', 'data-nav="profile"')}</div>${foot}`;
  if (a.available === false) return `${head}<p class="body">L'account non è disponibile qui. Puoi giocare comunque: i progressi restano su questo dispositivo.</p><div class="row-words left">${word('al profilo', 'data-nav="profile"')}</div>${foot}`;
  const check = (key, label, hint) => `<button type="button" class="toggle" role="checkbox" data-check="${key}" data-ink="toggle" aria-checked="false"><span class="tg-box" aria-hidden="true"></span><span class="tg-t"><b>${label}</b><small>${hint}</small></span></button>`;
  return `${head}
  <form id="signup-form" class="signup" novalidate>
    ${check('age', 'Ho almeno 16 anni', 'sotto i 16 anni si gioca lo stesso, senza account')}
    ${check('terms', 'Accetto i termini d\'uso', 'e ho letto l\'informativa sulla privacy')}
    <p class="note legal-links">da leggere: ${legalLinks('', true).replace('</a><a', '</a> · <a')}</p>
    <div class="nametag" data-ink="box" data-seed="nuovo"><label for="signup-name">scegli un nome utente</label><span class="name-row"><input id="signup-name" type="text" maxlength="20" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="es. mario_88" aria-describedby="signup-hint signup-msg"></span></div>
    <p class="caption" id="signup-hint">3–20 caratteri: lettere minuscole, numeri, «.» e «_». Sarà visibile solo a te, per ora.</p>
    <p class="note" id="signup-msg" role="alert"></p>
    <div class="row-words left"><button type="submit" class="word" data-ink="ring" data-seed="crea"><span class="word-t">crea l'account</span></button>${word('annulla', 'data-account="cancel"', 'small')}</div>
  </form>
  <p class="note">Salviamo solo nome utente, risultati (con punteggio) e impostazioni della lavagna, in Europa. Puoi scaricarli o cancellarli quando vuoi dal profilo.</p>`;
}

function renderProfile(sub) {
  const profile = getProfile(), stats = getStats(), s = getSettings();
  return `${crumbs([{ t: 'Profilo' }])}${title('Profilo', null, 'e impostazioni della lavagna')}
  ${`<form class="nametag" id="profile-form" data-ink="box" data-seed="nome"><label for="profile-name">questa lavagna è di</label><span class="name-row"><input id="profile-name" type="text" maxlength="40" autocomplete="nickname" value="${esc(profile.name === 'Ospite' ? '' : profile.name)}" placeholder="il tuo nome">${'<button type="submit" class="word small" data-ink="ring"><span class="word-t">salva</span></button>'}</span></form>`}
  <p class="body">${stats.completed ? `${plural(stats.daysPlayed, 'giorno giocato', 'giorni giocati')} · ${plural(stats.dailyCompleted, 'sfida completata', 'sfide completate')} · ${plural(stats.practiceCompleted, 'allenamento', 'allenamenti')} · serie di ${plural(stats.streak, 'giorno', 'giorni')}` : 'Nessuna partita ancora: le tue statistiche si scriveranno qui, una partita alla volta.'}</p>
  <div class="row-words left">${word('statistiche', 'data-nav="statistics"', 'small')}${word('impostazioni', 'data-nav="settings"', 'small')}${word('lingua', 'data-nav="settings"', 'small')}</div>
  ${rule('pr1')}
  ${rule('pr3')}
  <h2 class="h2">Sul telefono</h2>
  <p class="body">Su iPhone, in Safari: Condividi → «Aggiungi alla schermata Home». Su Android usa il menu del browser. Dopo il primo caricamento puoi giocare anche offline.</p>
  ${accountSection(sub === 'errore-accesso')}
  ${deviceSection()}
  <p class="note">${account().user ? 'I progressi restano in questo browser e, con l\'account, anche online.' : 'I progressi restano in questo browser.'} BrainBoard ${VERSION}</p>`;
}
function toggle(key, label, hint, s) {
  return `<button type="button" class="toggle" role="switch" data-setting="${key}" data-ink="toggle" aria-checked="${Boolean(s[key])}"><span class="tg-box" aria-hidden="true"></span><span class="tg-t"><b>${label}</b><small>${hint}</small></span></button>`;
}
function renderSettings() {
  const s = getSettings(), systemReduced = !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  return `${crumbs([{ t: 'Profilo', r: 'profile' }, { t: 'Impostazioni' }], false)}${title('Impostazioni', null, 'personalizza la lavagna')}
  ${rule('st0')}
  <h2 class="h2">Lingua</h2>
  <div class="row-words left" role="group" aria-label="Lingua" translate="no">${Object.entries(LANGS).map(([id, name]) => word(name, `data-box data-lang="${id}" lang="${id}" aria-pressed="${id === lang()}"`)).join('')}</div>
  ${lang() === 'en' ? '<p class="note">I giochi di parole per ora esistono solo in italiano.</p>' : ''}
  ${rule('st1')}
  <h2 class="h2">Suoni</h2>
  ${toggle('sound', 'Suoni di gioco', 'gesso, colpi e cancellature', s)}
  <label class="range"><span>volume effetti</span><input id="setting-volume" type="range" min="0" max="1" step=".05" value="${s.volume}" data-volume="volume"></label>
  ${toggle('music', 'Musica', 'una melodia originale e leggera', s)}
  <label class="range"><span>volume musica</span><input id="setting-musicVolume" type="range" min="0" max="1" step=".05" value="${s.musicVolume}" data-volume="musicVolume"></label>
  ${rule('st2')}
  <h2 class="h2">Movimento</h2>
  ${toggle('motion', 'Animazioni', 'la lavagna gira e il gesso scrive', s)}
  ${systemReduced ? '<p class="note">Il sistema chiede di ridurre il movimento: le animazioni restano spente.</p>' : ''}
  ${typeof globalThis.navigator?.vibrate === 'function' ? toggle('haptics', 'Vibrazione', 'un piccolo tocco a ogni risposta, se il telefono lo permette', s) : ''}
  <p class="note">Le preferenze restano su questo dispositivo.</p>`;
}

/* ---------------- impostazioni applicate ---------------- */
function applySettings() {
  const s = getSettings(), root = document.documentElement;
  if (!root) return;
  M = MATERIALS[s.material] || MATERIALS.chalk;
  if (canDraw()) M = applyMaterial(s.material); else root.setAttribute('data-material', M.id);
  setMaterial(M.id);
  root.setAttribute('data-motion', s.motion ? 'on' : 'reduced');
}

/* ---------------- router ---------------- */
let pageView = 'home';
function setPage(view, area, html) {
  pageView = view;
  app.className = 'page paper view-' + view;
  if (area) app.setAttribute('data-area', area); else app.removeAttribute('data-area');
  app.innerHTML = html;
}
function viewTab(page, parts) {
  if (page === 'home' || page === 'daily') return 'cover';
  if (page === 'category') return parts[1];
  if (['practice', 'training', 'play', 'result'].includes(page)) { const g = games.find(x => x.id === parts[1]); return g ? categoryOf(g).id : ''; }
  return { calendar: 'calendar', favorites: 'preferiti', friends: 'friends', profile: 'profilo', settings: 'profilo', ranking: 'ranking', statistics: 'statistics', 'account-new': 'profilo' }[page] || '';
}
/** la scheda di una pagina: la lavagna comprende categorie, giochi e partite */
const section = route => { const page = (route || 'home').split('/')[0], tab = viewTab(page, []); return BOOKMARKS.some(b => b.id === tab) ? tab : 'cover'; };
const sectionIndex = id => BOOKMARKS.findIndex(b => b.id === id);
const DEPTH = { category: 1, daily: 1, practice: 2, training: 3, play: 4, result: 5, settings: 1, 'account-new': 1 };
/** verso del giro: tra schede segue l'ordine dei segnalibri, dentro una scheda la profondità (avanti o indietro) */
function flipDir(a, b) {
  const from = sectionIndex(section(a)), to = sectionIndex(section(b));
  if (from !== to) return to > from ? 1 : -1;
  const deep = r => (DEPTH[r.split('/')[0]] || 0) + (r.startsWith('statistics/') ? 1 : 0);
  return deep(b) >= deep(a) ? 1 : -1;
}
let renderToken = 0, introTimer = 0, updateReady = false;
function render(opts = {}) {
  if (updateReady && !(location.hash.slice(1) || 'home').startsWith('play/')) { updateReady = false; location.reload(); return; }
  const route = location.hash.slice(1) || 'home', parts = route.split('/');
  let page = parts[0];
  const oldRoute = previousRoute, changed = oldRoute !== route, animate = !opts.still && changed && !firstRender && motionAllowed() && canDraw();
  // ogni cambio di pagina ribalta la lavagna; sfogliare giorni e mesi nel calendario resta sulla stessa pagina: solo cancellino
  const flip = animate && !(page === 'calendar' && oldRoute.split('/')[0] === 'calendar');
  endFlip(); if (flip) startFlip(); // la copia si fa prima di smontare la partita che si lascia
  dispose(); dispose = () => {};
  if (page === 'index') { replaceRoute('home'); return; }
  else if (page === 'category') { const c = categories.find(x => x.id === parts[1]); if (c) setPage('category', c.id, renderCategory(c)); else page = 'home'; }
  else if (page === 'training') { const g=games.find(x=>x.id===parts[1]); if(g)setPage('training',categoryOf(g).id,renderTraining(g));else page='home'; }
  else if (page === 'practice') { const g = games.find(x => x.id === parts[1]); if (g) setPage('practice', categoryOf(g).id, renderPractice(g)); else page = 'home'; }
  else if (page === 'play') { const g = games.find(x => x.id === parts[1]); if (g) { if (!showGame(g, parts[2], parts[3], parts[4])) return; } else page = 'home'; }
  else if (page === 'result') {
    const g = games.find(x => x.id === parts[1]), r = g && getResults().find(x => x.gameId === g.id && encodeURIComponent(x.id) === parts[2]);
    if (g && r) setPage('result', categoryOf(g).id, renderResult(g, r)); else page = 'home';
  }
  else if (page === 'daily') setPage('daily', '', renderDaily());
  else if (page === 'calendar') setPage('calendar', '', renderCalendar(parts[1], parts[2]));
  else if (page === 'favorites') setPage('favorites', '', renderFavorites());
  else if (page === 'ranking') setPage('ranking', '', renderRanking());
  else if (page === 'friends') setPage('friends', '', renderFriends());
  else if (page === 'statistics') setPage('statistics', '', renderStatistics(parts[1]));
  else if (page === 'profile') setPage('profile', '', renderProfile(parts[1]));
  else if (page === 'account-new') setPage('account', '', renderAccountNew());
  else if (page === 'settings') setPage('settings', '', renderSettings());
  else page = 'home';
  if (page === 'home') setPage('home', '', renderCover());
  book?.classList?.toggle('playing', page === 'play');
  book?.classList?.toggle('home-view', page === 'home');
  book?.classList?.toggle('category-strip', hasCategoryStrip(page));
  book?.classList?.toggle('closed', false);
  if (changed && !firstRender && !opts.still) {
    resetDrawing();
    feedback('board-wipe', route);
    if (animate && !flip) wipeBoard();
  }
  if(page==='statistics'&&parts[1]){const g=games.find(x=>x.id===parts[1]); if(g)activeCategory=categoryOf(g).id;}
  markTab(viewTab(page, parts));
  bindPage(page);
  if (page === 'practice') fillWorld(parts[1]);
  if (['practice', 'training'].includes(page)) loadGame(parts[1]).catch(() => {}); // pronto prima del tocco su «gioca»
  if ((page === 'profile' || page === 'account-new') && changed && !opts.still) { deleteOpen = false; clearOpen = false; refresh(); }
  const intro = page === 'home' && firstRender && motionAllowed() && canDraw();
  if (canDraw()) {
    app.scrollTop = opts.keepScroll ?? 0;
    app.classList.remove('enter'); if (animate && !flip) { void app.offsetWidth; app.classList.add('enter'); }
    const traced = intro || (animate && page === 'result'); // tratti animati solo all'apertura e alla vittoria: altrove la pagina è pronta subito
    app.classList.toggle('static', !traced);
    app.classList.toggle('intro', intro);
    if (intro) { clearTimeout(introTimer); introTimer = setTimeout(() => { app.classList.remove('intro'); if (pageView === 'home') app.classList.add('static'); }, 1000); }
    const token = ++renderToken;
    const draw = () => { if (token !== renderToken) return; decorate(app, M, { animate: traced, materials: MATERIALS }); if (flip) runFlip(flipDir(oldRoute, route)); };
    if (!document.fonts || document.fonts.status === 'loaded') requestAnimationFrame(draw);
    else document.fonts.ready.then(() => requestAnimationFrame(draw));
  }
  if (!firstRender && changed && !opts.still) app.focus?.({ preventScroll: true });
  previousRoute = route; firstRender = false;
}
function bindPage(page) {
  if (page === 'profile') {
    app.querySelector('#profile-form')?.addEventListener('submit', e => { e.preventDefault(); setProfile(app.querySelector('#profile-name').value); notify('Nome salvato'); rerender(); });
    app.querySelector('#account-form')?.addEventListener('submit', e => { e.preventDefault(); submitUsername(); });
    app.querySelector('#delete-form')?.addEventListener('submit', e => { e.preventDefault(); submitDelete(); });
    app.querySelector('#account-country')?.addEventListener('change', e => {
      const value = e.target.value || null;
      busy(async () => {
        try { await setCountry(value); notify(value ? 'Paese salvato: ' + countryName(value) : 'Paese tolto'); }
        catch (err) { notify(accountError(err)); rerender(); }
      });
    });
  }
  if (page === 'statistics') {
    bindCharts(app);
    for (const type of ['mode', 'period', 'difficulty']) app.querySelector('#analytics-' + type)?.addEventListener('change', e => { analyticsOpts[type] = e.target.value; rerender(); app.querySelector('#analytics-' + type)?.focus?.({ preventScroll: true }); });
  }
  if (page === 'account-new') app.querySelector('#signup-form')?.addEventListener('submit', e => { e.preventDefault(); submitSignup(); });
  if (page === 'ranking') {
    app.querySelector('#rank-game')?.addEventListener('change', e => { rankingGame = e.target.value; rerender(); });
    app.querySelector('#rank-period')?.addEventListener('change', e => { rankingPeriod = e.target.value; rerender(); });
    app.querySelector('#rank-difficulty')?.addEventListener('change', e => { rankingDifficulty = Object.hasOwn(levels, e.target.value) ? e.target.value : 'normal'; rerender(); });
  }
  if (page === 'settings') for (const input of app.querySelectorAll('[data-volume]')) input.addEventListener('input', e => { setSettings({ [e.target.dataset.volume]: Number(e.target.value) }); updateAudio(); });
}
/* ---------------- azioni dell'account ---------------- */
const say = (id, text) => { const n = app.querySelector('#' + id); if (n) n.textContent = text; };
async function busy(fn) { if (accountBusy) return; accountBusy = true; try { await fn(); } finally { accountBusy = false; } }
function submitSignup() {
  const checked = k => app.querySelector(`[data-check="${k}"]`)?.getAttribute('aria-checked') === 'true';
  const name = String(app.querySelector('#signup-name')?.value || '').trim().toLowerCase();
  if (!checked('age')) return say('signup-msg', ACCOUNT_ERRORS.age_required);
  if (!checked('terms')) return say('signup-msg', ACCOUNT_ERRORS.terms_required);
  if (!USERNAME_RE.test(name) || /[_.]{2}/.test(name)) return say('signup-msg', ACCOUNT_ERRORS.username_invalid);
  say('signup-msg', 'un attimo…');
  busy(async () => {
    try { await register(name); notify('Account creato'); replaceRoute('profile'); }
    catch (e) { say('signup-msg', accountError(e)); }
  });
}
function submitUsername() {
  const name = String(app.querySelector('#account-name')?.value || '').trim().toLowerCase();
  if (name === account().user?.username) return say('account-msg', 'È già il tuo nome utente.');
  if (!USERNAME_RE.test(name) || /[_.]{2}/.test(name)) return say('account-msg', ACCOUNT_ERRORS.username_invalid);
  busy(async () => {
    try { await changeUsername(name); notify('Nome utente salvato'); rerender(); }
    catch (e) { say('account-msg', accountError(e)); }
  });
}
function submitDelete() {
  const u = account().user, typed = String(app.querySelector('#delete-confirm')?.value || '').trim().toLowerCase();
  if (!u || typed !== u.username.toLowerCase()) return say('delete-msg', ACCOUNT_ERRORS.confirm_required);
  busy(async () => {
    try { await deleteAccount(typed); deleteOpen = false; notify('Account eliminato. Le partite su questo telefono restano.'); rerender(); }
    catch (e) { say('delete-msg', accountError(e)); }
  });
}
function accountAction(kind, button) {
  if (kind === 'login') { notify('Apro Google…'); login(); return; }
  if (kind === 'accept-terms') { busy(async () => { try { await acceptTerms(); notify('Grazie: termini accettati'); rerender(); } catch (e) { say('terms-msg', accountError(e)); } }); return; }
  if (kind === 'guest-accept') { const n = acceptGuest(); notify(plural(n, 'partita aggiunta', 'partite aggiunte') + ' all\'account'); rerender(); return; }
  if (kind === 'guest-decline') { declineGuest(); notify('Restano solo su questo dispositivo'); rerender(); return; }
  if (kind === 'export') { const url = exportUrl(); if (url) location.assign(url); return; }
  if (kind === 'logout') { busy(async () => { try { await logout(); notify('Sei uscito. Le partite restano su questo telefono.'); } catch { notify('Uscita non riuscita: riprova.'); } rerender(); }); return; }
  if (kind === 'delete-open' || kind === 'delete-close') { deleteOpen = kind === 'delete-open' ? !deleteOpen : false; rerender(); if (deleteOpen) app.querySelector('#delete-confirm')?.focus?.(); return; }
  if (kind === 'cancel') { busy(async () => { try { await logout(); } catch {} replaceRoute('profile'); }); return; }
}

/** ridisegna la pagina corrente senza animazioni, mantenendo lo scroll */
function rerender() { const keepScroll = app.scrollTop || 0; previousRoute = location.hash.slice(1) || 'home'; render({ still: true, keepScroll }); }

/* ---------------- eventi ---------------- */
function back(fallback) {
  const prev = previousNav;
  if (prev && prev !== (location.hash.slice(1) || 'home') && typeof history?.back === 'function' && history.length > 1) history.back();
  else replaceRoute(fallback);
}
let previousNav = '';
window.addEventListener('hashchange', () => { previousNav = previousRoute; render(); });
document.addEventListener('click', e => {
  const target = e.target;
  const hit = target?.closest?.('[data-area-hit]');
  if (hit) { pickArea(hit.getAttribute('data-area-hit')); return; }
  const button = target?.closest?.('button');
  if (!button) {
    // copertina: un tocco fuori dai comandi salta l'intro
    if (pageView === 'home' && target?.closest?.('#app') && app.classList.contains('intro')) { app.classList.remove('intro'); app.classList.add('static'); }
    return;
  }
  if (button.disabled) return;
  const d = button.dataset;
  if (pageView === 'home' && app.classList?.contains?.('intro') && button.closest?.('#app')) { app.classList.remove('intro'); app.classList.add('static'); }
  if (d.back) { back(d.back); return; }
  if (d.retry) { location.reload(); return; } // un import() fallito resta in memoria nel browser: serve ricaricare
  if (d.area && d.nav?.startsWith('category/') && button.classList?.contains?.('area-label')) { pickArea(d.area); return; }
  if (d.categoryFilter && hasCategoryStrip(pageView)) {
    if (d.categoryFilter === 'all' || categories.some(c => c.id === d.categoryFilter)) {
      activeCategory = d.categoryFilter === 'all' ? null : d.categoryFilter;
      if(pageView==='statistics'&&location.hash.split('/')[1])go('statistics');else rerender();
    }
    return;
  }
  if (d.nav) { go(d.nav); return; }
  if (d.lang) { if (d.lang !== lang() && setLang(d.lang)) location.reload(); return; }
  if (d.share) {
    if (d.share === 'path') { const today = dateKey(); share(pathShareText(todayPath(today), today)); return; }
    const g = games.find(x => x.id === d.game), r = g && getResults().find(x => x.id === d.id);
    if (r) share(resultShareText(g, r));
    return;
  }
  if (d.favorite) {
    if (!games.some(g => g.id === d.favorite)) return;
    const added = toggleFavorite(d.favorite).includes(d.favorite), g = games.find(x => x.id === d.favorite);
    button.setAttribute('aria-pressed', String(added)); button.setAttribute('aria-label', (added ? 'Togli dai' : 'Aggiungi ai') + ' preferiti: ' + g.title);
    notify(added ? 'Aggiunto ai preferiti' : 'Tolto dai preferiti');
    if (pageView === 'favorites') rerender(); else if (canDraw()) decorate(button, M, { animate: added && motionAllowed() });
    return;
  }
  if (d.account) { accountAction(d.account, button); return; }
  if (d.device) {
    if (d.device === 'clear-confirm') { busy(clearDevice); return; }
    clearOpen = d.device === 'clear-open' ? !clearOpen : false; rerender();
    if (clearOpen) app.querySelector('[data-device="clear-close"]')?.focus?.(); // mai il fuoco sul pulsante distruttivo
    return;
  }
  if (d.check) { const on = button.getAttribute('aria-checked') !== 'true'; button.setAttribute('aria-checked', String(on)); if (canDraw()) decorate(button, M, {}); return; }
  if (d.result) { go('result/' + d.game + '/' + encodeURIComponent(d.result)); return; }
  if (d.play) {
    const mode = d.mode === 'practice' ? 'practice' : 'daily';
    if (mode === 'practice' && !d.difficulty) { go('training/' + d.play); return; }
    const where = 'play/' + d.play + '/' + mode + '/' + (mode === 'daily' ? dailyDifficulty(d.play, playableDay(d.date)) : (Object.hasOwn(levels, d.difficulty) ? d.difficulty : 'normal')) + '/' + (mode === 'daily' ? playableDay(d.date) : dateKey());
    if (pageView === 'result' && mode === 'practice') replaceRoute(where); else go(where);
    return;
  }
  if (d.rank) { rankingGame = d.rank;const g=games.find(x=>x.id===d.rank);if(g)activeCategory=categoryOf(g).id; rankingMode = d.rankMode === 'practice' ? 'practice' : 'daily'; rankingDifficulty = rankingMode === 'daily' ? 'normal' : (Object.hasOwn(levels, d.rankDifficulty) ? d.rankDifficulty : 'normal'); rankingDate = playableDay(d.rankDate); rankingPeriod = rankingDate === dateKey() ? 'today' : 'picked'; go('ranking'); return; }
  if (d.rankingMode) { rankingMode = d.rankingMode === 'practice' ? 'practice' : 'daily'; rankingDifficulty = 'normal'; rerender(); return; }
  if (d.order) { rankingOrder = ['speed','accuracy','score'].includes(d.order)?d.order:'score'; rerender(); return; }
  if (d.material && MATERIALS[d.material]) { setSettings({ material: d.material }); applySettings(); renderTabs(); markTab(viewTab((location.hash.slice(1) || 'home').split('/')[0], (location.hash.slice(1) || 'home').split('/'))); rerender(); app.querySelector(`[data-material="${d.material}"]`)?.focus?.({ preventScroll: true }); return; }
  if (['sound', 'music', 'motion', 'haptics'].includes(d.setting)) {
    const current = getSettings(); setSettings({ [d.setting]: !current[d.setting] }); applySettings(); updateAudio();
    button.setAttribute('aria-checked', String(!current[d.setting]));
    if (canDraw()) decorate(button, M, {});
    if (d.setting === 'sound' && !current.sound) feedback('tap');
  }
});
function pickArea(id) {
  if (!categories.some(c => c.id === id)) return;
  if (canDraw() && motionAllowed() && pageView === 'home') {
    app.querySelectorAll('.area-fill').forEach(f => f.classList.toggle('picked', f.dataset.area === id));
    app.classList.add('pick');
    setTimeout(() => go('category/' + id), 70);
  } else go('category/' + id);
}
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || pageView === 'home') return;
  if (e.target?.closest?.('input,select,textarea')) return;
  if (pageView === 'play') app.querySelector('[data-back]')?.click(); else history.back();
});
let resizeTimer = 0;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => { if (!canDraw()) return; endFlip(); decorate(pageView === 'play' ? app.querySelector('.play-head') || app : app, M); }, 200);
});

applySettings();
renderTabs();
initAudio(getSettings);
initChalkboard({feedback, getSettings});
// account e sincronizzazione: facoltativi, mai bloccanti; senza API (hosting statico, offline) non compare nulla
initSync({
  gameIds: Object.values(CATALOG).flat().map(g => g.id), // tutti, anche quelli nascosti in inglese
  onChange(kind) {
    if (kind === 'settings') { applySettings(); updateAudio(); renderTabs(); markTab(viewTab((location.hash.slice(1) || 'home').split('/')[0], (location.hash.slice(1) || 'home').split('/'))); }
    if (pageView === 'play') return; // mai interrompere una partita
    const typing = document.activeElement?.closest?.('#app input, #app select');
    if (kind === 'state' && !['profile', 'account'].includes(pageView)) return;
    if (!typing) rerender();
    else if (pageView === 'profile') { const line = app.querySelector('#sync-line'); if (line && account().user) line.textContent = syncLine(account()); }
  },
});
render();
if ('serviceWorker' in (globalThis.navigator || {})) {
  // Una versione nuova prende il posto della vecchia in silenzio: si ricarica al primo cambio di pagina, mai durante una partita.
  const had = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener?.('controllerchange', () => { if (had) updateReady = true; });
  const register = () => navigator.serviceWorker.register('./sw.js').catch(e => console.warn('Offline non disponibile', e));
  // dopo il primo disegno: il precaricamento offline non deve rubare rete e CPU all'apertura
  if (document.readyState === 'complete') setTimeout(register, 800); else window.addEventListener('load', () => setTimeout(register, 800));
}
