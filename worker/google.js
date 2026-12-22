// Google OpenID Connect: Authorization Code + PKCE, verifica completa dell'id_token (RS256 via JWKS).
import { decodeJwt, verifyRs256 } from './crypto.js';

export const GOOGLE = Object.freeze({
  authorize: 'https://accounts.google.com/o/oauth2/v2/auth',
  token: 'https://oauth2.googleapis.com/token',
  jwks: 'https://www.googleapis.com/oauth2/v3/certs',
  issuers: ['https://accounts.google.com', 'accounts.google.com'],
});

export function authorizeUrl({ clientId, redirectUri, state, nonce, challenge }) {
  const u = new URL(GOOGLE.authorize);
  u.search = new URLSearchParams({
    client_id: clientId, redirect_uri: redirectUri, response_type: 'code', scope: 'openid profile', // Google richiede profile o email oltre a openid
    state, nonce, code_challenge: challenge, code_challenge_method: 'S256', prompt: 'select_account',
  }).toString();
  return u.toString();
}

/** scambia il codice con i token; restituisce l'id_token (stringa) o lancia */
export async function exchangeCode({ code, clientId, clientSecret, redirectUri, verifier }) {
  const res = await fetch(GOOGLE.token, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: new URLSearchParams({ code, client_id: clientId, client_secret: clientSecret, redirect_uri: redirectUri, grant_type: 'authorization_code', code_verifier: verifier }).toString(),
  });
  if (!res.ok) throw new Error('token exchange failed');
  const data = await res.json();
  if (!data || typeof data.id_token !== 'string') throw new Error('no id_token');
  return data.id_token;
}

// cache delle chiavi pubbliche di Google nell'isolato (rispetta max-age, 1 h di default)
let jwksCache = { keys: null, until: 0 };
export function resetJwksCache() { jwksCache = { keys: null, until: 0 }; }
async function loadJwks(force = false) {
  if (!force && jwksCache.keys && Date.now() < jwksCache.until) return jwksCache.keys;
  const res = await fetch(GOOGLE.jwks, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error('jwks fetch failed');
  const data = await res.json();
  if (!Array.isArray(data?.keys)) throw new Error('jwks invalid');
  const maxAge = Number((res.headers.get('Cache-Control') || '').match(/max-age=(\d+)/)?.[1]) || 3600;
  jwksCache = { keys: data.keys, until: Date.now() + Math.min(maxAge, 86400) * 1000 };
  return data.keys;
}

/** verifica firma e claim; restituisce SOLO il sub (stringa) o lancia.
 *  I claim di profilo (name, picture, given_name, locale, email…) non escono mai da questa funzione:
 *  non vengono salvati, registrati nei log né restituiti. */
export async function verifyIdToken(idToken, { clientId, nonce, now = Date.now() }) {
  const { header, payload, signed, signature } = decodeJwt(idToken);
  if (header.alg !== 'RS256' || typeof header.kid !== 'string') throw new Error('alg');
  let jwk = (await loadJwks()).find(k => k.kid === header.kid);
  if (!jwk) jwk = (await loadJwks(true)).find(k => k.kid === header.kid); // rotazione delle chiavi
  if (!jwk || !(await verifyRs256(jwk, signed, signature))) throw new Error('signature');
  const sec = Math.floor(now / 1000), skew = 60;
  if (!GOOGLE.issuers.includes(payload.iss)) throw new Error('iss');
  const aud = payload.aud;
  if (Array.isArray(aud) ? !(aud.includes(clientId) && payload.azp === clientId) : aud !== clientId) throw new Error('aud');
  if (payload.azp !== undefined && payload.azp !== clientId) throw new Error('azp');
  if (typeof payload.exp !== 'number' || payload.exp + skew < sec) throw new Error('exp');
  if (typeof payload.iat !== 'number' || payload.iat - skew > sec) throw new Error('iat');
  if (typeof payload.nonce !== 'string' || payload.nonce !== nonce) throw new Error('nonce');
  if (typeof payload.sub !== 'string' || !payload.sub || payload.sub.length > 255) throw new Error('sub');
  return payload.sub;
}
