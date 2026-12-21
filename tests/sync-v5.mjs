// v0.5 — sync.js (coda offline-first, unione per id, impostazioni last-write-wins) contro il VERO Worker
// su D1 finto (node:sqlite) con Google finto. Due "dispositivi" = due localStorage e due cookie jar.
// Esecuzione: node tests/sync-v5.mjs   (Node 22+)
import assert from 'node:assert/strict';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createD1 } from './d1-fake.mjs';
import worker from '../worker/index.js';
import { b64url } from '../worker/crypto.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://bb.test', CLIENT_ID = 'cid.apps.googleusercontent.com', enc = new TextEncoder();
const GAME_IDS = ['torri', 'orbita', 'sentiero', 'nonogram', 'sudoku', 'circuito', 'bilancia', 'mosaico', 'somma', 'serie', 'frazioni', 'eco', 'duo', 'lampo', 'anagrammi', 'lessico', 'alfabeto'];
const DB = await createD1(root);
const env = { DB, GOOGLE_CLIENT_ID: CLIENT_ID, GOOGLE_CLIENT_SECRET: 'test-only', ID_PEPPER: 'x'.repeat(40) };

/* ---------------- Google finto ---------------- */
const kp = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
const jwk = { ...(await crypto.subtle.exportKey('jwk', kp.publicKey)), kid: 'k', alg: 'RS256', use: 'sig' };
let googleSub = 'sub-alice', googleNonce = null;
async function idToken() {
  const t = Math.floor(Date.now() / 1000);
  const h = b64url(enc.encode(JSON.stringify({ alg: 'RS256', kid: 'k' }))), p = b64url(enc.encode(JSON.stringify({ iss: 'https://accounts.google.com', aud: CLIENT_ID, sub: googleSub, nonce: googleNonce, iat: t, exp: t + 600 })));
  return `${h}.${p}.${b64url(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', kp.privateKey, enc.encode(h + '.' + p)))}`;
}

/* ---------------- browser finto: storage, cookie, rete ---------------- */
let storage = new Map(), jar = new Map(), offline = false, requests = [];
globalThis.localStorage = { getItem: k => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, String(v)), removeItem: k => storage.delete(k) };
const winEvents = new Map();
globalThis.addEventListener = (t, fn) => { if (!winEvents.has(t)) winEvents.set(t, []); winEvents.get(t).push(fn); };
globalThis.document = { baseURI: SITE + '/' };
let assigned = null;
globalThis.location = { assign: url => { assigned = url; } };
globalThis.fetch = async (url, init = {}) => {
  url = String(url);
  if (url === 'https://www.googleapis.com/oauth2/v3/certs') return Response.json({ keys: [jwk] });
  if (url === 'https://oauth2.googleapis.com/token') return Response.json({ id_token: await idToken() });
  if (offline) throw new TypeError('Failed to fetch');
  assert(url.startsWith(SITE + '/api/'), 'only same-origin API calls: ' + url);
  const method = init.method || 'GET', headers = new Headers(init.headers);
  if (method !== 'GET') headers.set('Origin', SITE); // il browser aggiunge Origin alle richieste non-GET
  if (jar.size) headers.set('Cookie', [...jar].map(([k, v]) => `${k}=${v}`).join('; '));
  requests.push(method + ' ' + new URL(url).pathname);
  const res = await worker.fetch(new Request(url, { method, headers, body: init.body, redirect: 'manual' }), env, { waitUntil() {} });
  for (const c of res.headers.getSetCookie()) { const [pair] = c.split(';'), i = pair.indexOf('='); if (/Max-Age=0/.test(c)) jar.delete(pair.slice(0, i)); else jar.set(pair.slice(0, i), pair.slice(i + 1)); }
  return res;
};
/** il browser segue il redirect verso Google e torna al callback (Google approva subito) */
async function googleRoundTrip() {
  assert.match(assigned, /^https:\/\/bb\.test\/api\/auth\/google\/start\?return=%2F%23profile$/);
  const start = await fetch(assigned); assigned = null;
  const q = new URL(start.headers.get('Location')).searchParams; googleNonce = q.get('nonce');
  const cb = await fetch(`${SITE}/api/auth/google/callback?state=${q.get('state')}&code=ok`);
  return cb.headers.get('Location');
}
const pad = n => String(n).padStart(2, '0');
const day = (n = 0) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const serverResults = user => DB.rows('SELECT r.* FROM results r JOIN users u ON u.id = r.user_id WHERE u.username = ? ORDER BY r.rowid', user);
const syncState = () => JSON.parse(storage.get('brainboard:sync:v1') || 'null');

