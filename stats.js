import {getAnalytics, getPlayedDate, getResults, filterResults} from './data.js';
import {profile, improvement, losses, byDay, byLevel, byHour, rolling, insights, CAUSES} from './analysis.js';
import {trendChart, sparkline, radarChart, divergingBars, bars, dumbbell, heatmap, bindCharts} from './ui/charts.js';
export {bindCharts};
import {locale, lang} from './ui/i18n.js';
import {LEVELS as difficultyLabel, levelNumber} from './scoring.js';

const escape = (value) => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pct = n => Number.isFinite(n) ? Math.round(n) + '%' : '—';
const number = n => Number.isFinite(n) ? new Intl.NumberFormat(locale(), {maximumFractionDigits: 1}).format(n) : '—';
const time = n => {
  if (!Number.isFinite(n)) return '—';
  const rounded = Math.floor(n);
  return [Math.floor(rounded / 60), rounded % 60].map(part => String(part).padStart(2, '0')).join(':');
};
const modeLabel = {daily:'Giornaliera', practice:'Allenamento'};
const plural = (n, singular, multiple) => n === 1 ? singular : multiple;
const parseDay = date => new Date(date + 'T12:00:00');
const shortDate = date => new Intl.DateTimeFormat(locale(), {day:'numeric', month:'short'}).format(parseDay(date));
const weekday = date => new Intl.DateTimeFormat(locale(), {weekday:'short'}).format(parseDay(date)).replace('.', '');
const filtersMarkup = (options) => {
  function select(kind, label, values) {
    const chosen = Object.hasOwn(values, options[kind]) ? options[kind] : 'all';
    return `<label for="analytics-${kind}"><span>${label}</span><select id="analytics-${kind}" data-analytics-${kind}>${Object.entries(values).map(([v,text]) => `<option value="${v}"${v === chosen ? ' selected' : ''}>${text}</option>`).join('')}</select></label>`;
  }
  return `<div class="analytics-filters">${select('period','Periodo',{all:'Da sempre',week:'Ultimi 7 giorni',month:'Ultimi 30 giorni'})}${select('mode','Modalità',{all:'Tutte',daily:'Giornaliera',practice:'Allenamento'})}${select('difficulty','Difficoltà',{all:'Tutte',...difficultyLabel})}</div>`;
};

const metric = (value, label) => `<div class="analytics-metric"><strong>${escape(value)}</strong><small>${escape(label)}</small></div>`;
function historyEntry(r, title) {
  const actualDate = getPlayedDate(r);
  const challengeDate = r.mode === 'daily' && r.date !== actualDate ? ' · Sfida del ' + shortDate(r.date) : '';
  return `<li class="analytics-history-entry">
    <div><strong>${escape(title)}</strong><small>${escape(shortDate(actualDate) + ' · ' + modeLabel[r.mode] + ' · ' + difficultyLabel[r.difficulty] + challengeDate)}</small></div>
    <div class="analytics-history-numbers"><strong>${r.clean ? '<span role="img" aria-label="senza aiuti">★</span> ' : ''}${r.score} pt</strong><span>${time(r.time)} · ${pct(r.accuracy)}</span></div>
  </li>`;
}


