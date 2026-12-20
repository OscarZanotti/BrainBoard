// Device-only persistence for the prototype. There is deliberately no shared leaderboard.
const PROFILE_KEY = 'brainboard:profile:v1';
const RESULTS_KEY = 'brainboard:results:v1';
const memory = new Map();
const memoryOnly = new Set();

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
function cleanName(value) {
  return String(value ?? '').replace(/\s+/gu, ' ').trim().slice(0, 40) || 'Ospite';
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

export function getResults() {
  const items = read(RESULTS_KEY, []);
  return Array.isArray(items) ? items.filter(item => item && typeof item.gameId === 'string') : [];
}

export function saveResult(result) {
  const items = getResults();
  const moves = Math.max(0, Math.round(validNumber(result.moves)));
  const errors = Math.max(0, Math.round(validNumber(result.errors)));
  const estimatedAccuracy = moves > 0 ? 100 * Math.max(0, moves - errors) / moves : 100;
  const entry = {
    gameId: String(result.gameId),
    date: /^\d{4}-\d{2}-\d{2}$/.test(result.date) ? result.date : dateKey(new Date()),
    mode: result.mode === 'practice' ? 'practice' : 'daily',
    time: Math.max(0, validNumber(result.time)),
    moves,
    errors,
    accuracy: clamp(validNumber(result.accuracy, estimatedAccuracy), 0, 100),
    name: getProfile().name,
    createdAt: new Date().toISOString(),
    id: globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2)
  };
  items.push(entry);
  write(RESULTS_KEY, items);
  return entry;
}

// A separate list for each game, day and play mode. Entries are real attempts on this device.
export function getRanking(gameId, dateOrNull = null, mode = 'daily') {
  return getResults()
    .filter(r => (!gameId || r.gameId === gameId) && (!dateOrNull || r.date === dateOrNull) && r.mode === mode)
    .sort((a, b) => b.accuracy - a.accuracy || a.time - b.time || a.errors - b.errors || a.moves - b.moves || a.createdAt.localeCompare(b.createdAt));
}

export function getStats() {
  const results = getResults();
  const daily = results.filter(r => r.mode === 'daily');
  const dates = new Set(daily.map(r => r.date));
  const day = new Date();
  // Yesterday is still an active streak until today's next challenge is played.
  if (!dates.has(dateKey(day))) day.setDate(day.getDate() - 1);
  let streak = 0;
  while (dates.has(dateKey(day))) {
    streak++;
    day.setDate(day.getDate() - 1);
  }
  return {
    completed: results.length,
    dailyCompleted: daily.length,
    practiceCompleted: results.length - daily.length,
    averageAccuracy: results.length ? results.reduce((sum, r) => sum + r.accuracy, 0) / results.length : null,
    bestTime: results.length ? Math.min(...results.map(r => r.time)) : null,
    totalGames: new Set(results.map(r => r.gameId)).size,
    streak
  };
}
