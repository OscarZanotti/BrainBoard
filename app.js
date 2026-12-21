// BrainBoard v0.4 — shell "quaderno": copertina, linguette, cartelline, pagine dei giochi, partita.
// Router su location.hash (route invariate dalla v0.3), markup in stringhe con escaping e delega degli
// eventi; il disegno a matita è un passaggio successivo (ui/shell-draw.js) che non serve alla logica.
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
import { clearDeviceData, getProfile, setProfile, getResults, saveResult, getRanking, getStats, getSettings, setSettings, getFavorites, toggleFavorite, getStreak, getPlayedDate, summarizeResults } from './data.js';
import { renderAnalytics } from './stats.js';
import { initAudio, updateAudio, feedback } from './audio.js';
import { MATERIALS, applyMaterial } from './ui/materials.js';
import { setMaterial, canDraw } from './ui/kit.js';
import { decorate } from './ui/shell-draw.js';
import { initSync, account, refresh, login, register, changeUsername, logout, deleteAccount, acceptTerms, setCountry, countryStats, exportUrl, USERNAME_RE } from './sync.js';
import { countryName, countryOptions } from './ui/countries.js';

const categories = [
  { id: 'logica', title: 'Logica', short: 'Logica', lobe: 'lobo frontale', subtitle: 'Ragiona e deduci', games: [torri, orbita, circuito, bilancia] },
  { id: 'visuale', title: 'Logica visiva', short: 'Visiva', lobe: 'lobo occipitale', subtitle: 'Osserva e collega', games: [sentiero, nonogram, mosaico] },
  { id: 'numeri', title: 'Numeri', short: 'Numeri', lobe: 'lobo parietale', subtitle: 'Conta e confronta', games: [sudoku, somma, serie, frazioni] },
  { id: 'memoria', title: 'Memoria', short: 'Memoria', lobe: 'lobo temporale', subtitle: 'Ricorda e concentrati', games: [eco, duo, lampo] },
  { id: 'parole', title: 'Parole', short: 'Parole', lobe: 'area di Broca', subtitle: 'Gioca con il linguaggio', games: [anagrammi, lessico, alfabeto] },
];
const games = categories.flatMap(c => c.games);
const categoryOf = g => categories.find(c => c.games.includes(g));
const levels = { easy: 'Facile', normal: 'Normale', hard: 'Difficile' };
const levelWord = { easy: 'facile', normal: 'normale', hard: 'difficile' };
const VERSION = 'v0.5';

const $ = s => document.querySelector(s);
const app = $('#app'), tabsEl = $('#tabs'), toastEl = $('#toast'), book = $('#book');
let dispose = () => {}, toastId = 0, previousRoute = '', firstRender = true, M = MATERIALS.quadretti;
let rankingGame = 'torri', rankingMode = 'daily', rankingOrder = 'accuracy', rankingPeriod = 'today', rankingDifficulty = 'normal', rankingDate = null;
const analyticsOpts = { mode: 'all', difficulty: 'all', period: 'all' };
let deleteOpen = false, accountBusy = false, clearOpen = false;

/* ---------------- utilità ---------------- */
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
function dateKey(d = new Date()) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
function parseDay(key) {
  if (typeof key !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(key)) return null;
  const [y, m, d] = key.split('-').map(Number);
  if (y < 1900 || y > 9999) return null;
  const date = new Date(y, m - 1, d, 12);
  return dateKey(date) === key ? date : null;
}
const playableDay = key => parseDay(key) && key <= dateKey() ? key : dateKey();
const MONTHS = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const WD = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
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

/* ---------------- pezzi di pagina ---------------- */
const word = (label, attrs = '', cls = '') => `<button type="button" class="word ${cls}" data-ink="ring" ${attrs}><span class="word-t">${label}</span></button>`;
const rule = (seed = '') => `<svg class="hrule" data-ink="rule" data-seed="${esc(seed)}" aria-hidden="true" focusable="false"></svg>`;
function crumbs(list, withIndex = true) {
  const items = [{ t: 'copertina', r: 'home' }, ...(withIndex ? [{ t: 'indice', r: 'index' }] : []), ...list];
  return `<nav class="crumbs" aria-label="Percorso">${items.map((it, i) => (i ? '<span aria-hidden="true">›</span>' : '') + (it.r ? `<button type="button" data-nav="${esc(it.r)}">${esc(it.t)}</button>` : `<span aria-current="page">${esc(it.t)}</span>`)).join('')}</nav>`;
}
const title = (text, area, sub) => `<h1 class="ptitle"${area ? ` data-ink="title" data-area="${area}"` : ''}>${esc(text)}</h1>${sub ? `<p class="psub">${sub}</p>` : ''}`;
const icon = (g, area, cls = 'ic') => `<svg class="${cls}" data-ink="icon" data-game="${g.id}" data-area="${area}" viewBox="0 0 64 64" aria-hidden="true" focusable="false"></svg>`;
const emptyNote = (text, sub = '') => `<div class="empty"><svg class="empty-art" data-ink="heart" data-seed="vuoto" aria-hidden="true"></svg><p class="h2">${text}</p>${sub ? `<p class="body">${sub}</p>` : ''}</div>`;

/* ---------------- linguette ---------------- */
const TABS = [
  { id: 'cover', nav: 'home', label: 'Chiudi il quaderno: copertina', cls: 'tab-cover' },
  ...categories.map(c => ({ id: c.id, nav: 'category/' + c.id, name: c.short, label: 'Apri la cartellina ' + c.title, area: c.id })),
  { id: 'calendario', nav: 'calendar', name: 'Calendario', label: 'Apri il calendario', color: 'var(--t-calendario)', sep: true },
  { id: 'preferiti', nav: 'favorites', name: 'Preferiti', label: 'Apri i preferiti', color: 'var(--t-preferiti)' },
  { id: 'profilo', nav: 'profile', name: 'Profilo', label: 'Apri il profilo e le impostazioni', color: 'var(--t-profilo)' },
];
function renderTabs() {
  tabsEl.innerHTML = TABS.map((t, i) => {
    const col = t.color || (t.area ? `color-mix(in srgb, var(--a-${t.area}) ${M.fill === 'marker' ? 80 : 50}%, var(--paper))` : 'var(--paper)');
    return `<button type="button" class="tab${t.sep ? ' sep' : ''}${t.cls ? ' ' + t.cls : ''}" data-nav="${t.nav}" data-tab="${t.id}" data-ink="tab" aria-label="${esc(t.label)}" style="--tc:${col};--r:${((i * 37 % 7) - 3) * .25}deg">${t.id === 'cover' ? '<svg class="mini" viewBox="0 0 40 30" aria-hidden="true" focusable="false"></svg>' : `<span>${esc(t.name)}</span>`}</button>`;
  }).join('');
}
function markTab(id) {
  for (const b of tabsEl.querySelectorAll?.('.tab') || []) {
    const on = b.dataset.tab === id;
    b.classList.toggle('on', on);
    if (on) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
  }
}

