# QA — account Codex
Data: 21 dicembre 2026. Branch indipendente `feature/account-codex`.

## Eseguiti (Node 24.24.0)

**14 suite PASS**: puzzles, logica-v2, numeri-v2, memoria-v2, parole-v2, difficulty-a, difficulty-b, legacy-seeds-v3 (136 impronte immutate), data-v3, audio-v3, shell-v4 (DOM simulato + partita Sudoku), release-v4 (48 asset, API/OAuth bypass), account-worker (SQLite effettivo in memoria, Google simulato con coppia RSA), account-data (guest/account, import, editing concorrente, cambio utente e cancellazione locale).

```sh
for t in puzzles logica-v2 numeri-v2 memoria-v2 parole-v2 difficulty-a difficulty-b legacy-seeds-v3 data-v3 audio-v3 shell-v4 release-v4 account-worker account-data; do node tests/$t.mjs || exit 1; done
```

Backend: testati scope openid, PKCE, verifica firma/falso audience/state, consenso versione/età, CSRF, cookie flags, SHA-256 sessione, normalizzazione e rimozione nomi allegati ai risultati, collisione username, separazione utenti, CAS 409, daily dedup, export, revoca, scadenza, delete transazionale. Test storage: guest preservato, import solo esplicito, patch locali in-flight preservate.

## Non verificati / gate prima del rilascio

- `tests/account-browser.mjs`: test aggiunto per mobile Chromium con API/Google mock. **NON ESEGUITO con successo:** installazione Chromium non presente nel container; il tentativo di launch è fallito, non è un PASS. Su macchina con Playwright e Chromium, eseguire `node tests/account-browser.mjs` (opzionale `CHROMIUM_PATH`). 
- Non è stato eseguito Wrangler deploy o testato D1 reale; l'adapter SQLite emula il contratto D1 prepare/bind/first/run/batch. Verificare su Cloudflare staging prima di pubblicare.
- Verificare OAuth vero con Google Console, gestione redirect, Safari iOS/PWA e Android. QA tastiera, schermi stretti, focus, più schede, storage insufficiente e recupero dopo offline lungo.
- Valutazione carico, rate limit, monitoraggio, gestione segreti e policy fornitore; revisione legale e informazioni del titolare incomplete. Gli account sono disabilitati nel config di default; nessun costo o deploy autorizzato.
