# BrainBoard v0.2 — QA di rilascio

## Ambito

- 17 giochi: i 5 esistenti e 12 nuovi, categorie e catalogo giornaliero.
- Contratti JavaScript, generatori deterministici, rendering dell'app con DOM sostitutivo, PWA e configurazione Cloudflare.
- Persistenza e classifiche **locali**; backend online non incluso.

## Comandi di verifica

```sh
node tests/puzzles.mjs
node tests/logica-v2.mjs
node tests/numeri-v2.mjs
node tests/memoria-v2.mjs
node tests/parole-v2.mjs
node tests/integration-v2.mjs
```

Il controllo `integration-v2.mjs` esamina il catalogo dei 17 moduli, i metadati e la presenza di `create`, campiona il generatore puro di ogni gioco, esegue il rendering di home/classifiche/profilo mediante un DOM sostitutivo, controlla il progresso, la separazione allenamento/giornaliera, l'escaping del nickname, il fallback di navigazione e l'installazione della cache di `sw.js` in una VM. Controlla inoltre il manifest PWA e l'allowlist degli asset Cloudflare. Non equivale a una verifica in un browser reale.

## Esito e note

| Suite | Esito | Copertura |
|---|---|---|
| `puzzles.mjs` | PASS | 5.000 puzzle deterministici originali/soluzioni, classifiche locali e profilo |
| `logica-v2.mjs` | PASS | 3.000 casi di Circuito, Bilancia, Mosaico |
| `numeri-v2.mjs` | PASS | 3.000 puzzle e 14.000 turni di Somma, Serie, Frazioni |
| `memoria-v2.mjs` | PASS | 1.500 puzzle di Eco, Duo, Lampo |
| `parole-v2.mjs` | PASS | 1.500 sfide e 5.500 round di Anagrammi, Lessico, Alfabeto |
| `integration-v2.mjs` | PASS | 17 moduli, generazione deterministica campionata, catalogo, filtri categoria, progressi, risultati giornalieri e permalink, selezione classifiche, modalità e accuratezza, escaping, cache di 26 asset con pulizia e fallback offline simulato, manifest e allowlist Cloudflare |

**Totale:** 14.000 casi con seed nelle cinque suite di gioco, più la suite di integrazione. Tutte le suite sono passate in locale.

- Browser mobile reale: non eseguibile localmente; il runtime contiene il pacchetto Playwright, ma non un binario Chromium. È necessario aprire il deployment Cloudflare e provare i giochi e la navigazione su browser.
- Cache offline: dopo il primo caricamento online, il Service Worker deve installare la cache v2; la simulazione verifica l'elenco di precache, non una disconnessione reale.
- I dati in `localStorage` restano specifici dell'origine effettiva: GitHub Pages e Cloudflare non condividono automaticamente le partite; non è una regressione dei giochi.
- La classifica è locale e i risultati client-side non sono una classifica globale verificata da server.

