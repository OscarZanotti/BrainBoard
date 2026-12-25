// v0.5 — Worker account/sincronizzazione su D1 finto (node:sqlite, migrazioni vere) e Google finto
// (coppia RSA WebCrypto, id_token firmati, fetch intercettata). Nessuna rete.
// Esecuzione: node tests/worker-v5.mjs   (Node 22+; su Node 22 < 22.13: node --experimental-sqlite)
import assert from 'node:assert/strict';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createD1 } from './d1-fake.mjs';
import worker, { cleanup } from '../worker/index.js';
import { resetJwksCache } from '../worker/google.js';
import { b64url } from '../worker/crypto.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://bb.test', CLIENT_ID = 'client-123.apps.googleusercontent.com', SECRET = 'test-secret-not-real';
const PEPPER = 'p'.repeat(16) + 'e'.repeat(16) + 'pper-for-tests';
const enc = new TextEncoder();

/* ---------------- Google finto ---------------- */
const keyPair = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
const evilPair = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
const jwk = { ...(await crypto.subtle.exportKey('jwk', keyPair.publicKey)), kid: 'k1', use: 'sig', alg: 'RS256' };
async function signJwt(payload, { key = keyPair.privateKey, header = { alg: 'RS256', kid: 'k1', typ: 'JWT' } } = {}) {
  const h = b64url(enc.encode(JSON.stringify(header))), p = b64url(enc.encode(JSON.stringify(payload)));
  return `${h}.${p}.${b64url(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, enc.encode(h + '.' + p)))}`;
}
let tokenPlan = null; // { claims(nonce) => payload, sign opts }
const google = { tokenCalls: 0, jwksCalls: 0, lastChallenge: null, lastVerifierOk: null };
const realFetch = globalThis.fetch;
globalThis.fetch = async (input, init = {}) => {
  const url = String(input instanceof Request ? input.url : input);
  if (url === 'https://www.googleapis.com/oauth2/v3/certs') { google.jwksCalls++; return Response.json({ keys: [jwk] }, { headers: { 'Cache-Control': 'public, max-age=3600' } }); }
  if (url === 'https://oauth2.googleapis.com/token') {
    google.tokenCalls++;
    const form = new URLSearchParams(init.body);
    assert.equal(init.method, 'POST');
    assert.equal(form.get('client_id'), CLIENT_ID); assert.equal(form.get('client_secret'), SECRET);
    assert.equal(form.get('grant_type'), 'authorization_code'); assert.equal(form.get('redirect_uri'), SITE + '/api/auth/google/callback');
    const digest = b64url(await crypto.subtle.digest('SHA-256', enc.encode(form.get('code_verifier'))));
    google.lastVerifierOk = digest === google.lastChallenge;
    if (!google.lastVerifierOk || form.get('code') !== 'good-code') return Response.json({ error: 'invalid_grant' }, { status: 400 });
    return Response.json({ id_token: await signJwt(tokenPlan.claims(google.lastNonce), tokenPlan.sign), access_token: 'unused', token_type: 'Bearer' });
  }
  throw new Error('unexpected network access: ' + url);
};
const now = () => Math.floor(Date.now() / 1000);
const claims = (sub, extra = {}) => nonce => ({ iss: 'https://accounts.google.com', aud: CLIENT_ID, azp: CLIENT_ID, sub, nonce, iat: now(), exp: now() + 3600, ...extra });

/* ---------------- harness ---------------- */
const DB = await createD1(root);
const env = { DB, GOOGLE_CLIENT_ID: CLIENT_ID, GOOGLE_CLIENT_SECRET: SECRET, ID_PEPPER: PEPPER, ASSETS: { fetch: async req => new Response('asset:' + new URL(req.url).pathname) } };
const waits = [];
const ctx = { waitUntil: p => waits.push(p) };
class Browser {
  constructor() { this.jar = new Map(); this.raw = []; }
  cookieHeader() { return [...this.jar].map(([k, v]) => `${k}=${v}`).join('; '); }
  take(res) {
    for (const c of res.headers.getSetCookie()) {
      this.raw.push(c);
      const [pair] = c.split(';'), i = pair.indexOf('='), name = pair.slice(0, i), value = pair.slice(i + 1);
      if (/Max-Age=0/.test(c)) this.jar.delete(name); else this.jar.set(name, value);
    }
    return res;
  }
  async req(method, path, { body, origin = SITE, type = 'application/json', headers = {}, e = env } = {}) {
    const h = new Headers(headers);
    if (this.jar.size) h.set('Cookie', this.cookieHeader());
    if (method !== 'GET' && origin) h.set('Origin', origin);
    if (body !== undefined && type) h.set('Content-Type', type);
    const res = await worker.fetch(new Request(SITE + path, { method, headers: h, body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body), redirect: 'manual' }), e, ctx);
    return this.take(res);
  }
  async json(method, path, opts) { const res = await this.req(method, path, opts); return { status: res.status, body: await res.json(), res }; }
  /** login completo: start → (Google) → callback; restituisce la Location finale */
  async login(plan, { tamper } = {}) {
    tokenPlan = plan;
    const start = await this.req('GET', '/api/auth/google/start?return=%2F%23profile');
    assert.equal(start.status, 302);
    const loc = new URL(start.headers.get('Location'));
    assert.equal(loc.origin + loc.pathname, 'https://accounts.google.com/o/oauth2/v2/auth');
    const q = loc.searchParams;
    assert.equal(q.get('scope'), 'openid profile', 'openid + profile (required by Google), nothing more');
    assert.equal(q.get('code_challenge_method'), 'S256'); assert.equal(q.get('response_type'), 'code');
    assert.equal(q.get('client_id'), CLIENT_ID); assert.equal(q.get('prompt'), 'select_account');
    assert.equal(q.get('redirect_uri'), SITE + '/api/auth/google/callback');
    google.lastChallenge = q.get('code_challenge'); google.lastNonce = q.get('nonce');
    let state = q.get('state'), code = 'good-code';
    if (tamper) ({ state = state, code = code } = tamper({ state, code, browser: this }) || {});
    const cb = await this.req('GET', `/api/auth/google/callback?state=${encodeURIComponent(state)}&code=${encodeURIComponent(code)}`);
    assert.equal(cb.status, 302);
    return cb.headers.get('Location');
  }
}
const signup = (b, username, extra = {}) => b.json('POST', '/api/account', { body: { ageConfirmed: true, acceptTerms: true, termsVersion: '2026-12-21', username, ...extra } });
const today = new Date().toISOString().slice(0, 10);
const result = (id, extra = {}) => ({ id, gameId: 'sudoku', date: today, mode: 'practice', difficulty: 'hard', time: 42.5, moves: 30, errors: 2, accuracy: 93, createdAt: new Date().toISOString(), name: 'Ospite', ...extra });

