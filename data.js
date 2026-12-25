import {DIFFICULTIES, MAX_CHECKS, MAX_HINTS, RULES_VERSION, SCORING_VERSION, hintLimit, scoreResult} from './scoring.js';
export {DIFFICULTIES, RULES_VERSION};
// Persistenza sul dispositivo (fonte primaria, offline-first). Le chiavi v1 sono quelle della v0.2:
// la cronologia esistente resta. Con un account, sync.js ne invia una copia al server.
const PROFILE_KEY = 'brainboard:profile:v1';
const RESULTS_KEY = 'brainboard:results:v1';
const SETTINGS_KEY = 'brainboard:settings:v1';
const memory = new Map();
const memoryOnly = new Set();
// v0.5: avvisi per la sincronizzazione facoltativa (sync.js). Un errore di un ascoltatore non blocca mai il gioco.
const listeners = new Set();
export function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); }
function emit(event) { for (const fn of listeners) { try { fn(event); } catch (e) { console.warn('sync listener', e); } } }

export const THEMES = Object.freeze(['sage', 'lavender', 'sand', 'ocean', 'rose']);
// Chalk Edition: un solo materiale, la lavagna. I vecchi valori (quadretti, avorio, puntini)
// sono normalizzati a 'chalk'; theme/background/pieces della v0.3 restano per compatibilità.
export const MATERIAL_IDS = Object.freeze(['chalk']);
export const DEFAULT_SETTINGS = Object.freeze({
  theme: 'sage', background: null, pieces: null, material: 'chalk', motion: true, sound: true, haptics: false,
  music: false, volume: .65, musicVolume: .35, favorites: Object.freeze([])
});

function read(key, fallback) {
  try {
    const raw = memoryOnly.has(key)
      ? memory.get(key)
      : globalThis.localStorage?.getItem(key) ?? memory.get(key);
    return raw == null ? fallback : JSON.parse(raw);
  } catch {
    try { return JSON.parse(memory.get(key) ?? 'null') ?? fallback; } catch { return fallback; }
  }
}

function write(key, value) {
  const serialized = JSON.stringify(value);
  memory.set(key, serialized);
  try {
    globalThis.localStorage?.setItem(key, serialized);
    memoryOnly.delete(key);
  } catch {
    // The session remains playable even if storage is unavailable or full.
    memoryOnly.add(key);
  }
}

