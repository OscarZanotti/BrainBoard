# BrainBoard

BrainBoard è una piccola web app italiana di giochi logici quotidiani. La versione 0.3 è una PWA statica, senza dipendenze esterne, con 17 minigiochi, cinque categorie e un’esperienza personalizzabile. Tutti i giochi restano gratuiti.

## Avvio

Dalla cartella del repository, eseguire:

```bash
python -m http.server 8080
```

Aprire http://localhost:8080. È possibile provare i giochi e salvare i propri risultati nel browser anche senza account.

## Pubblicazione su Cloudflare Workers

La produzione usa Cloudflare Workers Static Assets e la configurazione `wrangler.jsonc`. Il repository GitHub è collegato a Workers Builds; ogni push su `main` produce una nuova versione. Il comando di deploy è `npx wrangler deploy`, senza build. La configurazione `.assetsignore` permette solo i file pubblici della PWA.

Indirizzo di produzione: https://brainboard.oscar-zanotti-oz.workers.dev/

## Catalogo

| Categoria | Giochi |
| --- | --- |
| Logica | Torri, Orbita, Circuito, Bilancia |
| Visuale | Sentiero, Nonogram, Mosaico |
| Numeri | Sudoku, Somma, Serie, Frazioni |
| Memoria | Eco, Duo, Lampo |
| Parole | Anagrammi, Lessico, Alfabeto |

## Esperienza v0.3

- Catalogo per categoria e giochi preferiti, calendario delle sfide quotidiane e profilo con statistiche.
- Allenamento su tre livelli; la sfida giornaliera usa il livello standard e il seed della data per conservare la comparabilità e i risultati storici.
- Temi delicati e colori personalizzabili, animazioni riducibili, suoni di interazione e musica ambient originale sintetizzata con WebAudio. La musica è facoltativa e richiede un gesto di attivazione; non ci sono download audio o servizi esterni.
- Dati personali, preferenze, preferiti, risultati e livelli sono conservati nel browser. Nessun account o abbonamento necessario.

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

Per una classifica condivisa e account reali, si può aggiungere un backend Cloudflare Workers + D1 e un sistema di autenticazione, associando i punteggi agli utenti e agli identificativi delle sfide quotidiane. Prima di aprire graduatorie pubbliche serviranno criteri di verifica lato server, limiti anti-abuso, gestione della privacy, consenso quando necessario e regole di accesso per ogni tabella.

Per la distribuzione nativa negli store si potrà valutare un wrapper mobile o una riscrittura con tecnologia multipiattaforma, oltre alla firma, verifica e pubblicazione richieste dagli store.

## Test

Eseguire le suite di generatori originali (`tests/puzzles.mjs`, `tests/logica-v2.mjs`, `tests/numeri-v2.mjs`, `tests/memoria-v2.mjs`, `tests/parole-v2.mjs`) e le verifiche di livello, dati e rilascio v0.3 descritte in `docs/QA-v03.md`. `tests/integration-v2.mjs` resta una verifica storica del layout v0.2 (sostituita dalle verifiche v0.3). Non ci sono dipendenze npm obbligatorie per giocare.
