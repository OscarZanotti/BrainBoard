# BrainBoard v0.3 — QA di rilascio

## Obiettivi

- 17 giochi originali, organizzati in cinque categorie a mosaico, più preferiti, calendario e profilo.
- Allenamento su tre livelli; sfide quotidiane standard deterministiche, compatibili con v0.2.
- Cinque temi, colori personalizzabili, transizioni leggere disattivabili, suoni ed ambient originali via WebAudio.
- Statistiche locali globali, per categoria e per gioco, con filtri di periodo, modalità e difficoltà. I risultati storici v0.2 mantengono gli ID e il livello standard.
- Nessun account, paywall, servizio audio esterno, database online o costo introdotto dall'applicazione.

## Suite eseguite

| Comando | Risultato | Copertura |
|---|---|---|
| `node tests/puzzles.mjs` | PASS | 5.000 puzzle e classifiche iniziali |
| `node tests/logica-v2.mjs` | PASS | 3.000 puzzle |
| `node tests/numeri-v2.mjs` | PASS | 3.000 puzzle, 14.000 turni |
| `node tests/memoria-v2.mjs` | PASS | 1.500 puzzle |
| `node tests/parole-v2.mjs` | PASS | 1.500 puzzle |
| `node tests/difficulty-a.mjs` | PASS | 2.880 varianti, 24 percorsi di completamento UI con DOM sostitutivo |
| `node tests/difficulty-b.mjs` | PASS | 13.500 varianti (9 giochi × 3 livelli × 500 seed) |
| `node tests/legacy-seeds-v3.mjs` | PASS | 136 puzzle standard identici a quelli del commit v0.2 |
| `node tests/data-v3.mjs` | PASS | Migrazione, preferiti, impostazioni, fallback storage, filtri, medie, escaping, streak |
| `node tests/audio-v3.mjs` | PASS | WebAudio mock: attivazione, cue, volume, pausa, musica e fallback |
| `node tests/shell-v3.mjs` | PASS | Navigazione, categorie, calendario, preferiti, profilo, risultato idempotente e impostazioni con DOM sostitutivo |
| `node tests/release-v3.mjs` | PASS | 17 moduli, 29 percorsi offline, cache v3, allowlist e configurazione Cloudflare |

Le suite dei generatori coprono 30.380 casi complessivi, oltre alla verifica di compatibilità con 136 snapshot della versione precedente. I test su DOM sostitutivo e WebAudio mock non equivalgono a test su dispositivi fisici. Le vecchie aspettative di layout in `integration-v2.mjs` sono sostituite dalle suite shell e release v0.3.

## Verifica produzione Cloudflare

Deploy da GitHub `main` verificato sul dominio di produzione; controllati home a mosaico, navigazione, preferiti, scelta del livello, calendario, profilo e statistiche. Apertura effettiva di tutti i 17 giochi a livello difficile; partita Lampo difficile completata per 7 griglie da 25 celle, con un errore intenzionale (8 mosse, 88% di correttezza) e conseguente registrazione nel profilo e nelle medie. Cambio Salvia/Lavanda e prova di sfondo scuro + pedine bianche con contrasto adattivo verificati nel browser. Il collaudo è stato effettuato su browser desktop; non equivale a verifica su Safari/iPhone fisico o a verifica acustica.

## Verifiche da fare su iPhone/Android fisici

1. Aprire BrainBoard in Safari; verificare i quadratoni e le transizioni, sia in modalità normale sia con movimento ridotto.
2. Provare le griglie più dense ai livelli avanzati, senza zoom involontario o scroll orizzontale.
3. Toccare i cuori e verificare la pagina Preferiti dopo la riapertura.
4. Aprire una data passata e completare una sfida; controllare data, risultati, statistiche e classifica.
5. Cambiare tema e colori dello sfondo e delle pedine. Verificare anche colori chiari/scuri e ripristino.
6. Verificare gli effetti sonori e la musica opzionale con volume basso, silenzioso, interruzione e ritorno in app. L'aptica è disponibile solo se il sistema/browser supporta la relativa API.
7. Aggiungere alla Home; dopo aver caricato tutti gli asset, scollegarsi da Internet e rigiocare.

Classifiche, preferiti, profilo e statistiche sono locali all'origine browser. Il backend globale, la sincronizzazione e la monetizzazione volontaria restano ambiti futuri.
