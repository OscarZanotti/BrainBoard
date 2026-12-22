// BrainBoard v0.6 (Chalk + account) — account facoltativo e sincronizzazione offline-first.
// Il dispositivo resta la fonte primaria: ogni partita è già salvata in localStorage da data.js; qui si tiene solo
// una coda di id da inviare (brainboard:sync:v1) e lo stato dell'account. Nessun errore di rete blocca il gioco.
// Specifica: docs/backend.md §6.
import { getResults, getSettings, setSettings, mergeResults, subscribe } from './data.js';

export const SYNC_KEY = 'brainboard:sync:v1';
export const TERMS_VERSION = '2026-12-21';
export const USERNAME_RE = /^[a-z0-9](?:[a-z0-9_.]{1,18})[a-z0-9]$/;
const BATCH = 100, ME_TTL = 15000, RETRY_MS = 60000, DEBOUNCE_MS = 1500;
const SETTING_KEYS = ['theme', 'background', 'pieces', 'material', 'motion', 'sound', 'music', 'haptics', 'volume', 'musicVolume', 'favorites'];

let gameIds = [], onChange = () => {}, started = false, inflight = null, pushTimer = 0, retryTimer = 0, meAt = 0, healthAsked = false;
const view = { available: null, user: null, pending: false, status: 'idle', lastSync: null, queued: 0, guestOffer: 0 };
let lastSnapshot = '';

/* ---------------- stato persistente ---------------- */
function blank() { return { v: 1, linked: null, queue: [], guest: [], cursor: 0, settingsAt: null, settingsSentAt: null, lastSync: null }; }
export function loadState() {
  try {
    const s = JSON.parse(globalThis.localStorage?.getItem(SYNC_KEY) || 'null');
    if (!s || s.v !== 1) return blank();
    return {
      ...blank(),
      linked: typeof s.linked === 'string' ? s.linked : null,
      queue: Array.isArray(s.queue) ? [...new Set(s.queue.filter(x => typeof x === 'string'))] : [],
      guest: Array.isArray(s.guest) ? [...new Set(s.guest.filter(x => typeof x === 'string'))] : [],
      cursor: Number.isSafeInteger(s.cursor) && s.cursor >= 0 ? s.cursor : 0,
      settingsAt: typeof s.settingsAt === 'string' ? s.settingsAt : null,
      settingsSentAt: typeof s.settingsSentAt === 'string' ? s.settingsSentAt : null,
      lastSync: typeof s.lastSync === 'string' ? s.lastSync : null,
    };
  } catch { return blank(); }
}
function saveState(s) { try { globalThis.localStorage?.setItem(SYNC_KEY, JSON.stringify(s)); } catch { /* storage pieno o bloccato: si riproverà */ } }
function update(fn) { const s = loadState(); fn(s); saveState(s); return s; }

