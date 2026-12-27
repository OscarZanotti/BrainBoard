// v0.9 — condivisione dei risultati: foglio di condivisione del telefono, altrimenti copia negli appunti.
// Il testo non rivela mai le soluzioni. Restituisce 'shared' | 'copied' | 'cancelled' | 'failed'.
export const appUrl = () => { try { return new URL('./', String(location.href).split('#')[0]).href; } catch { return ''; } };
export async function shareText(text, url = appUrl()) {
  const nav = globalThis.navigator;
  if (typeof nav?.share === 'function') {
    try { await nav.share({ text, url }); return 'shared'; }
    catch (e) { if (e?.name === 'AbortError') return 'cancelled'; } // chiuso dall'utente: niente copia a sorpresa
  }
  try { await nav.clipboard.writeText(url ? text + '\n' + url : text); return 'copied'; } catch { return 'failed'; }
}