/* ---------------- health e configurazione mancante ---------------- */
{
  const b = new Browser();
  for (const e of [{}, { DB }, { DB, GOOGLE_CLIENT_ID: CLIENT_ID, GOOGLE_CLIENT_SECRET: SECRET }, { DB, GOOGLE_CLIENT_ID: CLIENT_ID, GOOGLE_CLIENT_SECRET: SECRET, ID_PEPPER: 'short' }, { GOOGLE_CLIENT_ID: CLIENT_ID, GOOGLE_CLIENT_SECRET: SECRET, ID_PEPPER: PEPPER }]) {
    const h = await b.json('GET', '/api/health', { e });
    assert.equal(h.status, 200); assert.deepEqual(h.body, { ok: true, auth: false });
    for (const [m, p] of [['GET', '/api/me'], ['GET', '/api/auth/google/start'], ['POST', '/api/sync'], ['DELETE', '/api/me'], ['GET', '/api/me/export']]) {
      const r = await b.json(m, p, { e, body: m === 'GET' ? undefined : {} });
      assert.equal(r.status, 503, `${m} ${p} without config`); assert.deepEqual(r.body, { error: 'unavailable' });
    }
  }
  const h = await b.json('GET', '/api/health');
  assert.deepEqual(h.body, { ok: true, auth: true });
  assert.equal(h.res.headers.get('Cache-Control'), 'no-store');
  assert.equal((await b.json('GET', '/api/nope')).status, 404);
  assert.equal((await b.json('POST', '/api/health', { body: {} })).status, 405);
  assert.equal((await b.json('GET', '/api/sync')).status, 405);
  const asset = await worker.fetch(new Request(SITE + '/games/sudoku.js'), env, ctx);
  assert.equal(await asset.text(), 'asset:/games/sudoku.js', 'static files are served by the assets binding');
  assert.equal((await worker.fetch(new Request(SITE + '/'), {}, ctx)).status, 404, 'no crash without bindings');
}

/* ---------------- login rifiutati: state, cookie, nonce, aud, iss, exp, firma, alg, codice ---------------- */
const ERR = '/#profile/errore-accesso';
{
  const b = new Browser();
  assert.equal(await b.login({ claims: claims('sub-x') }, { tamper: ({ state }) => ({ state: state.slice(0, -1) + (state.endsWith('A') ? 'B' : 'A') }) }), ERR, 'unknown state');
  assert.equal(await b.login({ claims: claims('sub-x') }, { tamper: ({ browser }) => { browser.jar.delete('__Host-bb_oauth'); } }), ERR, 'state not bound to this browser');
  assert.equal(await b.login({ claims: claims('sub-x') }, { tamper: ({ browser }) => { browser.jar.set('__Host-bb_oauth', 'A'.repeat(43)); } }), ERR, 'state cookie mismatch');
  assert.equal(await b.login({ claims: claims('sub-x') }, { tamper: () => ({ code: 'bad-code' }) }), ERR, 'bad code');
  const bad = [
    ['nonce', nonce => ({ ...claims('sub-x')(nonce), nonce: 'other' })],
    ['aud', nonce => ({ ...claims('sub-x')(nonce), aud: 'someone-else', azp: 'someone-else' })],
    ['aud array without azp', nonce => ({ ...claims('sub-x')(nonce), aud: [CLIENT_ID, 'x'], azp: 'x' })],
    ['iss', nonce => ({ ...claims('sub-x')(nonce), iss: 'https://evil.example' })],
    ['exp', nonce => ({ ...claims('sub-x')(nonce), exp: now() - 600 })],
    ['iat in future', nonce => ({ ...claims('sub-x')(nonce), iat: now() + 3600 })],
    ['missing sub', nonce => ({ ...claims('sub-x')(nonce), sub: '' })],
  ];
  for (const [name, c] of bad) assert.equal(await b.login({ claims: c }), ERR, name);
  assert.equal(await b.login({ claims: claims('sub-x'), sign: { key: evilPair.privateKey } }), ERR, 'forged signature');
  assert.equal(await b.login({ claims: claims('sub-x'), sign: { header: { alg: 'HS256', kid: 'k1' } } }), ERR, 'alg confusion');
  assert.equal(await b.login({ claims: claims('sub-x'), sign: { header: { alg: 'RS256', kid: 'unknown' } } }), ERR, 'unknown kid');
  // state riusato: consumato al primo uso
  tokenPlan = { claims: claims('sub-x') };
  const start = await b.req('GET', '/api/auth/google/start');
  const st = new URL(start.headers.get('Location')).searchParams;
  google.lastChallenge = st.get('code_challenge'); google.lastNonce = st.get('nonce');
  const ok = await b.req('GET', `/api/auth/google/callback?state=${st.get('state')}&code=good-code`);
  assert.equal(ok.headers.get('Location'), '/#account-new');
  b.jar.set('__Host-bb_oauth', st.get('state'));
  const again = await b.req('GET', `/api/auth/google/callback?state=${st.get('state')}&code=good-code`);
  assert.equal(again.headers.get('Location'), ERR, 'state is single use');
  // state scaduto
  const s2 = await b.req('GET', '/api/auth/google/start');
  const state2 = new URL(s2.headers.get('Location')).searchParams.get('state');
  DB.sqlite.prepare('UPDATE oauth_states SET created_at = ? WHERE state = ?').run(new Date(Date.now() - 11 * 60000).toISOString(), state2);
  assert.equal((await b.req('GET', `/api/auth/google/callback?state=${state2}&code=good-code`)).headers.get('Location'), ERR, 'expired state');
  // errore restituito da Google
  const s3 = await b.req('GET', '/api/auth/google/start');
  const state3 = new URL(s3.headers.get('Location')).searchParams.get('state');
  assert.equal((await b.req('GET', `/api/auth/google/callback?state=${state3}&error=access_denied`)).headers.get('Location'), ERR);
  // return non sicuro → profilo
  const s4 = await b.req('GET', '/api/auth/google/start?return=' + encodeURIComponent('//evil.example/#x'));
  const st4 = new URL(s4.headers.get('Location')).searchParams.get('state');
  assert.equal(DB.rows('SELECT return_to FROM oauth_states WHERE state = ?', st4)[0].return_to, '/#profile');
  assert.equal(DB.rows('SELECT COUNT(*) AS n FROM users')[0].n, 0, 'no user is ever created by a failed or unconfirmed login');
}

