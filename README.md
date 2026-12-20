# BrainBoard

BrainBoard è una piccola web app italiana di giochi logici quotidiani. La versione 0.2 è una PWA statica, senza dipendenze esterne, con 17 minigiochi e cinque categorie.

## Avvio

Dalla cartella del repository, eseguire:

```bash
python -m http.server 8080
```

Aprire http://localhost:8080. È possibile provare i giochi e salvare i propri risultati nel browser anche senza account.

## Pubblicazione su Cloudflare Workers

La produzione usa Cloudflare Workers Static Assets e la configurazione `wrangler.jsonc`. Il repository GitHub è collegato a Workers Builds; ogni push su `main` produce una nuova versione. Il comando di deploy è `npx wrangler deploy`, senza build. La configurazione `.assetsignore` permette solo i file pubblici della PWA.

Indirizzo di produzione: https://brainboard.oscar-zanotti-oz.workers.dev/

## Catalogo v0.2

| Categoria | Giochi |
| --- | --- |
| Logica | Torri, Orbita, Circuito, Bilancia |
| Visuale | Sentiero, Nonogram, Mosaico |
| Numeri | Sudoku, Somma, Serie, Frazioni |
| Memoria | Eco, Duo, Lampo |
| Parole | Anagrammi, Lessico, Alfabeto |

## Pubblicazione alternativa su GitHub Pages

1. Creare un repository pubblico GitHub e caricare i file del progetto alla radice del ramo `main`.
2. Nelle impostazioni del repository, aprire **Pages**.
3. Per la sorgente di pubblicazione scegliere **Deploy from a branch**, ramo `main` e cartella `/ (root)`.
4. Al termine del deployment, il sito sarà disponibile all'URL indicato da Pages (normalmente `https://<utente>.github.io/<repository>/`).

Non sono necessari un server applicativo, Xcode o un account Apple Developer per testare questa versione PWA via browser.

## Installazione su telefono

Aprire l'URL HTTPS pubblicato. Su iPhone, da Safari utilizzare **Condividi → Aggiungi alla schermata Home**. Su Android, dal menu del browser scegliere l'opzione di installazione o di aggiunta alla schermata Home, se disponibile. Una volta caricati gli asset, la PWA può funzionare anche offline.

## Risultati e classifica

Il profilo e i risultati sono salvati nella memoria del browser (`localStorage`). La classifica è locale al dispositivo: non mostra utenti fittizi, non sincronizza i risultati tra telefoni e non è una competizione online. La cancellazione dei dati del browser comporta la perdita dei risultati. Le partite quotidiane e quelle di allenamento sono separate; la classifica ordina prima per correttezza, poi per tempo e a parità per errori e mosse.

La data e il risultato vengono gestiti dal client: questa versione è ideale per prototipare e testare, non per una graduatoria competitiva resistente alle manipolazioni.

## Prossimi passi

Per una classifica condivisa e account reali, si può integrare un backend come Supabase (autenticazione e database Postgres), associando i punteggi agli utenti e agli identificativi delle sfide quotidiane. Prima di aprire graduatorie pubbliche serviranno criteri di verifica lato server, limiti anti-abuso, gestione della privacy, consenso quando necessario e regole di accesso per ogni tabella.

Per la distribuzione nativa negli store si potrà valutare un wrapper mobile o una riscrittura con tecnologia multipiattaforma, oltre alla firma, verifica e pubblicazione richieste dagli store.

## Test

Eseguire `node tests/puzzles.mjs`, `node tests/logica-v2.mjs`, `node tests/numeri-v2.mjs`, `node tests/memoria-v2.mjs`, `node tests/parole-v2.mjs` e `node tests/integration-v2.mjs` per verificare generatori, risolubilità, classifiche locali e configurazione. Non ci sono dipendenze npm richieste.