const data = await import('../data.js');
const changes = [];

/* ---------------- dispositivo A: dati locali prima dell'account ---------------- */
const play = (gameId, extra = {}) => data.saveResult({ gameId, date: day(), mode: 'practice', difficulty: 'easy', time: 12.3, moves: 10, errors: 1, accuracy: 90, ...extra });
const a1 = play('torri'), a2 = play('eco', { mode: 'daily', difficulty: 'normal' }), a3 = play('lampo', { date: day(-1), mode: 'daily', difficulty: 'normal' });
data.setSettings({ volume: .4, favorites: ['lampo', 'old-unknown-game'] });

const A = await import('../sync.js?device=a');
A.initSync({ gameIds: GAME_IDS, onChange: (kind, view) => changes.push([kind, view.status]) });
await A.refresh(true);
assert.equal(A.account().available, true); assert.equal(A.account().user, null); assert.equal(A.account().pending, false);
assert.equal(syncState(), null, 'nothing queued while the device was never linked');

// accesso: Google → registrazione in sospeso → conferme e nome utente
A.login();
assert.equal(await googleRoundTrip(), '/#account-new');
await A.refresh(true);
assert.equal(A.account().pending, true);
await assert.rejects(A.register('admin'), e => e.code === 'username_reserved');
await A.register('alice');
assert.equal(A.account().user.username, 'alice');
assert.equal(A.account().status, 'ok');
// v0.6: le partite giocate senza account non partono da sole: il Profilo chiede prima
assert.equal(serverResults('alice').length, 0, 'guest results are not uploaded before the player says yes');
assert.equal(A.account().guestOffer, 3);
assert.equal(A.acceptGuest(), 3);
await A.syncNow();
assert.equal(A.account().guestOffer, 0);
assert.deepEqual(serverResults('alice').map(r => r.id).sort(), [a1.id, a2.id, a3.id].sort(), 'accepted: every guest result uploaded');
assert.equal(syncState().queue.length, 0);
for (const r of serverResults('alice')) assert.deepEqual([r.rules_version, r.scoring_version], [2, 1], 'Chalk fields uploaded');
let server = JSON.parse(DB.rows("SELECT settings FROM users WHERE username = 'alice'")[0].settings);
assert.equal(server.material, 'chalk'); assert.equal(server.volume, .4); assert.deepEqual(server.favorites, ['lampo'], 'unknown favorites filtered before upload');
assert.equal(data.getResults().length, 3, 'no duplicates after pulling our own results back');

/* ---------------- coda offline: niente si perde ---------------- */
offline = true;
const o1 = play('sudoku'), o2 = play('serie');
assert.deepEqual(syncState().queue, [o1.id, o2.id], 'results queued after each save');
await A.syncNow();
assert.equal(A.account().status, 'offline'); assert.equal(syncState().queue.length, 2);
assert.equal(data.getResults().length, 5, 'local results untouched while offline');
offline = false;
for (const fn of winEvents.get('online') || []) fn();
await A.syncNow();
assert.equal(A.account().status, 'ok'); assert.equal(syncState().queue.length, 0);
assert.equal(serverResults('alice').length, 5);
// idempotenza: rimettere in coda risultati già inviati non crea doppioni
const st = syncState(); st.queue = [o1.id, o2.id, a1.id]; storage.set('brainboard:sync:v1', JSON.stringify(st));
await A.syncNow();
assert.equal(serverResults('alice').length, 5);

/* ---------------- risultato rifiutato: resta sul dispositivo, esce dalla coda ---------------- */
const tooFast = play('somma', { time: 0.4 });
await A.syncNow();
assert.equal(syncState().queue.length, 0); assert(data.getResults().some(r => r.id === tooFast.id)); assert.equal(serverResults('alice').length, 5);

