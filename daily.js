// v0.9 — «La sfida di oggi»: 5 giochi, uno per categoria, uguali per tutti, con un punteggio totale.
// Funzioni pure: il percorso dipende solo da data e catalogo, il totale solo dai risultati salvati.
// Ogni categoria percorre un mazzo mescolato: un gioco non torna finché non sono usciti tutti gli altri
// e non esce mai due giorni di fila. Aggiungere o togliere un gioco cambia i percorsi: farlo a ridosso di un rilascio.
import { isCurrent } from './data.js';
export const PATH_SIZE = 5;

function hash(text) { let n = 2166136261; for (const c of text) n = Math.imul(n ^ c.charCodeAt(0), 16777619); n ^= n >>> 15; n = Math.imul(n, 0x2c1b3c6d); return (n ^ n >>> 13) >>> 0; }
const dayNumber = date => { const [y, m, d] = date.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 86400000); };
const byHash = (ids, seed) => ids.slice().sort((a, b) => hash(seed + a) - hash(seed + b) || (a < b ? -1 : 1));
function deck(category, ids, cycle) {
  const out = byHash(ids, `percorso|${category}|${cycle}|`);
  // il primo di un giro non ripete l'ultimo del giro precedente (che con 3+ giochi non viene toccato dallo scambio)
  if (out.length > 2 && out[0] === byHash(ids, `percorso|${category}|${cycle - 1}|`).at(-1)) [out[0], out[1]] = [out[1], out[0]];
  return out;
}
/**
 * id dei 5 giochi del giorno, nell'ordine delle categorie.
 * categories: [{ id, games: [{ id }] }]. Con meno di 5 categorie (inglese, senza parole) i posti liberi
 * vanno a un secondo gioco delle categorie più ricche, a turno.
 */
export function dailyPath(categories, date) {
  const day = dayNumber(date), decks = categories.map(c => {
    const ids = c.games.map(g => g.id), n = ids.length;
    return { list: deck(c.id, ids, Math.floor(day / n)), at: day % n };
  });
  const path = decks.slice(0, PATH_SIZE).map(d => d.list[d.at]);
  const rich = decks.filter(d => d.list.length > 3);
  for (let k = 0; path.length < PATH_SIZE && k < rich.length; k++) {
    const d = rich[(day + k) % rich.length], n = d.list.length;
    path.push(d.list[(d.at + Math.floor(n / 2)) % n]);
  }
  return path;
}
/** stato del percorso: { items: [{ id, result }], done, total, clean, next } */
export function pathStatus(path, date, results) {
  const daily = new Map();
  for (const r of results) if (r.mode === 'daily' && r.date === date && !daily.has(r.gameId)) daily.set(r.gameId, r);
  const items = path.map(id => ({ id, result: daily.get(id) || null })), won = items.filter(x => x.result);
  return {
    items, done: won.length, next: items.find(x => !x.result)?.id || null,
    total: won.reduce((t, x) => t + (isCurrent(x.result) ? x.result.score : 0), 0), // solo il punteggio attuale: gli altri non si sommano
    clean: won.length === items.length && won.every(x => x.result.clean),
  };
}
