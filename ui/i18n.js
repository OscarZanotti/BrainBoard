// v0.9 — lingua dell'interfaccia: italiano (nel codice) o inglese (dizionario ui/en.js, scaricato solo se serve).
// L'inglese è un ultimo passaggio sul DOM: un osservatore traduce testi e attributi prima che vengano disegnati,
// così la shell e i giochi restano scritti in una lingua sola. Le scritte dell'utente portano translate="no".
// Una frase nuova senza traduzione resta in italiano: tests/i18n-v9.mjs e dev/qa-i18n.py la segnalano.
const KEY = 'brainboard:lang:v1';
const ATTRS = ['aria-label', 'title', 'placeholder', 'aria-valuetext', 'label', 'alt'];
let current = 'it', table = null, rules = [];
export const LANGS = Object.freeze({ it: 'Italiano', en: 'English' });
export const lang = () => current;
export const locale = () => current === 'en' ? 'en-GB' : 'it-IT';
export const missing = new Set(); // frasi senza traduzione incontrate (per i controlli)

function detect() {
  const store = globalThis.localStorage;
  try {
    const saved = store?.getItem(KEY);
    if (Object.hasOwn(LANGS, saved ?? '')) return saved;
    // chi gioca già in italiano non cambia lingua da solo dopo un aggiornamento
    if (store?.getItem('brainboard:results:v1') || store?.getItem('brainboard:profile:v1')) return 'it';
  } catch { /* storage bloccato */ }
  if (typeof document === 'undefined' || typeof document.createElementNS !== 'function') return 'it';
  return /^it\b/i.test(globalThis.navigator?.language || 'it') ? 'it' : 'en';
}
export function setLang(id) {
  if (!Object.hasOwn(LANGS, id)) return false;
  try { globalThis.localStorage?.setItem(KEY, id); return true; } catch { return false; }
}
/** carica il dizionario (usato da initLang e dai test) */
export async function loadEnglish() {
  const m = await import('./en.js');
  table = m.TABLE; rules = m.RULES; current = 'en';
}
/** traduce una frase; se manca la restituisce com'è */
export function t(text) {
  if (!table || typeof text !== 'string') return text;
  const s = text.trim();
  if (!s || !/\p{L}/u.test(s)) return text;
  const out = lookup(s);
  return out === s ? text : text.replace(s, () => out);
}
function lookup(s) {
  if (table.has(s)) return table.get(s);
  for (const [re, fn] of rules) { const m = s.match(re); if (m) return fn(m, part => t(part)); }
  if (s.includes(' · ')) return s.split(' · ').map(p => t(p)).join(' · ');
  missing.add(s);
  return s;
}
const written = new WeakMap(); // nodo → ultimo testo scritto da noi: evita di ritradurre l'inglese
const frozen = n => (n.nodeType === 1 ? n : n.parentElement)?.closest('[translate="no"],script,style');
function doText(n) {
  const v = n.data;
  if (written.get(n) === v || frozen(n)) return;
  const out = t(v); written.set(n, out); if (out !== v) n.data = out;
}
function doAttr(e, a) {
  const v = e.getAttribute(a); if (!v) return;
  let mine = written.get(e); if (!mine) written.set(e, mine = {});
  if (mine[a] === v || e.closest('[translate="no"]')) return;
  const out = t(v); mine[a] = out; if (out !== v) e.setAttribute(a, out);
}
function walk(root) {
  if (root.nodeType === 3) { doText(root); return; }
  if (root.nodeType !== 1 || frozen(root)) return;
  const sel = ATTRS.map(a => `[${a}]`).join(',');
  for (const e of [root, ...root.querySelectorAll(sel)]) for (const a of ATTRS) if (e.hasAttribute(a)) doAttr(e, a);
  const w = document.createTreeWalker(root, 4); while (w.nextNode()) doText(w.currentNode);
}
/** da chiamare prima del primo disegno */
export async function initLang() {
  if (detect() !== 'en') return;
  try { await loadEnglish(); } catch (e) { console.warn('Inglese non disponibile', e); return; } // offline la prima volta: resta l'italiano
  document.documentElement.setAttribute('lang', 'en');
  if (typeof MutationObserver !== 'function') return;
  new MutationObserver(list => {
    for (const m of list) {
      if (m.type === 'characterData') doText(m.target);
      else if (m.type === 'attributes') doAttr(m.target, m.attributeName);
      else for (const n of m.addedNodes) walk(n);
    }
  }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  walk(document.body);
}
