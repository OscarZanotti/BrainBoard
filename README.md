# BrainBoard

**Quiet Play — v0.3** · Allenamento mentale quotidiano, gratuito, progettato prima di tutto per smartphone.

- **App pubblica:** [brainboard.oscar-zanotti-oz.workers.dev](https://brainboard.oscar-zanotti-oz.workers.dev/)
- **Repository:** [OscarZanotti/BrainBoard](https://github.com/OscarZanotti/BrainBoard)
- **Stato:** PWA funzionante, in fase di prototipo pubblico; 17 giochi × 3 livelli di allenamento, cinque categorie e cinque palette.
- **Ultimo collaudo funzionale documentato:** 20 dicembre 2026, [QA v0.3](docs/QA-v03.md).

Questo documento è la fonte di riferimento tecnica per chi sviluppa il progetto, compresi Claude e altri agenti di coding. Distingue ciò che esiste già da ciò che è solamente previsto.

## 1. Visione del prodotto

BrainBoard vuole offrire un momento di gioco quotidiano piacevole: enigmi brevi, progressione di difficoltà, grafica delicata, suoni leggeri, statistiche personali e, in futuro, competizione amichevole. L'obiettivo è un prodotto originale, riconoscibile e accessibile, non una raccolta di copie di giochi esistenti o un'interfaccia generica.

Principi:

- Giocare gratuitamente, senza registrazione obbligatoria e senza paywall sui giochi principali.
- Design mobile-first, touch fluido, poche azioni per raggiungere un gioco.
- Feedback chiari e gentili; animazioni, musica e vibrazione configurabili.
- Nuove varianti deterministiche dei giochi, con livelli realmente distinti e risolvibili.
- In futuro, sostegno volontario al progetto; non sono ancora integrate donazioni, pubblicità o acquisti.

## 2. Infrastruttura attuale

```mermaid
flowchart TD
  DEV[Developer / agenti di coding] --> GIT[GitHub: OscarZanotti/BrainBoard]
  GIT -->|push su main| BUILD[Cloudflare Workers Builds]
  BUILD -->|npx wrangler deploy| SITE[Cloudflare Workers Static Assets]
  GIT -.->|hosting alternativo| PAGES[GitHub Pages]
  SITE --> BROWSER[Browser / PWA installata]
  PAGES --> BROWSER
  BROWSER --> GAME[JavaScript: UI, generatori, validazione, timer, WebAudio]
  BROWSER --> STORAGE[localStorage: profilo, impostazioni, risultati]
  BROWSER --> CACHE[Service Worker / Cache Storage]
```

| Componente | Tecnologia | Stato |
| --- | --- | --- |
| Codice sorgente / versionamento | GitHub, repository pubblico, ramo `main` | Attivo |
| Hosting principale | Cloudflare Workers Static Assets, progetto `brainboard` | Attivo |
| CI/CD | Cloudflare Workers Builds collegato a GitHub | Deploy automatico da `main`, verificato |
| Hosting alternativo | GitHub Pages: `https://oscarzanotti.github.io/BrainBoard/` | Non è il dominio di produzione principale |
| Frontend | HTML, CSS, JavaScript ES Modules | Attivo, senza framework o build obbligatoria |
| Esecuzione dei giochi | Nel browser del giocatore | Attiva |
| Offline/installazione | PWA, Service Worker e manifest | Implementata; collaudo su dispositivo fisico da completare |
| Persistenza | `localStorage`, fallback in memoria | Attiva, locale all'origine browser |
| Backend API, database e account | Nessuno | Previsti, non implementati |
| Classifiche globali | Nessuna API condivisa | Da sviluppare |
| iOS App Store / Google Play | Nessun pacchetto nativo pubblicato | Da valutare |

Non serve un server applicativo, un database, un dominio acquistato, un account Apple Developer o una build nativa per eseguire **la PWA attuale**. Il dominio `workers.dev` è quello da condividere con gli utenti. I giochi non invocano un backend per ogni mossa. I limiti dei piani Cloudflare e GitHub possono cambiare: verificarli nelle rispettive console/documentazioni prima di abilitare nuovi servizi o stimare costi di produzione.

### 2.1 Cloudflare e deploy

Configurazione attuale: [`wrangler.jsonc`](wrangler.jsonc).

- Nome progetto/Worker: `brainboard`.
- `assets.directory: "."`: i file statici partono dalla radice della repo.
- `assets.not_found_handling: "single-page-application"`.
- `workers_dev: true`; `preview_urls: false`.
- Root directory del build: `/`; build command: nessuno; deploy command: `npx wrangler deploy`.
- Ramo di produzione: `main`. Un merge/push su `main` può pubblicare immediatamente contenuto agli utenti: non usare main come ramo di esperimenti.
- [`.assetsignore`](.assetsignore) è una allowlist: servire solo gli asset pubblici della PWA. `tests/`, `docs/`, configurazioni, file agenti e futuri segreti non devono diventare asset pubblici del Worker. Il repository GitHub è comunque pubblico: non inserirvi segreti o dati privati.

Per verificare un rilascio, controllare il commit su GitHub e il deployment in Cloudflare, poi aprire l'URL pubblico e verificare la versione e le funzionalità cambiate. Un commit riuscito non prova da solo che il deploy sia terminato. Le preview Cloudflare non sono abilitate nella configurazione attuale.

Per ripristinare una versione, preferire un revert Git del commit problematico oppure un rollback autorizzato dalla dashboard Cloudflare. Non riscrivere la storia di `main`.

GitHub Pages rimane un possibile secondo hosting statico. I path sono relativi per funzionare sia alla radice del dominio Workers sia sotto `/BrainBoard/`. **Non impostare URL assoluti tipo `/app.js` o `/games/...`** senza considerare il secondo hosting. Condividere preferibilmente sempre il link Cloudflare; le origini diverse non condividono `localStorage`.

## 3. Struttura del repository

```text
BrainBoard/
├── index.html             # Shell HTML, nav, container #app, manifest e CSS
├── app.js                 # Registro dei giochi, routing, schermate, game lifecycle
├── styles.css             # Layout e componenti di base
├── theme.css              # Identità Quiet Play, temi, animazioni, override dei giochi
├── data.js                # Persistenza, normalizzazione, classifiche e aggregazioni
├── stats.js               # Rendering delle statistiche personali
├── audio.js               # Effetti e musica originale via WebAudio
├── games/                 # 17 minigiochi isolati (file ES Module per gioco)
├── sw.js                  # Service worker, cache offline e aggiornamenti
├── manifest.webmanifest   # Metadati PWA, scope/start_url relativi
├── icon.svg / icon-*.png  # Identità e icone PWA
├── wrangler.jsonc         # Configurazione Cloudflare
├── .assetsignore          # Allowlist degli asset Cloudflare
├── .nojekyll              # Compatibilità GitHub Pages
├── tests/                 # Suite Node, senza dipendenze npm richieste
├── docs/                  # QA storica e di rilascio
├── prototypes/            # Proposte di nuova home/identità (non servite, non implementate)
├── README.md              # Architettura, contratti, regole di sviluppo
└── CLAUDE.md              # Guida breve per gli agenti Claude Code
```

Non c'è `package.json`, toolchain React, framework server o database remoto da configurare. Le dipendenze runtime sono le API native del browser. Un futuro refactoring deve essere motivato da un beneficio reale e mantenere compatibilità con il sistema di deployment.

## 4. Esecuzione in locale

Requisiti: Git, Python 3 (per un server statico) e Node.js recente (consigliato 22+ per i test ES Modules). Non serve `npm install`.

```bash
git clone https://github.com/OscarZanotti/BrainBoard.git
cd BrainBoard
python3 -m http.server 8080
```

Aprire `http://localhost:8080/` (su Windows si può usare `python -m http.server 8080`). Non aprire `index.html` con `file://`: moduli ES e Service Worker necessitano di un contesto appropriato. Per la prova su un altro telefono, utilizzare l'URL HTTPS pubblicato o una preview HTTPS autorizzata; certe funzionalità PWA richiedono un contesto sicuro.

Installazione PWA: Safari su iPhone → **Condividi → Aggiungi alla schermata Home**. Su Android utilizzare la funzione di installazione del browser se disponibile. Non è al momento un'app distribuita dagli store.

## 5. Frontend e navigazione

Il router in `app.js` usa `location.hash`; non dipende da riscritture server per le singole schermate. Il markup è renderizzato dentro `#app`. La navigazione usa pulsanti con attributi `data-*` e delega degli eventi. Il registro `categories` contiene gli oggetti `game` importati dai moduli.

| Route | Schermata |
| --- | --- |
| `#home` (o hash vuoto) | Dashboard, progresso giornaliero e quadratoni categoria |
| `#category/<categoryId>` | Catalogo della categoria |
| `#favorites` | Giochi preferiti |
| `#calendar[/YYYY-MM-DD]` | Calendario e sfide del giorno selezionato; date future non giocabili |
| `#practice/<gameId>` | Scelta del livello prima dell'avvio |
| `#play/<gameId>/<daily\|practice>/<easy\|normal\|hard>/<date>` | Partita |
| `#result/<gameId>/<resultId>` | Risultato salvato |
| `#ranking` | Classifiche personali per gioco, modalità, periodo e livello |
| `#profile` | Nickname e statistiche personali |
| `#settings` | Temi/colori, suoni, musica, movimento, vibrazione |

Il tema è applicato al documento tramite attributi e custom properties CSS; `theme.css` deve restare caricato dopo `styles.css`. I temi sono Salvia, Petalo, Lavanda, Marea e Sabbia (`sage`, `rose`, `lavender`, `ocean`, `sand`). I colori personalizzati di sfondo e pedine devono mantenere contrasto sufficiente e non distruggere i colori funzionali di errori, successi e simboli del puzzle. Rispettare `prefers-reduced-motion` e la preferenza di movimento. Testare griglie anche su schermi stretti, tenendo conto delle safe area iOS e della barra di navigazione inferiore.

`audio.js` espone `initAudio(getSettings)`, `updateAudio()` e `feedback(kind, variant)`; usa WebAudio con suoni originali (goccia, corretto, errore, completamento) e musica ambient procedurale opzionale. L'audio si sblocca dopo un gesto dell'utente; non introdurre autoplay, risorse musicali non autorizzate o player esterni. Sospendere la musica quando il documento non è visibile e mantenere volumi separati. La vibrazione è opzionale e funziona solo dove il browser la supporta; non prometterla su iPhone/Safari.

## 6. Catalogo e contratto dei minigiochi

| Categoria (ID) | Giochi (ID) |
| --- | --- |
| Logica (`logica`) | Torri (`torri`), Orbita (`orbita`), Circuito (`circuito`), Bilancia (`bilancia`) |
| Logica visiva (`visuale`) | Sentiero (`sentiero`), Nonogram (`nonogram`), Mosaico (`mosaico`) |
| Numeri (`numeri`) | Sudoku (`sudoku`), Somma (`somma`), Serie (`serie`), Frazioni (`frazioni`) |
| Memoria (`memoria`) | Eco (`eco`), Duo (`duo`), Lampo (`lampo`) |
| Parole (`parole`) | Anagrammi (`anagrammi`), Lessico (`lessico`), Alfabeto (`alfabeto`) |

Ogni modulo esporta un oggetto `game` con `id`, `title`, `subtitle`, `description`, `icon`, `accent`, `create(container, ctx)` (usare anche `category` dove previsto). Gli ID sono chiavi persistenti: non cambiarli se non con una migrazione esplicita. Il registro `categories` in `app.js` decide l'appartenenza al catalogo.

Estratto illustrativo del contratto (non un minigioco completo):

```js
export const game = {
  id: 'nuovo-gioco',
  title: 'Nuovo gioco',
  subtitle: 'Descrizione breve',
  description: 'Regola principale del puzzle.',
  icon: '●',
  accent: '#47765f',
  category: 'logica',
  create(container, ctx) {
    // ctx.seed: intero; ctx.mode: daily/practice;
    // ctx.difficulty: easy/normal/hard
    // Montare la UI e registrare gli handler della partita.
    // ctx.feedback?.('correct') / ctx.feedback?.('wrong');
    // Solo dopo una vittoria valida: ctx.complete({ moves, errors });
    // ctx.notify('Messaggio breve') per notifiche utili.
    return () => { /* rimuovere DOM, listener, timer e risorse della partita */ };
  }
};
```

### 6.1 Regole dei generatori e misurazione

- Separare generazione e validazione dalla UI mediante funzioni pure testabili (`generatePuzzle` o `createPuzzle`, validatore della soluzione; contatore delle soluzioni dove utile).
- Il livello `normal` è il default legacy. La sfida `daily` usa sempre `normal` e il seed FNV-style `seedFrom(date + '|' + game.id)`; la data è locale al dispositivo (`YYYY-MM-DD`). Per il presente prototipo questo consente una sfida prevedibile per data, non una competizione globale con tempo server.
- Non cambiare arbitrariamente il livello normale o il seed: le 136 impronte della v0.2 in `tests/legacy-seeds-v3.mjs` proteggono la compatibilità. Una modifica incompatibile richiede una strategia dichiarata di versionamento dei puzzle/seed e dei risultati, non la cancellazione delle asserzioni.
- L'allenamento usa seed variabili e i livelli `easy`, `normal`, `hard`, con differenze reali in dimensione, vincoli e complessità; evitare semplici cambi di etichetta.
- Il timer e il salvataggio appartengono alla shell `showGame`, non al modulo. Il timer inizia dopo l'avvio della partita e usa `performance.now()`. `ctx.complete` deve avvenire solo a soluzione valida. Registrare errori/mosse con una semantica coerente, senza penalizzare ingiustamente esplorazione o deduzione.
- La shell salva un solo risultato giornaliero per gioco/data nello stesso contesto locale; una seconda apertura mostra il risultato, oppure passa ad allenamento. Non considerare questa logica equivalente a una protezione server-side contro cheat o gare concorrenti tra tab.
- `daily` e `practice` non devono contaminarsi. Separare le classifiche di allenamento per difficoltà.
- Usare feedback positivo/negativo semantico; non svelare la soluzione nascosta a ogni mossa nei giochi di deduzione. Non affidarsi al solo colore per corretto/errato.

### 6.2 Checklist per aggiungere un gioco originale

1. Definire regole, difficoltà, condizioni di vittoria, UX touch e generazione risolvibile; non copiare livello, arte o interfaccia proprietaria di un gioco esistente.
2. Aggiungere `games/<id>.js` rispettando il contratto. Esportare generatori/validatori puri e una funzione di cleanup.
3. Importare e inserire il modulo in `categories` di `app.js`. Aggiornare miniatura e stili leggibili (inclusi temi e colori custom), senza introdurre dipendenze globali inutili.
4. Aggiungere il modulo alla lista `CORE` in `sw.js`; verificare `.assetsignore`, manifest/descrizione e testi del catalogo solo se necessario.
5. Aggiungere test del generatore per più seed, determinismo, correttezza/risolvibilità e tre livelli. Aggiornare le aspettative di registro/asset in `tests/release-v3.mjs` e i test di navigazione compatibili, non disabilitarli.
6. Provare il gioco in tutte le modalità e su viewport mobile. Controllare timer, esito, preferiti, statistiche, calendario, audio e cleanup.

## 7. Modello dati e statistiche

Tutta la persistenza effettiva passa da `data.js`. Le chiavi correnti in `localStorage` sono:

| Chiave | Contenuto |
| --- | --- |
| `brainboard:profile:v1` | Nickname locale (`name`), non login/autenticazione |
| `brainboard:settings:v1` | Tema, colori `background`/`pieces`, preferiti, `motion`, `sound`, `music`, `haptics`, `volume`, `musicVolume` |
| `brainboard:results:v1` | Array dei risultati normalizzati |

Un risultato tipico ha la forma seguente (esempio):

```json
{
  "id": "example-id",
  "gameId": "lampo",
  "date": "2026-12-20",
  "mode": "practice",
  "difficulty": "hard",
  "time": 21.7,
  "moves": 8,
  "errors": 1,
  "accuracy": 88,
  "name": "Ospite",
  "createdAt": "2026-12-20T21:00:00.000Z"
}
```

`time` è in secondi, `accuracy` in percentuale (0–100). La shell calcola l'accuratezza a partire da mosse ed errori. `date` identifica la sfida, mentre `createdAt` è l'istante di completamento effettivo: giocare oggi una sfida di ieri non deve far apparire una falsa attività di ieri. `getPlayedDate`, `getStreak` e `getAnalytics` trattano questa differenza. Le medie si riferiscono alle partite filtrate per periodo, modalità e livello; confrontare i tempi soprattutto a parità di gioco e difficoltà. La classifica locale ordina per correttezza, tempo, errori e mosse; l'interfaccia permette l'ordinamento per velocità.

Le funzioni pubbliche di `data.js` includono `getProfile/setProfile`, `getSettings/setSettings`, `getFavorites/toggleFavorite`, `getResults/saveResult`, `getRanking`, `getStats/getAnalytics`, `filterResults/summarizeResults`. `stats.js` presenta il modello restituito da `getAnalytics` con `renderAnalytics`.

Compatibilità: i risultati vecchi senza `difficulty` sono normalizzati a `normal`; le chiavi `v1` e gli ID dei risultati sono mantenuti. Aggiungere campi in modo compatibile, con default e validazione. Non azzerare storage, nickname, preferiti o cronologia durante un upgrade. Con storage indisponibile l'app resta utilizzabile in memoria, ma i progressi non possono essere garantiti dopo la chiusura. Cancellare i dati browser elimina i dati locali. Non esiste sincronizzazione tra dispositivi/browser/origini.

## 8. PWA e offline

`manifest.webmanifest` imposta `display: standalone`, icone, start URL e scope relativi. `sw.js` precaching `CORE` nella cache `brainboard-shell-v3`, aggiornamento network-first e fallback offline. Al cambio di versione non rimuovere cache di altre applicazioni, né memorie dati del giocatore. Per una release che modifica asset o aggiunge file, aggiornare la lista `CORE`, valutare un bump della versione cache e verificare l'installazione completa. Mantenere anche `.assetsignore` coerente. Evitare cache aggressive per future API/autenticazione; definire esplicitamente le politiche di caching dei dati riservati.

## 9. Qualità e test

Il report [`docs/QA-v03.md`](docs/QA-v03.md) contiene i risultati e i limiti del collaudo. Sono state verificate oltre 30.000 varianti di puzzle con test automatizzati, 136 impronte legacy, test DOM sostitutivo, WebAudio mock e configurazione PWA. In produzione sono stati avviati tutti i 17 giochi in modalità difficile e completata una partita di Lampo difficile con verifica dei risultati e del cambio tema. **Questo non equivale a una certificazione su tutti iPhone/Android:** offline reale, resa su schermo fisico, audio e touch richiedono ancora una prova dispositivo.

Da eseguire nella root prima delle modifiche importanti e prima del merge:

```bash
node tests/puzzles.mjs
node tests/logica-v2.mjs
node tests/numeri-v2.mjs
node tests/memoria-v2.mjs
node tests/parole-v2.mjs
node tests/difficulty-a.mjs
node tests/difficulty-b.mjs
node tests/legacy-seeds-v3.mjs
node tests/data-v3.mjs
node tests/audio-v3.mjs
node tests/shell-v3.mjs
node tests/release-v3.mjs
```

`tests/integration-v2.mjs` è una verifica storica del layout v0.2 e **non** è la suite UI corrente: è stata sostituita da shell/release v0.3. I test originali dei generatori rimangono regressioni valide. Aggiungere nuove suite versionate dove serve. Prima della distribuzione eseguire anche un controllo visuale e un gioco completo su browser reale; annotare cosa non si è potuto testare. Non dichiarare PASS per test non eseguiti.

## 10. Roadmap, non ancora implementata

### Priorità A — qualità, contenuti, retention

- QA mobile reale; difficoltà e qualità dei puzzle tramite feedback giocatori, nuovi giochi originali gradualmente.
- Migliorare tutorial contestuali, accessibilità, ritmo e onboarding senza appesantire l'app.
- Definire rotazione delle sfide quotidiane, versioni dei generatori e fairness. Mantenere accessibile l'archivio.
- In futuro prevedere lingue aggiuntive, obiettivi e statistiche più ricche, mantenendo i dati portabili.

### Esplorazione: nuova home e identità (proposta, dicembre 2026)

L'interfaccia attuale è giudicata troppo anonima. In [`prototypes/`](prototypes/README.md) ci sono quattro prototipi navigabili, **non integrati nell'app né serviti da Cloudflare**:

- tre home 3D con un cervello diviso nelle 5 aree (organico luminoso, costellazione su carta, lobi materici), in Three.js;
- un quaderno/agenda disegnato a mano, con copertina-cervello, linguette colorate per sezioni, pagine-gioco con statistiche e quattro giochi ridisegnati e giocabili.

La direzione non è ancora scelta. L'integrazione richiederà un branch dedicato e il rispetto dei vincoli di questo documento: ID, seed, dati locali, `sw.js`, `.assetsignore`, test e doppio hosting. Prima del rilascio servirà una verifica su telefoni reali (fps, touch, Safari).

### Priorità B — utenti e classifiche online

Architettura consigliata da progettare, **non attiva oggi**: Cloudflare Worker con API e database D1 (SQL gestito), autenticazione affidabile e frontend PWA esistente. Possibile schema concettuale: `users`, `profiles`, `games`, `challenges`, `attempts`, `favorites` (e record delle preferenze); challenge ID legato a data, game ID, versione e livello; una chiave univoca per la prima prova giornaliera accettata. Definire migrazioni e indici, test di concorrenza, privacy, esportazione/eliminazione account e recupero dati. Il server deve determinare giorno/identità/seed, controllare e validare gli invii, filtrare duplicati e abuso, e non fidarsi ciecamente di timer/punteggi del client.

Richiedere l'approvazione del proprietario prima di creare servizi, database reali, account, modificare ruoli/permessi o attivare piani a pagamento. Tenere eventuali token e chiavi nei secret/binding del runtime, mai in `app.js`, storage browser o repo pubblica. Prima delle classifiche condivise, predisporre controllo accessi, moderazione dei nickname, rate limit, minimizzazione dei dati e modalità offline/sync. Non trasformare i risultati locali preesistenti in record competitivi certificati senza una strategia di verifica.

### Priorità C — sostenibilità e distribuzione

- Valutare contributi **volontari** per mantenere il prodotto; nessuna integrazione pagamenti, pubblicità o abbonamenti oggi. Non inventare metriche di ricavo/utenti o introdurre costi senza richiesta.
- Per app native iOS/Android, valutare un wrapper (es. Capacitor) o una soluzione cross-platform solo dopo QA PWA e valutazione dei requisiti degli store. La pipeline di firma, build, review, privacy e pubblicazione nativa non esiste ancora.

## 11. Regole operative per Claude e altri agenti

1. Prima di scrivere codice leggere questo README, i file pertinenti e il report QA. Controllare il branch e eventuali cambiamenti già presenti; non sovrascrivere modifiche altrui.
2. Lavorare per feature/bugfix su branch separati (`feature/...`, `fix/...`), con commit piccoli e descrittivi. Documentare obiettivo, decisioni, file toccati e test. Coordinare agenti in parallelo su proprietà dei file distinte; un integratore controlla il risultato completo.
3. Preservare identità, navigazione mobile-first, colori personalizzabili, audio discreto, gioco gratuito, compatibilità dei dati e dei puzzle, e funzionamento su entrambe le origini. Non introdurre servizi esterni o un framework pesante senza un motivo verificabile.
4. Non salvare segreti, credenziali, indirizzi privati o dati reali di utenti in repo. Validare input, effettuare escaping dei dati nel markup e mantenere l'allowlist degli asset. Non eseguire migrazioni distruttive.
5. Eseguire i test pertinenti e il set di regressione; verificare una partita, gli errori, navigazione/cleanup e la persistenza. Se una funzionalità non è testabile, segnalarlo e descrivere come provarla.
6. Aggiornare README, note di rilascio e QA quando cambia l'architettura, il catalogo o il comportamento. Non descrivere come già implementato ciò che è solo una proposta.
7. Solo pubblicare su `main` quando il proprietario autorizza il rilascio: Cloudflare effettua un deploy automatico. Controllare il risultato pubblico dopo il deploy. Non usare force push, non attivare piani a pagamento e non modificare l'infrastruttura di produzione senza richiesta.

**Principio guida:** semplicità tecnica e qualità dell'esperienza. Il codice deve rendere BrainBoard facile da mantenere, piacevole da giocare e scalabile senza sostenere costi inutili.
