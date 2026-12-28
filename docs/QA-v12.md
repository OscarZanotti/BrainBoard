# QA v0.12 — 28 giochi nuovi (28 dicembre 2026)

Obiettivo: almeno 10 giochi per sezione, con meccaniche diverse. Da 22 a 50 giochi. I 22 esistenti, gli ID, i seed e i dati locali non cambiano.

## Verificato
- `node scripts/test.mjs`: tutte le suite, compresa la nuova `tests/games-v12.mjs`: 4.200 enigmi deterministici e risolvibili (soluzione unica dove esiste un contatore), 420 partite nel DOM finto (percorso vincente senza errori, solo indizi, tocchi a caso), 1.120 impronte congelate.
- `dev/qa-v12.py` in Chromium headless, dalla shell, con tocchi veri: a 390×844 56 partite vinte in italiano (livelli 1 e 5) e 23 in inglese (livello 4); a 360×640 28 partite (livello 5). Nessuno scorrimento orizzontale, nessun errore JavaScript.
- Trascinamento con puntatore: Intreccio, Ponti, Parcheggio, Fusione, Linea.
- Generazione sotto 0,15 s in Node a ogni livello. Parcheggio usa 224 schemi calcolati prima (`dev/parcheggio-schemi.mjs`), anche ribaltati.

## Limiti noti
- Su schermi bassi (360×640) scorrono le frasi di Indagine, il testo di Racconto e lo schema di Cruciverba; tastiera e definizione restano visibili.
- Parola segreta accetta qualunque sequenza di lettere: non c'è un dizionario di controllo.
- `BASE_SECONDS` dei giochi nuovi: stime, non tempi reali.

## Non verificato
- Telefoni reali (Safari iOS, Android), audio, lettori di schermo, aggiornamento della PWA installata, Worker e D1 veri.