/* ---------------- copertina ---------------- */
const LBL = { logica: [62, 24], numeri: [196, 18], visuale: [338, 30], parole: [58, 414], memoria: [200, 418] };
function renderCover() {
  const profile = getProfile(), today = dateKey(), results = getResults(), records = dailyMap(today, results);
  const n = records.size, st = getStreak(results), first = results.length === 0;
  const areas = categories.map((c, k) => {
    const done = c.games.filter(g => records.has(g.id)).length, [lx, ly] = LBL[c.id];
    return `<button type="button" class="area-label" data-area="${c.id}" data-nav="category/${c.id}" style="left:${lx / 4}%;top:${ly / 4.4}%;--ld:${(.95 + k * .07).toFixed(2)}s" aria-label="${esc(c.title)}: ${done} di ${c.games.length} sfide fatte oggi. Apri la cartellina"><b>${esc(c.title)}</b><i>${done}/${c.games.length} oggi</i></button>`;
  }).join('');
  return `<section class="cover-in" aria-label="Copertina del quaderno">
  <svg class="cover-frame" data-ink="frame" aria-hidden="true" focusable="false"></svg>
  <div class="label" data-ink="label"><h1>BrainBoard</h1><p>quaderno di ${esc(profile.name)}</p><span class="tape" aria-hidden="true"></span></div>
  <p class="cover-date">${esc(longDate(today))}</p>
  <p class="motto"><span class="struck" data-ink="struck">ginnastica</span> allenamento per la testa</p>
  <div class="stage" data-ink="brain"><svg class="brain" viewBox="0 0 400 440" aria-hidden="true" focusable="false"></svg>${areas}</div>
  <div class="cover-stats" role="group" aria-label="Oggi ${n} sfide su ${games.length}. Serie di ${st} giorni.">
    <div class="cstat"><span class="k">oggi</span><span class="v">${n}/${games.length}</span><svg data-ink="boxes" data-n="${n}" data-total="${games.length}" width="160" height="32" viewBox="0 0 160 32" aria-hidden="true" focusable="false"></svg></div>
    <div class="cstat"><span class="k">serie</span><span class="v">${plural(st, 'giorno', 'giorni')}</span><svg data-ink="tally" data-n="${st}" width="${Math.max(40, Math.min(160, Math.ceil(Math.min(st, 20) / 5) * 40))}" height="22" viewBox="0 0 ${Math.max(40, Math.min(160, Math.ceil(Math.min(st, 20) / 5) * 40))} 22" aria-hidden="true" focusable="false"></svg></div>
  </div>
  ${first ? '<p class="cover-first">nessuna partita ancora: tocca un\'area del cervello e gioca la prima sfida</p>' : ''}
  <button type="button" class="cover-hint" data-nav="index"><span>apri il quaderno</span><svg data-ink="arrow" width="34" height="20" viewBox="0 0 34 20" aria-hidden="true" focusable="false"></svg></button>
</section>`;
}

/* ---------------- indice ---------------- */
function renderIndex() {
  const today = dateKey(), results = getResults(), records = dailyMap(today, results), favs = getFavorites(), st = getStreak(results);
  let pg = 3;
  const rows = categories.map(c => {
    const done = c.games.filter(g => records.has(g.id)).length, page = pg; pg += c.games.length + 1;
    return `<li><button type="button" data-nav="category/${c.id}" data-area="${c.id}" aria-label="${esc(c.title)}: ${c.games.length} giochi, ${done} fatti oggi"><svg class="sw" data-ink="swatch" data-area="${c.id}" viewBox="0 0 30 30" aria-hidden="true" focusable="false"></svg><span class="nm">${esc(c.title)}</span><span class="dots" aria-hidden="true"></span><span class="pg">${done ? `${done}/${c.games.length} oggi` : plural(c.games.length, 'gioco', 'giochi')} · <b>p. ${page}</b></span></button></li>`;
  }).join('');
  const extra = [['calendar', 'calendar', 'Calendario', 'il mese'], ['favorites', 'favorites', 'Preferiti', plural(favs.length, 'gioco', 'giochi')], ['profile', 'profile', 'Profilo', 'e impostazioni']]
    .map(([nav, ic, name, sub], i) => `<li${i ? '' : ' class="gap"'}><button type="button" data-nav="${nav}"><svg class="sw" data-ink="tocicon" data-icon="${ic}" viewBox="0 0 30 30" aria-hidden="true" focusable="false"></svg><span class="nm">${name}</span><span class="dots" aria-hidden="true"></span><span class="pg">${esc(sub)} · <b>p. ${pg + i * 2}</b></span></button></li>`).join('');
  const todo = games.filter(g => !records.has(g.id));
  const box = !results.length
    ? `<p class="body">Nessuna partita ancora. Ogni giorno c'è una sfida nuova per ciascuno dei ${games.length} giochi: comincia da qui.</p>`
    : todo.length ? `<p class="body">Da fare oggi:</p>` : `<p class="body">Tutte le sfide di oggi sono fatte. Puoi allenarti quanto vuoi.</p>`;
  const next = (todo.length ? todo : games).slice(0, 4).map(g => `<button type="button" class="chip" data-nav="practice/${g.id}" data-area="${categoryOf(g).id}">${esc(g.title)}</button>`).join('');
  return `${crumbs([{ t: 'indice' }], false)}
  ${title('Indice', null, esc(longDate(today)))}
  <ul class="toc">${rows}${extra}</ul>
  <div class="today-box" data-ink="box" data-seed="oggi"><span class="tape" aria-hidden="true"></span><p class="h2">Oggi</p><p class="psub">${records.size} sfide su ${games.length} · serie di ${plural(st, 'giorno', 'giorni')}</p>${box}<div class="chips">${next}</div></div>`;
}

