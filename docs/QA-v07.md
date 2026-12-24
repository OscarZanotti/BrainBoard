# QA v0.7 — 24 dicembre 2026

Branch `feature/v0.7-veloce-e-nuovi-giochi`. Misure in Chromium headless su questa macchina, non su un telefono vero: contano i rapporti, non i valori assoluti.

## Prestazioni, v0.6 → v0.7
390×844, densità 3, CPU rallentata 4×, rete a 1,2 MB/s con 100 ms di latenza, senza service worker.

| Misura | v0.6 | v0.7 |
| --- | --- | --- |
| Prima apertura: contenuto visibile | 1,59 s | 1,06 s |
| Dati scaricati / richieste | 737 KB / 41 | 335 KB / 23 |
| Disegno (raster + composizione) andando alla home, CPU piena | 1470 ms | 32 ms |
| Disegno aprendo una categoria | 460 ms | 37 ms |
| Lavoro del thread principale tornando alla home | 409 ms | 98 ms |
| Fotogramma peggiore aprendo Sudoku livello 5 | 133 ms | 33 ms |

Riapertura con service worker su `wrangler dev`: circa 0,1 s, dalla rete solo `/api/health`.

## Verificato
- Suite Node: tutte PASS (`integration-v2`, storica, resta esclusa come prima).
- 3300 puzzle (22 giochi × 5 livelli × 30 seed): soluzione unica dove prevista; le impronte dei 17 giochi precedenti sono invariate.
- `dev/qa-browser.py`: 44 partite vinte nel browser, 22 a 390×844 (sfide di oggi, ai livelli del giorno) e 22 a 360×640 (sfide di ieri), con account simulato.
- Trascinamento e doppio tocco con eventi touch: Riquadri, Corone, Nonogram, Torri. In Nonogram e Torri il primo tocco risponde subito (prima aspettava 280 ms).
- `wrangler dev`: intestazioni di `_headers`, file privati non serviti, avvio e partita offline.

## Corretto
- L'avvio offline ora usa `./`: Cloudflare reindirizza `/index.html` a `/`, e una risposta reindirizzata non può aprire una pagina.

## Non verificato
- Telefoni reali (Safari iOS e Android), PWA installata, lettori di schermo, audio.
- Il deploy su Cloudflare. (Il passaggio da v0.6 a v0.7 con la vecchia cache è provato in Chromium: aggiornato al primo ricaricamento, risultati conservati.)

## Limiti noti
- Bilancia a 360×640 ai livelli alti scorre nel proprio riquadro; Alfabeto al livello 5 sfora di circa 16 px sullo stesso formato.