/* ---------------- sfida giornaliera già giocata su un altro dispositivo ---------------- */
const uid = DB.rows("SELECT id FROM users WHERE username = 'alice'")[0].id;
DB.sqlite.prepare("INSERT INTO results (user_id, id, game_id, date, mode, difficulty, time, moves, errors, accuracy, created_at, received_at) VALUES (?, 'other-device-daily', 'duo', ?, 'daily', 'normal', 30, 8, 0, 100, ?, ?)").run(uid, day(), new Date().toISOString(), new Date().toISOString());
const dupe = play('duo', { mode: 'daily', difficulty: 'normal' });
await A.syncNow();
assert.equal(data.getResults().find(r => r.id === dupe.id).mode, 'practice', 'local copy follows the server: second daily becomes practice');
assert(data.getResults().some(r => r.id === 'other-device-daily' && r.mode === 'daily'), 'other device result merged');
assert.equal(serverResults('alice').filter(r => r.game_id === 'duo' && r.mode === 'daily').length, 1);

/* ---------------- impostazioni: vince la più recente ---------------- */
const newer = { ...server, volume: .9, sound: false, updatedAt: new Date(Date.now() + 1000).toISOString() };
await new Promise(r => setTimeout(r, 1200));
DB.sqlite.prepare("UPDATE users SET settings = ? WHERE username = 'alice'").run(JSON.stringify(newer));
changes.length = 0;
await A.syncNow();
assert.equal(data.getSettings().volume, .9); assert.equal(data.getSettings().sound, false);
assert(changes.some(([k]) => k === 'settings'), 'UI told to re-apply settings');
assert.equal(syncState().settingsAt, newer.updatedAt);
data.setSettings({ volume: .2 });
await A.syncNow();
assert.equal(JSON.parse(DB.rows("SELECT settings FROM users WHERE username = 'alice'")[0].settings).volume, .2, 'local change uploaded');

/* ---------------- termini aggiornati: segnalati e riaccettati dalla PWA ---------------- */
assert.equal(A.account().user.termsOutdated, false);
DB.sqlite.prepare("UPDATE users SET terms_version = '2026-01-01' WHERE username = 'alice'").run();
await A.refresh(true);
assert.equal(A.account().user.termsOutdated, true);
await A.acceptTerms();
assert.equal(A.account().user.termsOutdated, false);
assert.equal(DB.rows("SELECT terms_version FROM users WHERE username = 'alice'")[0].terms_version, '2026-12-21');

/* ---------------- Paese facoltativo e statistiche per Paese dalla PWA ---------------- */
assert.equal(A.account().user.country, null);
await A.setCountry('FR'); assert.equal(A.account().user.country, 'FR');
await A.refresh(true); assert.equal(A.account().user.country, 'FR');
const stats = await A.countryStats('eco', day());
assert.equal(stats.minPlayers, 5); assert.deepEqual(stats.countries, [], 'a single player is never shown');
await A.setCountry(null); assert.equal(A.account().user.country, null);

/* ---------------- logout: i dati restano sul dispositivo ---------------- */
const before = data.getResults().length;
await A.logout();
assert.equal(A.account().user, null); assert(!jar.has('__Host-bb_session'));
assert.equal(data.getResults().length, before);
const offlinePlay = play('alfabeto');
assert.deepEqual(syncState().queue, [offlinePlay.id], 'still queued for the linked account');

