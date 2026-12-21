import {DIFFICULTIES, MAX_CHECKS, hintLimit, scoreResult} from './scoring.js';
export {DIFFICULTIES};
// Offline-first persistence. Legacy keys remain the guest namespace; verified
// account caches use separate keys. A cookie/session is never stored here.
const PROFILE_KEY = 'brainboard:profile:v1';
const RESULTS_KEY = 'brainboard:results:v1';
const SETTINGS_KEY = 'brainboard:settings:v1';
const memory = new Map();
const memoryOnly = new Set();
const ACTIVE_KEY = 'brainboard:account:active:v1';
const accountId = id => typeof id === 'string' && /^[a-f0-9-]{36}$/i.test(id) ? id : null;
let scope = accountId(read(ACTIVE_KEY, null));
let onChange = () => {};
export const getAccountScope = () => scope;
export const setDataChangeListener = fn => { onChange = typeof fn === 'function' ? fn : () => {}; };
function dataKey(key, id=scope) { return id ? key + ':account:' + id : key; }
function metaKey(id=scope) { return 'brainboard:sync:v1:' + id; }
export function getSyncMeta() {
  const m = scope ? read(metaKey(), {}) : {};
  return { resultsDirty: m?.resultsDirty === true, settingsPatch: m?.settingsPatch || {} };
}
function markDirty(kind, patch={}) {
  if (!scope) return;
  const meta = getSyncMeta();
  if (kind === 'results') meta.resultsDirty = true;
  if (kind === 'settings') meta.settingsPatch = {...meta.settingsPatch,...patch};
  write(metaKey(), meta);
  onChange();
}
function remove(key) {
  memory.delete(key);
  try { globalThis.localStorage?.removeItem(key); memoryOnly.delete(key); }
  catch { memoryOnly.add(key); }
}
export function activateAccount(id, name) {
  if (!accountId(id)) throw new TypeError('Invalid account id');
  scope = id; write(ACTIVE_KEY,id);
  write(dataKey(PROFILE_KEY), {name:cleanName(name)});
}
export function leaveAccount({erase=false}={}) {
  const id=scope; scope=null; remove(ACTIVE_KEY);
  if (id && erase) for (const key of [dataKey(PROFILE_KEY,id),dataKey(SETTINGS_KEY,id),dataKey(RESULTS_KEY,id),metaKey(id)]) remove(key);
}
export function getGuestResults() {
  const raw=read(RESULTS_KEY,[]);
  return Array.isArray(raw)?raw.map(normalizeResult).filter(Boolean):[];
}
export function importGuestResults() {
  if (!scope) return 0;
  const original=getResults(), items=new Map(original.map(r=>[r.id,r]));
  const daily=new Set(original.filter(r=>r.mode==='daily').map(r=>r.gameId+'|'+r.date));
  for (const r of getGuestResults()) {
    const key=r.gameId+'|'+r.date;
    if(items.has(r.id)||(r.mode==='daily'&&daily.has(key))) continue;
    items.set(r.id,{...r,name:getProfile().name}); if(r.mode==='daily')daily.add(key);
  }
  write(dataKey(RESULTS_KEY),[...items.values()]); markDirty('results');
  return items.size-original.length;
}
// Apply only a response for the still-active account. Preserve edits and
// results written while a request was in flight; never overwrite the guest.
export function applyCloudSnapshot(id, remote, sent, name) {
  if (scope!==id || !Array.isArray(remote?.results)) return false;
  const meta=getSyncMeta(), local=getResults();
  const sentIds=new Set(sent.results.map(r=>r.id));
  const remoteIds=new Set(remote.results.map(r=>r.id));
  const unsent=local.filter(r=>!sentIds.has(r.id)&&!remoteIds.has(r.id));
  const patch={...meta.settingsPatch};
  for (const [k,v] of Object.entries(sent.settingsPatch)) if (JSON.stringify(patch[k])===JSON.stringify(v)) delete patch[k];
  write(dataKey(RESULTS_KEY), [...remote.results.map(r=>({...r,name})),...unsent].map(normalizeResult).filter(Boolean));
  write(dataKey(SETTINGS_KEY), normalizeSettings({...remote.settings,...patch}));
  write(dataKey(PROFILE_KEY),{name:cleanName(name)});
  write(metaKey(),{resultsDirty:unsent.length>0,settingsPatch:patch});
  return true;
}


