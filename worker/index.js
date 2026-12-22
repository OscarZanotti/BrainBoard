// BrainBoard Worker v0.5 — API account/sincronizzazione su /api/*; tutto il resto sono file statici (assets).
// Specifica: docs/backend.md. Nessuna dipendenza npm: solo API standard (fetch, WebCrypto, D1).
import { HttpError, json, fail, redirect, setCookie, clearCookie, getCookie, checkWrite, readJson } from './http.js';
import { randomToken, sha256hex, sha256b64url, hmacHex, hmacSign, hmacVerify, b64url, fromB64url } from './crypto.js';
import { authorizeUrl, exchangeCode, verifyIdToken } from './google.js';
import { checkUsername, checkResult, checkSettings, checkCountry, serverScore, validDay, dayKey, MIN_DAY, GAME_IDS, TERMS_VERSION, MAX_RESULTS_PER_SYNC } from './validate.js';
import { RULES_VERSION } from '../scoring.js';

const SESSION_COOKIE = '__Host-bb_session';
const PENDING_COOKIE = '__Host-bb_pending';
const OAUTH_COOKIE = '__Host-bb_oauth';
const DAY = 86400000;
const SESSION_MS = 90 * DAY;
const STATE_MS = 10 * 60 * 1000;
const PENDING_MS = 15 * 60 * 1000;
const INACTIVE_MS = 730 * DAY; // 24 mesi
const PULL_LIMIT = 500;
const ERROR_ROUTE = '/#profile/errore-accesso';
const NEW_ACCOUNT_ROUTE = '/#account-new';

const iso = (ms = Date.now()) => new Date(ms).toISOString();

/** l'account è disponibile solo con database e segreti configurati */
export function configured(env) {
  return Boolean(env && env.DB && typeof env.DB.prepare === 'function'
    && typeof env.GOOGLE_CLIENT_ID === 'string' && env.GOOGLE_CLIENT_ID
    && typeof env.GOOGLE_CLIENT_SECRET === 'string' && env.GOOGLE_CLIENT_SECRET
    && typeof env.ID_PEPPER === 'string' && env.ID_PEPPER.length >= 32);
}

/* ---------------- pulizia (lazy e cron facoltativo) ---------------- */
export async function cleanup(env, now = Date.now()) {
  const old = iso(now - INACTIVE_MS);
  await env.DB.batch([
    env.DB.prepare('DELETE FROM sessions WHERE expires_at <= ?').bind(iso(now)),
    env.DB.prepare('DELETE FROM oauth_states WHERE created_at <= ?').bind(iso(now - STATE_MS)),
    env.DB.prepare('DELETE FROM results WHERE user_id IN (SELECT id FROM users WHERE last_seen_at <= ?)').bind(old),
    env.DB.prepare('DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE last_seen_at <= ?)').bind(old),
    env.DB.prepare('DELETE FROM users WHERE last_seen_at <= ?').bind(old),
  ]);
}
function later(ctx, env) {
  const p = cleanup(env).catch(() => console.error('cleanup failed'));
  if (ctx && typeof ctx.waitUntil === 'function') ctx.waitUntil(p);
  return p;
}

/* ---------------- sessioni ---------------- */
async function createSession(env, userId) {
  const token = randomToken(32), now = Date.now();
  await env.DB.prepare('INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)')
    .bind(await sha256hex(token), userId, iso(now), iso(now + SESSION_MS)).run();
  return setCookie(SESSION_COOKIE, token, SESSION_MS / 1000);
}

