// Primitive crittografiche con le sole API WebCrypto standard (nessuna dipendenza).
const enc = new TextEncoder();

export function b64url(bytes) {
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let s = '';
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function fromB64url(text) {
  if (typeof text !== 'string' || !/^[A-Za-z0-9_-]*$/.test(text)) throw new Error('bad base64url');
  const s = text.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((text.length + 3) % 4);
  const bin = atob(s), out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  if (b64url(out) !== text) throw new Error('non-canonical base64url'); // una sola codifica valida per ogni valore
  return out;
}
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');

/** n byte casuali in base64url (token, state, nonce, verifier) */
export function randomToken(n = 32) { return b64url(crypto.getRandomValues(new Uint8Array(n))); }
export async function sha256hex(text) { return hex(await crypto.subtle.digest('SHA-256', enc.encode(text))); }
export async function sha256b64url(text) { return b64url(await crypto.subtle.digest('SHA-256', enc.encode(text))); }

const hmacKeys = new Map();
async function hmacKey(secret) {
  let k = hmacKeys.get(secret);
  if (!k) {
    k = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
    if (hmacKeys.size > 8) hmacKeys.clear();
    hmacKeys.set(secret, k);
  }
  return k;
}
export async function hmacHex(secret, text) { return hex(await crypto.subtle.sign('HMAC', await hmacKey(secret), enc.encode(text))); }
export async function hmacSign(secret, text) { return b64url(await crypto.subtle.sign('HMAC', await hmacKey(secret), enc.encode(text))); }
/** verifica a tempo costante (crypto.subtle.verify) */
export async function hmacVerify(secret, text, sig) {
  try { return await crypto.subtle.verify('HMAC', await hmacKey(secret), fromB64url(sig), enc.encode(text)); } catch { return false; }
}

/** decodifica un JWT senza verificarlo: { header, payload, signed, signature } */
export function decodeJwt(token) {
  if (typeof token !== 'string' || token.length > 8192) throw new Error('jwt');
  const parts = token.split('.');
  if (parts.length !== 3) throw new Error('jwt');
  const dec = p => JSON.parse(new TextDecoder().decode(fromB64url(p)));
  const header = dec(parts[0]), payload = dec(parts[1]);
  if (!header || typeof header !== 'object' || !payload || typeof payload !== 'object') throw new Error('jwt');
  return { header, payload, signed: enc.encode(parts[0] + '.' + parts[1]), signature: fromB64url(parts[2]) };
}

/** verifica la firma RS256 con una JWK pubblica RSA */
export async function verifyRs256(jwk, signed, signature) {
  if (!jwk || jwk.kty !== 'RSA' || (jwk.alg && jwk.alg !== 'RS256') || (jwk.use && jwk.use !== 'sig')) return false;
  const key = await crypto.subtle.importKey('jwk', { kty: 'RSA', n: jwk.n, e: jwk.e, alg: 'RS256', ext: true },
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  return crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, signature, signed);
}
