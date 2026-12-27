# QA v0.9 — sfida di oggi, condivisione, inglese, lavagna girevole (27 dicembre 2026)

**Verificato**
- `node scripts/test.mjs`: 23 suite e impronta della cache. Nuove: `daily-v9` (1.200 giorni: un gioco per categoria, mai lo stesso due giorni di fila, rotazione equa; totale; ripieghi della condivisione) e `i18n-v9` (frasi fisse coperte dal dizionario).
- `dev/qa-i18n.py`, Chromium headless in inglese a 390×844: tutte le pagine e 17 giochi × 5 livelli, con indizi e qualche tocco.
- Giro della lavagna nei due versi, tocchi veloci su più segnalibri, animazioni ridotte (nessun giro), copia del risultato, cambio di lingua, offline in inglese dopo la prima apertura.
- Nessuno scroll orizzontale a 360×640 nella pagina della sfida.

**Non verificato**
- Telefoni reali (iOS, Android): fluidità del giro e foglio di condivisione vero.
- Revisione dell'inglese da parte di un madrelingua; pagine dell'account in inglese (account spento).

**Da sapere**
- I totali sono confrontabili tra chi gioca nella stessa lingua: in inglese il quinto gioco è diverso.
- `manifest.webmanifest` (nome e descrizione dell'app installata) resta in italiano.
