# QA v0.10 — statistiche, giro in ogni pagina, icona (27 dicembre 2026)

**Cosa cambia**
- Statistiche (`analysis.js` calcoli, `ui/charts.js` grafici, `stats.js` pagine): panoramica e pagina per ogni gioco (`#statistics/<id>`).
- *Miglioramento*: per ogni livello confronta la prima metà delle partite con l'ultima, poi media pesata. Servono almeno 2 coppie; sotto 25 punti o sotto l'errore stimato è «stabile».
- Contano solo le partite con regole e punteggio attuali (`isCurrent`): prima della v0.8 il cronometro non si fermava in secondo piano.
- Radar: uno con le aree e uno per area con i suoi giochi, scala fissa 0–1100. In inglese le aree sono 4.
- La lavagna gira a ogni cambio di pagina (`whenFlat`: il cronometro parte a lavagna ferma). Sfogliare il calendario resta con il cancellino.
- Icona: cervello a cinque colori, da `scripts/make-icons.py`; nomi nuovi per superare la cache, versione «maskable» per Android.

**Verificato**
- `node scripts/test.mjs`, compresa `tests/analysis-v10.mjs`.
- Chromium headless a 390 e 1100 px con 269 partite simulate, italiano e inglese; tocco sui grafici; giro in 10 passaggi, anche verso e da una partita. Colori dei grafici controllati per daltonismo.

**Non verificato**
- Telefoni reali: fluidità, icona installata su iPhone e Android.
- Soglia di 25 punti con giocatori veri: da ritarare quando ci saranno dati.

**v0.10.1:** senza partite, o con sole partite del punteggio precedente, la pagina mostra le cornici dei grafici e il motivo (prima sparivano). Con meno di 5 giorni di gioco l'andamento è partita per partita.
