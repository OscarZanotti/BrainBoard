const enc = new TextEncoder(), dec = new TextDecoder();
export const b64 = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
export const unb64 = value => {
  if (typeof value !== 'string' || !/^[A-Za-z0-9_-]+$/.test(value)) throw new Error('Invalid base64url');
  return Uint8Array.from(atob(value.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(value.length/4)*4,'=')), c => c.charCodeAt(0));
};
export const random = () => b64(crypto.getRandomValues(new Uint8Array(32)));
export async function digest(text) { return b64(await crypto.subtle.digest('SHA-256', enc.encode(text))); }
export async function identity(secret, sub) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), {name:'HMAC', hash:'SHA-256'}, false, ['sign']);
  return b64(await crypto.subtle.sign('HMAC', key, enc.encode('brainboard/google/v1:' + sub)));
}
async function sealKey(secret) {
  return crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', enc.encode('brainboard/session/v1:' + secret)), 'AES-GCM', false, ['encrypt','decrypt']);
}
export async function seal(secret, data) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({name:'AES-GCM',iv}, await sealKey(secret), enc.encode(JSON.stringify(data)));
  return b64(iv) + '.' + b64(ct);
}
export async function unseal(secret, token, type, now) {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const raw = await crypto.subtle.decrypt({name:'AES-GCM', iv:unb64(parts[0])}, await sealKey(secret), unb64(parts[1]));
    const out = JSON.parse(dec.decode(raw));
    return out.type === type && Number.isInteger(out.exp) && out.exp > now ? out : null;
  } catch { return null; }
}
export async function verifyGoogle(idToken, clientId, nonce, now, fetcher = fetch) {
  if (typeof idToken !== 'string' || idToken.length > 16000) throw new Error('Invalid token');
  const parts = idToken.split('.');
  if (parts.length !== 3) throw new Error('Invalid token');
  const [h,p,s] = parts;
  const header = JSON.parse(dec.decode(unb64(h)));
  const claims = JSON.parse(dec.decode(unb64(p)));
  if (header.alg !== 'RS256' || typeof header.kid !== 'string' || header.kid.length > 200) throw new Error('Invalid algorithm');
  const response = await fetcher('https://www.googleapis.com/oauth2/v3/certs', {redirect:'error'});
  if (!response.ok) throw new Error('Google keys unavailable');
  const jwks = await response.json();
  const jwk = jwks.keys?.find(k => k.kid === header.kid && k.kty === 'RSA' && (!k.alg || k.alg === 'RS256') && (!k.use || k.use === 'sig'));
  if (!jwk) throw new Error('Unknown signing key');
  const key = await crypto.subtle.importKey('jwk', jwk, {name:'RSASSA-PKCS1-v1_5', hash:'SHA-256'}, false, ['verify']);
  if (!await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, unb64(s), enc.encode(h+'.'+p))) throw new Error('Invalid signature');
  if (!['https://accounts.google.com','accounts.google.com'].includes(claims.iss) ||
      claims.aud !== clientId || (claims.azp && claims.azp !== clientId) ||
      !Number.isInteger(claims.exp) || claims.exp <= now ||
      !Number.isInteger(claims.iat) || claims.iat > now+60 || claims.iat < now-600 ||
      claims.exp <= claims.iat ||
      (claims.nbf !== undefined && (!Number.isInteger(claims.nbf) || claims.nbf > now+60)) ||
      claims.nonce !== nonce || typeof claims.sub !== 'string' || !/^[A-Za-z0-9_-]{1,255}$/.test(claims.sub)) throw new Error('Invalid claims');
  return claims.sub;
}
