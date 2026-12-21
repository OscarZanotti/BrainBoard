// Risposte, cookie, lettura sicura dei corpi e controlli CSRF.
export const MAX_BODY = 64 * 1024;

const SECURITY_HEADERS = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY',
  'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
};

export class HttpError extends Error {
  constructor(status, code) { super(code); this.status = status; this.code = code; }
}

export function json(data, status = 200, extra = {}) {
  const headers = new Headers({ 'Content-Type': 'application/json; charset=utf-8', ...SECURITY_HEADERS });
  for (const [k, v] of Object.entries(extra)) {
    if (k.toLowerCase() === 'set-cookie') for (const c of [].concat(v)) headers.append('Set-Cookie', c);
    else headers.set(k, v);
  }
  return new Response(JSON.stringify(data), { status, headers });
}
export const fail = (status, code, extra) => json({ error: code }, status, extra);

export function redirect(location, cookies = []) {
  const headers = new Headers({ Location: location, ...SECURITY_HEADERS });
  for (const c of cookies) headers.append('Set-Cookie', c);
  return new Response(null, { status: 302, headers });
}

/** cookie __Host-: Secure, Path=/, senza Domain; sempre HttpOnly e SameSite=Lax */
export function setCookie(name, value, maxAge) {
  return `${name}=${value}; Max-Age=${Math.max(0, Math.floor(maxAge))}; Path=/; HttpOnly; Secure; SameSite=Lax`;
}
export const clearCookie = name => `${name}=; Max-Age=0; Path=/; HttpOnly; Secure; SameSite=Lax`;

export function getCookie(request, name) {
  const header = request.headers.get('Cookie') || '';
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) {
      const v = part.slice(i + 1).trim();
      return /^[A-Za-z0-9._-]{1,2048}$/.test(v) ? v : null;
    }
  }
  return null;
}

/** scritture: Origin identico al sito e Content-Type JSON (difesa CSRF insieme a SameSite=Lax) */
export function checkWrite(request) {
  const origin = request.headers.get('Origin');
  if (!origin || origin !== new URL(request.url).origin) throw new HttpError(403, 'bad_origin');
  const type = (request.headers.get('Content-Type') || '').split(';')[0].trim().toLowerCase();
  if (type !== 'application/json') throw new HttpError(415, 'bad_content_type');
}

/** legge il corpo JSON con un limite di dimensione (anche senza Content-Length) */
export async function readJson(request, limit = MAX_BODY) {
  const declared = Number(request.headers.get('Content-Length'));
  if (Number.isFinite(declared) && declared > limit) throw new HttpError(413, 'too_large');
  if (!request.body) return {};
  const reader = request.body.getReader(), chunks = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) { try { await reader.cancel(); } catch {} throw new HttpError(413, 'too_large'); }
    chunks.push(value);
  }
  if (!size) return {};
  const buf = new Uint8Array(size); let off = 0;
  for (const c of chunks) { buf.set(c, off); off += c.byteLength; }
  let data;
  try { data = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(buf)); } catch { throw new HttpError(400, 'bad_json'); }
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new HttpError(400, 'bad_json');
  return data;
}
