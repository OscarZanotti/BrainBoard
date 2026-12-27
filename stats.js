import {getAnalytics, getPlayedDate} from './data.js';
import {locale} from './ui/i18n.js';
import {LEVELS as difficultyLabel} from './scoring.js';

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
function categoryCard(category) {
  const hasData = category.completed > 0;
  return `<article class="analytics-category category-${escape(category.id)}">
    <div class="analytics-category-title"><h3>${escape(category.title)}</h3><span>${category.totalGames}/${category.gameCount} giochi provati</span></div>
    <div class="analytics-meter" role="progressbar" aria-label="Correttezza media ${escape(category.title)}" aria-valuemin="0" aria-valuemax="100"${hasData ? ` aria-valuenow="${Math.round(category.averageAccuracy)}"` : ' aria-valuetext="Non ancora disponibile"'}><span style="width:${hasData ? category.averageAccuracy : 0}%"></span></div>
    <div class="analytics-meta"><span><strong>${pct(category.averageAccuracy)}</strong> correttezza</span><span><strong>${time(category.averageTime)}</strong> tempo medio</span></div>
    <small>${category.completed} ${plural(category.completed,'partita','partite')} · ${number(category.averageErrors)} ${category.averageErrors === 1 ? 'errore medio' : 'errori medi'}</small>
  </article>`;
}
function gameRow(g) {
  return `<article class="analytics-game">
    <div class="analytics-game-name"><button class="analytics-game-link" type="button" data-nav="practice/${escape(g.id)}">${escape(g.title)} ›</button><small>${g.completed ? g.completed + ' ' + plural(g.completed,'partita','partite') : 'Non ancora giocato'}</small></div>
    <div class="analytics-game-values">
      ${metric(number(g.bestScore), 'Record punti')}
      ${metric(time(g.averageTime), 'Tempo medio')}
      ${metric(time(g.bestTime), 'Record')}
      ${metric(pct(g.averageAccuracy), 'Correttezza')}
      ${metric(number(g.averageErrors), 'Errori medi')}
      ${metric(number(g.averageMoves), 'Mosse medie')}
    </div>
  </article>`;
}
function activityChart(activity) {
  const max = Math.max(1, ...activity.map(a => a.completed));
  return `<div class="analytics-activity" role="list" aria-label="Partite completate negli ultimi sette giorni">${activity.map((day,i) =>
    `<div class="analytics-activity-day${i === activity.length - 1 ? ' today' : ''}" role="listitem" aria-label="${escape(shortDate(day.date))}: ${day.completed} ${plural(day.completed,'partita','partite')}">
      <strong class="analytics-activity-count" aria-hidden="true">${day.completed}</strong>
      <span class="analytics-activity-track" aria-hidden="true"><i style="height:${day.completed / max * 100}%"></i></span>
      <small aria-hidden="true">${escape(weekday(day.date))}</small>
    </div>`).join('')}</div>`;
}
function historyEntry(r, title) {
  const actualDate = getPlayedDate(r);
  const challengeDate = r.mode === 'daily' && r.date !== actualDate ? ' · Sfida del ' + shortDate(r.date) : '';
  return `<li class="analytics-history-entry">
    <div><strong>${escape(title)}</strong><small>${escape(shortDate(actualDate) + ' · ' + modeLabel[r.mode] + ' · ' + difficultyLabel[r.difficulty] + challengeDate)}</small></div>
    <div class="analytics-history-numbers"><strong>${r.clean ? '<span role="img" aria-label="senza aiuti">★</span> ' : ''}${r.score} pt</strong><span>${time(r.time)} · ${pct(r.accuracy)}</span></div>
  </li>`;
}

// Pure HTML view helper. The shell owns navigation and select-change handlers,
// so refreshing filters never creates duplicate event listeners.
export function renderAnalytics(categories, options = {}) {
  const {summary, groups, activity, recent} = getAnalytics(categories, options);
  const titles = new Map(categories.flatMap(c => c.games.map(g => [g.id,g.title])));
  return `<section class="analytics" aria-label="Statistiche personali">
    ${filtersMarkup(options)}
    <div class="analytics-summary">
      ${metric(number(summary.completed),'Partite completate')}
      ${metric(number(summary.averageScore),'Punti medi')}
      ${metric(number(summary.bestScore),'Record punti')}
      ${metric(pct(summary.averageAccuracy),'Correttezza media')}
      ${metric(time(summary.averageTime),'Tempo medio')}
      ${metric(number(summary.averageErrors),'Errori medi')}
    </div>
    <section class="analytics-section">
      <div class="analytics-section-head"><div><h2>Il tuo ritmo</h2><p class="analytics-caption">Ultimi 7 giorni · serie generale: ${summary.streak} ${plural(summary.streak,'giorno','giorni')} di fila con sfide giornaliere</p></div></div>
      ${activityChart(activity)}
      ${!summary.completed ? '<p class="analytics-empty">Completa una partita per iniziare a vedere le tue statistiche.</p>' : ''}
    </section>
    <section class="analytics-section">
      <div class="analytics-section-head"><h2>Per categoria</h2><p class="analytics-caption">Medie delle partite selezionate.</p></div>
      <div class="analytics-categories">${groups.map(categoryCard).join('')}</div>
    </section>
    <section class="analytics-section">
      <div class="analytics-section-head"><h2>Per gioco</h2><p class="analytics-caption">Confronta i tempi dello stesso gioco. Apri una categoria per il dettaglio.</p></div>
      <div class="analytics-games">${groups.map(group => `<details class="analytics-game-group category-${escape(group.id)}"${groups.length === 1 || group.completed ? ' open' : ''}><summary><span>${escape(group.title)}</span><small>${group.completed} ${plural(group.completed,'partita','partite')}</small></summary><div>${group.games.map(gameRow).join('')}</div></details>`).join('')}</div>
    </section>
    <section class="analytics-section">
      <h2>Partite recenti</h2>
      ${recent.length ? `<ul class="analytics-history">${recent.map(r => historyEntry(r,titles.get(r.gameId)||r.gameId)).join('')}</ul>` : '<p class="analytics-empty">Nessuna partita nel periodo selezionato.</p>'}
    </section>
    <p class="analytics-caption">Punti medi e record contano solo le partite con il punteggio attuale. Le statistiche sono salvate su questo dispositivo. La serie attiva si riferisce ai giorni effettivi in cui hai completato una sfida giornaliera, anche giocando quelle in archivio.</p>
  </section>`;
}