const whole = n => Number.isFinite(n) ? String(Math.round(n)) : '—';
const signed = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(Math.round(n));
const section = (title, caption, body) => `<section class="analytics-section"><h2>${title}</h2>${caption ? `<p class="analytics-caption">${caption}</p>` : ''}${body}</section>`;
const empty = text => `<p class="analytics-empty">${text}</p>`;
const VERDICT = {up: ['▲', 'in miglioramento'], down: ['▼', 'in calo'], flat: ['=', 'stabile']};
/** «▲ +85»: segno, numero e parola per i lettori di schermo; mai solo il colore */
const chip = x => x.verdict ? `<span class="delta ${x.verdict}" title="${VERDICT[x.verdict][1]}"><i aria-hidden="true">${VERDICT[x.verdict][0]}</i> ${signed(x.delta)}</span>` : '<span class="delta none" title="servono più partite">—</span>';
const tile = (value, label, extra = '') => `<div class="kpi"><strong>${value}</strong><small>${label}</small>${extra}</div>`;
const CAUSE = {time: 'tempo', hint: 'indizi', error: 'errori', check: 'verifiche'};
const HOUR = {morning: 'mattina', afternoon: 'pomeriggio', evening: 'sera', night: 'notte'};
const INSIGHT = {up: ['▲', 'Progresso migliore'], down: ['▼', 'Da riprendere'], strong: ['★', 'Area più forte'], loss: ['−', 'Costo maggiore'], hour: ['◷', 'Momento migliore']};
const insightText = x => x.kind === 'up' || x.kind === 'down' ? `${signed(x.value)} pt a parità di livello` : x.kind === 'loss' ? `${whole(x.value)} pt persi a partita` : `${whole(x.value)} pt in media`;
const insightName = x => x.kind === 'loss' ? CAUSE[x.name] : x.kind === 'hour' ? HOUR[x.name] : x.name;
const insightList = list => list.length ? `<ul class="insights">${list.map(x => `<li class="${x.kind}"><i aria-hidden="true">${INSIGHT[x.kind][0]}</i><span><small>${INSIGHT[x.kind][1]}</small><b>${escape(insightName(x))}</b> <span>${insightText(x)}</span></span></li>`).join('')}</ul>` : '';

/** variazione della media rispetto al periodo precedente di pari durata (solo con un periodo scelto) */
function versusBefore(ids, options, now) {
  const days = {week: 7, month: 30}[options.period]; if (!days) return '';
  const past = new Date(now); past.setDate(past.getDate() - days);
  const mine = rows => profile(rows.filter(r => ids.has(r.gameId)));
  const a = mine(filterResults(getResults(), {...options, now})), b = mine(filterResults(getResults(), {...options, now: past}));
  if (a.games < 3 || b.games < 3) return '';
  const d = Math.round(a.average - b.average);
  return `<em>${signed(d)} sul periodo prima</em>`;
}
function lossSection(rows) {
  if (rows.length < 2) return '';
  const half = Math.floor(rows.length / 2), split = rows.length >= 6, now = losses(split ? rows.slice(-half) : rows), before = split ? losses(rows.slice(0, half)) : null;
  const list = CAUSES.map(c => ({name: CAUSE[c], value: now[c], before: before ? before[c] : null, text: whole(now[c]) + ' pt', sub: before ? `prima ${whole(before[c])}` : ''})).filter(x => x.value >= .5 || x.before >= .5);
  if (!list.length) return section('Dove perdi i punti', '', empty('Nessun punto perso: partite perfette.'));
  return section('Dove perdi i punti', split ? 'Punti persi in media a partita: la barra è la metà più recente, la tacca la metà precedente.' : 'Punti persi in media a partita.', bars(list, {label: 'Punti persi per causa', cls: 'loss'}));
}
function heatSection(rows, now) {
  const WEEKS = 12, end = new Date(now), counts = new Map();
  for (const r of rows) { const d = getPlayedDate(r); counts.set(d, (counts.get(d) || 0) + 1); }
  const key = d => [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
  const start = new Date(end.getFullYear(), end.getMonth(), end.getDate() - (end.getDay() + 6) % 7 - (WEEKS - 1) * 7, 12), months = [], today = key(end);
  let active = 0, lastCol = -9;
  const days = Array.from({length: WEEKS * 7}, (_, i) => {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i, 12), k = key(d), n = counts.get(k) || 0;
    if (i % 7 === 0 && (i === 0 || d.getDate() <= 7) && i / 7 - lastCol >= 2) { months.push({col: i / 7, name: new Intl.DateTimeFormat(locale(), {month: 'short'}).format(d)}); lastCol = i / 7; }
    if (k > today) return null; if (n) active++;
    return {n, tip: `${shortDate(k)} · ${n} ${plural(n, 'partita', 'partite')}`};
  });
  return section('Costanza', `Ultime 12 settimane: ${active} ${plural(active, 'giorno giocato', 'giorni giocati')}. Più il quadretto è chiaro, più hai giocato.`,
    heatmap(days, {label: `Partite al giorno nelle ultime 12 settimane: ${active} giorni giocati`, weekdays: lang() === 'en' ? ['M', 'T', 'W', 'T', 'F', 'S', 'S'] : ['L', 'M', 'M', 'G', 'V', 'S', 'D'], months}));
}
const NOTE = '<p class="analytics-caption">I punti tengono già conto di gioco e livello. Contano solo le partite con il punteggio attuale. «Stabile» vuol dire che la differenza è dentro la tua variabilità normale. Tutto resta su questo dispositivo.</p>';