/* ---------------- rete ---------------- */
function apiUrl(path) {
  const base = globalThis.document?.baseURI;
  if (typeof base !== 'string' || !/^https?:/.test(base)) return null;
  return new URL(path, base).toString();
}
class ApiError extends Error { constructor(status, code, data) { super(code || 'http_' + status); this.status = status; this.code = code; this.data = data; } }
async function call(method, path, body) {
  const url = apiUrl(path);
  if (!url || typeof globalThis.fetch !== 'function') throw new ApiError(0, 'offline');
  let res;
  try {
    res = await fetch(url, {
      method, credentials: 'same-origin', cache: 'no-store',
      headers: body === undefined ? { Accept: 'application/json' } : { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch { throw new ApiError(0, 'offline'); }
  let data = null;
  try { data = await res.json(); } catch { /* risposta non JSON (es. hosting statico senza API) */ }
  if (!res.ok) throw new ApiError(res.status, data?.error, data);
  if (!data || typeof data !== 'object') throw new ApiError(res.status, 'bad_response');
  return data;
}

/* ---------------- vista per la UI ---------------- */
function changed(kind) {
  view.queued = loadState().queue.length;
  view.guestOffer = view.user ? guestCount() : 0;
  view.lastSync = loadState().lastSync;
  const snap = JSON.stringify(view);
  if (kind === 'state' && snap === lastSnapshot) return;
  lastSnapshot = snap;
  try { onChange(kind, account()); } catch (e) { console.warn('account view', e); }
}
/** istantanea per la UI: available (null = non ancora noto), user, pending, status, lastSync, queued */
export function account() { return { ...view, user: view.user && { ...view.user } }; }

/* ---------------- avvio ---------------- */
export function initSync(options = {}) {
  gameIds = Array.isArray(options.gameIds) ? options.gameIds.slice() : [];
  if (typeof options.onChange === 'function') onChange = options.onChange;
  if (started) return;
  started = true;
  subscribe(event => {
    if (event.type === 'cleared') { clearTimeout(pushTimer); clearTimeout(retryTimer); view.status = 'idle'; view.lastSync = null; changed('state'); return; }
    if (event.type === 'result') {
      // si accoda solo se il dispositivo è già collegato a un account (al primo collegamento si invia comunque tutto)
      const s = loadState();
      if (s.linked) { update(st => { if (!st.queue.includes(event.result.id)) st.queue.push(event.result.id); }); schedulePush(); }
    } else if (event.type === 'settings' && event.source !== 'sync') {
      update(st => { st.settingsAt = new Date().toISOString(); });
      schedulePush();
    }
  });
  globalThis.addEventListener?.('online', () => { if (view.user) syncNow(); else refresh(true); });
  refresh(true);
}

/** health (finché non è noto) e /api/me; con un account valido, sincronizza */
export async function refresh(force = false) {
  try {
    if (view.available !== true) {
      if (healthAsked && !force) return account();
      healthAsked = true;
      const h = await call('GET', 'api/health');
      view.available = h.auth === true;
      if (!view.available) { changed('state'); return account(); }
    }
    if (!force && Date.now() - meAt < ME_TTL) return account();
    meAt = Date.now();
    try {
      const me = await call('GET', 'api/me');
      view.user = { id: String(me.id), username: String(me.username || ''), country: typeof me.country === 'string' ? me.country : null, termsOutdated: me.termsOutdated === true }; view.pending = false;
      link(me);
      changed('state');
      await syncNow();
    } catch (e) {
      if (e.status === 401) { view.user = null; view.pending = e.data?.pending === true; meAt = Date.now(); changed('state'); }
      else throw e;
    }
  } catch (e) {
    if (view.available !== true) { view.available = false; healthAsked = false; } // hosting statico o offline: niente sezione, si riprova alla prossima visita
    if (e.status === 0 && view.user) view.status = 'offline';
    changed('state');
  }
  return account();
}

/** collegamento dispositivo ↔ account (vedi docs/backend.md §6) */
function link(me) {
  const s = loadState();
  if (s.linked === me.id) return;
  update(st => {
    // Primo accesso su questo dispositivo: le partite giocate senza account NON partono da sole;
    // il Profilo chiede «aggiungerle all'account?» (acceptGuest / declineGuest). Nel frattempo restano sul telefono.
    // Se il dispositivo era collegato a UN ALTRO account, i suoi dati locali non vengono mai proposti al nuovo.
    st.guest = st.linked === null ? getResults().map(r => r.id) : [];
    st.queue = [];
    st.linked = me.id; st.cursor = 0; st.settingsSentAt = null;
  });
}
/** partite di questo dispositivo, giocate prima del collegamento, che si possono aggiungere all'account */
function guestCount() {
  const ids = new Set(loadState().guest);
  return ids.size ? getResults().filter(r => ids.has(r.id)).length : 0;
}
export function acceptGuest() {
  const n = guestCount();
  update(st => { st.queue = [...new Set([...st.queue, ...st.guest])]; st.guest = []; });
  changed('state'); if (view.user) syncNow();
  return n;
}
export function declineGuest() {
  update(st => { st.guest = []; }); // restano solo su questo telefono
  changed('state');
}

/* ---------------- sincronizzazione ---------------- */
function schedulePush() {
  clearTimeout(pushTimer);
  pushTimer = setTimeout(() => { if (view.user) syncNow(); }, DEBOUNCE_MS);
}
function settingsPayload(s) {
  const all = getSettings(), out = {};
  for (const k of SETTING_KEYS) out[k] = all[k];
  out.favorites = (all.favorites || []).filter(id => gameIds.includes(id));
  if (!['sage', 'lavender', 'sand', 'ocean', 'rose'].includes(out.theme)) delete out.theme;
  out.updatedAt = s.settingsAt;
  return out;
}
function resultPayload(r) {
  // il punteggio NON si invia: il server lo ricalcola da questi campi (scoring.js condiviso)
  return { id: r.id, gameId: r.gameId, date: r.date, mode: r.mode, difficulty: r.difficulty, time: r.time, moves: r.moves, errors: r.errors, accuracy: r.accuracy,
    hints: r.hints, checks: r.checks, scoringVersion: r.scoringVersion, rulesVersion: r.rulesVersion, createdAt: r.createdAt };
}

/** invia la coda e scarica le novità; una sola esecuzione per volta */
export function syncNow() {
  if (inflight) return inflight;
  inflight = (async () => {
    clearTimeout(retryTimer);
    view.status = 'syncing'; changed('state');
    try {
      for (let round = 0; round < 50; round++) {
        const s = loadState();
        const local = new Map(getResults().map(r => [r.id, r]));
        const ids = s.queue.filter(id => local.has(id)).slice(0, BATCH);
        const body = { since: s.cursor, results: ids.map(id => resultPayload(local.get(id))) };
        // impostazioni locali senza data (mai modificate da v0.5): contano come le più vecchie
        if (s.settingsAt && s.settingsSentAt !== s.settingsAt) body.settings = settingsPayload(s);
        const res = await call('POST', 'api/sync', body);
        const done = new Set(ids);
        const merged = mergeResults([...(res.results || []), ...(res.adjusted || [])]);
        let settingsChanged = false;
        update(st => {
          const present = new Set(getResults().map(r => r.id)); // risultati salvati durante l'invio restano in coda
          st.queue = st.queue.filter(id => !done.has(id) && present.has(id));
          st.cursor = Number.isSafeInteger(res.cursor) ? res.cursor : st.cursor;
          if (body.settings) st.settingsSentAt = body.settings.updatedAt;
          const remote = res.settings;
          if (remote && typeof remote.updatedAt === 'string' && (!st.settingsAt || remote.updatedAt > st.settingsAt)) {
            const patch = {};
            for (const k of SETTING_KEYS) if (k in remote) patch[k] = remote[k];
            setSettings(patch, { source: 'sync' });
            st.settingsAt = st.settingsSentAt = remote.updatedAt; settingsChanged = true;
          } else if (!st.settingsAt) st.settingsAt = new Date().toISOString(); // server senza impostazioni: vale il dispositivo
          st.lastSync = new Date().toISOString();
        });
        if (merged.added || merged.updated) changed('results');
        if (settingsChanged) changed('settings');
        const after = loadState();
        if (!res.more && !after.queue.length && after.settingsSentAt === after.settingsAt) break;
      }
      view.status = 'ok';
    } catch (e) {
      if (e.status === 401) { view.user = null; view.status = 'idle'; }
      else { view.status = e.status === 0 ? 'offline' : 'error'; retryTimer = setTimeout(() => { if (view.user) syncNow(); }, RETRY_MS); }
    } finally {
      inflight = null;
      changed('state');
    }
  })();
  return inflight;
}

/* ---------------- azioni dell'account ---------------- */
export function loginUrl(returnTo = '/#profile') {
  const url = apiUrl('api/auth/google/start');
  return url && url + '?return=' + encodeURIComponent(returnTo);
}
export function login() { const url = loginUrl(); if (url) globalThis.location.assign(url); }

export async function register(username) {
  const data = await call('POST', 'api/account', { ageConfirmed: true, acceptTerms: true, termsVersion: TERMS_VERSION, username });
  meAt = 0; await refresh(true);
  return data;
}
export async function changeUsername(username) {
  const data = await call('PUT', 'api/me/username', { username });
  if (view.user) view.user.username = data.username;
  changed('state');
  return data;
}
/** Paese facoltativo: codice ISO o null ("preferisco non dirlo") */
export async function setCountry(country) {
  const data = await call('PUT', 'api/me/country', { country: country || null });
  if (view.user) view.user.country = data.country ?? null;
  changed('state');
  return data;
}
/** statistiche aggregate per Paese della sfida di un giorno (pubbliche); null se non disponibili */
const statsCache = new Map();
export async function countryStats(game, date) {
  if (view.available !== true) return null;
  const key = game + '|' + date, hit = statsCache.get(key);
  if (hit && Date.now() - hit.at < 300000) return hit.data;
  try {
    const data = await call('GET', `api/stats/countries?game=${encodeURIComponent(game)}&date=${encodeURIComponent(date)}`);
    if (statsCache.size > 40) statsCache.clear();
    statsCache.set(key, { at: Date.now(), data });
    return data;
  } catch { return null; }
}

/** riaccetta termini e informativa aggiornati (versione corrente) */
export async function acceptTerms() {
  const data = await call('POST', 'api/me/terms', { acceptTerms: true, termsVersion: TERMS_VERSION });
  if (view.user) view.user.termsOutdated = data.termsOutdated === true;
  changed('state');
  return data;
}
export async function logout() {
  try { await call('POST', 'api/auth/logout', {}); } finally {
    // i dati restano sul dispositivo; il collegamento resta per ritrovare la coda al prossimo accesso
    view.user = null; view.pending = false; view.status = 'idle'; meAt = 0; changed('state');
  }
}
export async function deleteAccount(confirm) {
  await call('DELETE', 'api/me', { confirm });
  update(st => { Object.assign(st, blank(), { settingsAt: st.settingsAt }); });
  // dopo l'eliminazione il dispositivo torna «mai collegato»: a un nuovo account si chiederà di nuovo
  view.user = null; view.pending = false; view.status = 'idle'; changed('state');
}
export function exportUrl() { return apiUrl('api/me/export'); }
export { ApiError };
