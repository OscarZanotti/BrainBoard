// Validazione stretta di tutto ciò che arriva dal client.
import { HttpError } from './http.js';
import { COUNTRY_CODES } from './countries.js';
import { DIFFICULTIES, MAX_CHECKS, MAX_HINTS, RULES_VERSION, dailyDifficulty, hintLimit, minPlausibleSeconds, scoreResult } from '../scoring.js';

export const GAME_IDS = Object.freeze(['torri', 'orbita', 'sentiero', 'nonogram', 'sudoku', 'circuito', 'bilancia', 'mosaico',
  'somma', 'serie', 'frazioni', 'eco', 'duo', 'lampo', 'anagrammi', 'lessico', 'alfabeto',
  'corone', 'eclissi', 'riquadri', 'scala', 'filo',
  'codice', 'mine', 'travaso', 'indagine',
  'incastro', 'specchi', 'ponti', 'parcheggio', 'simmetria', 'rotazioni',
  'bersaglio', 'piramide', 'cifrario', 'linea', 'orologi', 'fusione',
  'mappa', 'manca', 'indietro', 'bicchieri', 'scatola', 'racconto', 'ritratto',
  'segreta', 'intreccio', 'cruciverba', 'contrari', 'proverbi']);
export const TERMS_VERSION = '2026-12-21';
export const MAX_RESULTS_PER_SYNC = 200;

/* ---------------- nome utente ---------------- */
const RESERVED = new Set(['admin', 'administrator', 'amministratore', 'root', 'brainboard', 'support', 'supporto', 'help', 'aiuto',
  'staff', 'mod', 'moderator', 'moderatore', 'system', 'sistema', 'api', 'null', 'undefined', 'anonymous', 'anonimo', 'ospite', 'guest',
  'official', 'ufficiale', 'team', 'security', 'sicurezza', 'privacy', 'legal', 'legale', 'owner', 'titolare', 'google', 'apple',
  'cloudflare', 'info', 'contact', 'contatti', 'me', 'account', 'login', 'logout', 'signin', 'signup', 'settings', 'profilo',
  'profile', 'webmaster', 'postmaster', 'abuse', 'noreply', 'claude', 'anthropic']);
const RESERVED_PARTS = ['brainboard', 'admin', 'moderat', 'official', 'ufficiale'];
// parole offensive evidenti (italiano e inglese); non è una moderazione completa
const OFFENSIVE = ['cazzo', 'merda', 'puttan', 'troia', 'stronz', 'vaffanculo', 'fanculo', 'culattone', 'frocio', 'ricchione',
  'nigger', 'nigga', 'fuck', 'shit', 'bitch', 'cunt', 'whore', 'faggot', 'retard', 'porcodio', 'diporco', 'dioporco', 'dioboia',
  'porcamadonna', 'madonnaputtana', 'coglion', 'minchia', 'zoccola', 'hitler', 'pedofil', 'mussolini', 'kkk'];
const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', 9: 'g' };

/** restituisce il nome utente normalizzato (minuscolo) o lancia HttpError(400, codice) */
export function checkUsername(value) {
  if (typeof value !== 'string') throw new HttpError(400, 'username_invalid');
  const name = value.trim().toLowerCase();
  if (!/^[a-z0-9](?:[a-z0-9_.]{1,18})[a-z0-9]$/.test(name) || /[_.]{2}/.test(name)) throw new HttpError(400, 'username_invalid');
  const bare = name.replace(/[_.]/g, ''), noDigits = bare.replace(/\d+/g, '');
  if (RESERVED.has(name) || RESERVED.has(bare) || RESERVED.has(noDigits) || RESERVED_PARTS.some(p => bare.includes(p))) throw new HttpError(400, 'username_reserved');
  const plain = bare.replace(/[0-9]/g, d => LEET[d] ?? d);
  if (OFFENSIVE.some(w => plain.includes(w) || bare.includes(w))) throw new HttpError(400, 'username_reserved');
  return name;
}

/* ---------------- Paese (facoltativo) ---------------- */
/** null = "preferisco non dirlo"; altrimenti un codice ISO 3166-1 alpha-2 assegnato (maiuscolo) */
export function checkCountry(value) {
  if (value === null) return null;
  if (typeof value !== 'string' || !/^[A-Za-z]{2}$/.test(value) || !COUNTRY_CODES.includes(value.toUpperCase())) throw new HttpError(400, 'country_invalid');
  return value.toUpperCase();
}