// Pure HTML view helper. The shell owns navigation and select-change handlers,
// so refreshing filters never creates duplicate event listeners.
export function renderAnalytics(categories, options = {}) {
  const {summary, groups, recent} = getAnalytics(categories, options), now = options.now ?? new Date();
  const titles = new Map(categories.flatMap(c => c.games.map(g => [g.id, g.title])));
  const mine = getResults().filter(r => titles.has(r.gameId)), chosen = filterResults(mine, {...options, now});
  const all = profile(chosen);
  const areas = groups.map(c => { const ids = new Set(c.games.map(g => g.id)); return {id: c.id, title: c.title, group: c, ...profile(chosen.filter(r => ids.has(r.gameId)))}; });
  const games = groups.flatMap(c => c.games.map(g => ({id: g.id, title: g.title, area: c.id, summary: g, ...profile(chosen.filter(r => r.gameId === g.id))})));
  const moved = games.filter(g => g.verdict).sort((a, b) => b.delta - a.delta), waiting = games.filter(g => g.games && !g.verdict).length;
  const days = byDay(all.rows), trend = rolling(days.map(d => d.score), 7), hours = byHour(all.rows).filter(h => h.games >= 3), rated = areas.filter(a => a.games);
  const gameRow = g => {
    const s = g.summary;
    return `<li><button type="button" class="game-stat" data-nav="statistics/${escape(g.id)}"><span class="gs-n"><b>${escape(g.title)}</b><small>${s.completed ? s.completed + ' ' + plural(s.completed, 'partita', 'partite') + ' · ' + pct(s.averageAccuracy) + ' · ' + time(s.averageTime) : 'Non ancora giocato'}</small></span>${sparkline(g.rows.slice(-12).map(r => r.score))}<span class="gs-v">${g.games ? whole(g.average) + ' <small>pt</small>' : '—'}</span>${chip(g)}</button></li>`;
  };
  return `<section class="analytics" aria-label="Statistiche personali">
    ${filtersMarkup(options)}
    ${all.games ? '' : notice(summary.completed)}
    ${`<div class="kpis">
      ${tile(whole(all.average), 'rendimento medio', versusBefore(new Set(titles.keys()), options, now))}
      ${tile(moved.length ? signed(improvementAcross(moved)) : '—', 'miglioramento')}
      ${tile(pct(all.clean), 'senza aiuti')}
      ${tile(number(summary.completed), plural(summary.completed, 'partita', 'partite'))}
    </div>
    ${insightList(insights(games, areas, all))}
    ${days.length < 5 ? gameTrend(all.rows) : section('Andamento', 'Punti medi al giorno (puntini) e media degli ultimi 7 giorni giocati (linea). Tocca per i dettagli.',
      trendChart(days.map((d, i) => ({y: d.score, trend: trend[i], tip: `${shortDate(d.date)} · ${whole(d.score)} pt · ${d.games} ${plural(d.games, 'partita', 'partite')}`})), {label: `Punti medi al giorno: da ${whole(trend[0])} a ${whole(trend.at(-1))}`, from: shortDate(days[0].date), to: shortDate(days.at(-1).date)}))}
    ${section('Miglioramenti per gioco', 'Ultime partite contro le prime, a parità di livello. Tocca un gioco per il dettaglio.', movedBars(moved) + (!moved.length && !waiting ? empty('Servono almeno 4 partite dello stesso gioco, a coppie dello stesso livello.') : '') + (waiting ? empty(`${waiting} ${plural(waiting, 'gioco aspetta', 'giochi aspettano')} altre partite allo stesso livello per un confronto affidabile.`) : ''))}
    ${areas.length > 2 ? section('Le tue aree', 'Punti medi, da 0 al centro a 1100 sul bordo.', radarChart(areas.map(a => axis(a)), {label: radarLabel('Punti medi per area', areas)}) + bars(rated.slice().sort((a, b) => b.average - a.average).map(a => ({name: a.title, value: a.average, text: whole(a.average) + ' pt', sub: a.games + ' ' + plural(a.games, 'partita', 'partite'), area: a.id})), {max: 1100, label: 'Punti medi per area', cls: 'areas'})) : ''}
    ${areas.some(a => a.group.games.length > 2) ? section('Dentro ogni area', areas.length > 1 ? 'Un radar per area, un raggio per gioco. Scorri di lato per vederli tutti.' : 'Un raggio per gioco: punti medi, da 0 al centro a 1100 sul bordo.', `<div class="radars${areas.length === 1 ? ' one' : ''}">${areas.filter(a => a.group.games.length > 2).map(a => { const mine = games.filter(g => g.area === a.id); return `<figure data-area="${escape(a.id)}"><figcaption>${escape(a.title)} <small>${a.games ? whole(a.average) + ' pt' : 'nessun dato'}</small></figcaption>${radarChart(mine.map(axis), {label: radarLabel(a.title, mine), area: a.id})}</figure>`; }).join('')}</div>`) : ''}
    ${lossSection(all.rows)}
    ${hours.length > 1 ? section('Quando rendi di più', 'Punti medi per momento della giornata.', bars(hours.map(h => ({name: HOUR[h.id], value: h.score, text: whole(h.score) + ' pt', sub: h.games + ' partite'})), {max: 1100, label: 'Punti medi per momento della giornata'})) : ''}
    ${heatSection(filterResults(mine, {...options, period: 'all', now}), now)}`}
    ${section('Tutti i giochi', 'Ultime 12 partite, punti medi e miglioramento.', `<div class="analytics-games">${areas.map(a => `<details class="analytics-game-group category-${escape(a.id)}"${areas.length === 1 || a.group.completed ? ' open' : ''}><summary><span>${escape(a.title)}</span><small>${a.group.completed} ${plural(a.group.completed, 'partita', 'partite')}</small></summary><ul class="game-stats" data-area="${escape(a.id)}">${games.filter(g => g.area === a.id).map(gameRow).join('')}</ul></details>`).join('')}</div>`)}
    ${section('Partite recenti', '', recent.length ? `<ul class="analytics-history">${recent.map(r => historyEntry(r, titles.get(r.gameId) || r.gameId)).join('')}</ul>` : empty('Nessuna partita nel periodo selezionato.'))}
    ${NOTE}
  </section>`;
}
const axis = x => ({name: x.title, value: x.games ? x.average : null, tip: `${x.title} · ${whole(x.average)} pt · ${x.games} ${plural(x.games, 'partita', 'partite')}`});
const radarLabel = (name, list) => `${name}: ${list.map(x => `${x.title} ${x.games ? whole(x.average) : '—'}`).join(', ')}`;
/** niente da misurare: dire perché e cosa fare, lasciando visibili le cornici dei grafici */
const notice = older => `<div class="stat-notice"><b>${older ? 'I grafici partono dalla prossima partita' : 'Gioca una partita per accendere i grafici'}</b><span>${older ? `Partite trovate: ${older}, con il punteggio precedente, che non si può confrontare. Restano nello storico e nel calendario.` : 'Se avevi già giocato, controlla i filtri qui sopra o apri BrainBoard da dove hai giocato: ogni browser e ogni icona sulla schermata Home ha i suoi dati.'}</span><button type="button" class="word" data-ink="ring" data-seed="grafici" data-nav="daily"><span class="word-t">Sfida di oggi</span></button></div>`;
/** con pochi giorni di gioco un puntino al giorno direbbe poco: un puntino per partita */
function gameTrend(rows, best = false) {
  const trend = rolling(rows.map(r => r.score), 5);
  return section('Andamento', rows.length ? 'Ogni puntino è una partita; la linea è la media delle ultime 5. Tocca per i dettagli.' : 'Qui vedrai i punti di ogni partita e la loro tendenza.', trendChart(rows.map((r, i) => ({y: r.score, trend: trend[i], tip: `${shortDate(getPlayedDate(r))} · ${r.score} pt · liv. ${levelNumber(r.difficulty)} · ${time(r.time)}`})), {label: rows.length ? `Punti partita per partita: da ${whole(trend[0])} a ${whole(trend.at(-1))}, record ${whole(Math.max(...rows.map(r => r.score)))}` : 'Andamento', from: rows.length ? shortDate(getPlayedDate(rows[0])) : '', to: rows.length > 1 ? shortDate(getPlayedDate(rows.at(-1))) : '', best}));
}
/** prima i cambiamenti sicuri; quelli dentro la variabilità normale restano a portata di tocco */
function movedBars(moved) {
  const draw = list => divergingBars(list.map(g => ({name: g.title, value: g.delta, text: signed(g.delta), nav: 'statistics/' + g.id, flat: g.verdict === 'flat'})), 'Punti guadagnati o persi per gioco');
  const sure = moved.filter(g => g.verdict !== 'flat'), steady = moved.filter(g => g.verdict === 'flat');
  return (sure.length ? draw(sure) : '') + (steady.length ? `<details class="steady"${sure.length ? '' : ' open'}><summary>${steady.length} ${plural(steady.length, 'gioco stabile', 'giochi stabili')}</summary>${draw(steady)}</details>` : '');
}
/** media dei miglioramenti dei giochi, pesata sulle partite confrontate */
function improvementAcross(games) {
  const xs = games.filter(g => g.pairs && g.delta !== null), n = xs.reduce((t, g) => t + g.pairs, 0);
  return n ? xs.reduce((t, g) => t + g.delta * g.pairs, 0) / n : 0;
}