/* ---------------- sezione: cartelline ---------------- */
function renderCategory(c) {
  const records = dailyMap(), favs = getFavorites(), done = c.games.filter(g => records.has(g.id)).length;
  const folders = c.games.map((g, i) => {
    const d = records.get(g.id), fav = favs.includes(g.id);
    return `<button type="button" class="folder" data-nav="practice/${g.id}" data-ink="folder" data-i="${i}" data-area="${c.id}" data-game="${g.id}" aria-label="${esc(g.title)}: ${esc(g.subtitle)}. ${d ? 'Sfida di oggi fatta in ' + fmt(d.time) : 'Sfida di oggi da fare'}${fav ? ', preferito' : ''}">
      <span class="ftab">${esc(g.title)}</span>
      <span class="fbody">${icon(g, c.id)}<span class="ftext"><span class="fsub">${esc(g.subtitle)}</span><span class="fstat${d ? ' ok' : ''}">${d ? `sfida fatta · ${fmt(d.time)}` : 'sfida di oggi da fare'}</span></span><svg class="fmark" data-ink="fmark" data-kind="${d ? 'done' : fav ? 'fav' : 'none'}" data-game="${g.id}" data-area="${c.id}" viewBox="0 0 46 46" aria-hidden="true" focusable="false"></svg></span>
    </button>`;
  }).join('');
  return `${crumbs([{ t: c.title }])}${title(c.title, c.id, `${esc(c.lobe)} · ${done} di ${c.games.length} fatti oggi`)}<div class="folders">${folders}</div>
  <p class="note">Una sfida nuova al giorno, uguale per tutti; allenamento libero a tre livelli.</p>`;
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
  const byLevel = Object.keys(levels).map(k => ({ k, ...summarizeResults(mine.filter(r => r.mode === 'practice' && r.difficulty === k)) }));
  return { all, daily: d, last, byLevel };
}
function renderPractice(g) {
  const c = categoryOf(g), results = getResults(), today = dateKey(), d = dailyResult(g.id, today), fav = getFavorites().includes(g.id), st = gameStats(g, results);
  const todayPart = d
    ? `<p class="done-line"><svg data-ink="check" data-area="${c.id}" data-seed="${g.id}" aria-hidden="true" focusable="false"></svg><span>fatta in ${fmt(d.time)}<small>${d.errors ? plural(d.errors, 'errore', 'errori') : 'nessun errore'} · ${pct(d.accuracy)}</small></span></p>${word('rivedi', `data-result="${esc(d.id)}" data-game="${g.id}" aria-label="Rivedi il risultato della sfida di oggi"`, 'small')}`
    : `${word('Gioca la sfida', `data-play="${g.id}" data-mode="daily" data-date="${today}" data-seed="gioca"`, 'big')}<span class="psub aside">livello normale, uguale per tutti oggi</span>`;
  const lv = Object.keys(levels).map(k => word(levelWord[k], `data-box data-play="${g.id}" data-mode="practice" data-difficulty="${k}" aria-label="Allenati a livello ${levelWord[k]}"`)).join('');
  const cells = [[st.all.completed, st.all.completed === 1 ? 'partita' : 'partite'], [fmt(st.daily.bestTime), 'migliore'], [fmt(st.daily.averageTime), 'media'], [pct(st.all.averageAccuracy), 'esatte']]
    .map(([v, k]) => `<div class="stat"><b>${esc(v)}</b><span>${k}</span></div>`).join('');
  const played = st.last.filter(Boolean).length;
  const trainRows = st.byLevel.map(l => `<li><span class="lv">${levelWord[l.k]}</span><span>${l.completed ? plural(l.completed, 'partita', 'partite') : 'mai giocato'}</span><span class="t">${l.completed ? 'record ' + fmt(l.bestTime) : ''}</span></li>`).join('');
  return `${crumbs([{ t: c.title, r: 'category/' + c.id }, { t: g.title }])}
  <div class="gp-head"><div>${title(g.title, c.id, esc(g.subtitle))}</div><button type="button" class="heart" data-favorite="${g.id}" data-ink="heart" aria-pressed="${fav}" aria-label="${fav ? 'Togli dai' : 'Aggiungi ai'} preferiti: ${esc(g.title)}"><svg aria-hidden="true" focusable="false"></svg></button></div>
  <p class="body gp-desc">${esc(g.description)}</p>
  ${rule('a' + g.id)}
  <h2 class="h2">Sfida di oggi</h2>
  <div class="today-play">${todayPart}</div>
  <h2 class="h2">Allenati</h2>
  <div class="levels" role="group" aria-label="Livello di allenamento">${lv}</div>
  <div class="world" id="world-box" hidden></div>
  ${rule('b' + g.id)}
  <h2 class="h2">Statistiche <small>tutte le partite</small></h2>
  <div class="stats" data-ink="table" data-cols="4">${cells}</div>
  <p class="caption">migliore e media: sfide giornaliere, livello normale</p>
  <svg class="chart" data-ink="chart" data-area="${c.id}" data-seed="${g.id}" data-values="${esc(JSON.stringify(st.last))}" role="img" aria-label="Tempi delle sfide negli ultimi 14 giorni: ${played} ${played === 1 ? 'giocata' : 'giocate'}" focusable="false"></svg>
  ${st.all.completed ? '' : '<p class="note center">nessuna partita ancora: la prima sfida disegna la prima barra</p>'}
  <h2 class="h2">Allenamento <small>per livello</small></h2>
  <ul class="train-rows">${trainRows}</ul>
  <div class="row-words left">${word('classifica personale', `data-rank="${g.id}" data-rank-mode="daily" data-rank-difficulty="normal" data-rank-date="${today}"`, 'small')}</div>`;
}