/* ---------------- registrazione in due passi ---------------- */
const alice = new Browser();
{
  assert.equal(await alice.login({ claims: claims('google-sub-alice-123') }), '/#account-new');
  assert(google.lastVerifierOk, 'PKCE verifier matches the challenge');
  const pend = alice.raw.find(c => c.startsWith('__Host-bb_pending=') && !/Max-Age=0/.test(c));
  assert.match(pend, /HttpOnly/); assert.match(pend, /Secure/); assert.match(pend, /SameSite=Lax/); assert.match(pend, /Path=\//);
  assert.equal(DB.rows('SELECT COUNT(*) AS n FROM users')[0].n, 0, 'user row only after acceptance');
  const me0 = await alice.json('GET', '/api/me');
  assert.equal(me0.status, 401); assert.equal(me0.body.pending, true);
  assert.equal((await signup(alice, 'alice', { ageConfirmed: false })).body.error, 'age_required');
  assert.equal((await signup(alice, 'alice', { ageConfirmed: 'true' })).body.error, 'age_required');
  assert.equal((await signup(alice, 'alice', { acceptTerms: false })).body.error, 'terms_required');
  assert.equal((await signup(alice, 'alice', { termsVersion: '2020-01-01' })).body.error, 'terms_required');
  for (const bad of ['ab', 'a'.repeat(21), 'Al ice', 'alice!', '_alice', 'alice.', 'al..ice', 'àlice', '', 42])
    assert.equal((await signup(alice, bad)).body.error, 'username_invalid', 'invalid: ' + bad);
  for (const bad of ['admin', 'Admin_2', 'brainboard', 'the_brainboard', 'support', 'ospite', 'cazzo99', 'fuck.you', 'p0rcod10'])
    assert.equal((await signup(alice, bad)).body.error, 'username_reserved', 'reserved: ' + bad);
  // pending contraffatto
  const real = alice.jar.get('__Host-bb_pending'), dot = real.indexOf('.');
  const flip = (str, i) => str.slice(0, i) + (str[i] === 'A' ? 'B' : 'A') + str.slice(i + 1);
  for (const bad of [flip(real, dot + 5), flip(real, 3), real.slice(0, -1) + (real.endsWith('A') ? 'B' : 'A'), real + '.x', real.split('.')[0]]) {
    const forged = new Browser(); forged.jar.set('__Host-bb_pending', bad);
    assert.equal((await signup(forged, 'mallory')).status, 401, 'tampered pending cookie');
  }
  assert.equal((await signup(new Browser(), 'mallory')).status, 401, 'no pending signup');
  const ok = await signup(alice, 'Alice_01');
  assert.equal(ok.status, 201); assert.equal(ok.body.username, 'alice_01');
  const sess = alice.raw.find(c => c.startsWith('__Host-bb_session=') && !/Max-Age=0/.test(c));
  assert.match(sess, /^__Host-bb_session=[A-Za-z0-9_-]{43}; Max-Age=7776000; Path=\/; HttpOnly; Secure; SameSite=Lax$/, 'session cookie flags');
  assert.doesNotMatch(sess, /Domain=/i);
  assert(!alice.jar.has('__Host-bb_pending'), 'pending cookie cleared');
  const me = await alice.json('GET', '/api/me');
  assert.equal(me.status, 200); assert.equal(me.body.username, 'alice_01'); assert.deepEqual(me.body.settings, {});
  assert.equal(me.body.termsVersion, '2026-12-21');
  const u = DB.rows('SELECT * FROM users')[0];
  assert.equal(u.age_confirmed, 1); assert.equal(u.terms_version, '2026-12-21'); assert.match(u.google_hash, /^[0-9a-f]{64}$/);
  // secondo login dello stesso utente → sessione diretta, nessuna nuova registrazione
  const again = new Browser();
  assert.equal(await again.login({ claims: claims('google-sub-alice-123') }), '/#profile');
  assert.equal((await again.json('GET', '/api/me')).body.username, 'alice_01');
  assert.equal(DB.rows('SELECT COUNT(*) AS n FROM users')[0].n, 1);
  assert.equal(DB.rows('SELECT COUNT(*) AS n FROM sessions')[0].n, 2);
}

/* ---------------- CSRF e tipo di contenuto ---------------- */
{
  for (const origin of ['https://evil.example', null, 'http://bb.test']) {
    const r = await alice.json('POST', '/api/sync', { body: { results: [] }, origin });
    assert.equal(r.status, 403, 'origin ' + origin); assert.deepEqual(r.body, { error: 'bad_origin' });
  }
  assert.equal((await alice.json('POST', '/api/sync', { body: '{"results":[]}', type: 'text/plain' })).status, 415);
  assert.equal((await alice.json('DELETE', '/api/me', { body: { confirm: 'alice_01' }, origin: 'https://evil.example' })).status, 403);
  assert.equal((await alice.json('PUT', '/api/me/username', { body: { username: 'zzz' }, origin: 'https://evil.example' })).status, 403);
  assert.equal((await alice.json('POST', '/api/auth/logout', { body: {}, origin: 'https://evil.example' })).status, 403);
  assert.equal((await alice.json('POST', '/api/sync', { body: '{bad json' })).status, 400);
  assert.equal((await alice.json('POST', '/api/sync', { body: '[]' })).status, 400);
  const big = await alice.json('POST', '/api/sync', { body: JSON.stringify({ pad: 'x'.repeat(70 * 1024) }) });
  assert.equal(big.status, 413);
  assert.equal((await new Browser().json('POST', '/api/sync', { body: {} })).status, 401);
  assert.equal(DB.rows('SELECT COUNT(*) AS n FROM users')[0].n, 1, 'still intact');
}

/* ---------------- nome utente ---------------- */
const bob = new Browser();
{
  assert.equal(await bob.login({ claims: claims('google-sub-bob') }), '/#account-new');
  assert.equal((await signup(bob, 'ALICE_01')).status, 409, 'duplicate, case-insensitive');
  assert.equal((await signup(bob, 'bob')).status, 201);
  assert.equal((await bob.json('PUT', '/api/me/username', { body: { username: 'Alice_01' } })).status, 409);
  assert.equal((await bob.json('PUT', '/api/me/username', { body: { username: 'admin' } })).body.error, 'username_reserved');
  assert.equal((await bob.json('PUT', '/api/me/username', { body: { username: 'x' } })).body.error, 'username_invalid');
  const ch = await bob.json('PUT', '/api/me/username', { body: { username: 'Roberto.B' } });
  assert.equal(ch.status, 200); assert.equal(ch.body.username, 'roberto.b');
  assert.equal((await bob.json('PUT', '/api/me/username', { body: { username: 'ROBERTO.B' } })).status, 200, 'own name again is fine');
}

/* ---------------- sincronizzazione ---------------- */
{
  const r1 = result('r-1'), d1 = result('d-1', { gameId: 'lampo', mode: 'daily', difficulty: 'normal' });
  const s1 = await alice.json('POST', '/api/sync', { body: { results: [r1, d1], since: 0 } });
  assert.equal(s1.status, 200); assert.equal(s1.body.accepted, 2); assert.deepEqual(s1.body.rejected, []);
  assert.deepEqual(s1.body.results.map(x => x.id), ['r-1', 'd-1']);
  assert.equal(s1.body.results[0].time, 42.5); assert.equal(s1.body.results[0].gameId, 'sudoku');
  assert.equal(s1.body.results[0].name, undefined, 'local nickname is not stored on the server');
  const cursor = s1.body.cursor; assert(cursor > 0);
  // idempotente: stesso invio due volte
  const s2 = await alice.json('POST', '/api/sync', { body: { results: [r1, d1, r1], since: cursor } });
  assert.equal(s2.status, 200); assert.deepEqual(s2.body.results, [], 'nothing new after the cursor');
  assert.equal(DB.rows("SELECT COUNT(*) AS n FROM results WHERE user_id = (SELECT id FROM users WHERE username='alice_01')")[0].n, 2);
  // daily unica: una seconda sfida dello stesso gioco/data diventa allenamento
  const d2 = result('d-2', { gameId: 'lampo', mode: 'daily', difficulty: 'normal' });
  const s3 = await alice.json('POST', '/api/sync', { body: { results: [d2], since: cursor } });
  assert.deepEqual(s3.body.adjusted, [{ id: 'd-2', mode: 'practice' }]);
  assert.equal(s3.body.results[0].mode, 'practice');
  assert.equal(DB.rows("SELECT COUNT(*) AS n FROM results WHERE mode='daily' AND game_id='lampo'")[0].n, 1);
  assert.throws(() => DB.sqlite.prepare("INSERT INTO results (user_id, id, game_id, date, mode, difficulty, time, moves, errors, accuracy, created_at, received_at) SELECT user_id, 'd-3', game_id, date, 'daily', difficulty, time, moves, errors, accuracy, created_at, received_at FROM results WHERE id='d-1'").run(), /UNIQUE/, 'partial unique index on daily');
  // validazione stretta
  const tomorrow2 = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
  const invalid = [
    [result('v1', { gameId: 'tetris' }), 'gameId'], [result('v2', { mode: 'ranked' }), 'mode'], [result('v3', { difficulty: 'insane' }), 'difficulty'],
    [result('v4', { mode: 'daily', difficulty: 'hard' }), 'difficulty'], [result('v5', { date: tomorrow2 }), 'date'], [result('v6', { date: '2026-02-30' }), 'date'],
    [result('v7', { time: 0.5 }), 'time'], [result('v8', { time: 90000 }), 'time'], [result('v9', { moves: -1 }), 'moves'], [result('v10', { errors: 1.5 }), 'moves'],
    [result('v11', { moves: 10001 }), 'moves'], [result('v12', { accuracy: 101 }), 'accuracy'], [result('v13', { accuracy: '90' }), 'accuracy'],
    [result('v14', { createdAt: 'yesterday' }), 'createdAt'], [result('bad id!'), 'id'], [result('v15', { time: NaN }), 'time'],
  ];
  const s4 = await alice.json('POST', '/api/sync', { body: { results: invalid.map(x => x[0]), since: 0 } });
  assert.equal(s4.status, 200); assert.equal(s4.body.accepted, 0);
  assert.deepEqual(s4.body.rejected.map(x => x.reason), invalid.map(x => x[1]));
  // Chalk Edition (v0.6): 5 livelli, indizi, verifiche, versione regole, punteggio calcolato dal server
  const chalk = (id, extra = {}) => result(id, { rulesVersion: 2, scoringVersion: 1, hints: 0, checks: 0, moves: 30, errors: 2, accuracy: 93, ...extra });
  const invalidChalk = [
    [chalk('c1', { difficulty: 'legend' }), 'difficulty'], [result('c2', { difficulty: 'expert' }), 'difficulty'], // livelli nuovi solo con le regole Chalk
    [chalk('c3', { rulesVersion: 3 }), 'rulesVersion'], [chalk('c4', { scoringVersion: 3 }), 'scoringVersion'],
    [chalk('c5', { hints: 4 }), 'assists'], [chalk('c6', { gameId: 'eco', hints: 3 }), 'assists'], [chalk('c7', { checks: 6 }), 'assists'], [chalk('c8', { hints: 1.5 }), 'assists'],
    [chalk('c9', { time: 2.5 }), 'time'], // sudoku difficile: minimo plausibile 2,7 s
    [chalk('c9b', { time: 3.5 }), 'time'], // 30 mosse: almeno 0,12 s ciascuna (3,6 s)
    [chalk('c10', { accuracy: 100 }), 'accuracy'], // 30 mosse e 2 errori → 93
    [chalk('c11', { mode: 'daily', difficulty: 'expert', date: '2026-12-23' }), 'difficulty'], // prima della v0.7 la sfida era sempre normale
  ];
  const s5 = await alice.json('POST', '/api/sync', { body: { results: invalidChalk.map(x => x[0]) } });
  assert.equal(s5.body.accepted, 0);
  assert.deepEqual(s5.body.rejected.map(x => x.reason), invalidChalk.map(x => x[1]));
  const good = [chalk('k1', { difficulty: 'beginner', time: 30, score: 1000 }), chalk('k2', { difficulty: 'expert', time: 300, hints: 1, checks: 2 }), chalk('k3', { scoringVersion: 2, hints: 7, time: 60 }), chalk('k4', { scoringVersion: 2, errors: 0, accuracy: 100, time: 10 })];
  const s6 = await alice.json('POST', '/api/sync', { body: { results: good, since: 0 } });
  assert.equal(s6.body.accepted, 4);
  const { scoreResult } = await import('../scoring.js');
  for (const g of good) {
    const back = s6.body.results.find(x => x.id === g.id);
    const expected = scoreResult(g).score;
    assert.equal(back.score, expected, 'score computed by the server');
    assert.notEqual(expected, 1000, 'a client-sent score is ignored');
    assert.deepEqual([back.difficulty, back.hints, back.checks, back.rulesVersion, back.scoringVersion], [g.difficulty, g.hints, g.checks, 2, g.scoringVersion]);
    assert.equal(DB.rows(`SELECT score FROM results WHERE id='${g.id}'`)[0].score, expected);
  }
  // risultati precedenti (senza campi Chalk): accettati, regole 1, nessun bonus
  const legacyBack = s6.body.results.find(x => x.id === 'r-1');
  assert.deepEqual([legacyBack.rulesVersion, legacyBack.scoringVersion, legacyBack.hints, legacyBack.checks], [1, 0, 0, 0]);
  assert.equal(legacyBack.score, scoreResult({ ...r1, hints: 0, checks: 0 }, { legacy: true }).score);
  // una riga senza punteggio (scritta prima della migrazione 0003) lo riceve alla lettura
  DB.sqlite.prepare("UPDATE results SET score = NULL WHERE id = 'k2'").run();
  const s7 = await alice.json('POST', '/api/sync', { body: { since: 0 } });
  assert.equal(s7.body.results.find(x => x.id === 'k2').score, scoreResult(good[1]).score);
  DB.sqlite.prepare("DELETE FROM results WHERE id IN ('k1','k2','k3','k4')").run();
  assert.equal((await alice.json('POST', '/api/sync', { body: { results: Array.from({ length: 201 }, (_, i) => result('m' + i)) } })).status, 413);
  assert.equal((await alice.json('POST', '/api/sync', { body: { results: 'x' } })).status, 400);
  assert.equal((await alice.json('POST', '/api/sync', { body: { since: -1 } })).status, 400);
  assert.equal((await alice.json('POST', '/api/sync', { body: { since: 'abc' } })).status, 400);
  // i risultati di Alice non sono visibili a Bob
  const sb = await bob.json('POST', '/api/sync', { body: { since: 0 } });
  assert.deepEqual(sb.body.results, []);
  // stesso id da utenti diversi: righe distinte
  assert.equal((await bob.json('POST', '/api/sync', { body: { results: [r1] } })).body.accepted, 1);
  assert.equal(DB.rows("SELECT COUNT(*) AS n FROM results WHERE id='r-1'")[0].n, 2);
  // impostazioni: vince la più recente
  const t0 = new Date(Date.now() - 60000).toISOString(), t1 = new Date(Date.now() - 30000).toISOString();
  const st1 = await alice.json('POST', '/api/sync', { body: { settings: { material: 'avorio', sound: false, favorites: ['lampo', 'eco'], volume: .4, updatedAt: t1, unknown: 'dropped' } } });
  assert.equal(st1.body.settings.material, 'avorio'); assert.equal(st1.body.settings.unknown, undefined);
  const st2 = await alice.json('POST', '/api/sync', { body: { settings: { material: 'puntini', updatedAt: t0 } } });
  assert.equal(st2.body.settings.material, 'avorio', 'older settings lose');
  const future = new Date(Date.now() + 86400000 * 365).toISOString();
  const st3 = await alice.json('POST', '/api/sync', { body: { settings: { material: 'puntini', updatedAt: future } } });
  assert.equal(st3.body.settings.material, 'puntini'); assert(st3.body.settings.updatedAt <= new Date().toISOString(), 'future timestamps clamped');
  for (const bad of [{ material: 'oro', updatedAt: t1 }, { sound: 'yes', updatedAt: t1 }, { favorites: ['tetris'], updatedAt: t1 }, { volume: 2, updatedAt: t1 }, { material: 'avorio' }, { background: 'url(x)', updatedAt: t1 }, []])
    assert.equal((await alice.json('POST', '/api/sync', { body: { settings: bad } })).status, 400, JSON.stringify(bad));
  assert.equal((await alice.json('GET', '/api/me')).body.settings.material, 'puntini');
  // paginazione del pull
  const many = Array.from({ length: 200 }, (_, i) => result('p' + i, { gameId: 'eco' }));
  for (let k = 0; k < 3; k++) await alice.json('POST', '/api/sync', { body: { results: many.map(x => ({ ...x, id: x.id + '-' + k })) } });
  let since = 0, got = [], pages = 0, more = true;
  while (more) { const p = await alice.json('POST', '/api/sync', { body: { since } }); got.push(...p.body.results); since = p.body.cursor; more = p.body.more; pages++; }
  assert.equal(pages, 2); assert.equal(got.length, 603); assert.equal(new Set(got.map(x => x.id)).size, 603);
}

/* ---------------- export ---------------- */
{
  const ex = await alice.req('GET', '/api/me/export');
  assert.equal(ex.status, 200);
  assert.match(ex.headers.get('Content-Disposition'), /attachment; filename="brainboard-dati.json"/);
  assert.equal(ex.headers.get('Cache-Control'), 'no-store');
  const data = await ex.json();
  assert.equal(data.format, 'brainboard-export-v2'); assert.equal(data.account.username, 'alice_01');
  assert.equal(data.results.length, 603); assert.equal(data.settings.material, 'puntini');
  assert(data.sessions.length >= 1); assert.equal(JSON.stringify(data).includes('google-sub-alice'), false);
  assert.equal((await new Browser().json('GET', '/api/me/export')).status, 401);
}

/* ---------------- nessun dato in chiaro nel database ---------------- */
{
  const dump = JSON.stringify([...DB.rows('SELECT * FROM users'), ...DB.rows('SELECT * FROM sessions'), ...DB.rows('SELECT * FROM oauth_states')]);
  assert(!dump.includes('google-sub-alice-123') && !dump.includes('google-sub-bob'), 'Google sub never stored');
  for (const b of [alice, bob]) {
    const token = b.jar.get('__Host-bb_session');
    assert(token && !dump.includes(token), 'session token never stored in clear');
  }
  assert.equal(DB.rows('SELECT name FROM pragma_table_info(\'users\')').map(c => c.name).some(n => /mail|name_real|photo|picture/.test(n)), false);
}

/* ---------------- rinnovo e scadenza delle sessioni, pulizia ---------------- */
{
  const old = new Date(Date.now() + 10 * 86400000).toISOString();
  DB.sqlite.prepare('UPDATE sessions SET expires_at = ?').run(old);
  const me = await bob.json('GET', '/api/me');
  assert.equal(me.status, 200);
  assert(me.res.headers.getSetCookie().some(c => c.startsWith('__Host-bb_session=') && /Max-Age=7776000/.test(c)), 'sliding renewal re-sends the cookie');
  assert(DB.rows('SELECT expires_at FROM sessions ORDER BY expires_at DESC')[0].expires_at > new Date(Date.now() + 80 * 86400000).toISOString());
  const ghost = new Browser(); ghost.jar.set('__Host-bb_session', 'A'.repeat(43));
  assert.equal((await ghost.json('GET', '/api/me')).status, 401);
  DB.sqlite.prepare("UPDATE sessions SET expires_at = ? WHERE user_id = (SELECT id FROM users WHERE username = 'roberto.b')").run(new Date(Date.now() - 1000).toISOString());
  assert.equal((await bob.json('GET', '/api/me')).status, 401, 'expired session refused');
  await Promise.all(waits);
  await cleanup(env);
  assert.equal(DB.rows("SELECT COUNT(*) AS n FROM sessions WHERE user_id = (SELECT id FROM users WHERE username = 'roberto.b')")[0].n, 0, 'expired sessions purged');
  assert.equal(DB.rows("SELECT COUNT(*) AS n FROM oauth_states WHERE created_at <= ?", new Date(Date.now() - 600000).toISOString())[0].n, 0, 'old oauth states purged');
  // account inattivo da oltre 24 mesi (last_seen_at): eliminato con i suoi dati dal Cron Trigger giornaliero
  const aliceSeen = DB.rows("SELECT last_seen_at FROM users WHERE username = 'alice_01'")[0].last_seen_at;
  assert(Date.now() - Date.parse(aliceSeen) < 60000, 'last_seen_at set on use');
  DB.sqlite.prepare("UPDATE users SET last_seen_at = ?, updated_at = ? WHERE username = 'roberto.b'").run(new Date(Date.now() - 731 * 86400000).toISOString(), new Date().toISOString());
  DB.sqlite.prepare("UPDATE users SET last_seen_at = ?, updated_at = '2020-01-01T00:00:00.000Z' WHERE username = 'alice_01'").run(new Date(Date.now() - 729 * 86400000).toISOString());
  DB.sqlite.prepare("INSERT INTO oauth_states VALUES ('old-state', 'v', 'n', '/#profile', ?)").run(new Date(Date.now() - 3600000).toISOString());
  const cronWaits = [];
  await worker.scheduled({ cron: '17 3 * * *', scheduledTime: Date.now() }, env, { waitUntil: p => cronWaits.push(p) });
  await Promise.all(cronWaits);
  assert.equal(DB.rows("SELECT COUNT(*) AS n FROM users WHERE username = 'roberto.b'")[0].n, 0, 'inactive for 24 months: deleted');
  assert.equal(DB.rows("SELECT COUNT(*) AS n FROM users WHERE username = 'alice_01'")[0].n, 1, 'used within 24 months: kept (updated_at does not matter)');
  assert.equal(DB.rows("SELECT COUNT(*) AS n FROM oauth_states WHERE state = 'old-state'")[0].n, 0);
  assert.equal(DB.rows("SELECT COUNT(*) AS n FROM sessions WHERE expires_at <= ?", new Date().toISOString())[0].n, 0);
  await worker.scheduled({}, {}, { waitUntil() {} }); // senza configurazione: nessun errore
  // un accesso riporta last_seen_at a oggi (al massimo una scrittura al giorno)
  await alice.json('GET', '/api/me');
  assert(Date.now() - Date.parse(DB.rows("SELECT last_seen_at FROM users WHERE username = 'alice_01'")[0].last_seen_at) < 60000, 'session use refreshes last_seen_at');
  const writes = DB.log.length; await alice.json('GET', '/api/me');
  assert(!DB.log.slice(writes).some(q => /UPDATE users SET last_seen_at/.test(q)), 'no extra write the same day');
  assert.equal(DB.rows("SELECT COUNT(*) AS n FROM results r WHERE NOT EXISTS (SELECT 1 FROM users u WHERE u.id = r.user_id)")[0].n, 0);
}

/* ---------------- claim di profilo Google: mai salvati, mai loggati, mai restituiti ---------------- */
{
  const PROFILE = { name: 'Mario Profilo Rossi', given_name: 'MarioGiven', family_name: 'RossiFamily', picture: 'https://lh3.example/foto-segreta.jpg', locale: 'it-XX-segreto', email: 'mario.segreto@example.com', email_verified: true, hd: 'segreto.example' };
  const secrets = Object.values(PROFILE).filter(v => typeof v === 'string');
  const logs = [], saved = { log: console.log, error: console.error, warn: console.warn, info: console.info };
  for (const k of Object.keys(saved)) console[k] = (...a) => { logs.push(a.map(String).join(' ')); };
  const bodies = [];
  const pc = new Browser();
  try {
    assert.equal(await pc.login({ claims: nonce => ({ ...claims('sub-with-profile')(nonce), ...PROFILE }) }), '/#account-new');
    const created = await signup(pc, 'profilo_test'); bodies.push(JSON.stringify(created.body));
    bodies.push(JSON.stringify((await pc.json('GET', '/api/me')).body));
    bodies.push(await (await pc.req('GET', '/api/me/export')).text());
    bodies.push(JSON.stringify((await pc.json('POST', '/api/sync', { body: { since: 0 } })).body));
    const again = new Browser(); assert.equal(await again.login({ claims: nonce => ({ ...claims('sub-with-profile')(nonce), ...PROFILE }) }), '/#profile');
    bodies.push(...pc.raw, ...again.raw);
  } finally { Object.assign(console, saved); }
  const dump = JSON.stringify(['users', 'sessions', 'results', 'oauth_states'].flatMap(t => DB.rows('SELECT * FROM ' + t)));
  for (const secret of secrets) {
    assert(!dump.includes(secret), 'profile claim stored: ' + secret);
    assert(!bodies.some(b => b.includes(secret)), 'profile claim returned: ' + secret);
    assert(!logs.some(l => l.includes(secret)), 'profile claim logged: ' + secret);
  }
  assert(!dump.includes('sub-with-profile'));
}

/* ---------------- Paese facoltativo e statistiche aggregate per Paese ---------------- */
{
  let me = await alice.json('GET', '/api/me');
  assert.equal(me.body.country, null, 'default: prefer not to say');
  for (const bad of ['XX', 'ITA', 'I', '', 'zz', 39, true, {}, ['IT'], 'I1'])
    assert.equal((await alice.json('PUT', '/api/me/country', { body: { country: bad } })).body.error, 'country_invalid', 'country ' + JSON.stringify(bad));
  assert.equal((await alice.json('PUT', '/api/me/country', { body: {} })).status, 400);
  assert.equal((await alice.json('PUT', '/api/me/country', { body: { country: 'IT' }, origin: 'https://evil.example' })).status, 403);
  assert.equal((await new Browser().json('PUT', '/api/me/country', { body: { country: 'IT' } })).status, 401);
  assert.deepEqual((await alice.json('PUT', '/api/me/country', { body: { country: 'it' } })).body, { country: 'IT' });
  assert.equal((await alice.json('GET', '/api/me')).body.country, 'IT');
  let row = DB.rows("SELECT country, country_set_at FROM users WHERE username = 'alice_01'")[0];
  assert.equal(row.country, 'IT'); assert(row.country_set_at, 'consent time recorded');
  let ex = await (await alice.req('GET', '/api/me/export')).json();
  assert.equal(ex.account.country, 'IT'); assert.equal(ex.account.countrySetAt, row.country_set_at);
  assert.deepEqual((await alice.json('PUT', '/api/me/country', { body: { country: null } })).body, { country: null }, 'consent withdrawn');
  row = DB.rows("SELECT country, country_set_at FROM users WHERE username = 'alice_01'")[0];
  assert.equal(row.country, null); assert.equal(row.country_set_at, null);
  ex = await (await alice.req('GET', '/api/me/export')).json(); assert.equal(ex.account.country, null);
  // il Paese non viene mai dedotto dalla richiesta (IP, CF-IPCountry)
  await alice.json('POST', '/api/sync', { body: { since: 0 }, headers: { 'CF-IPCountry': 'DE', 'CF-Connecting-IP': '1.2.3.4' } });
  assert.equal(DB.rows("SELECT country FROM users WHERE username = 'alice_01'")[0].country, null);

  // giocatori della sfida di oggi: 6 IT, 3 FR, 2 DE, 4 senza Paese
  const day = new Date().toISOString().slice(0, 10), people = [];
  const plan = [...Array(6).fill('IT'), ...Array(3).fill('FR'), ...Array(2).fill('DE'), ...Array(4).fill(null)];
  for (const [i, country] of plan.entries()) {
    const b = new Browser();
    assert.equal(await b.login({ claims: claims('stat-sub-' + i) }), '/#account-new');
    assert.equal((await signup(b, 'player_' + i)).status, 201);
    if (country) await b.json('PUT', '/api/me/country', { body: { country } });
    const time = country === 'IT' ? 10 + i : country === 'FR' ? 50 : country === 'DE' ? 70 : 5;
    await b.json('POST', '/api/sync', { body: { results: [result('s' + i, { gameId: 'torri', date: day, mode: 'daily', difficulty: 'normal', time, rulesVersion: 2, scoringVersion: 1, moves: 10, errors: country === 'IT' ? 1 : 2, accuracy: country === 'IT' ? 90 : 80 }),
      result('l' + i, { gameId: 'lessico', date: day, mode: 'daily', difficulty: 'normal', time: 20, accuracy: 90 }), result('p' + i, { gameId: 'torri', date: day, mode: 'practice', difficulty: 'hard', time: 1, accuracy: 100 })] } });
    people.push(b);
  }
  const anon = new Browser();
  let st = await anon.json('GET', `/api/stats/countries?game=torri&date=${day}`);
  assert.equal(st.status, 200); assert.equal(st.res.headers.get('Cache-Control'), 'public, max-age=300');
  assert.equal(st.body.minPlayers, 5);
  assert.deepEqual(st.body.countries, [{ country: 'IT', players: 6, medianTime: 12.5, averageAccuracy: 90 }], 'only countries with ≥5 players; practice ignored; no-country players excluded');
  assert.deepEqual(st.body.others, { players: 5, medianTime: 50, averageAccuracy: 80 }, 'FR + DE pooled as "other countries" (5 ≥ 5)');
  const text = JSON.stringify(st.body);
  for (let i = 0; i < plan.length; i++) assert(!text.includes('player_' + i), 'no usernames');
  assert(!/user|name|id"/.test(text.replace(/"game"/, '')), 'no identifiers');
  // un giocatore DE toglie il Paese: "altri Paesi" scende a 4 → omesso
  await people[9].json('PUT', '/api/me/country', { body: { country: null } });
  st = await anon.json('GET', `/api/stats/countries?game=torri&date=${day}`);
  assert.equal(st.body.others, null, 'group below the threshold is omitted');
  assert.equal(st.body.countries.length, 1);
  // solo risultati con le regole attuali: le sfide di Lessico sono «precedenti» (regole 1) → liste vuote
  st = await anon.json('GET', `/api/stats/countries?game=lessico&date=${day}`);
  assert.deepEqual([st.body.countries, st.body.others], [[], null]);
  // validazione
  for (const q of ['game=tetris&date=' + day, 'game=torri&date=2026-02-30', 'game=torri&date=2019-12-31', 'game=torri', 'date=' + day, 'game=torri&date=' + new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10), 'game=torri&date=21-12-2026'])
    assert.equal((await anon.json('GET', '/api/stats/countries?' + q)).status, 400, q);
  assert.equal((await anon.json('GET', `/api/stats/countries?game=torri&date=${day}`, { e: {} })).status, 503);
  for (const b of people) await b.json('DELETE', '/api/me', { body: { confirm: (await b.json('GET', '/api/me')).body.username } });
}

/* ---------------- termini aggiornati: segnalati da /api/me e riaccettati ---------------- */
{
  let me = await alice.json('GET', '/api/me');
  assert.equal(me.body.termsOutdated, false); assert.equal(me.body.currentTermsVersion, '2026-12-21');
  DB.sqlite.prepare("UPDATE users SET terms_version = '2026-01-01' WHERE username = 'alice_01'").run();
  me = await alice.json('GET', '/api/me');
  assert.equal(me.body.termsOutdated, true); assert.equal(me.body.termsVersion, '2026-01-01');
  assert.equal((await alice.json('POST', '/api/me/terms', { body: { acceptTerms: true, termsVersion: '2026-12-21' }, origin: 'https://evil.example' })).status, 403);
  assert.equal((await alice.json('POST', '/api/me/terms', { body: { acceptTerms: true, termsVersion: '2026-01-01' } })).body.error, 'terms_required');
  assert.equal((await alice.json('POST', '/api/me/terms', { body: { acceptTerms: false, termsVersion: '2026-12-21' } })).status, 400);
  assert.equal((await new Browser().json('POST', '/api/me/terms', { body: { acceptTerms: true, termsVersion: '2026-12-21' } })).status, 401);
  const ok = await alice.json('POST', '/api/me/terms', { body: { acceptTerms: true, termsVersion: '2026-12-21' } });
  assert.equal(ok.status, 200); assert.equal(ok.body.termsOutdated, false);
  assert.equal((await alice.json('GET', '/api/me')).body.termsOutdated, false);
  assert.equal(DB.rows("SELECT terms_version FROM users WHERE username = 'alice_01'")[0].terms_version, '2026-12-21');
}

/* ---------------- logout ---------------- */
{
  const second = new Browser();
  assert.equal(await second.login({ claims: claims('google-sub-alice-123') }), '/#profile');
  const before = DB.rows('SELECT COUNT(*) AS n FROM sessions')[0].n;
  const out = await second.json('POST', '/api/auth/logout', { body: {} });
  assert.equal(out.status, 200);
  assert(out.res.headers.getSetCookie().some(c => /^__Host-bb_session=; Max-Age=0/.test(c)), 'cookie cleared');
  assert.equal(DB.rows('SELECT COUNT(*) AS n FROM sessions')[0].n, before - 1, 'session row deleted');
  assert.equal((await second.json('GET', '/api/me')).status, 401);
  assert.equal((await alice.json('GET', '/api/me')).status, 200, 'other sessions untouched');
}

/* ---------------- eliminazione account a cascata ---------------- */
{
  const id = DB.rows("SELECT id FROM users WHERE username = 'alice_01'")[0].id;
  assert.equal((await alice.json('DELETE', '/api/me', { body: { confirm: 'bob' } })).body.error, 'confirm_required');
  assert.equal((await alice.json('DELETE', '/api/me', { body: {} })).status, 400);
  const del = await alice.json('DELETE', '/api/me', { body: { confirm: 'ALICE_01' } });
  assert.equal(del.status, 200); assert.deepEqual(del.body, { deleted: true });
  for (const t of ['users WHERE id = ?', 'sessions WHERE user_id = ?', 'results WHERE user_id = ?'])
    assert.equal(DB.rows('SELECT COUNT(*) AS n FROM ' + t, id)[0].n, 0, t);
  assert.equal((await alice.json('GET', '/api/me')).status, 401);
  // può registrarsi di nuovo da zero
  const back = new Browser();
  assert.equal(await back.login({ claims: claims('google-sub-alice-123') }), '/#account-new');
}

/* ---------------- errori interni: nessun dettaglio ---------------- */
{
  const broken = { ...env, DB: { prepare() { throw new Error('SQLITE secret detail users.google_hash'); }, batch() { throw new Error('x'); } } };
  const b = new Browser(); b.jar.set('__Host-bb_session', 'A'.repeat(43));
  const origError = console.error; let logged = ''; console.error = (...a) => { logged += a.join(' '); };
  const r = await b.json('GET', '/api/me', { e: broken });
  console.error = origError;
  assert.equal(r.status, 500); assert.deepEqual(r.body, { error: 'internal' }); assert(!logged.includes('google_hash'));
}

assert(google.jwksCalls <= 3, 'JWKS cached (' + google.jwksCalls + ' fetches)');
resetJwksCache();
globalThis.fetch = realFetch;
console.log(`PASS v0.6 worker — 5 levels/hints/checks/rulesVersion validation, server-side score (client score ignored, NULL score filled on read), country stats only for current rules; health/503 without config, full Google login (PKCE, state bound to cookie, RS256/JWKS, iss/aud/exp/iat/nonce/alg/kid), two-step signup (16+, terms ${'2026-12-21'}), usernames (invalid/reserved/duplicate), CSRF/content-type/size, idempotent sync with strict validation, single daily, settings LWW, paging, export, cookies, hashed ids/tokens, sliding sessions, cleanup, logout, cascade delete, daily cron (last_seen_at 24 months), outdated terms re-acceptance, profile claims dropped, optional country + k≥5 country stats.`);