/** pagina di un singolo gioco. game: { id, title } */
export function renderGameAnalytics(game, options = {}) {
  const now = options.now ?? new Date(), mine = getResults().filter(r => r.gameId === game.id), chosen = filterResults(mine, {...options, now}), p = profile(chosen), rows = p.rows;
  const lv = byLevel(rows).filter(l => l.games), last = rows.slice(-20).reverse();
  const faster = improvement(rows, r => -r.time, 2);
  return `<section class="analytics" aria-label="Statistiche personali">
    ${filtersMarkup(options)}
    ${!rows.length ? empty(chosen.length ? 'Le partite in questo periodo usano un punteggio precedente e non sono confrontabili.' : 'Nessuna partita nel periodo selezionato.') : `<div class="kpis">
      ${tile(whole(p.average), 'rendimento medio', versusBefore(new Set([game.id]), options, now))}
      ${tile(p.verdict ? signed(p.delta) : '—', p.verdict ? VERDICT[p.verdict][1] : 'servono più partite')}
      ${tile(whole(p.best), 'record')}
      ${tile(pct(p.clean), 'senza aiuti')}
    </div>
    ${gameTrend(rows, true)}
    ${section('Velocità per livello', faster.verdict === 'up' ? `Sei più veloce di ${whole(faster.delta)} secondi in media, a parità di livello.` : 'Tempo medio: cerchio vuoto le prime partite, pieno le ultime.', dumbbell(lv.map(l => ({name: 'liv. ' + l.level, from: l.firstTime, to: l.lastTime, text: l.firstTime === null ? time(l.lastTime) : `${time(l.firstTime)} → ${time(l.lastTime)}`})), {label: 'Tempo medio per livello, prima e adesso', unit: faster.verdict === 'up' ? 'Cerchio vuoto: prime partite. Pieno: ultime.' : ''}))}
    ${section('Punti per livello', 'Media, da 0 a 1100.', bars(lv.map(l => ({name: 'liv. ' + l.level, value: l.score, text: whole(l.score) + ' pt', sub: l.games + ' ' + plural(l.games, 'partita', 'partite')})), {max: 1100, label: 'Punti medi per livello'}))}
    ${lossSection(rows)}
    ${section('Ultime partite', '', `<div class="table-scroll"><table class="stat-table"><thead><tr><th scope="col">data</th><th scope="col">liv.</th><th scope="col">punti</th><th scope="col">tempo</th><th scope="col">errori</th><th scope="col">indizi</th></tr></thead><tbody>${last.map(r => `<tr><td>${escape(shortDate(getPlayedDate(r)))}</td><td>${levelNumber(r.difficulty)}</td><td>${r.clean ? '<span role="img" aria-label="senza aiuti">★</span> ' : ''}${r.score}</td><td>${time(r.time)}</td><td>${r.errors}</td><td>${r.hints}</td></tr>`).join('')}</tbody></table></div>`)}`}
    ${NOTE}
  </section>`;
}