/* ---------------- partita ---------------- */
function showGame(g, requestedMode, requestedDifficulty, requestedDate) {
  const mode = requestedMode === 'practice' ? 'practice' : 'daily', difficulty = mode === 'daily' ? 'normal' : (Object.hasOwn(levels, requestedDifficulty) ? requestedDifficulty : 'normal');
  const date = mode === 'daily' ? playableDay(requestedDate) : dateKey();
  const previous = mode === 'daily' ? dailyResult(g.id, date) : null;
  if (previous) { replaceRoute('result/' + g.id + '/' + encodeURIComponent(previous.id)); return false; }
  const c = categoryOf(g);
  const seed = seedFrom(mode === 'daily' ? date + '|' + g.id : g.id + '|' + difficulty + '|' + Date.now() + '|' + Math.random());
  const sub = mode === 'daily' ? (date === dateKey() ? 'sfida di oggi' : 'sfida del ' + shortDate(date)) + ' · normale' : 'allenamento · ' + levelWord[difficulty];
  setPage('play', c.id, `<header class="play-head">
    <button type="button" class="word back" data-ink="ring" data-back="${esc(mode === 'daily' && date !== dateKey() ? 'calendar/' + date : 'practice/' + g.id)}" aria-label="Torna indietro: esci dalla partita"><span class="word-t">‹ indietro</span></button>
    <div class="play-title"><b>${esc(g.title)}</b><i>${esc(sub)}</i></div>
    <div class="timer" id="timer" role="timer" aria-label="Tempo trascorso"><svg data-ink="clock" viewBox="0 0 20 20" aria-hidden="true" focusable="false"></svg><span id="timer-v">0:00</span></div>
  </header>
  <div id="game-mount" class="play-mount" data-area="${c.id}" data-audio-variant="${g.id}"></div>`);
  const mount = app.querySelector('#game-mount');
  const start = performance.now(); let completed = false, cleanup, active = true, resultTimer, feedbackTimer;
  const interval = setInterval(() => { const t = app.querySelector('#timer-v'); if (t) t.textContent = fmt(Math.floor((performance.now() - start) / 1000)); }, 250);
  function end(result) {
    if (completed || !active) return; completed = true; clearInterval(interval);
    const errors = count(result?.errors), moves = Math.max(errors, count(result?.moves));
    const finalMode = mode === 'daily' && dailyResult(g.id, date) ? 'practice' : mode;
    const record = saveResult({ gameId: g.id, date, mode: finalMode, difficulty, time: Math.max(.1, (performance.now() - start) / 1000), moves, errors, accuracy: moves ? Math.max(0, Math.round((moves - errors) * 100 / moves)) : errors ? 0 : 100 });
    gameFeedback('complete');
    mount?.classList?.add('game-completed');
    resultTimer = setTimeout(() => { if (active) replaceRoute('result/' + g.id + '/' + encodeURIComponent(record.id)); }, motionAllowed() ? 520 : 40);
  }
  function gameFeedback(kind) {
    feedback(kind, g.id);
    const settings = getSettings();
    if (mount && ['correct', 'wrong'].includes(kind) && motionAllowed() && canDraw()) {
      clearTimeout(feedbackTimer); mount.removeAttribute('data-feedback'); void mount.offsetWidth; mount.setAttribute('data-feedback', kind);
      feedbackTimer = setTimeout(() => mount.removeAttribute('data-feedback'), 360);
    }
    if (settings.haptics && typeof globalThis.navigator?.vibrate === 'function' && ['correct', 'wrong', 'complete'].includes(kind)) { try { navigator.vibrate(kind === 'complete' ? [18, 45, 24] : kind === 'wrong' ? [12, 35, 12] : 10); } catch {} }
  }
  try { cleanup = g.create(mount, { seed, mode, difficulty, category: c.id, complete: end, notify, feedback: gameFeedback }); }
  catch (e) { clearInterval(interval); if (mount) mount.textContent = 'Impossibile avviare il gioco. Riprova.'; console.error(e); }
  dispose = () => { active = false; clearInterval(interval); clearTimeout(resultTimer); clearTimeout(feedbackTimer); if (typeof cleanup === 'function') { try { cleanup(); } catch (e) { console.error(e); } } };
  return true;
}

/* ---------------- risultato (vittoria) ---------------- */
function renderResult(g, r) {
  const c = categoryOf(g), difficulty = Object.hasOwn(levels, r.difficulty) ? r.difficulty : 'normal';
  const related = getResults().filter(x => x.gameId === r.gameId && x.mode === r.mode && x.difficulty === difficulty && x.id !== r.id);
  const best = related.length ? Math.min(...related.map(x => x.time)) : null, record = best !== null && r.time < best;
  const what = r.mode === 'daily' ? (r.date === dateKey() ? 'sfida di oggi segnata sul calendario' : `sfida del ${esc(longDate(r.date))}`) : `allenamento ${levelWord[difficulty]}`;
  const nums = [[fmt(r.time), 'tempo'], [count(r.moves), 'mosse'], [count(r.errors), count(r.errors) === 1 ? 'errore' : 'errori'], [pct(r.accuracy), 'correttezza']]
    .map(([v, k]) => `<div><b>${esc(v)}</b>${k}</div>`).join('');
  return `${crumbs([{ t: c.title, r: 'category/' + c.id }, { t: g.title, r: 'practice/' + g.id }])}
  <section class="win-page" aria-label="Partita completata: ${esc(g.title)}">
    <div class="win-card" tabindex="-1"><span class="tape" aria-hidden="true"></span>
      <svg class="art" data-ink="win" data-seed="${esc(r.id.slice(-3))}" viewBox="0 0 220 150" aria-hidden="true" focusable="false"></svg>
      <p class="fatto">${record ? 'Record!' : 'Fatto!'}</p>
      <p class="win-game">${esc(g.title)}</p>
      <p class="psub">${what}</p>
      <div class="nums">${nums}</div>
      ${best !== null ? `<p class="caption">${record ? 'meglio di ' + fmt(best) + ', il tuo record precedente' : 'il tuo record: ' + fmt(best)}</p>` : ''}
      <div class="row-words">${word(r.mode === 'daily' ? 'allenati' : 'ancora', `data-play="${g.id}" data-mode="practice" data-difficulty="${difficulty}"`)}${word('alla pagina', `data-nav="practice/${g.id}"`)}</div>
      <button type="button" class="linkish" data-rank="${g.id}" data-rank-mode="${r.mode === 'daily' ? 'daily' : 'practice'}" data-rank-difficulty="${difficulty}" data-rank-date="${esc(r.date)}">vedi la classifica personale</button>
    </div>
  </section>`;
}