/* ---------------- date ---------------- */
const pad = n => String(n).padStart(2, '0');
export const dayKey = d => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
export function validDay(text) {
  if (typeof text !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const d = new Date(text + 'T12:00:00Z');
  return Number.isFinite(+d) && dayKey(d) === text;
}
export const MIN_DAY = '2020-01-01';
const MIN_INSTANT = Date.parse('2020-01-01T00:00:00Z');

/* ---------------- risultati ---------------- */
const isInt = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;
const isNum = (n, lo, hi) => typeof n === 'number' && Number.isFinite(n) && n >= lo && n <= hi;

/** valida un risultato; restituisce { ok:true, row } oppure { ok:false, id, reason } */
export function checkResult(item, now = new Date()) {
  const id = typeof item?.id === 'string' ? item.id : null;
  const bad = reason => ({ ok: false, id: id && id.length <= 80 ? id : null, reason });
  if (!item || typeof item !== 'object' || Array.isArray(item)) return bad('invalid');
  if (!id || !/^[A-Za-z0-9_-]{1,80}$/.test(id)) return bad('id');
  if (!GAME_IDS.includes(item.gameId)) return bad('gameId');
  if (item.mode !== 'daily' && item.mode !== 'practice') return bad('mode');
  // campi della Chalk Edition: facoltativi per compatibilità (assenti = risultato precedente)
  const rulesVersion = item.rulesVersion === undefined ? 1 : item.rulesVersion;
  const scoringVersion = item.scoringVersion === undefined ? 0 : item.scoringVersion;
  const hints = item.hints === undefined ? 0 : item.hints, checks = item.checks === undefined ? 0 : item.checks;
  if (rulesVersion !== 1 && rulesVersion !== RULES_VERSION) return bad('rulesVersion');
  if (![0, 1, 2].includes(scoringVersion) || (scoringVersion === 2 && rulesVersion !== RULES_VERSION)) return bad('scoringVersion');
  if (!DIFFICULTIES.includes(item.difficulty)) return bad('difficulty');
  if (rulesVersion === 1 && !['easy', 'normal', 'hard'].includes(item.difficulty)) return bad('difficulty'); // i livelli nuovi esistono solo con le regole Chalk
  // v0.7: la sfida ha il livello del giorno; 'normal' resta valido per le partite giocate con una versione precedente
  if (item.mode === 'daily' && item.difficulty !== 'normal' && (rulesVersion === 1 || item.difficulty !== dailyDifficulty(item.gameId, item.date))) return bad('difficulty');
  if (!isInt(hints, 0, scoringVersion === 2 ? MAX_HINTS : hintLimit(item.gameId)) || !isInt(checks, 0, MAX_CHECKS)) return bad('assists');
  const maxDay = dayKey(new Date(now.getTime() + 86400000));
  if (!validDay(item.date) || item.date < MIN_DAY || item.date > maxDay) return bad('date');
  if (!isNum(item.time, 1, 86400)) return bad('time');
  if (!isInt(item.moves, 0, 10000) || !isInt(item.errors, 0, 10000)) return bad('moves');
  if (!isNum(item.accuracy, 0, 100)) return bad('accuracy');
  if (rulesVersion === RULES_VERSION) {
    // plausibilità (non anti-imbroglio): tempo minimo per gioco e livello, correttezza coerente con mosse ed errori
    if (item.time < minPlausibleSeconds(item.gameId, item.difficulty, item.moves)) return bad('time');
    const expected = item.moves ? Math.max(0, Math.round((item.moves - item.errors) * 100 / item.moves)) : item.errors ? 0 : 100;
    if (Math.abs(item.accuracy - expected) > 1) return bad('accuracy');
  }
  const created = typeof item.createdAt === 'string' && item.createdAt.length <= 40 ? Date.parse(item.createdAt) : NaN;
  if (!Number.isFinite(created) || created < MIN_INSTANT || created > now.getTime() + 86400000) return bad('createdAt');
  const row = {
    id, gameId: item.gameId, date: item.date, mode: item.mode, difficulty: item.difficulty,
    time: Math.round(item.time * 1000) / 1000, moves: item.moves, errors: item.errors,
    accuracy: Math.round(item.accuracy), hints, checks, scoringVersion, rulesVersion, createdAt: new Date(created).toISOString(),
  };
  // il punteggio inviato dal client (se c'è) è ignorato: lo calcola il server
  row.score = serverScore(row);
  return { ok: true, row };
}
export function serverScore(r) {
  return scoreResult({ gameId: r.gameId, difficulty: r.difficulty, time: r.time, errors: r.errors, accuracy: r.accuracy, hints: r.hints, checks: r.checks, scoringVersion: r.scoringVersion },
    { legacy: r.scoringVersion === 0 }).score;
}

/* ---------------- impostazioni (stessi campi di localStorage) ---------------- */
const BOOL = ['motion', 'sound', 'music', 'haptics'];
const ENUMS = { theme: ['sage', 'lavender', 'sand', 'ocean', 'rose'], material: ['chalk', 'quadretti', 'avorio', 'puntini'] }; // quadretti/avorio/puntini: valori v0.4, il client li riporta a chalk
const COLORS = ['background', 'pieces'];
const UNIT = ['volume', 'musicVolume'];

/** normalizza le impostazioni; campi sconosciuti scartati, tipi sbagliati rifiutati */
export function checkSettings(raw, now = new Date()) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new HttpError(400, 'settings_invalid');
  const out = {};
  for (const k of BOOL) if (k in raw) { if (typeof raw[k] !== 'boolean') throw new HttpError(400, 'settings_invalid'); out[k] = raw[k]; }
  for (const [k, list] of Object.entries(ENUMS)) if (k in raw) { if (!list.includes(raw[k])) throw new HttpError(400, 'settings_invalid'); out[k] = raw[k]; }
  for (const k of COLORS) if (k in raw) {
    if (raw[k] !== null && !(typeof raw[k] === 'string' && /^#[0-9a-f]{6}$/i.test(raw[k]))) throw new HttpError(400, 'settings_invalid');
    out[k] = raw[k] && raw[k].toLowerCase();
  }
  for (const k of UNIT) if (k in raw) { if (!isNum(raw[k], 0, 1)) throw new HttpError(400, 'settings_invalid'); out[k] = raw[k]; }
  if ('favorites' in raw) {
    const f = raw.favorites;
    if (!Array.isArray(f) || f.length > GAME_IDS.length || !f.every(x => GAME_IDS.includes(x))) throw new HttpError(400, 'settings_invalid');
    out.favorites = [...new Set(f)];
  }
  const at = typeof raw.updatedAt === 'string' && raw.updatedAt.length <= 40 ? Date.parse(raw.updatedAt) : NaN;
  if (!Number.isFinite(at) || at < MIN_INSTANT) throw new HttpError(400, 'settings_invalid');
  // un orologio del client nel futuro non deve "bloccare" le impostazioni: si limita all'istante attuale
  out.updatedAt = new Date(Math.min(at, now.getTime())).toISOString();
  return out;
}
