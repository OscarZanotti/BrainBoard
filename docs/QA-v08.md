# QA v0.8 — punteggio a scalare (25 dicembre 2026)

**Verificato**
- 21 suite automatiche del README (`integration-v2` resta storica e non va contata).
- `dev/qa-browser.py`, Chromium headless con Worker locale, D1 e Google finti: 44 partite vinte con tocchi simulati, due per ognuno dei 22 giochi, a 390×844 e 360×640. Nessuno scroll orizzontale o nella pagina di gioco; unici errori di console i 401 attesi prima dell'accesso.
- Schermate a 360×640: punteggio in diretta, «−20» e «−30», costo del prossimo indizio, risultato con e senza «Senza aiuti».
- Pausa in secondo piano, doppio tocco sull'indizio e indizi oltre il terzo: test su DOM sostitutivo (`shell-v7`).
- Migrazione 0004 su SQLite locale: righe, `rowid` e punteggi conservati.

**Non verificato**
- Telefoni reali (iOS, Android), compresa la pausa con telefonata o schermo bloccato.
- Migrazione 0004 su un D1 vero: l'account resta spento.
- Equilibrio dei tempi di riferimento con giocatori veri.
