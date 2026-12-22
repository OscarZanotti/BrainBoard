# BrainBoard – Chalk Edition (Codex)

> **Nota del 21/12/2026 (integrazione).** Questo documento descrive il branch `feature/chalk-edition-codex` così come l'ha consegnato Codex. Sul branch `feature/chalk-account` la Chalk Edition è stata unita al backend vero di `feature/account`: account demo (`demo-api.js`, `demo-progress.js`, `account.js`, `legal.js`, `legal-config.js`) rimosso, informative in `legal/`, punteggio ricalcolato dal server, test storici aggiornati o sostituiti. Stato attuale: [README](../README.md) e [HANDOFF](HANDOFF-2026-12-21.md).

Versione di confronto derivata da `feature/quaderno`, corrispondente all'anteprima Chalk Edition del 21 dicembre 2026. Non è un rilascio production-ready: il login e la sincronizzazione sono simulati in locale e non chiamano Google né Cloudflare D1. Non inserire dati reali nel profilo demo. Il repository è pubblico: non aggiungere segreti, credenziali o dati personali.

## Avvio e QA

Dal root del branch:
```sh
python3 -m http.server 8000
# Aprire http://localhost:8000/
# Node.js moderno (test ESM senza dipendenze)
node tests/audio-foley.mjs
node tests/calendar.mjs
node tests/category-filters.mjs
node tests/five-levels.mjs
node tests/gameplay-five-levels.mjs
```

Le cinque suite della Chalk Edition sono passate: 2.550 puzzle deterministici (30 seed × 17 giochi × 5 livelli), 85 percorsi di completamento tramite DOM simulato, oltre a calendario, filtri, scoring, sync demo e audio. Bilancia verificata anche manualmente nel browser desktop e in viewport stretta. I test storici di feature/quaderno sono conservati per riferimento: possono richiedere aggiornamenti dove il nuovo gameplay ha volutamente cambiato le regole; non considerarli automaticamente passati.

## Modifiche

- Stile lavagna scura, font con trama a gesso, disegni e icone a mano; suoni gesso/cancellino, disegno libero. Font Chalk Hand derivato da Nanum Pen Script, con nome interno distinto; Chalk Script da Kalam e Chalk Print da Patrick Hand. Licenze OFL in fonts/.
- Home con sfida di oggi, saluto, nome, serie e fiamma; calendario giorno/settimana/mese/anno; filtri categoria in calendario, preferiti se presenti, classifica e statistiche, non amici.
- Allenamento e statistiche per singolo gioco, collegamenti incrociati. Allenamento: Principiante, Facile, Normale, Difficile, Esperto. Giornaliera: Normale per parità.
- Torri e Nonogram: doppio tap per vuoto, click destro alternativo, X da tastiera; Sudoku: note.
- Bilancia: figure degli indizi originali, posizionamento di forme sui piatti collegati, esito solo premendo Verifica; tutte le bilance corrette salgono di 45 gradi.
- Circuito: completamento automatico; Sentiero: ostacoli e visita obbligatoria di tutte le caselle accessibili.
- Eco: coperto all'inizio, tap, 4 secondi di esposizione, poi riproduzione senza limite obbligatorio. Mosaico: modello più grande, visibile inizialmente 6,5 secondi, poi replay limitati.
- Alfabeto: trascinamento oppure selezione + tap, conteggio aggregato delle risposte corrette; nessun feedback su quali siano errate. Orbita: due simboli, griglie e vincoli più complessi.
- Max 5 verifiche manuali per gioco; in quelli che verificano, feedback aggregato; auto-completamento se corretto salvo Bilancia. Indizi 2 o 3 per gioco.
- Scoring provvisorio in scoring.js: fino a 1000 punti; precisione fino a 500, velocità fino a 300, bonus 100 ciascuno per zero errori e zero aiuti, penalità per errori/indizi/verifiche (prima verifica obbligatoria di Bilancia gratuita). Risultati preesistenti non ricevono bonus non documentabili.

## Integrazione con backend vero

Confrontare `feature/account` e `feature/account-codex`. L'attuale account.js importa demo-api.js: NON usare questa finta API in produzione. Portare UI e gameplay nel backend scelto, conservando OAuth, cookie, validazione e privacy verificata. Non fidarsi dei punteggi calcolati dal client: prima della classifica globale definire un protocollo server-side contro manipolazione, replay e doppio invio, con limiti, seed, versione puzzle e score, regole di difficoltà e punteggio. Gestire la compatibilità con i risultati persistiti e le migrazioni; mantenere salvataggi offline e sync con conflitti. Verificare su PC e iPhone/Android reali. Completare il QA e la revisione delle informative prima di pubblicare su main.
