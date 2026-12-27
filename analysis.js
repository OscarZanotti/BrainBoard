// v0.10 — analisi del rendimento: funzioni pure sui risultati salvati, nessun DOM.
// La misura è il punteggio, che tiene già conto di gioco e livello (tempo di riferimento). Contano solo le partite
// con regole e punteggio attuali: nelle altre il cronometro non si fermava in secondo piano e il confronto direbbe il falso.
import { isCurrent, getPlayedDate } from './data.js';
import { DIFFICULTIES, START_SCORE } from './scoring.js';

const mean = xs => xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null;
export const CAUSES = Object.freeze(['time', 'hint', 'error', 'check']);
export const MIN_PAIRS = 2; // almeno 2 prime + 2 ultime partite allo stesso livello prima di parlare di miglioramento

/** partite confrontabili, dalla più vecchia alla più recente */
export const comparable = rows => rows.filter(isCurrent).sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));

/**
 * Miglioramento a parità di livello: per ogni livello confronta la prima metà delle partite con l'ultima,
 * poi fa la media pesata. Così un giorno facile non sembra un progresso e uno difficile non sembra un calo.
 * verdict: 'up' | 'down' | 'flat' (differenza dentro la variabilità normale) | null (dati insufficienti).
 */
export function improvement(rows, value = r => r.score, least = 25) {
  let pairs = 0, sum = 0, ss = 0, df = 0;
  for (const level of DIFFICULTIES) {
    const xs = rows.filter(r => r.difficulty === level).map(value), half = Math.floor(xs.length / 2);
    if (!half) continue;
    const first = xs.slice(0, half), last = xs.slice(-half), a = mean(first), b = mean(last);
    pairs += half; sum += half * (b - a);
    for (const x of first) ss += (x - a) ** 2; for (const x of last) ss += (x - b) ** 2;
    df += 2 * (half - 1);
  }
  if (pairs < MIN_PAIRS) return { delta: null, verdict: null, pairs };
  const delta = sum / pairs, error = df > 0 ? Math.sqrt(ss / df * 2 / pairs) : Infinity;
  const real = Math.abs(delta) >= least && Math.abs(delta) > error;
  return { delta, verdict: real ? (delta > 0 ? 'up' : 'down') : 'flat', pairs };
}

/** punti persi in media per causa. La somma è la perdita vera: con il minimo garantito i costi in eccesso non contano */
export function losses(rows) {
  const out = { time: 0, hint: 0, error: 0, check: 0 };
  for (const r of rows) {
    const cost = { time: r.timeCost, hint: r.hintCost, error: r.errorCost, check: r.checkCost }, all = cost.time + cost.hint + cost.error + cost.check;
    if (!all) continue;
    const k = Math.min(1, (START_SCORE - (r.score - r.bonus)) / all);
    for (const c of CAUSES) out[c] += cost[c] * k / rows.length;
  }
  return out;
}

/** media mobile sulle ultime n voci (all'inizio su quelle che ci sono) */
export const rolling = (xs, n) => xs.map((_, i) => mean(xs.slice(Math.max(0, i - n + 1), i + 1)));

/** una voce per giorno giocato: { date, score, games } */
export function byDay(rows) {
  const days = new Map();
  for (const r of rows) { const d = getPlayedDate(r); if (!days.has(d)) days.set(d, []); days.get(d).push(r.score); }
  return [...days].sort((a, b) => a[0] < b[0] ? -1 : 1).map(([date, xs]) => ({ date, score: mean(xs), games: xs.length }));
}

export function byLevel(rows) {
  return DIFFICULTIES.map((id, i) => {
    const xs = rows.filter(r => r.difficulty === id), half = Math.floor(xs.length / 2), times = xs.map(r => r.time);
    return { id, level: i + 1, games: xs.length, score: mean(xs.map(r => r.score)), best: times.length ? Math.min(...times) : null,
      firstTime: half ? mean(times.slice(0, half)) : null, lastTime: half ? mean(times.slice(-half)) : mean(times) };
  });
}

/** fasce della giornata, con l'ora locale di fine partita */
export function byHour(rows) {
  const bands = [['morning', 5, 12], ['afternoon', 12, 18], ['evening', 18, 23], ['night', 23, 29]];
  return bands.map(([id, a, b]) => {
    const xs = rows.filter(r => { const h = new Date(r.createdAt).getHours(); return (h >= a && h < b) || (h + 24 >= a && h + 24 < b); });
    return { id, games: xs.length, score: mean(xs.map(r => r.score)) };
  });
}

/** profilo di un gruppo di partite (un gioco, una categoria, tutto) */
export function profile(rows) {
  const xs = comparable(rows), scores = xs.map(r => r.score);
  return { rows: xs, games: xs.length, average: mean(scores), best: scores.length ? Math.max(...scores) : null,
    clean: xs.length ? xs.filter(r => r.clean).length / xs.length * 100 : null, ...improvement(xs) };
}

/** le osservazioni principali, solo quando i dati le sostengono: [{ kind, name?, value }] */
export function insights(games, areas, all) {
  const out = [], moving = games.filter(g => g.verdict === 'up' || g.verdict === 'down').sort((a, b) => b.delta - a.delta);
  if (moving[0]?.verdict === 'up') out.push({ kind: 'up', name: moving[0].title, value: moving[0].delta });
  if (moving.at(-1)?.verdict === 'down') out.push({ kind: 'down', name: moving.at(-1).title, value: moving.at(-1).delta });
  const strong = areas.filter(a => a.games >= 3).sort((a, b) => b.average - a.average);
  if (strong.length > 1) out.push({ kind: 'strong', name: strong[0].title, value: strong[0].average });
  if (all.games >= 3) { const l = losses(all.rows), top = CAUSES.slice().sort((a, b) => l[b] - l[a])[0]; if (l[top] >= 1) out.push({ kind: 'loss', name: top, value: l[top] }); }
  const hours = byHour(all.rows).filter(h => h.games >= 5).sort((a, b) => b.score - a.score);
  if (hours.length > 1 && hours[0].score - hours.at(-1).score >= 40) out.push({ kind: 'hour', name: hours[0].id, value: hours[0].score });
  return out;
}
