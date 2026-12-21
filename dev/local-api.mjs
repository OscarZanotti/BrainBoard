// Banco di prova locale (non pubblicato): file statici della repo + il VERO Worker su /api/*, con un D1 finto
// (node:sqlite in memoria con le migrazioni vere) e un Google finto (chiave RSA generata all'avvio).
// Nessuna rete, nessun segreto reale. Serve solo per provare l'app con l'account nel browser.
//
//   node --experimental-sqlite dev/local-api.mjs [porta]
//
// Il login Google: il browser viene mandato a accounts.google.com; il test (Playwright) intercetta quella pagina e
// la rimanda a /api/auth/google/callback?state=…&code=dev-code. Senza intercettazione si può aprire a mano
// http://localhost:PORT/__dev/google?…  (stessa query di Google): risponde con il redirect al callback.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, dirname, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createD1 } from '../tests/d1-fake.mjs';
import worker from '../worker/index.js';
import { b64url } from '../worker/crypto.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.argv[2]) || 8788;
const CLIENT_ID = 'dev-client.apps.googleusercontent.com';
const enc = new TextEncoder();
const keyPair = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
const jwk = { ...(await crypto.subtle.exportKey('jwk', keyPair.publicKey)), kid: 'dev', use: 'sig', alg: 'RS256' };
const pending = new Map(); // code → { nonce, sub }
let nextSub = process.env.DEV_SUB || 'dev-user-1';

const realFetch = globalThis.fetch;
globalThis.fetch = async (input, init = {}) => {
  const url = String(input instanceof Request ? input.url : input);
  if (url === 'https://www.googleapis.com/oauth2/v3/certs') return Response.json({ keys: [jwk] });
  if (url === 'https://oauth2.googleapis.com/token') {
    const code = new URLSearchParams(init.body).get('code'), p = pending.get(code);
    if (!p) return Response.json({ error: 'invalid_grant' }, { status: 400 });
    pending.delete(code);
    const now = Math.floor(Date.now() / 1000);
    const payload = { iss: 'https://accounts.google.com', aud: CLIENT_ID, azp: CLIENT_ID, sub: p.sub, nonce: p.nonce, iat: now, exp: now + 3600, name: 'Nome Vero (scartato)', picture: 'https://example.invalid/x.png' };
    const h = b64url(enc.encode(JSON.stringify({ alg: 'RS256', kid: 'dev', typ: 'JWT' }))), b = b64url(enc.encode(JSON.stringify(payload)));
    const sig = b64url(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', keyPair.privateKey, enc.encode(h + '.' + b)));
    return Response.json({ id_token: `${h}.${b}.${sig}`, token_type: 'Bearer' });
  }
  return realFetch(input, init);
};

const DB = await createD1(root);
const env = { DB, GOOGLE_CLIENT_ID: CLIENT_ID, GOOGLE_CLIENT_SECRET: 'dev-secret-not-real', ID_PEPPER: 'dev-pepper-'.repeat(4) };
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };

async function handle(req, res) {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  if (url.pathname === '/__dev/google') { // pagina di consenso finta
    const code = 'dev-' + crypto.randomUUID();
    pending.set(code, { nonce: url.searchParams.get('nonce'), sub: url.searchParams.get('sub') || nextSub });
    res.writeHead(302, { Location: `/api/auth/google/callback?state=${encodeURIComponent(url.searchParams.get('state'))}&code=${code}` }); return res.end();
  }
  if (url.pathname === '/__dev/sql') { // solo lettura, per le verifiche del test
    const rows = DB.rows(url.searchParams.get('q')); res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify(rows));
  }
  if (url.pathname.startsWith('/api/')) {
    const chunks = []; for await (const c of req) chunks.push(c);
    const headers = new Headers(); for (const [k, v] of Object.entries(req.headers)) headers.set(k, Array.isArray(v) ? v.join(', ') : v);
    const r = await worker.fetch(new Request(url, { method: req.method, headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks), redirect: 'manual' }), env, { waitUntil() {} });
    const out = {}; r.headers.forEach((v, k) => { if (k !== 'set-cookie') out[k] = v; });
    const cookies = r.headers.getSetCookie();
    if (cookies.length) out['set-cookie'] = cookies;
    if (out.location?.startsWith('https://accounts.google.com/')) out.location = '/__dev/google' + new URL(out.location).search;
    res.writeHead(r.status, out); return res.end(Buffer.from(await r.arrayBuffer()));
  }
  let path = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, '');
  if (path.endsWith('/')) path += 'index.html';
  try { const body = await readFile(resolve(root, '.' + path)); res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(body); }
  catch { res.writeHead(404); res.end('not found'); }
}
http.createServer((req, res) => handle(req, res).catch(e => { console.error(e); res.writeHead(500); res.end(); })).listen(PORT, () => console.log(`BrainBoard locale con API: http://localhost:${PORT}/`));