const clamp = (n, low, high) => Math.min(high, Math.max(low, n));
function validNumber(n, fallback = 0) {
  return typeof n === 'number' && Number.isFinite(n) ? n : fallback;
}
function dateKey(date) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}
function cleanDate(value, fallback = null) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return fallback;
  const parsed = new Date(value + 'T12:00:00');
  return Number.isFinite(+parsed) && dateKey(parsed) === value ? value : fallback;
}
function cleanName(value) {
  return String(value ?? '').replace(/\s+/gu, ' ').trim().slice(0, 40) || 'Ospite';
}
function cleanId(value) {
  return typeof value === 'string' && /^[a-z\d][a-z\d_-]{0,63}$/i.test(value) ? value : null;
}
function cleanColor(value) {
  if (typeof value !== 'string') return null;
  if (/^#[0-9a-f]{6}$/i.test(value)) return value.toLowerCase();
  if (/^#[0-9a-f]{3}$/i.test(value)) return '#' + [...value.slice(1).toLowerCase()].map(c => c + c).join('');
  return null;
}
function cleanDifficulty(value) {
  return DIFFICULTIES.includes(value) ? value : 'normal';
}
function cleanFavorites(value) {
  return Array.isArray(value) ? [...new Set(value.map(cleanId).filter(Boolean))] : [];
}
function normalizeSettings(raw) {
  const boolean = (key) => typeof raw?.[key] === 'boolean' ? raw[key] : DEFAULT_SETTINGS[key];
  return {
    theme: THEMES.includes(raw?.theme) ? raw.theme : DEFAULT_SETTINGS.theme,
    background: cleanColor(raw?.background),
    pieces: cleanColor(raw?.pieces),
    material: MATERIAL_IDS.includes(raw?.material) ? raw.material : DEFAULT_SETTINGS.material,
    motion: boolean('motion'), sound: boolean('sound'), music: boolean('music'), haptics: boolean('haptics'),
    volume: clamp(validNumber(raw?.volume, DEFAULT_SETTINGS.volume), 0, 1),
    musicVolume: clamp(validNumber(raw?.musicVolume, DEFAULT_SETTINGS.musicVolume), 0, 1),
    favorites: cleanFavorites(raw?.favorites)
  };
}

// Lettura già normalizzata, tenuta in memoria finché il testo salvato non cambia (anche da un'altra scheda):
// con mesi di partite rileggere e ricalcolare tutto a ogni pagina è il lavoro più pesante della shell.
const parsed = new Map();
function cached(key, build) {
  let raw;
  try { raw = memoryOnly.has(key) ? memory.get(key) : globalThis.localStorage?.getItem(key) ?? memory.get(key); } catch { raw = memory.get(key); }
  const hit = parsed.get(key);
  if (hit && hit.raw === raw) return hit.value;
  const value = build();
  parsed.set(key, {raw, value});
  return value;
}

export function getSettings() {
  const s = cached(SETTINGS_KEY, () => normalizeSettings(read(SETTINGS_KEY, null)));
  return {...s, favorites: [...s.favorites]};
}
export function setSettings(patch, options = {}) {
  const settings = normalizeSettings({...getSettings(), ...(patch && typeof patch === 'object' ? patch : {})});
  write(SETTINGS_KEY, settings);
  emit({type: 'settings', source: options.source || 'local'});
  return settings;
}
export function getFavorites() {
  return getSettings().favorites;
}
export function setFavorite(gameId, enabled = true) {
  const id = cleanId(gameId), favorites = getFavorites();
  if (!id) return favorites;
  const next = enabled ? [...new Set([...favorites, id])] : favorites.filter(value => value !== id);
  return setSettings({favorites: next}).favorites;
}
export function toggleFavorite(gameId) {
  return setFavorite(gameId, !getFavorites().includes(gameId));
}

// v0.5: «Cancella i dati da questo dispositivo». Rimuove SOLO le chiavi brainboard:* (risultati, impostazioni,
// profilo, coda di sincronizzazione…) da localStorage e dalla memoria di riserva; le altre chiavi del sito restano.
const KNOWN_KEYS = [PROFILE_KEY, RESULTS_KEY, SETTINGS_KEY, 'brainboard:sync:v1'];
export function clearDeviceData() {
  const keys = new Set(KNOWN_KEYS);
  for (const k of memory.keys()) if (k.startsWith('brainboard:')) keys.add(k);
  const storage = globalThis.localStorage;
  try {
    const n = Number(storage?.length) || 0;
    for (let i = 0; i < n; i++) { const k = storage.key?.(i); if (typeof k === 'string' && k.startsWith('brainboard:')) keys.add(k); }
  } catch { /* storage non enumerabile: bastano le chiavi note */ }
  for (const k of keys) {
    memory.delete(k); memoryOnly.delete(k);
    try { storage?.removeItem?.(k); } catch { /* storage bloccato */ }
  }
  emit({type: 'cleared'});
  return [...keys].sort();
}

export function getProfile() {
  const profile = read(PROFILE_KEY, null);
  return { name: cleanName(profile?.name) };
}
export function setProfile(name) {
  const profile = { name: cleanName(name) };
  write(PROFILE_KEY, profile);
  return profile;
}

function normalizeResult(item) {
  if (!item || !cleanId(item.gameId)) return null;
  const date = cleanDate(item.date);
  if (!date) return null;
  const moves = Math.max(0, Math.round(validNumber(item.moves)));
  const errors = Math.max(0, Math.round(validNumber(item.errors)));
  const estimatedAccuracy = moves > 0 ? 100 * Math.max(0, moves - errors) / moves : errors > 0 ? 0 : 100;
  const createdAt = typeof item.createdAt === 'string' && Number.isFinite(Date.parse(item.createdAt))
    ? item.createdAt
    : new Date(date + 'T12:00:00').toISOString();
  const scoringVersion = [1, 2].includes(item.scoringVersion) ? item.scoringVersion : 0;
  const record = {
    gameId: item.gameId, date, mode: item.mode === 'practice' ? 'practice' : 'daily',
    difficulty: cleanDifficulty(item.difficulty),
    time: Math.max(0, validNumber(item.time)),
    moves, errors,
    accuracy: clamp(validNumber(item.accuracy, estimatedAccuracy), 0, 100),
    name: cleanName(item.name), createdAt,
    id: typeof item.id === 'string' && item.id ? item.id : 'legacy-' + [item.gameId,date,Date.parse(createdAt)].join('-'),
    // Chalk Edition: indizi e verifiche usati; versione della formula del punteggio (0 = risultato
    // precedente, senza bonus non documentabili) e delle regole (1 = prima della Chalk Edition, 2 = Chalk).
    hints: clamp(Math.round(validNumber(item.hints)), 0, scoringVersion === 2 ? MAX_HINTS : hintLimit(item.gameId)),
    checks: clamp(Math.round(validNumber(item.checks)), 0, MAX_CHECKS),
    scoringVersion,
    rulesVersion: item.rulesVersion === RULES_VERSION ? RULES_VERSION : 1
  };
  // Il punteggio è sempre ricalcolato dai dati della partita, mai letto dal dato salvato.
  // (score + composizione, diversa per ogni scoringVersion, mostrata nella pagina del risultato)
  return {...record, ...scoreResult(record, {legacy: record.scoringVersion === 0})};
}

export function getResults() {
  return cached(RESULTS_KEY, () => {
    const items = read(RESULTS_KEY, []);
    return Array.isArray(items) ? items.map(normalizeResult).filter(Boolean) : [];
  }).slice();
}

export function saveResult(result) {
  const items = getResults();
  const entry = normalizeResult({
    ...result,
    gameId: cleanId(result.gameId),
    date: cleanDate(result.date, dateKey(new Date())),
    name: getProfile().name,
    rulesVersion: RULES_VERSION, scoringVersion: SCORING_VERSION, // una partita nuova usa sempre regole e punteggio attuali
    createdAt: new Date().toISOString(),
    id: globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2)
  });
  if (!entry) throw new TypeError('Invalid game result');
  items.push(entry);
  write(RESULTS_KEY, items);
  emit({type: 'result', result: entry});
  return entry;
}

// v0.5: unisce i risultati arrivati dal server (unione per id, nessuna cancellazione).
// Un id già presente cambia solo la modalità, se il server l'ha corretta (seconda sfida giornaliera → allenamento).
export function mergeResults(incoming) {
  if (!Array.isArray(incoming) || !incoming.length) return {added: 0, updated: 0};
  const items = getResults(), byId = new Map(items.map(r => [r.id, r]));
  const name = getProfile().name;
  let added = 0, updated = 0;
  for (const raw of incoming) {
    if (!raw || typeof raw.id !== 'string') continue;
    const known = byId.get(raw.id);
    if (known) {
      if ((raw.mode === 'daily' || raw.mode === 'practice') && known.mode !== raw.mode) { const next = {...known, mode: raw.mode}; items[items.indexOf(known)] = next; byId.set(next.id, next); updated++; }
      continue;
    }
    const entry = normalizeResult({...raw, name});
    if (!entry) continue;
    items.push(entry); byId.set(entry.id, entry); added++;
  }
  if (added || updated) { write(RESULTS_KEY, items); emit({type: 'merge', added, updated}); }
  return {added, updated};
}

// A separate list for each game, day, play mode and optional difficulty.
// Rankings and analytics operate on this device only. Records compare only results
// played with the same rules (rulesVersion): pre-Chalk results are kept but ranked apart.
/** partita confrontabile con quelle di oggi: stesse regole e stesso sistema di punteggio */
export const isCurrent = r => r.rulesVersion === RULES_VERSION && r.scoringVersion === SCORING_VERSION;
export function getRanking(gameId, dateOrNull = null, mode = 'daily', difficultyOrNull = null, rulesVersion = RULES_VERSION) {
  return getResults()
    .filter(r => (!gameId || r.gameId === gameId) && (!dateOrNull || r.date === dateOrNull)
      && r.mode === mode && (!DIFFICULTIES.includes(difficultyOrNull) || r.difficulty === difficultyOrNull)
      && (rulesVersion === 'all' || (rulesVersion === RULES_VERSION ? isCurrent(r) : r.rulesVersion === rulesVersion)))
    .sort((a, b) => b.score - a.score || b.accuracy - a.accuracy || a.time - b.time || a.errors - b.errors || a.moves - b.moves || a.createdAt.localeCompare(b.createdAt));
}

// The calendar challenge date and the actual play date differ for archived
// puzzles. Backfilling several past challenges on one day must not inflate a
// player's streak or activity chart.
export function getPlayedDate(result) {
  const played = new Date(result.createdAt);
  return Number.isFinite(+played) ? dateKey(played) : result.date;
}

export function filterResults(results, filters = {}) {
  const { mode = 'all', difficulty = 'all', period = 'all', now = new Date() } = filters;
  const end = dateKey(now);
  const startDay = new Date(now);
  if (period === 'week') startDay.setDate(startDay.getDate() - 6);
  else if (period === 'month') startDay.setDate(startDay.getDate() - 29);
  const start = dateKey(startDay);
  return results.filter(r => {
    if (['practice','daily'].includes(mode) && r.mode !== mode) return false;
    if (DIFFICULTIES.includes(difficulty) && r.difficulty !== difficulty) return false;
    if (period === 'week' || period === 'month') {
      const played = getPlayedDate(r);
      return played >= start && played <= end;
    }
    return true;
  });
}

export function summarizeResults(results) {
  let totalTime = 0, totalAccuracy = 0, totalMoves = 0, totalErrors = 0;
  let totalScore = 0, scored = 0, bestScore = null; // punti: solo partite con il sistema attuale
  let bestTime = null, dailyCompleted = 0;
  const games = new Set(), days = new Set();
  for (const r of results) {
    totalTime += r.time; totalAccuracy += r.accuracy; 
    if (r.scoringVersion === SCORING_VERSION) { scored++; totalScore += r.score; bestScore = Math.max(bestScore ?? 0, r.score); }
    totalMoves += r.moves; totalErrors += r.errors;
    if (bestTime === null || r.time < bestTime) bestTime = r.time;
    if (r.mode === 'daily') dailyCompleted++;
    games.add(r.gameId);
    days.add(getPlayedDate(r));
  }
  const n = results.length;
  const average = total => n ? total / n : null;
  return {
    completed: n, dailyCompleted, practiceCompleted: n - dailyCompleted,
    averageAccuracy: average(totalAccuracy), averageTime: average(totalTime),
    averageMoves: average(totalMoves), averageErrors: average(totalErrors),
    totalTime, totalMoves, totalErrors, bestTime, totalScore, bestScore, averageScore: scored ? totalScore / scored : null,
    totalGames: games.size, daysPlayed: days.size
  };
}

export function getStreak(results = getResults(), now = new Date()) {
  const dates = new Set(results.filter(r => r.mode === 'daily').map(getPlayedDate));
  const day = new Date(now);
  // Yesterday is still an active streak until today's next challenge is played.
  if (!dates.has(dateKey(day))) day.setDate(day.getDate() - 1);
  let streak = 0;
  while (dates.has(dateKey(day))) {
    streak++;
    day.setDate(day.getDate() - 1);
  }
  return streak;
}

export function getStats(filters = {}) {
  const all = getResults();
  return {...summarizeResults(filterResults(all, filters)), streak: getStreak(all, filters.now)};
}

export function getAnalytics(categories, filters = {}) {
  const all = getResults();
  const gameIds = new Set(categories.flatMap(c => c.games.map(g => g.id)));
  const resultRows = filterResults(all, filters).filter(r => gameIds.has(r.gameId));
  const now = filters.now ?? new Date();
  const summary = {...summarizeResults(resultRows), streak: getStreak(all, now)};
  const groups = categories.map(category => {
    const byGame = category.games.map(game => ({
      id: game.id, title: game.title,
      ...summarizeResults(resultRows.filter(r => r.gameId === game.id))
    }));
    const ids = new Set(byGame.map(g => g.id));
    return {
      id: category.id, title: category.title, gameCount: byGame.length,
      ...summarizeResults(resultRows.filter(r => ids.has(r.gameId))),
      games: byGame
    };
  });
  // Seven play dates, in chronological order, respecting the supplied filters.
  const activity = Array.from({length: 7}, (_, i) => {
    const day = new Date(now);
    day.setDate(day.getDate() - (6 - i));
    const date = dateKey(day);
    return {date, completed: resultRows.filter(r => getPlayedDate(r) === date).length};
  });
  const recent = resultRows.slice().sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)).slice(0, 8);
  return {summary, groups, activity, recent};
}
