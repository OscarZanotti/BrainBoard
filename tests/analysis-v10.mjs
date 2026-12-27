// v0.10 — analisi: miglioramento a parità di livello, perdite, medie, osservazioni; pagine statistiche senza NaN; un gioco senza dati.
import assert from 'node:assert/strict';
import { improvement, losses, byDay, byLevel, byHour, rolling, profile, comparable, insights } from '../analysis.js';
import { scoreResult, referenceSeconds } from '../scoring.js';
import { saveResult, getResults } from '../data.js';
import { renderAnalytics, renderGameAnalytics } from '../stats.js';
import { domain } from '../ui/charts.js';
let k = 0;
const game = (difficulty, pace, extra = {}) => { const r = { id: 'r' + k, gameId: 'torri', date: '2026-12-28', mode: 'practice', difficulty, time: referenceSeconds('torri', difficulty) * pace, moves: 5, errors: 0, accuracy: 100, hints: 0, checks: 0, scoringVersion: 2, rulesVersion: 2, createdAt: new Date(2026, 11, 28, 9, k++).toISOString(), ...extra }; return { ...r, ...scoreResult(r) }; };
// stesso rendimento, livelli in ordine diverso: nessun falso progresso
const mixed = ['expert', 'expert', 'expert', 'beginner', 'beginner', 'beginner'].map(d => game(d, .5));
assert.deepEqual([improvement(mixed).verdict, Math.round(improvement(mixed).delta)], ['flat', 0]);
// livelli con costi strutturalmente diversi (1,2 e 0,3 del riferimento): la media grezza sale di centinaia di punti, il confronto no
const order = [game('expert', 1.2), game('expert', 1.2), game('expert', 1.2), game('beginner', .3), game('beginner', .3), game('beginner', .3)];
assert(order.at(-1).score - order[0].score > 300); assert.equal(improvement(order).verdict, 'flat', 'level mix is not progress');
const up = improvement([1, .95, .5, .45].map(p => game('normal', p))); assert.equal(up.verdict, 'up'); assert.equal(Math.round(up.delta), 250);
assert.equal(improvement([.45, .5, .95, 1].map(p => game('normal', p))).verdict, 'down');
assert.equal(improvement([.2, 1.4, .5, 1.3].map(p => game('normal', p))).verdict, 'flat', 'noise is not a trend');
assert.equal(improvement([game('normal', 1), game('normal', .2)]).verdict, null, 'one pair is not enough');
assert.equal(improvement([]).delta, null);
// perdite: la somma è la perdita vera anche al minimo garantito
const bad = game('normal', 6, { errors: 4, hints: 3 }), l = losses([bad]); assert.equal(bad.score, 50); assert.equal(Math.round(l.time + l.hint + l.error + l.check), 950);
assert.deepEqual(losses([game('normal', 0, { errors: 2 })]), { time: 0, hint: 0, error: 60, check: 0 });
assert.deepEqual(rolling([1, 2, 3, 4], 2), [1, 1.5, 2.5, 3.5]);
assert.equal(byDay([game('normal', 1), game('normal', 1)]).length, 1); assert.equal(byHour([game('normal', 1)])[0].games, 1);
const lv = byLevel([10, 20, 30, 40].map(t => game('normal', 1, { time: t })))[2]; assert.deepEqual([lv.firstTime, lv.lastTime, lv.best, lv.games], [15, 35, 10, 4]);
assert.equal(comparable([game('normal', 1, { scoringVersion: 1 })]).length, 0, 'older scoring is not compared'); assert.equal(profile([]).average, null);
assert.deepEqual(insights([], [], profile([])), []);
for (const xs of [[500], [50, 1100], [1100], [50], [640, 655]]) { const [a, b] = domain(xs); assert(a <= Math.min(...xs) && b >= Math.max(...xs) && b - a >= 300 && a >= 0 && b <= 1100, xs + ' → ' + [a, b]); }
// pagine
const g = { id: 'torri', title: 'Torri' }, cats = [{ id: 'logica', title: 'Logica', games: [g, { id: 'orbita', title: 'Orbita' }] }];
const clean = html => { assert.doesNotMatch(html, /NaN|undefined|Infinity|null/); return html; };
assert.match(clean(renderGameAnalytics(g)), /Nessuna partita nel periodo/); { // senza partite confrontabili: cornici dei grafici e spiegazione, mai una pagina vuota
  const none = clean(renderAnalytics(cats)); assert.match(none, /Gioca una partita per accendere i grafici/); assert.equal((none.match(/class="gchart/g) || []).length, 2);
}
for (let i = 0; i < 12; i++) { saveResult({ gameId: 'torri', date: '2026-12-28', mode: 'practice', difficulty: i % 2 ? 'easy' : 'hard', time: 60 - i * 4, moves: 5, errors: i < 6 ? 1 : 0, accuracy: 90, hints: 0, checks: 0 }); const one = clean(renderGameAnalytics(g)); if (i === 0) assert.match(one, /servono più partite/); clean(renderAnalytics(cats)); }
assert.equal(getResults().length, 12);
const page = renderGameAnalytics(g); for (const t of ['Andamento', 'Velocità per livello', 'Punti per livello', 'Dove perdi i punti', 'Ultime partite', 'in miglioramento']) assert(page.includes(t), t);
assert.match(renderAnalytics(cats), /Progresso migliore[\s\S]*Torri/);
{ // radar: un raggio per voce, voci senza dati fuori dalla figura
  const { radarChart } = await import('../ui/charts.js'), ax = v => ({ name: 'x', value: v, tip: 't' });
  const corners = html => (html.match(/class="corner"/g) || []).length, vertices = html => html.match(/class="shape" points="([^"]*)"/)?.[1].split(' ').length;
  const full = clean(radarChart([500, 600, 700, 800, 900].map(ax), { label: 'l' })); assert.deepEqual([corners(full), vertices(full)], [5, 5]);
  const part = clean(radarChart([500, null, 700, 800].map(ax), { label: 'l' })); assert.deepEqual([corners(part), vertices(part)], [3, 3]); assert.match(part, /—/);
  assert.equal(corners(clean(radarChart([null, null, null].map(ax), { label: 'l' }))), 0);
}
console.log('PASS v0.10 — analysis: same-level comparison, noise threshold, true losses, statistics pages from 0 to 12 games.');