/** sessione valida o null; rinnovo scorrevole al massimo una volta al giorno */
async function getSession(request, env) {
  const token = getCookie(request, SESSION_COOKIE);
  if (!token || token.length !== 43) return null;
  const hash = await sha256hex(token), now = Date.now();
  const row = await env.DB.prepare(`SELECT s.token_hash, s.expires_at, u.id, u.username, u.settings, u.created_at, u.updated_at, u.last_seen_at, u.terms_version, u.age_confirmed, u.google_hash, u.country, u.country_set_at
    FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?`).bind(hash, iso(now)).first();
  if (!row) return null;
  const cookies = [], stmts = [];
  if (Date.parse(row.expires_at) - now < SESSION_MS - DAY) {
    stmts.push(env.DB.prepare('UPDATE sessions SET expires_at = ? WHERE token_hash = ?').bind(iso(now + SESSION_MS), hash));
    cookies.push(setCookie(SESSION_COOKIE, token, SESSION_MS / 1000));
  }
  if (now - Date.parse(row.last_seen_at) > DAY) stmts.push(env.DB.prepare('UPDATE users SET last_seen_at = ? WHERE id = ?').bind(iso(now), row.id));
  if (stmts.length) await env.DB.batch(stmts);
  return { hash, user: row, cookies };
}
async function requireSession(request, env) {
  const s = await getSession(request, env);
  if (!s) throw new HttpError(401, 'not_signed_in');
  return s;
}

/* ---------------- registrazione in sospeso (cookie firmato, nessuna riga finché l'utente non accetta) ---------------- */
async function pendingCookie(env, googleHash) {
  const payload = b64url(new TextEncoder().encode(JSON.stringify({ h: googleHash, e: Date.now() + PENDING_MS })));
  return setCookie(PENDING_COOKIE, payload + '.' + await hmacSign(env.ID_PEPPER, 'pending-v1|' + payload), PENDING_MS / 1000);
}
async function readPending(request, env) {
  const raw = getCookie(request, PENDING_COOKIE);
  if (!raw) return null;
  const [payload, sig, extra] = raw.split('.');
  if (!payload || !sig || extra !== undefined || !(await hmacVerify(env.ID_PEPPER, 'pending-v1|' + payload, sig))) return null;
  try {
    const data = JSON.parse(new TextDecoder().decode(fromB64url(payload)));
    return typeof data?.h === 'string' && /^[0-9a-f]{64}$/.test(data.h) && typeof data.e === 'number' && data.e > Date.now() ? data.h : null;
  } catch { return null; }
}