export const THEMES = Object.freeze(['sage', 'lavender', 'sand', 'ocean', 'rose']);
// v0.4: materiale del quaderno (carta e strumento). I campi theme/background/pieces
// della v0.3 restano normalizzati e salvati per compatibilità, ma la shell non li usa più.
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

export function getSettings() {
  return normalizeSettings(read(dataKey(SETTINGS_KEY), null));
}
export function setSettings(patch) {
  const settings = normalizeSettings({...getSettings(), ...(patch && typeof patch === 'object' ? patch : {})});
  write(dataKey(SETTINGS_KEY), settings);
  markDirty('settings', Object.fromEntries(Object.keys(patch || {}).filter(k => Object.hasOwn(settings,k)).map(k=>[k,settings[k]])));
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

export function getProfile() {
  const profile = read(dataKey(PROFILE_KEY), null);
  return { name: cleanName(profile?.name) };
}
export function setProfile(name) {
  const profile = { name: cleanName(name) };
  write(dataKey(PROFILE_KEY), profile);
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
  const record = {
    gameId: item.gameId, date, mode: item.mode === 'practice' ? 'practice' : 'daily',
    difficulty: cleanDifficulty(item.difficulty),
    time: Math.max(0, validNumber(item.time)),
    moves, errors,
    accuracy: clamp(validNumber(item.accuracy, estimatedAccuracy), 0, 100),
    name: cleanName(item.name), createdAt,
    id: typeof item.id === 'string' && item.id ? item.id : 'legacy-' + [item.gameId,date,Date.parse(createdAt)].join('-'),
    hints: clamp(Math.round(validNumber(item.hints)),0,hintLimit(item.gameId)),
    checks: clamp(Math.round(validNumber(item.checks)),0,MAX_CHECKS),
    scoringVersion: item.scoringVersion === 1 ? 1 : 0
  };
  return {...record, ...scoreResult(record,{legacy:record.scoringVersion!==1})};
}

export function getResults() {
  const items = read(dataKey(RESULTS_KEY), []);
  return Array.isArray(items) ? items.map(normalizeResult).filter(Boolean) : [];
}

export function saveResult(result) {
  const items = getResults();
  const entry = normalizeResult({
    ...result,
    gameId: cleanId(result.gameId),
    date: cleanDate(result.date, dateKey(new Date())),
    name: getProfile().name,
    createdAt: new Date().toISOString(),
    id: globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2)
  });
  if (!entry) throw new TypeError('Invalid game result');
  items.push(entry);
  write(dataKey(RESULTS_KEY), items);
  markDirty('results');
  return entry;
}

// A separate list for each game, day, play mode and optional difficulty.
// Rankings and analytics operate on this device only.
export function getRanking(gameId, dateOrNull = null, mode = 'daily', difficultyOrNull = null) {
  return getResults()
    .filter(r => (!gameId || r.gameId === gameId) && (!dateOrNull || r.date === dateOrNull)
      && r.mode === mode && (!DIFFICULTIES.includes(difficultyOrNull) || r.difficulty === difficultyOrNull))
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
  let totalTime = 0, totalAccuracy = 0, totalMoves = 0, totalErrors = 0, totalScore = 0, bestScore = 0;
  let bestTime = null, dailyCompleted = 0;
  const games = new Set(), days = new Set();
  for (const r of results) {
    totalTime += r.time; totalAccuracy += r.accuracy; totalScore += r.score||0; bestScore=Math.max(bestScore,r.score||0);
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
    totalTime, totalMoves, totalErrors, bestTime, totalScore, bestScore, averageScore: average(totalScore),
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