/* ---------------- dispositivo B: nuovo telefono, stesso account ---------------- */
storage = new Map(); jar = new Map();
data.clearDeviceData(); // anche la memoria di riserva di data.js: un telefono davvero nuovo
const b1 = data.saveResult({ gameId: 'mosaico', date: day(), mode: 'practice', difficulty: 'hard', time: 50, moves: 20, errors: 0, accuracy: 100 });
const B = await import('../sync.js?device=b');
B.initSync({ gameIds: GAME_IDS, onChange() {} });
B.login();
assert.equal(await googleRoundTrip(), '/#profile', 'existing account: straight back to the profile');
await B.refresh(true);
assert.equal(B.account().user.username, 'alice');
const ids = new Set(data.getResults().map(r => r.id));
for (const r of serverResults('alice')) assert(ids.has(r.id), 'server result added locally: ' + r.id);
assert.equal(B.account().guestOffer, 1, 'the new phone offers its own guest result');
B.declineGuest();
await B.syncNow();
assert.equal(B.account().guestOffer, 0);
assert(!serverResults('alice').some(r => r.id === b1.id), 'declined: the guest result is not uploaded');
assert(data.getResults().some(r => r.id === b1.id), 'declined: it stays on this phone');
assert.equal(data.getSettings().volume, .2, 'settings from the account');
assert.equal(data.getResults().find(r => r.id === b1.id).name, 'Ospite');

/* ---------------- stesso telefono, altro account: i dati del primo non passano al secondo ---------------- */
await B.logout();
googleSub = 'sub-bob';
B.login();
assert.equal(await googleRoundTrip(), '/#account-new');
await B.refresh(true);
await B.register('bob');
assert.equal(serverResults('bob').length, 0, 'local results of another account are not uploaded');
assert.equal(B.account().guestOffer, 0, 'and never offered to the second account');
const bobPlay = play('frazioni');
await B.syncNow();
assert.deepEqual(serverResults('bob').map(r => r.id), [bobPlay.id]);
await B.changeUsername('bob.rossi');
assert.equal(B.account().user.username, 'bob.rossi');

/* ---------------- eliminazione account ---------------- */
await assert.rejects(B.deleteAccount('alice'), e => e.code === 'confirm_required');
await B.deleteAccount('bob.rossi');
assert.equal(B.account().user, null); assert.equal(syncState().linked, null); assert.equal(syncState().queue.length, 0);
assert.equal(DB.rows("SELECT COUNT(*) AS n FROM users WHERE username = 'bob.rossi'")[0].n, 0);
assert(data.getResults().some(r => r.id === bobPlay.id), 'local data stays after deleting the account');

/* ---------------- «Cancella i dati da questo dispositivo»: locale vuoto, account sul server intatto ---------------- */
googleSub = 'sub-alice'; B.login(); assert.equal(await googleRoundTrip(), '/#profile'); await B.refresh(true);
assert.equal(B.account().user.username, 'alice');
const serverBefore = serverResults('alice').length;
await B.logout(); data.clearDeviceData();
assert.equal(storage.size, 0, 'every brainboard:* key removed'); assert.deepEqual(data.getResults(), []);
assert.equal(serverResults('alice').length, serverBefore, 'server account untouched');
B.login(); await googleRoundTrip(); await B.refresh(true);
assert.equal(data.getResults().length, serverBefore, 'signing in again restores the results from the account');

/* ---------------- senza API (hosting statico) o senza configurazione: nessun errore, nessuna sezione ---------------- */
const savedFetch = globalThis.fetch;
globalThis.fetch = async () => new Response('<!doctype html>not found', { status: 404, headers: { 'Content-Type': 'text/html' } });
const C = await import('../sync.js?device=c');
C.initSync({ gameIds: GAME_IDS });
await C.refresh(true);
assert.equal(C.account().available, false);
globalThis.fetch = async () => Response.json({ ok: true, auth: false });
await C.refresh(true);
assert.equal(C.account().available, false);
globalThis.fetch = savedFetch;
delete globalThis.document.baseURI;
const D = await import('../sync.js?device=d');
D.initSync({ gameIds: GAME_IDS });
assert.equal((await D.refresh(true)).available, false, 'no document base (tests/file): no network at all');

console.log('PASS v0.6 sync — guest results uploaded only after the player says yes (declined ones stay local), Chalk fields uploaded, offline queue survives and flushes on "online", idempotent resend, rejected stay local, second daily → practice, settings last-write-wins both ways, outdated terms re-accepted, optional country + aggregate stats, logout keeps data, new device pulls + offers its own guest results, other account on same device gets nothing, delete resets link, device clearing keeps the account, no API → no account UI.');
process.exit(0);