/* ---------------- OAuth ---------------- */
function safeReturn(value) {
  return typeof value === 'string' && /^\/(#[a-z0-9/_-]{0,64})?$/i.test(value) ? value : '/#profile';
}
const redirectUri = request => new URL('/api/auth/google/callback', request.url).toString();
function sameSecret(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function authStart(request, env, ctx) {
  const url = new URL(request.url);
  const state = randomToken(32), nonce = randomToken(32), verifier = randomToken(48);
  await env.DB.prepare('INSERT INTO oauth_states (state, code_verifier, nonce, return_to, created_at) VALUES (?, ?, ?, ?, ?)')
    .bind(state, verifier, nonce, safeReturn(url.searchParams.get('return')), iso()).run();
  later(ctx, env);
  const location = authorizeUrl({ clientId: env.GOOGLE_CLIENT_ID, redirectUri: redirectUri(request), state, nonce, challenge: await sha256b64url(verifier) });
  // il cookie lega lo state a questo browser (contro il login CSRF)
  return redirect(location, [setCookie(OAUTH_COOKIE, state, STATE_MS / 1000)]);
}

async function authCallback(request, env, ctx) {
  const url = new URL(request.url), clear = clearCookie(OAUTH_COOKIE);
  const state = url.searchParams.get('state'), code = url.searchParams.get('code');
  const failRedirect = () => redirect(ERROR_ROUTE, [clear]);
  if (!state || !/^[A-Za-z0-9_-]{43}$/.test(state)) return failRedirect();
  const row = await env.DB.prepare('DELETE FROM oauth_states WHERE state = ? RETURNING code_verifier, nonce, return_to, created_at').bind(state).first();
  later(ctx, env);
  if (!row || Date.now() - Date.parse(row.created_at) > STATE_MS) return failRedirect();
  if (!sameSecret(getCookie(request, OAUTH_COOKIE), state)) return failRedirect();
  if (url.searchParams.get('error') || !code || code.length > 2048) return failRedirect();
  let sub;
  try {
    const idToken = await exchangeCode({ code, clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET, redirectUri: redirectUri(request), verifier: row.code_verifier });
    sub = await verifyIdToken(idToken, { clientId: env.GOOGLE_CLIENT_ID, nonce: row.nonce });
  } catch {
    return failRedirect();
  }
  const googleHash = await hmacHex(env.ID_PEPPER, 'google:' + sub);
  sub = null;
  const user = await env.DB.prepare('SELECT id FROM users WHERE google_hash = ?').bind(googleHash).first();
  if (user) {
    await env.DB.prepare('UPDATE users SET last_seen_at = ? WHERE id = ?').bind(iso(), user.id).run();
    return redirect(safeReturn(row.return_to), [clear, clearCookie(PENDING_COOKIE), await createSession(env, user.id)]);
  }
  return redirect(NEW_ACCOUNT_ROUTE, [clear, await pendingCookie(env, googleHash)]);
}

/* ---------------- account ---------------- */
const usernameTaken = async (env, name, exceptId = '') =>
  Boolean(await env.DB.prepare('SELECT 1 AS x FROM users WHERE username = ? AND id <> ?').bind(name, exceptId).first());

async function createAccount(request, env) {
  checkWrite(request);
  const body = await readJson(request);
  const googleHash = await readPending(request, env);
  if (!googleHash) throw new HttpError(401, 'no_pending_signup');
  if (body.ageConfirmed !== true) throw new HttpError(400, 'age_required');
  if (body.acceptTerms !== true || body.termsVersion !== TERMS_VERSION) throw new HttpError(400, 'terms_required');
  const username = checkUsername(body.username);
  const existing = await env.DB.prepare('SELECT id, username FROM users WHERE google_hash = ?').bind(googleHash).first();
  if (existing) return json({ username: existing.username }, 200, { 'Set-Cookie': [clearCookie(PENDING_COOKIE), await createSession(env, existing.id)] });
  if (await usernameTaken(env, username)) throw new HttpError(409, 'username_taken');
  const id = crypto.randomUUID(), now = iso();
  try {
    await env.DB.prepare('INSERT INTO users (id, google_hash, username, settings, terms_version, age_confirmed, created_at, updated_at, last_seen_at) VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?)')
      .bind(id, googleHash, username, '{}', TERMS_VERSION, now, now, now).run();
  } catch {
    // corsa: stesso account creato da un'altra richiesta, oppure nome preso nel frattempo
    const again = await env.DB.prepare('SELECT id, username FROM users WHERE google_hash = ?').bind(googleHash).first();
    if (again) return json({ username: again.username }, 200, { 'Set-Cookie': [clearCookie(PENDING_COOKIE), await createSession(env, again.id)] });
    throw new HttpError(409, 'username_taken');
  }
  return json({ username }, 201, { 'Set-Cookie': [clearCookie(PENDING_COOKIE), await createSession(env, id)] });
}

const parseSettings = text => { try { const s = JSON.parse(text); return s && typeof s === 'object' && !Array.isArray(s) ? s : {}; } catch { return {}; } };

async function getMe(request, env) {
  const s = await getSession(request, env);
  if (!s) return json({ error: 'not_signed_in', pending: Boolean(await readPending(request, env)) }, 401);
  const u = s.user;
  return json({ id: u.id, username: u.username, country: u.country ?? null, settings: parseSettings(u.settings), createdAt: u.created_at,
    termsVersion: u.terms_version, currentTermsVersion: TERMS_VERSION, termsOutdated: u.terms_version !== TERMS_VERSION }, 200, { 'Set-Cookie': s.cookies });
}

/** Paese facoltativo (consenso revocabile): codice ISO o null = "preferisco non dirlo" */
async function setCountry(request, env) {
  checkWrite(request);
  const s = await requireSession(request, env), body = await readJson(request);
  if (!('country' in body)) throw new HttpError(400, 'country_invalid');
  const country = checkCountry(body.country), now = iso();
  await env.DB.prepare('UPDATE users SET country = ?, country_set_at = ?, updated_at = ? WHERE id = ?').bind(country, country ? now : null, now, s.user.id).run();
  return json({ country }, 200, { 'Set-Cookie': s.cookies });
}

/* ---------------- statistiche aggregate per Paese (pubbliche, solo daily, soglia k = 5) ---------------- */
export const MIN_PLAYERS = 5;
const median = xs => { const a = xs.slice().sort((x, y) => x - y), m = a.length >> 1; return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; };
const summary = rows => ({ players: rows.length, medianTime: Math.round(median(rows.map(r => r.time)) * 10) / 10, averageAccuracy: Math.round(rows.reduce((t, r) => t + r.accuracy, 0) / rows.length) });
async function countryStats(request, env, ctx) {
  const url = new URL(request.url), game = url.searchParams.get('game'), date = url.searchParams.get('date');
  if (!GAME_IDS.includes(game)) throw new HttpError(400, 'game_invalid');
  if (!validDay(date) || date < MIN_DAY || date > dayKey(new Date(Date.now() + 86400000))) throw new HttpError(400, 'date_invalid');
  const cache = globalThis.caches?.default, key = new Request(`${url.origin}/api/stats/countries?game=${game}&date=${date}`);
  if (cache) { const hit = await cache.match(key); if (hit) return hit; }
  // una sola sfida giornaliera per utente/gioco/data (indice unico): una riga = un giocatore distinto
  const rows = (await env.DB.prepare(`SELECT u.country AS country, r.time AS time, r.accuracy AS accuracy FROM results r JOIN users u ON u.id = r.user_id
    WHERE r.game_id = ? AND r.date = ? AND r.mode = 'daily' AND r.rules_version = ? AND u.country IS NOT NULL LIMIT 200000`).bind(game, date, RULES_VERSION).all()).results || [];
  const groups = new Map();
  for (const r of rows) { if (!groups.has(r.country)) groups.set(r.country, []); groups.get(r.country).push(r); }
  const countries = [], rest = [];
  for (const [country, list] of groups) if (list.length >= MIN_PLAYERS) countries.push({ country, ...summary(list) }); else rest.push(...list);
  countries.sort((a, b) => a.medianTime - b.medianTime || b.players - a.players || (a.country < b.country ? -1 : 1));
  const res = json({ game, date, minPlayers: MIN_PLAYERS, countries, others: rest.length >= MIN_PLAYERS ? summary(rest) : null }, 200, { 'Cache-Control': 'public, max-age=300' });
  if (cache) { const p = cache.put(key, res.clone()).catch(() => {}); if (ctx?.waitUntil) ctx.waitUntil(p); }
  return res;
}

/** riaccettazione dopo un aggiornamento di termini/informativa */
async function acceptTerms(request, env) {
  checkWrite(request);
  const s = await requireSession(request, env), body = await readJson(request);
  if (body.acceptTerms !== true || body.termsVersion !== TERMS_VERSION) throw new HttpError(400, 'terms_required');
  await env.DB.prepare('UPDATE users SET terms_version = ?, updated_at = ? WHERE id = ?').bind(TERMS_VERSION, iso(), s.user.id).run();
  return json({ termsVersion: TERMS_VERSION, termsOutdated: false }, 200, { 'Set-Cookie': s.cookies });
}

async function changeUsername(request, env) {
  checkWrite(request);
  const s = await requireSession(request, env);
  const username = checkUsername((await readJson(request)).username);
  if (await usernameTaken(env, username, s.user.id)) throw new HttpError(409, 'username_taken');
  try {
    await env.DB.prepare('UPDATE users SET username = ?, updated_at = ? WHERE id = ?').bind(username, iso(), s.user.id).run();
  } catch { throw new HttpError(409, 'username_taken'); }
  return json({ username }, 200, { 'Set-Cookie': s.cookies });
}

const rowToResult = r => {
  const out = { id: r.id, gameId: r.game_id, date: r.date, mode: r.mode, difficulty: r.difficulty, time: r.time, moves: r.moves, errors: r.errors, accuracy: r.accuracy,
    hints: r.hints ?? 0, checks: r.checks ?? 0, scoringVersion: r.scoring_version ?? 0, rulesVersion: r.rules_version ?? 1, createdAt: r.created_at };
  out.score = r.score ?? serverScore(out); // righe precedenti alla migrazione 0003: calcolato alla lettura
  return out;
};

async function sync(request, env) {
  checkWrite(request);
  const s = await requireSession(request, env), body = await readJson(request), userId = s.user.id, now = new Date();
  const items = body.results === undefined ? [] : body.results;
  if (!Array.isArray(items)) throw new HttpError(400, 'results_invalid');
  if (items.length > MAX_RESULTS_PER_SYNC) throw new HttpError(413, 'too_many_results');
  const since = body.since === undefined || body.since === null ? 0 : body.since;
  if (!Number.isSafeInteger(since) || since < 0) throw new HttpError(400, 'since_invalid');
  const incoming = body.settings === undefined || body.settings === null ? null : checkSettings(body.settings, now);
  if (incoming && JSON.stringify(incoming).length > 4096) throw new HttpError(413, 'too_large');

  const rows = [], rejected = [], seen = new Set();
  for (const item of items) {
    const v = checkResult(item, now);
    if (!v.ok) { rejected.push({ id: v.id, reason: v.reason }); continue; }
    if (seen.has(v.row.id)) continue;
    seen.add(v.row.id); rows.push(v.row);
  }
  const received = iso(now.getTime()), stmts = [];
  // idempotente per id; una seconda sfida giornaliera dello stesso gioco/data diventa allenamento (come in locale)
  for (const r of rows) stmts.push(env.DB.prepare(`INSERT OR IGNORE INTO results (user_id, id, game_id, date, mode, difficulty, time, moves, errors, accuracy, hints, checks, scoring_version, rules_version, score, created_at, received_at)
    VALUES (?1, ?2, ?3, ?4, CASE WHEN ?5 = 'daily' AND EXISTS (SELECT 1 FROM results WHERE user_id = ?1 AND game_id = ?3 AND date = ?4 AND mode = 'daily' AND id <> ?2) THEN 'practice' ELSE ?5 END,
    ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17)`).bind(userId, r.id, r.gameId, r.date, r.mode, r.difficulty, r.time, r.moves, r.errors, r.accuracy,
    r.hints, r.checks, r.scoringVersion, r.rulesVersion, r.score, r.createdAt, received));
  let settings = parseSettings(s.user.settings);
  if (incoming && (typeof settings.updatedAt !== 'string' || incoming.updatedAt > settings.updatedAt)) {
    settings = incoming;
    stmts.push(env.DB.prepare('UPDATE users SET settings = ?, updated_at = ? WHERE id = ?').bind(JSON.stringify(settings), received, userId));
  }
  if (stmts.length) await env.DB.batch(stmts);
  const adjusted = [];
  if (rows.length) {
    const stored = await env.DB.prepare('SELECT id, mode FROM results WHERE user_id = ? AND id IN (SELECT value FROM json_each(?))').bind(userId, JSON.stringify(rows.map(r => r.id))).all();
    const sent = new Map(rows.map(r => [r.id, r.mode]));
    for (const x of stored.results || []) if (sent.get(x.id) !== x.mode) adjusted.push({ id: x.id, mode: x.mode });
  }
  const pulled = (await env.DB.prepare(`SELECT rowid AS seq, id, game_id, date, mode, difficulty, time, moves, errors, accuracy, hints, checks, scoring_version, rules_version, score, created_at
    FROM results WHERE user_id = ? AND rowid > ? ORDER BY rowid LIMIT ?`).bind(userId, since, PULL_LIMIT).all()).results || [];
  return json({
    accepted: rows.length, rejected, adjusted,
    results: pulled.map(rowToResult), cursor: pulled.length ? pulled[pulled.length - 1].seq : since, more: pulled.length === PULL_LIMIT,
    settings,
  }, 200, { 'Set-Cookie': s.cookies });
}

async function exportData(request, env) {
  const s = await requireSession(request, env), u = s.user;
  const results = (await env.DB.prepare('SELECT * FROM results WHERE user_id = ? ORDER BY rowid').bind(u.id).all()).results || [];
  const sessions = (await env.DB.prepare('SELECT created_at, expires_at FROM sessions WHERE user_id = ? ORDER BY created_at').bind(u.id).all()).results || [];
  const data = {
    format: 'brainboard-export-v2', exportedAt: iso(),
    account: { id: u.id, username: u.username, country: u.country ?? null, countrySetAt: u.country_set_at ?? null, createdAt: u.created_at, updatedAt: u.updated_at, lastSeenAt: u.last_seen_at, termsVersion: u.terms_version, ageConfirmed: u.age_confirmed === 1, googleIdHash: u.google_hash },
    settings: parseSettings(u.settings),
    results: results.map(r => ({ ...rowToResult(r), receivedAt: r.received_at })),
    sessions: sessions.map(x => ({ createdAt: x.created_at, expiresAt: x.expires_at })),
    note: 'Il server non conserva email, nome reale o altri dati di contatto. googleIdHash è un\'impronta HMAC non reversibile senza la chiave del server.',
  };
  return json(data, 200, { 'Content-Disposition': 'attachment; filename="brainboard-dati.json"', 'Set-Cookie': s.cookies });
}

async function deleteAccount(request, env) {
  checkWrite(request);
  const s = await requireSession(request, env), body = await readJson(request);
  if (typeof body.confirm !== 'string' || !s.user.username || body.confirm.trim().toLowerCase() !== s.user.username.toLowerCase()) throw new HttpError(400, 'confirm_required');
  await env.DB.batch([
    env.DB.prepare('DELETE FROM results WHERE user_id = ?').bind(s.user.id),
    env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(s.user.id),
    env.DB.prepare('DELETE FROM users WHERE id = ?').bind(s.user.id),
  ]);
  return json({ deleted: true }, 200, { 'Set-Cookie': [clearCookie(SESSION_COOKIE), clearCookie(PENDING_COOKIE)] });
}

async function logout(request, env, ctx) {
  checkWrite(request);
  const token = getCookie(request, SESSION_COOKIE);
  if (token) await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(await sha256hex(token)).run();
  later(ctx, env);
  return json({ ok: true }, 200, { 'Set-Cookie': [clearCookie(SESSION_COOKIE), clearCookie(PENDING_COOKIE)] });
}

/* ---------------- router ---------------- */
const ROUTES = {
  '/api/auth/google/start': { GET: authStart },
  '/api/auth/google/callback': { GET: authCallback },
  '/api/auth/logout': { POST: logout },
  '/api/account': { POST: createAccount },
  '/api/me': { GET: getMe, DELETE: deleteAccount },
  '/api/me/username': { PUT: changeUsername },
  '/api/me/terms': { POST: acceptTerms },
  '/api/me/country': { PUT: setCountry },
  '/api/stats/countries': { GET: countryStats },
  '/api/me/export': { GET: exportData },
  '/api/sync': { POST: sync },
};

async function api(request, env, ctx) {
  const { pathname } = new URL(request.url);
  if (pathname === '/api/health') {
    if (request.method !== 'GET') return fail(405, 'method_not_allowed', { Allow: 'GET' });
    return json({ ok: true, auth: configured(env) });
  }
  const route = ROUTES[pathname];
  if (!route) return fail(404, 'not_found');
  const handler = route[request.method];
  if (!handler) return fail(405, 'method_not_allowed', { Allow: Object.keys(route).join(', ') });
  if (!configured(env)) return fail(503, 'unavailable');
  try {
    return await handler(request, env, ctx);
  } catch (e) {
    if (e instanceof HttpError) return fail(e.status, e.code);
    console.error('api error'); // nessun dettaglio interno né dati personali nei log
    if (pathname === '/api/auth/google/callback') return redirect(ERROR_ROUTE, [clearCookie(OAUTH_COOKIE)]);
    return fail(500, 'internal');
  }
}

export default {
  async fetch(request, env, ctx) {
    const { pathname } = new URL(request.url);
    if (pathname === '/api' || pathname.startsWith('/api/')) return api(request, env, ctx);
    if (env?.ASSETS?.fetch) return env.ASSETS.fetch(request);
    return new Response('Not found', { status: 404 });
  },
  // Cron Trigger giornaliero (wrangler.jsonc → triggers.crons): sessioni scadute, stati OAuth vecchi, account inattivi da 24 mesi
  async scheduled(_event, env, ctx) {
    if (!configured(env)) return;
    const p = cleanup(env).catch(() => console.error('scheduled cleanup failed'));
    if (ctx && typeof ctx.waitUntil === 'function') ctx.waitUntil(p);
    await p;
  },
};