/* ---------------- calendario ---------------- */
function renderCalendar(requested) {
  const selected = playableDay(requested), date = parseDay(selected), today = dateKey(), results = getResults(), records = dailyMap(selected, results);
  const y = date.getFullYear(), m = date.getMonth(), off = (new Date(y, m, 1, 12).getDay() + 6) % 7, length = new Date(y, m + 1, 0, 12).getDate();
  const playedDays = new Set(results.filter(r => games.some(g => g.id === r.gameId)).map(getPlayedDate));
  const doneByDate = new Map();
  for (const r of results) if (r.mode === 'daily' && games.some(g => g.id === r.gameId)) { if (!doneByDate.has(r.date)) doneByDate.set(r.date, new Set()); doneByDate.get(r.date).add(r.gameId); }
  let cells = ['L', 'M', 'M', 'G', 'V', 'S', 'D'].map(x => `<span class="cal-wd" aria-hidden="true">${x}</span>`).join('');
  for (let i = 0; i < off; i++) cells += '<span class="day-blank" aria-hidden="true"></span>';
  for (let d = 1; d <= length; d++) {
    const ds = dateKey(new Date(y, m, d, 12)), n = doneByDate.get(ds)?.size || 0, played = playedDays.has(ds), future = ds > today;
    cells += `<button type="button" class="day" data-ink="day" data-date="${ds}"${played ? ' data-played="1"' : ''}${ds === today ? ' data-today="1"' : ''}${ds === selected ? ' data-selected="1"' : ''} aria-pressed="${ds === selected}" aria-label="${esc(longDate(ds))}${played ? ', giocato' : ''}: ${n} di ${games.length} sfide di questo giorno" ${future ? 'disabled' : `data-nav="calendar/${ds}"`}><span class="dn">${d}</span>${n ? `<span class="n">${n}</span>` : ''}</button>`;
  }
  const rows = Math.ceil((off + length) / 7);
  const prev = dateKey(new Date(y, m - 1, 1, 12)), next = dateKey(new Date(y, m + 1, 1, 12)), st = getStreak(results);
  const list = games.map(g => ({ g, r: records.get(g.id) })).sort((a, b) => (b.r ? 1 : 0) - (a.r ? 1 : 0));
  const items = list.map(({ g, r }) => r
    ? `<li><button type="button" data-result="${esc(r.id)}" data-game="${g.id}" data-area="${categoryOf(g).id}"><span class="mk ok" aria-hidden="true">✓</span><span>${esc(g.title)}</span><span class="t">${fmt(r.time)} · ${pct(r.accuracy)}</span></button></li>`
    : `<li><button type="button" data-play="${g.id}" data-mode="daily" data-date="${selected}" data-area="${categoryOf(g).id}"><span class="mk" aria-hidden="true">·</span><span>${esc(g.title)}</span><span class="t go">gioca ›</span></button></li>`).join('');
  return `${crumbs([{ t: 'Calendario' }])}
  <div class="cal-head">${word('‹', `data-nav="calendar/${prev}" aria-label="Mese precedente" ${y === 1900 && m === 0 ? 'disabled' : ''}`)}<div class="cal-title">${title(MONTHS[m][0].toUpperCase() + MONTHS[m].slice(1) + ' ' + y)}</div>${word('›', `${next > today ? 'disabled' : `data-nav="calendar/${next}"`} aria-label="Mese successivo"`)}</div>
  <p class="psub">serie di ${plural(st, 'giorno', 'giorni')} · una crocetta per ogni giorno giocato</p>
  <div class="cal" data-ink="calgrid" data-rows="${rows}" data-month="${y}-${m}"><div class="cal-grid" role="group" aria-label="Giorni di ${MONTHS[m]} ${y}">${cells}</div></div>
  ${selected !== today ? `<div class="row-words left">${word('torna a oggi', `data-nav="calendar/${today}"`, 'small')}</div>` : ''}
  <div class="cal-detail" data-ink="box" data-seed="giorno"><h2 class="h2">${selected === today ? 'Oggi' : esc(longDate(selected))} <small>${records.size}/${games.length} sfide</small></h2>
  ${!results.length ? '<p class="body">Nessuna partita ancora: le crocette compariranno qui.</p>' : ''}<ul>${items}</ul></div>`;
}

/* ---------------- preferiti ---------------- */
function renderFavorites() {
  const list = getFavorites(), items = games.filter(g => list.includes(g.id)), records = dailyMap();
  const rows = items.map(g => {
    const c = categoryOf(g), d = records.get(g.id);
    return `<li><button type="button" class="fav-open" data-nav="practice/${g.id}">${icon(g, c.id)}<span class="fav-t"><b>${esc(g.title)}</b><span>${esc(c.title)} · ${d ? 'fatta oggi in ' + fmt(d.time) : 'sfida di oggi da fare'}</span></span></button><button type="button" class="heart small" data-favorite="${g.id}" data-ink="heart" aria-pressed="true" aria-label="Togli dai preferiti: ${esc(g.title)}"><svg aria-hidden="true" focusable="false"></svg></button></li>`;
  }).join('');
  return `${crumbs([{ t: 'Preferiti' }])}${title('Preferiti', null, items.length ? `${plural(items.length, 'gioco', 'giochi')} col cuore` : 'i giochi col cuore')}
  ${items.length ? `<ul class="favs">${rows}</ul>` : `${emptyNote('Ancora nessun cuore', 'Tocca il cuore nella pagina di un gioco per ritrovarlo qui.')}<div class="row-words">${word('apri l\'indice', 'data-nav="index"')}</div>`}`;
}

