export const GAMES = [{"id": "torri","title": "Torri","subtitle": "Posiziona le torri","description": "Una torre su ogni riga e colonna.","area": "logica"},
  {"id": "orbita","title": "Orbita","subtitle": "Sistemazione cosmica","description": "Conta i pianeti nelle righe e nelle colonne.","area": "logica"},
  {"id": "circuito","title": "Circuito","subtitle": "Collega la corrente","description": "Ruota i pezzi e completa una catena di collegamenti.","area": "logica"},
  {"id": "bilancia","title": "Bilancia","subtitle": "Deduzione in equilibrio","description": "Deduci il peso di ogni forma dagli indizi.","area": "logica"},
  {"id": "sentiero","title": "Sentiero","subtitle": "Trova la strada, un passo alla volta","description": "Attraversa il reticolo raccogliendo i segnali in ordine, senza tornare sulle caselle già visitate.","area": "visuale"},
  {"id": "nonogram","title": "Nonogram","subtitle": "Logica visiva","description": "Colora le caselle seguendo gli indizi e scopri la figura nascosta.","area": "visuale"},
  {"id": "mosaico","title": "Mosaico","subtitle": "Ricostruisci la stampa","description": "Scambia le tessere per ricreare il modello di forme e colori.","area": "visuale"},
  {"id": "sudoku","title": "Sudoku","subtitle": "Numeri e deduzione","description": "Completa la griglia con tutti i numeri.","area": "numeri"},
  {"id": "somma","title": "Somma","subtitle": "Tessere numeriche","description": "Scegli le tessere giuste e raggiungi il totale indicato.","area": "numeri"},
  {"id": "serie","title": "Serie","subtitle": "Ritmo e deduzione","description": "Scopri la regola e completa le sequenze di numeri.","area": "numeri"},
  {"id": "frazioni","title": "Frazioni","subtitle": "Quantità a colpo d’occhio","description": "Riconosci le quantità equivalenti confrontando barre colorate.","area": "numeri"},
  {"id": "eco","title": "Eco","subtitle": "Ricorda la sequenza","description": "Memorizza sequenze di caselle e ripeti l’ordine.","area": "memoria"},
  {"id": "duo","title": "Duo","subtitle": "Coppie per associazione","description": "Ricorda le carte e abbina ciascuna figura alla sua parola.","area": "memoria"},
  {"id": "lampo","title": "Lampo","subtitle": "Occhio al dettaglio","description": "Scova l’unico simbolo diverso, griglia dopo griglia.","area": "memoria"},
  {"id": "anagrammi","title": "Anagrammi","subtitle": "Ricomponi le lettere","description": "Riordina le lettere e scopri le parole grazie ai loro indizi.","area": "parole"},
  {"id": "lessico","title": "Lessico","subtitle": "Scova l’intruso","description": "Scegli la parola che non appartiene alla categoria.","area": "parole"},
  {"id": "alfabeto","title": "Alfabeto","subtitle": "Dalla A alla Z","description": "Metti in ordine alfabetico le parole, una alla volta.","area": "parole"}];

export const PLAYABLE = ['sudoku', 'sentiero', 'nonogram', 'eco'];
const KEY = 'bb-matita.v1';
export const pad = n => String(n).padStart(2, '0');
export const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => iso(new Date());
export const addDays = (s, k) => { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + k); return iso(d); };
export const fmt = t => `${Math.floor(t / 60)}:${pad(Math.round(t % 60))}`;
export function seedFrom(text) { let n = 2166136261; for (const c of text) n = Math.imul(n ^ c.charCodeAt(0), 16777619); return n >>> 0; }

function rnd(seed) { let s = seedFrom(seed); return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const BASE = { sudoku: 120, sentiero: 70, nonogram: 95, eco: 60, torri: 150, orbita: 170, circuito: 130, bilancia: 140, mosaico: 110, somma: 80, serie: 100, frazioni: 75, duo: 90, lampo: 55, anagrammi: 105, lessico: 50, alfabeto: 65 };

/** dati di esempio: 5/17 oggi, serie di 4 giorni, un mese e mezzo di storia */
function sample() {
  const t = today(), r = rnd('esempio-' + t), history = {};
  const entry = id => ({ t: Math.round(BASE[id] * (0.6 + r() * 0.9)), mv: 10 + Math.floor(r() * 25), er: r() < 0.6 ? 0 : Math.floor(r() * 3) + 1 });
  history[t] = {};
  [['sudoku', 134], ['eco', 65], ['torri', 182], ['anagrammi', 108], ['sentiero', 58]].forEach(([id, s]) => history[t][id] = { ...entry(id), t: s });
  for (let k = 1; k < 46; k++) {
    const d = addDays(t, -k);
    if (k === 4 || (k > 4 && r() < 0.42)) continue;
    history[d] = {};
    const n = 2 + Math.floor(r() * 7);
    GAMES.map(g => g.id).sort(() => r() - 0.5).slice(0, n).forEach(id => history[d][id] = entry(id));
  }
  return { v: 1, material: 'quadretti', favorites: ['nonogram', 'lampo'], nickname: 'Ospite', history, training: [] };
}
export const state = (() => {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) { if (!s.history[today()]) s.history[today()] = {}; return s; } } catch {}
  return sample();
})();
export function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} }
export const doneToday = id => state.history[today()]?.[id];
export function streak() {
  let k = state.history[today()] && Object.keys(state.history[today()]).length ? 0 : 1, n = 0;
  while (true) { const h = state.history[addDays(today(), -k - n)]; if (h && Object.keys(h).length) n++; else return n; }
}
export function gameStats(id) {
  const daily = Object.entries(state.history).filter(([, h]) => h[id]).map(([d, h]) => ({ d, ...h[id] }));
  const tr = state.training.filter(x => x.id === id);
  const all = [...daily, ...tr], times = all.map(x => x.t);
  let s = 0; for (let k = doneToday(id) ? 0 : 1; state.history[addDays(today(), -k)]?.[id]; k++) s++;
  const last = []; for (let k = 13; k >= 0; k--) { const d = addDays(today(), -k); last.push({ d, t: state.history[d]?.[id]?.t ?? null }); }
  return { played: all.length, best: times.length ? Math.min(...times) : null, avg: times.length ? times.reduce((a, b) => a + b, 0) / times.length : null, streak: s, perfect: all.filter(x => !x.er).length, last };
}