/* ---------------- classifica personale ---------------- */
function renderRanking() {
  const rows = getRanking(rankingGame, rankingPeriod === 'today' ? dateKey() : rankingPeriod === 'picked' ? rankingDate : null, rankingMode, rankingDifficulty).slice();
  if (rankingOrder === 'speed') rows.sort((a, b) => a.time - b.time || b.accuracy - a.accuracy || a.errors - b.errors);
  const game = games.find(g => g.id === rankingGame) || games[0], c = categoryOf(game);
  const options = categories.map(cat => `<optgroup label="${esc(cat.title)}">${cat.games.map(g => `<option value="${g.id}" ${g.id === rankingGame ? 'selected' : ''}>${esc(g.title)}</option>`).join('')}</optgroup>`).join('');
  const list = rows.length ? `<ol class="rank-list">${rows.slice(0, 100).map((r, i) => `<li><button type="button" class="rank-row" data-result="${esc(r.id)}" data-game="${rankingGame}"><span class="rank-n">${i + 1}°</span><span class="rank-d"><b>${esc(r.name)}</b><small>${esc(shortDate(r.date))} · ${plural(count(r.errors), 'errore', 'errori')}</small></span><span class="rank-s"><strong>${rankingOrder === 'speed' ? fmt(r.time) : pct(r.accuracy)}</strong><small>${rankingOrder === 'speed' ? pct(r.accuracy) : fmt(r.time)}</small></span></button></li>`).join('')}</ol>`
    : `${emptyNote('Nessuna partita ancora', 'Completa un enigma per scrivere qui il tuo primo risultato.')}<div class="row-words">${word('gioca', `data-play="${game.id}" data-mode="${rankingMode}" data-difficulty="${rankingDifficulty}" data-date="${rankingPeriod === 'picked' ? rankingDate || dateKey() : dateKey()}"`)}</div>`;
  return `${crumbs([{ t: 'Profilo', r: 'profile' }, { t: 'Classifica' }], false)}${title('Classifica', null, 'le tue partite, su questo dispositivo')}
  <div class="row-words left" role="group" aria-label="Modalità">${word('giornaliere', `data-box data-ranking-mode="daily" aria-pressed="${rankingMode === 'daily'}"`)}${word('allenamento', `data-box data-ranking-mode="practice" aria-pressed="${rankingMode === 'practice'}"`)}</div>
  <div class="fields">
    <label class="field"><span>gioco</span><select id="rank-game">${options}</select></label>
    <label class="field"><span>periodo</span><select id="rank-period"><option value="today" ${rankingPeriod === 'today' ? 'selected' : ''}>oggi</option>${rankingDate && rankingDate !== dateKey() ? `<option value="picked" ${rankingPeriod === 'picked' ? 'selected' : ''}>${esc(longDate(rankingDate))}</option>` : ''}<option value="all" ${rankingPeriod === 'all' ? 'selected' : ''}>tutte le partite</option></select></label>
    ${rankingMode === 'practice' ? `<label class="field"><span>livello</span><select id="rank-difficulty">${Object.entries(levels).map(([id, l]) => `<option value="${id}" ${id === rankingDifficulty ? 'selected' : ''}>${l}</option>`).join('')}</select></label>` : ''}
  </div>
  <div class="row-words left" role="group" aria-label="Ordinamento">${word('correttezza', `data-box data-order="accuracy" aria-pressed="${rankingOrder === 'accuracy'}"`, 'small')}${word('velocità', `data-box data-order="speed" aria-pressed="${rankingOrder === 'speed'}"`, 'small')}</div>
  ${rule('rk')}
  <h2 class="h2" data-area="${c.id}">${esc(game.title)} <small>${levelWord[rankingDifficulty]} · ${plural(rows.length, 'risultato', 'risultati')}</small></h2>
  ${list}<p class="note">Classifiche globali: non ancora disponibili.</p>`;
}

/* ---------------- profilo e impostazioni ---------------- */
function materialPicker(s) {
  return `<div class="mats" role="radiogroup" aria-label="Materiale del quaderno">${Object.values(MATERIALS).map(m => `<button type="button" class="mat" role="radio" data-material="${m.id}" data-ink="mat" aria-checked="${m.id === s.material}" aria-label="${esc(m.name)}: ${esc(m.tool)}"><span class="swatch sw-${m.id}"><svg viewBox="0 0 100 110" aria-hidden="true" focusable="false"></svg></span><span class="mn" style="font-family:${m.fonts.title},cursive">${esc(m.name)}</span><span class="mt">${esc(m.tool)}</span></button>`).join('')}</div>`;
}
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
  <p class="body">Accedi per salvare i progressi anche online e ritrovarli su un altro telefono. Senza account il quaderno funziona lo stesso, solo su questo dispositivo.</p>${err}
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
  <p class="body">Risultati, impostazioni e nome del quaderno stanno in questo browser.</p>
  <div class="row-words left">${word('cancella i dati da questo dispositivo', `data-device="clear-open" aria-expanded="${clearOpen}" aria-controls="clear-box"`, 'small wrap')}</div>
  ${clearOpen ? `<div class="danger-box" id="clear-box" data-ink="box" data-seed="cancella" role="group" aria-labelledby="clear-title">
    <p class="h2" id="clear-title">Cancellare tutto da qui?</p>
    <p class="body">Da questo dispositivo spariscono risultati, statistiche, preferiti, impostazioni, nome del quaderno e coda di sincronizzazione. <b>Non si può annullare.</b></p>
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
  applySettings(); updateAudio(); renderTabs(); drawTabs();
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
  <p class="note">Salviamo solo nome utente, risultati e impostazioni del quaderno, in Europa. Puoi scaricarli o cancellarli quando vuoi dal profilo.</p>`;
}

function renderProfile(sub) {
  const profile = getProfile(), stats = getStats(), s = getSettings();
  return `${crumbs([{ t: 'Profilo' }])}${title('Profilo', null, 'e impostazioni del quaderno')}
  <form class="nametag" id="profile-form" data-ink="box" data-seed="nome"><label for="profile-name">questo quaderno è di</label><span class="name-row"><input id="profile-name" type="text" maxlength="40" autocomplete="nickname" value="${esc(profile.name === 'Ospite' ? '' : profile.name)}" placeholder="il tuo nome">${'<button type="submit" class="word small" data-ink="ring"><span class="word-t">salva</span></button>'}</span></form>
  <p class="body">${stats.completed ? `${plural(stats.daysPlayed, 'giorno giocato', 'giorni giocati')} · ${plural(stats.dailyCompleted, 'sfida completata', 'sfide completate')} · ${plural(stats.practiceCompleted, 'allenamento', 'allenamenti')} · serie di ${plural(stats.streak, 'giorno', 'giorni')}` : 'Nessuna partita ancora: le tue statistiche si scriveranno qui, una partita alla volta.'}</p>
  <div class="row-words left">${word('classifica', 'data-nav="ranking"', 'small')}${word('impostazioni', 'data-nav="settings"', 'small')}</div>
  ${rule('pr1')}
  <h2 class="h2">Carta e strumento</h2>${materialPicker(s)}
  ${rule('pr2')}
  <h2 class="h2">Statistiche</h2>
  ${renderAnalytics(categories, analyticsOpts)}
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
  return `${crumbs([{ t: 'Profilo', r: 'profile' }, { t: 'Impostazioni' }], false)}${title('Impostazioni', null, 'fai tuo il quaderno')}
  <h2 class="h2">Carta e strumento</h2>${materialPicker(s)}
  ${rule('st1')}
  <h2 class="h2">Suoni</h2>
  ${toggle('sound', 'Suoni di gioco', 'piccole gocce e risposte sonore', s)}
  <label class="range"><span>volume effetti</span><input id="setting-volume" type="range" min="0" max="1" step=".05" value="${s.volume}" data-volume="volume"></label>
  ${toggle('music', 'Musica', 'una melodia originale e leggera', s)}
  <label class="range"><span>volume musica</span><input id="setting-musicVolume" type="range" min="0" max="1" step=".05" value="${s.musicVolume}" data-volume="musicVolume"></label>
  ${rule('st2')}
  <h2 class="h2">Movimento</h2>
  ${toggle('motion', 'Animazioni', 'i tratti si tracciano da soli, le pagine si girano', s)}
  ${systemReduced ? '<p class="note">Il sistema chiede di ridurre il movimento: le animazioni restano spente.</p>' : ''}
  ${typeof globalThis.navigator?.vibrate === 'function' ? toggle('haptics', 'Vibrazione', 'un piccolo tocco a ogni risposta, se il telefono lo permette', s) : ''}
  <p class="note">Le preferenze restano su questo dispositivo.</p>`;
}

/* ---------------- impostazioni applicate ---------------- */
function applySettings() {
  const s = getSettings(), root = document.documentElement;
  if (!root) return;
  M = MATERIALS[s.material] || MATERIALS.quadretti;
  if (canDraw()) M = applyMaterial(s.material); else root.setAttribute('data-material', M.id);
  setMaterial(M.id);
  root.setAttribute('data-motion', s.motion ? 'on' : 'reduced');
}

/* ---------------- router ---------------- */
const DEPTH = { home: 0, index: 1, category: 2, calendar: 2, favorites: 2, profile: 2, practice: 3, ranking: 3, settings: 3, 'account-new': 3, play: 4, result: 4 };
let pageView = 'home';
function setPage(view, area, html) {
  pageView = view;
  app.className = 'page paper view-' + view;
  if (area) app.setAttribute('data-area', area); else app.removeAttribute('data-area');
  app.innerHTML = html;
}
function viewTab(page, parts) {
  if (page === 'home') return 'cover';
  if (page === 'category') return parts[1];
  if (['practice', 'play', 'result'].includes(page)) { const g = games.find(x => x.id === parts[1]); return g ? categoryOf(g).id : ''; }
  return { calendar: 'calendario', favorites: 'preferiti', profile: 'profilo', settings: 'profilo', ranking: 'profilo', 'account-new': 'profilo' }[page] || '';
}
let renderToken = 0, introTimer = 0;
function render(opts = {}) {
  dispose(); dispose = () => {};
  const route = location.hash.slice(1) || 'home', parts = route.split('/');
  let page = parts[0];
  const oldRoute = previousRoute, changed = oldRoute !== route, animate = !opts.still && changed && !firstRender && motionAllowed() && canDraw();
  const leaving = animate ? app.cloneNode?.(true) : null;
  if (page === 'index') setPage('index', '', renderIndex());
  else if (page === 'category') { const c = categories.find(x => x.id === parts[1]); if (c) setPage('category', c.id, renderCategory(c)); else page = 'home'; }
  else if (page === 'practice') { const g = games.find(x => x.id === parts[1]); if (g) setPage('practice', categoryOf(g).id, renderPractice(g)); else page = 'home'; }
  else if (page === 'play') { const g = games.find(x => x.id === parts[1]); if (g) { if (!showGame(g, parts[2], parts[3], parts[4])) return; } else page = 'home'; }
  else if (page === 'result') {
    const g = games.find(x => x.id === parts[1]), r = g && getResults().find(x => x.gameId === g.id && encodeURIComponent(x.id) === parts[2]);
    if (g && r) setPage('result', categoryOf(g).id, renderResult(g, r)); else page = 'home';
  }
  else if (page === 'calendar') setPage('calendar', '', renderCalendar(parts[1]));
  else if (page === 'favorites') setPage('favorites', '', renderFavorites());
  else if (page === 'ranking') setPage('ranking', '', renderRanking());
  else if (page === 'profile') setPage('profile', '', renderProfile(parts[1]));
  else if (page === 'account-new') setPage('account', '', renderAccountNew());
  else if (page === 'settings') setPage('settings', '', renderSettings());
  else page = 'home';
  if (page === 'home') setPage('home', '', renderCover());
  book?.classList?.toggle('playing', page === 'play');
  markTab(viewTab(page, parts));
  bindPage(page);
  if (page === 'practice') fillWorld(parts[1]);
  if ((page === 'profile' || page === 'account-new') && changed && !opts.still) { deleteOpen = false; clearOpen = false; refresh(); }
  const intro = page === 'home' && firstRender && motionAllowed() && canDraw();
  if (canDraw()) {
    app.scrollTop = opts.keepScroll ?? 0;
    if (leaving) turnPage(leaving, (DEPTH[page] ?? 1) < (DEPTH[oldRoute.split('/')[0]] ?? 0) || oldRoute === '', oldRoute.split('/')[0] === 'home' || oldRoute === '');
    app.classList.toggle('static', !(animate || intro));
    app.classList.toggle('intro', intro);
    if (intro) { clearTimeout(introTimer); introTimer = setTimeout(() => app.classList.remove('intro'), 1600); }
    const token = ++renderToken;
    const draw = () => { if (token === renderToken) decorate(app, M, { animate: animate || intro, materials: MATERIALS }); };
    (document.fonts?.ready || Promise.resolve()).then(() => requestAnimationFrame(() => requestAnimationFrame(draw)));
  }
  if (!firstRender && changed && !opts.still) app.focus?.({ preventScroll: true });
  previousRoute = route; firstRender = false;
}
/** la pagina vecchia si gira (o la copertina si apre) sopra quella nuova */
function turnPage(old, back, fromCover) {
  old.removeAttribute('id'); old.querySelectorAll('[id]').forEach(n => n.removeAttribute('id'));
  old.setAttribute('aria-hidden', 'true'); old.inert = true;
  old.classList.remove('enter', 'back', 'intro');
  old.classList.add('leave'); if (fromCover) old.classList.add('leave-cover');
  app.before(old);
  app.classList.remove('enter', 'back'); void app.offsetWidth;
  app.classList.add('enter'); if (back) app.classList.add('back');
  setTimeout(() => old.remove(), fromCover ? 640 : 360);
  setTimeout(() => app.classList.remove('enter', 'back'), 420);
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
    // copertina: un tocco fuori dai comandi salta l'intro o apre l'indice
    if (pageView === 'home' && target?.closest?.('#app')) { if (app.classList.contains('intro')) { app.classList.remove('intro'); app.classList.add('static'); } else go('index'); }
    return;
  }
  if (button.disabled) return;
  const d = button.dataset;
  if (pageView === 'home' && app.classList?.contains?.('intro') && button.closest?.('#app')) { app.classList.remove('intro'); app.classList.add('static'); }
  if (d.back) { back(d.back); return; }
  if (d.area && d.nav?.startsWith('category/') && button.classList?.contains?.('area-label')) { pickArea(d.area); return; }
  if (d.nav) { go(d.nav); return; }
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
    if (mode === 'practice' && !d.difficulty) { go('practice/' + d.play); return; }
    const where = 'play/' + d.play + '/' + mode + '/' + (mode === 'daily' ? 'normal' : (Object.hasOwn(levels, d.difficulty) ? d.difficulty : 'normal')) + '/' + (mode === 'daily' ? playableDay(d.date) : dateKey());
    if (pageView === 'result' && mode === 'practice') replaceRoute(where); else go(where);
    return;
  }
  if (d.rank) { rankingGame = d.rank; rankingMode = d.rankMode === 'practice' ? 'practice' : 'daily'; rankingDifficulty = rankingMode === 'daily' ? 'normal' : (Object.hasOwn(levels, d.rankDifficulty) ? d.rankDifficulty : 'normal'); rankingDate = playableDay(d.rankDate); rankingPeriod = rankingDate === dateKey() ? 'today' : 'picked'; go('ranking'); return; }
  if (d.rankingMode) { rankingMode = d.rankingMode === 'practice' ? 'practice' : 'daily'; rankingDifficulty = 'normal'; rerender(); return; }
  if (d.order) { rankingOrder = d.order === 'speed' ? 'speed' : 'accuracy'; rerender(); return; }
  if (d.material && MATERIALS[d.material]) { setSettings({ material: d.material }); applySettings(); renderTabs(); markTab(viewTab((location.hash.slice(1) || 'home').split('/')[0], (location.hash.slice(1) || 'home').split('/'))); rerender(); drawTabs(); app.querySelector(`[data-material="${d.material}"]`)?.focus?.({ preventScroll: true }); return; }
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
    setTimeout(() => go('category/' + id), 260);
  } else go('category/' + id);
}
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || pageView === 'home') return;
  if (e.target?.closest?.('input,select,textarea')) return;
  if (pageView === 'play') app.querySelector('[data-back]')?.click(); else history.back();
});
function drawTabs() { if (canDraw()) (document.fonts?.ready || Promise.resolve()).then(() => requestAnimationFrame(() => decorate(tabsEl, M))); }
let resizeTimer = 0;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => { if (!canDraw()) return; decorate(pageView === 'play' ? app.querySelector('.play-head') || app : app, M); drawTabs(); }, 200);
});

applySettings();
renderTabs();
initAudio(getSettings);
// account e sincronizzazione: facoltativi, mai bloccanti; senza API (hosting statico, offline) non compare nulla
initSync({
  gameIds: games.map(g => g.id),
  onChange(kind) {
    if (kind === 'settings') { applySettings(); updateAudio(); renderTabs(); markTab(viewTab((location.hash.slice(1) || 'home').split('/')[0], (location.hash.slice(1) || 'home').split('/'))); drawTabs(); }
    if (pageView === 'play') return; // mai interrompere una partita
    const typing = document.activeElement?.closest?.('#app input, #app select');
    if (kind === 'state' && !['profile', 'account'].includes(pageView)) return;
    if (!typing) rerender();
    else if (pageView === 'profile') { const line = app.querySelector('#sync-line'); if (line && account().user) line.textContent = syncLine(account()); }
  },
});
render();
drawTabs();
if ('serviceWorker' in (globalThis.navigator || {})) navigator.serviceWorker.register('./sw.js').catch(e => console.warn('Offline non disponibile', e));
