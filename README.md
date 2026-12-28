# BrainBoard

**v0.12 — 50 giochi, 10 per sezione; statistiche con grafici, sfida di oggi in 5 giochi, inglese** · Allenamento mentale quotidiano, gratuito, progettato prima di tutto per smartphone. Si pubblica da `main` (deploy automatico Cloudflare) con `wrangler.jsonc` **solo statico**: niente Worker, D1 né cron, quindi l'account non compare. La configurazione completa resta in `feature/chalk-account`, da rimettere su `main` solo dopo l'attivazione ([docs/backend.md](docs/backend.md) §9).

- **App pubblica:** [brainboard.oscar-zanotti-oz.workers.dev](https://brainboard.oscar-zanotti-oz.workers.dev/)
- **Repository:** [OscarZanotti/BrainBoard](https://github.com/OscarZanotti/BrainBoard)
- **Novità v0.12** ([docs/QA-v12.md](docs/QA-v12.md)): 28 giochi nuovi, 10 per sezione. I testi stanno nel codice in due lingue con `L('italiano', 'english')` di `games/base.js` (nel dizionario `ui/en.js` solo titolo, sottotitolo e descrizione). Le sfide di oggi del 28/12/2026 e i percorsi successivi cambiano, perché il catalogo è cambiato. Tempi di riferimento stimati, da ritarare. Da decidere con il proprietario: le coppie simili Torri/Corone e Orbita/Eclissi, e Lampo, che allena più l'attenzione che la memoria.
- **Novità v0.11**: tempo di riferimento del Sudoku esperto (9×9) da 165 a 600 s, stima da ritarare con tempi reali; nella lavagna principale ogni area del cervello si colora dal basso per la quota di sfide di oggi completate in quella sezione (`fillShape` e `paintArea` in `ui/shell-brain.js`); al completo compare ★. Tutte le sfide della sezione contano, non solo quelle del percorso da 5.
- **Novità v0.10** ([docs/QA-v10.md](docs/QA-v10.md)): statistiche rifatte (rendimento, miglioramento a parità di livello, grafici, pagina per gioco); la lavagna gira a ogni cambio di pagina; icona nuova.
- **Novità v0.9** ([docs/QA-v09.md](docs/QA-v09.md)):
  - *La sfida di oggi* (`daily.js`, pagina `#daily`): 5 giochi, uno per categoria, uguali per tutti, con un totale. Aggiungere o togliere un gioco dal catalogo cambia i percorsi: farlo insieme a un rilascio.
  - *Condivisione* (`ui/share.js`): foglio del telefono o copia negli appunti, senza soluzioni.
  - *Inglese* (`ui/i18n.js`, `ui/en.js`): il codice resta in italiano; il dizionario traduce testi ed etichette prima del disegno. Una frase nuova va aggiunta a `ui/en.js` (`tests/i18n-v9.mjs` e `dev/qa-i18n.py` segnalano quelle mancanti). In inglese i giochi di parole sono nascosti e il quinto posto della sfida va a un secondo gioco di logica, visiva o numeri. La scelta è in `brainboard:lang:v1`.
  - *Lavagna girevole* (`ui/flip.js`): si ribalta al cambio di pagina (v0.10; nella v0.9 solo tra segnalibri); spenta con le animazioni ridotte.
  - *Test automatici*: `.github/workflows/test.yml` esegue `node scripts/test.mjs` a ogni push. Non blocca da solo il deploy di Cloudflare.
- **Novità v0.8** ([docs/QA-v08.md](docs/QA-v08.md)): si parte da 1000 punti e si scala in diretta; indizi illimitati a costo crescente; timer in pausa quando l'app va in secondo piano; segno e bonus «senza aiuti».
- **Novità v0.7** (misure e limiti in [docs/QA-v07.md](docs/QA-v07.md)):
  - *Velocità:* la grana del gesso è una texture statica (prima un filtro SVG ricalcolato a ogni ridisegno); giochi caricati su richiesta (`games/catalog.js`); service worker «prima la cache»; 2 font invece di 13; `_headers` per la cache di Cloudflare; risultati e impostazioni tenuti in memoria.
  - *Livelli:* da 1 a 5 ovunque. La sfida del giorno ha un livello a caso ma uguale per tutti (`dailyDifficulty` in `scoring.js`), dal 24/12/2026; le sfide precedenti restano al livello 3.
  - *Giochi nuovi:* Corone, Eclissi, Riquadri, Scala, Filo comune: regole di generi noti (rompicapo quotidiani), con testi, grafica, generatori e contenuti originali.
- **Account e sincronizzazione:** implementati e testati con D1 e Google simulati, **non attivi**. Il punteggio è ricalcolato dal server con lo stesso `scoring.js`.

Questo documento è la fonte di riferimento tecnica per chi sviluppa il progetto, compresi Claude e altri agenti di coding. Distingue ciò che esiste già da ciò che è solamente previsto. Dove cita la v0.6 come stato del branch, vale come storia.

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
| Backend API, database e account | Worker `worker/` + D1 `brainboard-db` (UE) + Google OpenID Connect | Implementati sul branch `feature/chalk-account` (da `feature/account`), **non attivi** (database, segreti e client Google da creare: [docs/backend.md](docs/backend.md)) |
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
├── index.html             # Libro: pagina #app, linguette #tabs, filtro acquerello #wc, font precaricati
├── _headers               # v0.7: cache e intestazioni di Cloudflare (letto al deploy)
├── app.js                 # Router, pagine del quaderno, ciclo di vita della partita
├── styles.css             # Stile della shell: carta, copertina, linguette, cartelline, pagine
├── data.js                # Persistenza, normalizzazione, classifiche e aggregazioni (+ subscribe/mergeResults per il sync)
├── scoring.js             # v0.6: livelli, limiti di indizi/verifiche, punteggio, RULES_VERSION; condiviso con il Worker
├── daily.js               # v0.9: i 5 giochi della sfida di oggi e il totale
├── calendar.js            # v0.6: date civili e viste del calendario (giorno, settimana, mese, anno)
├── sync.js                # account facoltativo, coda offline brainboard:sync:v1, sincronizzazione, import delle partite da ospite
├── analysis.js            # v0.10: rendimento, miglioramento, punti persi (funzioni pure)
├── stats.js               # Pagine delle statistiche (i grafici sono in ui/charts.js)
├── audio.js               # Effetti e musica originale via WebAudio
├── ui/                    # Kit a matita condiviso e moduli della shell
│   ├── pencil.js          #   tratti a mano seminati (Pen, ink, raw)
│   ├── materials.js       #   materiale unico «chalk» (ardesia verde) → custom properties
│   ├── chalkboard.js      #   gessi, cancellino e disegno libero sulla lavagna
│   ├── notebook-icons.js  #   icone a gesso di segnalibri e categorie
│   ├── kit.js             #   paper(), gridBoard(), wordButton()… per i giochi; setMaterial()
│   ├── paper.css          #   font, tracciatura, impaginazione delle partite
│   ├── shell-draw.js      #   decorate(): disegna a matita gli elementi [data-ink] della shell
│   ├── shell-brain.js     #   il cervello della copertina (5 aree)
│   ├── shell-icons.js     #   vignette dei 50 giochi
│   └── countries.js       #   v0.5: codici ISO dei Paesi e nomi in italiano (Intl.DisplayNames)
├── fonts/                 # 13 font in woff2, locali (offline), compresi i 3 font a gesso; licenze OFL-*.txt
├── games/                 # 50 minigiochi isolati + catalog.js (testi e caricamento su richiesta), base.js e figures.js (base comune e figure a gesso della v0.12)
├── dev/                   # Banco di prova, local-api.mjs (Worker + D1/Google finti), qa-browser.py — non pubblicato
├── sw.js                  # Service worker, cache offline e aggiornamenti
├── manifest.webmanifest   # Metadati PWA, scope/start_url relativi
├── icon.svg / icon-*.png  # Identità e icone PWA
├── worker/                # v0.5: Worker delle API /api/* (OAuth Google, sessioni, sync, export) — non pubblicato come asset
├── migrations/            # schema D1 (0001_init, 0002_country, 0003_chalk_scoring) — non pubblicato
├── legal/                 # v0.5: informativa privacy e termini IT/EN (pubblicati solo i .html)
├── wrangler.jsonc         # Configurazione Cloudflare (JSONC: Worker, assets, D1, cron)
├── .assetsignore          # Allowlist degli asset Cloudflare
├── .nojekyll              # Compatibilità GitHub Pages
├── tests/                 # Suite Node, senza dipendenze npm richieste
├── docs/                  # QA storica e di rilascio; backend.md = specifica account/database/privacy
├── prototypes/            # Proposte di nuova home/identità (non servite); la D è in integrazione
├── README.md              # Architettura, contratti, regole di sviluppo
└── CLAUDE.md              # Guida breve per gli agenti Claude Code
```

Non c'è `package.json`, toolchain React o framework server. Il Worker v0.5 non ha dipendenze npm (solo API standard); `wrangler` serve solo per provarlo in locale e per il deploy. Le dipendenze runtime sono le API native del browser. Un futuro refactoring deve essere motivato da un beneficio reale e mantenere compatibilità con il sistema di deployment.

## 4. Esecuzione in locale

Requisiti: Git, Python 3 (per un server statico) e Node.js recente (consigliato 22+ per i test ES Modules). Non serve `npm install`.

```bash
git clone https://github.com/OscarZanotti/BrainBoard.git
cd BrainBoard
python3 -m http.server 8080
```

Aprire `http://localhost:8080/` (su Windows si può usare `python -m http.server 8080`). Non aprire `index.html` con `file://`: moduli ES e Service Worker necessitano di un contesto appropriato. Per la prova su un altro telefono, utilizzare l'URL HTTPS pubblicato o una preview HTTPS autorizzata; certe funzionalità PWA richiedono un contesto sicuro.

Per provare **anche l'account** in locale, senza Cloudflare né Google: `node --experimental-sqlite dev/local-api.mjs 8788` e aprire `http://localhost:8788/` (Worker vero, D1 in memoria con le migrazioni vere, Google finto: «Accedi con Google» porta subito alla registrazione). `python3 dev/qa-browser.py http://localhost:8788 /tmp/qa` ripete il collaudo nel browser (sezione 9).

Installazione PWA: Safari su iPhone → **Condividi → Aggiungi alla schermata Home**. Su Android utilizzare la funzione di installazione del browser se disponibile. Non è al momento un'app distribuita dagli store.

## 5. Frontend e navigazione

**Implementato sul branch `feature/chalk-account` (v0.6, non ancora su `main`).** L'app è una lavagna scura con disegni e scritte a gesso: in alto i segnalibri (lavagna, Calendario, Preferiti, Amici, Classifica, Profilo, Statistiche), sotto, nelle pagine che lo prevedono, i filtri per categoria; in basso il vassoio con gessi e cancellino (disegno libero). Struttura del router e convenzioni restano quelle della v0.4.

Il router in `app.js` usa `location.hash` (il «indietro» del browser funziona) e scrive il markup di ogni pagina come stringa con escaping dentro `#app` (`.page`), con delega degli eventi su attributi `data-*` (`data-nav`, `data-play`, `data-favorite`, `data-result`, `data-setting`, `data-account`, `data-category-filter`…). Tutti i comandi sono veri `<button>` con testo o `aria-label`. Il disegno a gesso è un passaggio successivo e facoltativo: gli elementi marcati `data-ink="<tipo>"` sono disegnati da `decorate()` di `ui/shell-draw.js` dopo il layout, solo nel browser. Nel DOM sostitutivo dei test il disegno non avviene e la logica funziona lo stesso.

| Route | Pagina |
| --- | --- |
| `#home` (o hash vuoto) | Lavagna principale: saluto e serie, data (→ calendario), «La sfida di oggi» con progresso /5 e totale, cervello con 5 aree toccabili (→ cartellina). `#index` (v0.4) porta qui |
| `#daily` | La sfida di oggi: i 5 giochi, totale, condivisione |
| `#category/<categoryId>` | Cartelline dei giochi della categoria, stato della sfida di oggi |
| `#practice/<gameId>` | Pagina del gioco: cuore, sfida di oggi (o «fatta in…»), «Oggi nel mondo» (tempi mediani per Paese, solo se l'API ha dati), collegamenti ad allenamento, statistiche e classifica |
| `#training/<gameId>` | Allenamento: 5 livelli (Principiante, Facile, Normale, Difficile, Esperto) con partite e record in punti; i record contano solo partite con le regole attuali |
| `#play/<gameId>/<daily\|practice>/<livello>/<date>` | Partita: intestazione (‹ indietro, titolo, modalità/livello, timer), indizi e verifiche dove previsti; navigazione nascosta. La sfida giornaliera usa il livello del giorno, qualunque sia quello scritto nell'indirizzo |
| `#result/<gameId>/<resultId>` | Vittoria: «Fatto!» o «Record!», punteggio con composizione (precisione, velocità, bonus, penalità), tempo, mosse, errori, correttezza, indizi, verifiche |
| `#calendar[/YYYY-MM-DD[/day\|week\|month\|year]]` | Calendario a 4 viste, filtrabile per categoria; giorni giocati davvero (`getPlayedDate`); date future non giocabili |
| `#favorites`, `#friends`, `#ranking`, `#statistics[/<gameId>]` | Preferiti; Amici (solo i tuoi risultati: amici e confronto **non ancora disponibili**); classifica personale (per punti, correttezza o velocità); statistiche personali filtrabili |
| `#profile` | Nome della lavagna, riepilogo; sezione **Account** (solo se `/api/health` → `auth:true`): «Accedi con Google», nome utente, Paese facoltativo, stato del sync, domanda «aggiungere le partite giocate senza account?», esporta, esci, elimina con conferma scritta, avviso «Termini aggiornati»; «Cancella i dati da questo dispositivo»; link a informativa e termini sempre presenti. `#profile/errore-accesso` dopo un login fallito |
| `#account-new` | Registrazione dopo il primo accesso con Google: «ho almeno 16 anni», «accetto i termini» (link alle informative), nome utente |
| `#settings` | Suoni e volumi, musica, animazioni, vibrazione (se supportata) |

**Materiale.** Un solo materiale, `chalk` (ardesia verde, gessi colorati per le 5 aree, filtro SVG `#chalk-texture` in `index.html`). La shell chiama `applyMaterial('chalk')` e `setMaterial('chalk')` di `ui/kit.js`. I colori delle aree sono `--a-<categoria>` e `--ai-<categoria>`; dentro un elemento con `data-area` valgono `--a`/`--ai`. Le impostazioni salvate con `quadretti`, `avorio` o `puntini` passano a `chalk` (nessun dato cancellato).

**Movimento.** Con le animazioni spente (impostazione) `<html data-motion="reduced">`; con `prefers-reduced-motion` del sistema le tracciature e le pagine che girano si fermano comunque. Al cambio di pagina passa il cancellino e la pagina nuova è leggibile subito (0,16 s); i tratti si animano solo all'apertura e alla vittoria.

**Layout.** Mobile-first 390×844, verificato anche a 360×640 (v0.6: solo Chromium headless); safe area iOS sulle pagine e sulle linguette; target ≥ 44 px; nessuno scroll orizzontale; durante la partita la pagina non scorre (la tavola di `paper()` si restringe); **eccezione nota: Bilancia** ai livelli alti fa scorrere il proprio contenitore solo sugli schermi bassi (360×640), con le forme fissate in fondo. Su `.play-mount` resta una piccola compatibilità CSS per eventuali giochi con le vecchie classi v0.3 (`.game-grid`, `.game-cell`…); oggi tutti i 17 giochi usano `paper()`.

`audio.js` espone `initAudio(getSettings)`, `updateAudio()` e `feedback(kind, variant)`; usa WebAudio con suoni originali (v0.6: gesso, colpi, cancellino in feltro, completamento) e musica ambient procedurale opzionale. L'audio si sblocca dopo un gesto dell'utente; non introdurre autoplay, risorse musicali non autorizzate o player esterni. Sospendere la musica quando il documento non è visibile e mantenere volumi separati. La vibrazione è opzionale e funziona solo dove il browser la supporta; non prometterla su iPhone/Safari.

## 6. Catalogo e contratto dei minigiochi

| Categoria (ID) | Giochi (ID) |
| --- | --- |
| Logica (`logica`) | Torri (`torri`), Orbita (`orbita`), Circuito (`circuito`), Bilancia (`bilancia`), Corone (`corone`), Eclissi (`eclissi`), Codice (`codice`), Mine (`mine`), Travaso (`travaso`), Indagine (`indagine`) |
| Logica visiva (`visuale`) | Sentiero (`sentiero`), Nonogram (`nonogram`), Mosaico (`mosaico`), Riquadri (`riquadri`), Incastro (`incastro`), Specchi (`specchi`), Ponti (`ponti`), Parcheggio (`parcheggio`), Simmetria (`simmetria`), Rotazioni (`rotazioni`) |
| Numeri (`numeri`) | Sudoku (`sudoku`), Somma (`somma`), Serie (`serie`), Frazioni (`frazioni`), Bersaglio (`bersaglio`), Piramide (`piramide`), Cifrario (`cifrario`), Linea (`linea`), Orologi (`orologi`), Fusione (`fusione`) |
| Memoria (`memoria`) | Eco (`eco`), Duo (`duo`), Lampo (`lampo`), Mappa (`mappa`), Cosa manca (`manca`), Due indietro (`indietro`), Bicchieri (`bicchieri`), Scatola (`scatola`), Racconto (`racconto`), Ritratto (`ritratto`) |
| Parole (`parole`) | Anagrammi (`anagrammi`), Lessico (`lessico`), Alfabeto (`alfabeto`), Scala (`scala`), Filo comune (`filo`), Parola segreta (`segreta`), Intreccio (`intreccio`), Cruciverba (`cruciverba`), Contrari (`contrari`), Proverbi (`proverbi`) |

Ogni modulo esporta un oggetto `game` con `id`, `title`, `subtitle`, `description`, `icon`, `accent`, `create(container, ctx)` (usare anche `category` dove previsto). Gli ID sono chiavi persistenti: non cambiarli se non con una migrazione esplicita. `games/catalog.js` decide l'appartenenza al catalogo e carica i moduli su richiesta.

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
    // ctx.difficulty: beginner/easy/normal/hard/expert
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
- Il livello `normal` è il default legacy. La sfida `daily` usa il livello `dailyDifficulty(id, data)` (v0.7: da 1 a 5, uguale per tutti; `normal` prima del 24/12/2026) e il seed FNV-style `seedFrom(date + '|' + game.id)`; la data è locale al dispositivo (`YYYY-MM-DD`). Per il presente prototipo questo consente una sfida prevedibile per data, non una competizione globale con tempo server.
- Non cambiare arbitrariamente il livello normale o il seed. `tests/legacy-seeds-v3.mjs` (impronte v0.2) protegge ancora 16 giochi su 17 (128 puzzle); **Sentiero è un'eccezione dichiarata** (v0.6: regole nuove, si attraversano tutte le caselle libere), decisa dal proprietario il 21/12/2026 senza conservare il vecchio generatore. `tests/legacy-seeds-v4.mjs` congela 680 puzzle (17 giochi × 5 livelli × 8 seed) delle regole attuali.
- **Versione delle regole.** `RULES_VERSION` in `scoring.js` vale 2 (Chalk). Ogni risultato porta `rulesVersion` (1 = fino al quaderno v0.4, 2 = Chalk): i risultati vecchi restano nello storico, nel calendario e nella serie, ma record, classifica e «Oggi nel mondo» confrontano solo partite con la stessa versione. Una nuova modifica incompatibile: alzare `RULES_VERSION`, aggiungere una suite di impronte, una migrazione se cambia lo schema, e aggiornare questo paragrafo.
- L'allenamento usa seed variabili e i livelli `beginner`, `easy`, `normal`, `hard`, `expert`, con differenze reali in dimensione, vincoli e complessità; evitare semplici cambi di etichetta.
- **Punteggio** (`scoring.js`, `SCORING_VERSION` 2, v0.8): si parte da 1000. Il tempo toglie 500 punti ogni `referenceSeconds` (diverso per gioco e livello), gli indizi 20, 40, 60… (illimitati), ogni errore 30, ogni verifica 25 (la prima di Bilancia è gratuita). Minimo 50. Con 0 indizi e 0 errori: segno «senza aiuti» e +100 (massimo teorico 1100). Il punteggio è sempre ricalcolato dai dati della partita, mai letto dal dato salvato. I risultati con `scoringVersion` 0 e 1 conservano la loro formula, ma restano fuori da record, medie punti e classifica (`isCurrent` in `data.js`).
- **Punteggio in diretta.** La shell conta gli errori da `ctx.feedback('wrong')` o `ctx.mistake()`. I giochi in `SILENT_ERRORS` (Sudoku, Nonogram, Orbita, Alfabeto, Mosaico) non mostrano gli errori durante la partita, perché rivelerebbero la soluzione: si sottraggono nella pagina del risultato. Un gioco nuovo deve rispettare una delle due strade.
- **Pausa.** Il cronometro si ferma con `visibilitychange` quando l'app va in secondo piano.
- Il timer e il salvataggio appartengono alla shell `showGame`, non al modulo. Il timer inizia dopo l'avvio della partita e usa `performance.now()`. `ctx.complete` deve avvenire solo a soluzione valida. Registrare errori/mosse con una semantica coerente, senza penalizzare ingiustamente esplorazione o deduzione.
- La shell salva un solo risultato giornaliero per gioco/data nello stesso contesto locale; una seconda apertura mostra il risultato, oppure passa ad allenamento. Non considerare questa logica equivalente a una protezione server-side contro cheat o gare concorrenti tra tab.
- `daily` e `practice` non devono contaminarsi. Separare le classifiche di allenamento per difficoltà.
- Usare feedback positivo/negativo semantico; non svelare la soluzione nascosta a ogni mossa nei giochi di deduzione. Non affidarsi al solo colore per corretto/errato.

### 6.2 Checklist per aggiungere un gioco originale

Dalla v0.12 conviene partire da `games/base.js`: `session` (mosse, errori, timer, pulizia), `dice` (caso seminato), `choiceGame` (turni a scelta multipla), `L` (testi nelle due lingue). Aggiungere la partita vincente in `dev/ricette.js`, i controlli in `tests/games-v12.mjs`, poi congelare le impronte con `node tests/games-v12.mjs --freeze`. Dopo la pubblicazione non si rigenerano: cambierebbero le sfide già giocate.

1. Definire regole, difficoltà, condizioni di vittoria, UX touch e generazione risolvibile; non copiare livello, arte o interfaccia proprietaria di un gioco esistente.
2. Aggiungere `games/<id>.js` rispettando il contratto. Esportare generatori/validatori puri e una funzione di cleanup.
3. Inserire testi e caricamento del modulo in `games/catalog.js` e l'id in `GAME_IDS` di `worker/validate.js`; aggiungere la vignetta in `ui/shell-icons.js`. Usare `paper()` del kit e i colori `--a`/`--ai`, provando i tre materiali, senza dipendenze globali inutili.
4. Aggiungere il modulo alla lista `CORE` in `sw.js` ed eseguire `node scripts/cache-version.mjs`; verificare `.assetsignore`, manifest/descrizione e testi del catalogo solo se necessario.
5. Aggiungere test del generatore per più seed, determinismo, correttezza/risolvibilità e cinque livelli; il percorso di vittoria in `tests/gameplay-five-levels.mjs` e la ricetta in `dev/qa-browser.py`; le impronte in `tests/legacy-seeds-v7.mjs`; il tempo di riferimento in `scoring.js`. Aggiornare le aspettative di registro/asset in `tests/release-v7.mjs` (il grafo degli asset è calcolato: basta aggiungere il modulo a `CORE`) e i test di navigazione compatibili, non disabilitarli.
6. Provare il gioco in tutte le modalità e su viewport mobile. Controllare timer, esito, preferiti, statistiche, calendario, audio e cleanup.

## 7. Modello dati e statistiche

Tutta la persistenza effettiva passa da `data.js`. Le chiavi correnti in `localStorage` sono:

| Chiave | Contenuto |
| --- | --- |
| `brainboard:profile:v1` | Nickname locale (`name`), non login/autenticazione |
| `brainboard:settings:v1` | `material` (v0.6: sempre `chalk`), preferiti, `motion`, `sound`, `music`, `haptics`, `volume`, `musicVolume`; campi legacy `theme`, `background`, `pieces` |
| `brainboard:results:v1` | Array dei risultati normalizzati |
| `brainboard:sync:v1` | Solo con account: id dell'account collegato, coda degli id da inviare, `guest` (partite giocate senza account in attesa della risposta «aggiungerle?»), cursore del server, date delle impostazioni, ultimo sync. «Cancella i dati da questo dispositivo» (`clearDeviceData()`) rimuove solo le chiavi `brainboard:*` |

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
  "hints": 0,
  "checks": 1,
  "scoringVersion": 2,
  "rulesVersion": 2,
  "name": "Ospite",
  "createdAt": "2026-12-20T21:00:00.000Z"
}
```

`time` è in secondi, `accuracy` in percentuale (0–100). La shell calcola l'accuratezza a partire da mosse ed errori. `date` identifica la sfida, mentre `createdAt` è l'istante di completamento effettivo: giocare oggi una sfida di ieri non deve far apparire una falsa attività di ieri. `getPlayedDate`, `getStreak` e `getAnalytics` trattano questa differenza. Le medie si riferiscono alle partite filtrate per periodo, modalità e livello; confrontare i tempi soprattutto a parità di gioco e difficoltà. `hints` e `checks` sono indizi e verifiche usati (indizi illimitati, tetto tecnico `MAX_HINTS`; `hintLimit` vale solo per i risultati vecchi; `MAX_CHECKS` = 5). `score` (con la sua composizione) **non è salvato come dato affidabile**: `normalizeResult` lo ricalcola sempre con `scoreResult`. La classifica locale ordina per punti, poi correttezza, tempo, errori e mosse; l'interfaccia permette l'ordinamento per correttezza o velocità.

**Campo `material`.** In v0.6 l'unico valore è `chalk` (`MATERIAL_IDS`); `quadretti`, `avorio`, `puntini` (v0.4) o valori non validi tornano a `chalk`. **Campi legacy:** `theme`, `background` e `pieces` della v0.3 sono ancora normalizzati, letti e riscritti (non cancellati); potranno essere rimossi solo con una migrazione dichiarata.

Le funzioni pubbliche di `data.js` includono `getProfile/setProfile`, `getSettings/setSettings`, `getFavorites/toggleFavorite`, `getResults/saveResult`, `getRanking`, `getStats/getAnalytics`, `filterResults/summarizeResults`. `stats.js` presenta il modello restituito da `getAnalytics` con `renderAnalytics`. La shell v0.4 usa inoltre `getStreak`, `getPlayedDate` e `summarizeResults` per copertina, calendario e pagina del gioco: nessun dato di esempio, solo i risultati veri del dispositivo.

Compatibilità: i risultati vecchi senza `difficulty` sono normalizzati a `normal`; senza i campi della v0.6 ricevono `hints`/`checks` 0, `scoringVersion` 0 e `rulesVersion` 1; le chiavi `v1` e gli ID dei risultati sono mantenuti. Aggiungere campi in modo compatibile, con default e validazione. Non azzerare storage, nickname, preferiti o cronologia durante un upgrade. Con storage indisponibile l'app resta utilizzabile in memoria, ma i progressi non possono essere garantiti dopo la chiusura. Cancellare i dati browser elimina i dati locali. Senza account non esiste sincronizzazione tra dispositivi/browser/origini.

**Sincronizzazione (branch `feature/chalk-account`, non attiva in produzione).** Con un account, `sync.js` invia i risultati (unione per `id`, idempotente) e le impostazioni (vince la più recente) al Worker e scarica quelli degli altri dispositivi; il dispositivo resta la fonte primaria e il gioco non aspetta mai la rete. Il server salva gli stessi campi tranne `name` (nickname locale) e **ricalcola il punteggio**: quello del client non viene inviato né letto. Un risultato non plausibile (per esempio un tempo sotto il minimo per quel gioco e livello) è rifiutato dal server e resta solo sul dispositivo. **Primo accesso su un telefono che ha già partite giocate senza account:** nulla parte da solo; il Profilo chiede «Vuoi aggiungerle al tuo account?» (sì → caricate; no → restano solo sul telefono). Su un telefono già collegato a un altro account le partite non vengono mai proposte. Una seconda sfida giornaliera dello stesso gioco/data diventa allenamento anche sul server. Dettagli: [docs/backend.md](docs/backend.md) §5–6.

## 8. PWA e offline

`manifest.webmanifest` imposta `display: standalone`, icone, start URL e scope relativi, colori della lavagna (`#19322e`). `sw.js` (v0.7) precarica `CORE` (shell, 50 giochi, 2 font: 87 file) nella cache `brainboard-shell-v7-<impronta>` e risponde **prima dalla cache**: dalla seconda apertura l'app non aspetta la rete. L'impronta dei contenuti si aggiorna con `node scripts/cache-version.mjs`; quando cambia, il browser scarica la versione nuova in sottofondo e `app.js` passa a quella al primo cambio di pagina, mai durante una partita. Le richieste `/api/*` non passano mai dalla cache (network only, anche le navigazioni del login). All'attivazione elimina solo le altre cache `brainboard-shell-*` e `brainboard-chalk-*` (queste ultime dell'anteprima Codex); `localStorage` non viene toccato. `.assetsignore` pubblica anche `ui/*.js`, `ui/*.css`, `fonts/*.woff2`, `fonts/OFL-*.txt`, `calendar.js`, `scoring.js`, `sync.js` e `legal/*.html`; `dev/`, `prototypes/`, `worker/`, `migrations/`, `docs/`, `tests/`, `scripts/` restano esclusi. `tests/release-v6.mjs` ricostruisce il grafo degli asset (link di `index.html`, import ES ricorsivi, `url()` nei CSS, icone del manifest) e verifica che `CORE` e l'allowlist coincidano con esso. Al cambio di versione non rimuovere cache di altre applicazioni, né memorie dati del giocatore. Per una release che modifica asset o aggiunge file, aggiornare la lista `CORE`, valutare un bump della versione cache e verificare l'installazione completa. Mantenere anche `.assetsignore` coerente. Evitare cache aggressive per future API/autenticazione; definire esplicitamente le politiche di caching dei dati riservati.

## 9. Qualità e test

Il report [`docs/QA-v03.md`](docs/QA-v03.md) contiene i risultati e i limiti del collaudo. Sono state verificate oltre 30.000 varianti di puzzle con test automatizzati, 136 impronte legacy, test DOM sostitutivo, WebAudio mock e configurazione PWA. In produzione sono stati avviati tutti i 17 giochi in modalità difficile e completata una partita di Lampo difficile con verifica dei risultati e del cambio tema. **Questo non equivale a una certificazione su tutti iPhone/Android:** offline reale, resa su schermo fisico, audio e touch richiedono ancora una prova dispositivo.

Da eseguire nella root prima delle modifiche importanti e prima del merge (Node 22+; `--experimental-sqlite` serve alle suite con D1 finto e non disturba le altre):

```bash
node scripts/test.mjs
```

Suite della v0.6: `shell-v6` (sostituisce `shell-v4`: tutte le route della lavagna su DOM sostitutivo, 5 livelli, una sfida di Sudoku giocata dalla shell, record separati per versione delle regole, account assente senza API, cancellazione dei dati locali), `release-v6` (sostituisce `release-v5`: grafo degli asset = `CORE`, cache v6, pulizia `brainboard-shell-*`/`brainboard-chalk-*`, account demo rimosso, `scoring.js` condiviso tra PWA e Worker), `migration-v6` (la migrazione 0003 conserva righe e `rowid`, cioè il cursore di sincronizzazione), `legacy-seeds-v4` (680 impronte), `five-levels` e `gameplay-five-levels` (Codex: 2.550 puzzle e 85 percorsi di vittoria nei 5 livelli; ora usano il validatore vero del Worker), `calendar`, `category-filters`, `audio-foley` (Codex; sostituisce `audio-v3`, rimossa perché i suoni sono cambiati). `difficulty-a` conserva i controlli dei generatori a 3 livelli (aggiornati per Sentiero e Mosaico); i suoi vecchi percorsi DOM sono sostituiti da `gameplay-five-levels`. `worker-v5` e `sync-v5` coprono anche i campi nuovi (5 livelli, indizi, verifiche, versioni, punteggio calcolato dal server, plausibilità, domanda sulle partite da ospite). `tests/integration-v2.mjs` è una verifica storica del layout v0.2, **non** corrente, e fallisce: non va contata.

**Verifica v0.6 (21 dicembre 2026, branch `feature/chalk-account`).** Verificato:
- 20 suite PASS (sopra).
- Chromium headless con il Worker vero su `dev/local-api.mjs` (D1 in memoria con le 3 migrazioni, Google finto), `dev/qa-browser.py`: **34 partite vinte con tocchi reali, due per gioco**. A 390×844: 8 sfide di oggi da ospite, accesso, registrazione, domanda «aggiungere le partite?» → sì (nulla caricato prima della risposta), Paese, altre 9 sfide con l'account; 17 righe sul server con regole 2 e punteggio calcolato dal server. A 360×640, «secondo telefono»: stesso account, 17 risultati scaricati, nessuna domanda (nessuna partita locale), 17 sfide di ieri vinte dal calendario; 34 righe sul server. Nessun errore di console (a parte i 401 attesi di `/api/me` prima dell'accesso), nessuno scroll orizzontale, pagine di gioco senza scroll tranne Bilancia (vedi sezione 5). Screenshot di lavagna, categoria, gioco, allenamento, partite, vittoria, calendario, statistiche, classifica, amici, impostazioni, profilo (ospite, domanda, account), registrazione, informativa.
- La QA ha trovato e fatto correggere due difetti: la composizione del punteggio («undefined») nella pagina della vittoria e una soglia di plausibilità troppo severa (scartava un Nonogram vinto in 4,9 s).

**Non verificato (v0.6):** login con il vero Google, D1 remoto in UE, cron e deploy su Cloudflare con questa configurazione (né `wrangler dev`: non rieseguito dopo la fusione), migrazione 0003 su un D1 vero, telefoni reali (Safari iOS, Android, safe area, touch, prestazioni del gesso), PWA installata e offline reale con la cache v6, audio su dispositivo, lettori di schermo, 768×1024, «Oggi nel mondo» con dati veri (servono ≥ 5 giocatori per Paese), riaccettazione dei termini nella UI.

Verifiche precedenti: v0.5 (account sul quaderno) e v0.4 (quaderno) sono documentate in [docs/HANDOFF-2026-12-21.md](docs/HANDOFF-2026-12-21.md) §2; v0.3 in [docs/QA-v03.md](docs/QA-v03.md).

Prima della distribuzione eseguire anche un controllo visuale e un gioco completo su browser reale; annotare cosa non si è potuto testare. Non dichiarare PASS per test non eseguiti.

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

**Stato (dicembre 2026):** direzione D (quaderno) integrata in `feature/quaderno`, poi sostituita dalla lavagna della Chalk Edition in `feature/chalk-account` (vedi sezione 5). Le direzioni A–C restano solo come riferimento. L'integrazione richiede un branch dedicato e il rispetto dei vincoli di questo documento: ID, seed, dati locali, `sw.js`, `.assetsignore`, test e doppio hosting. Prima del rilascio servirà una verifica su telefoni reali (fps, touch, Safari).

### Priorità B — utenti e classifiche online

**Sul branch `feature/chalk-account` (v0.6):** account facoltativo con Google, nome utente, sincronizzazione di risultati e impostazioni su D1 (UE), export/eliminazione, informative IT/EN, punteggio ricalcolato dal server con controlli di plausibilità — implementati e testati, non attivi (vedi [docs/backend.md](docs/backend.md)). Restano da fare: attivazione da parte del proprietario, classifiche condivise, **validazione completa del punteggio** (opzione C decisa per il futuro: seed assegnato dal server e controllo della partita mossa per mossa), moderazione e rate limit.

Architettura per le classifiche, **non attiva oggi**: Cloudflare Worker con API e database D1 (SQL gestito), autenticazione affidabile e frontend PWA esistente. Possibile schema concettuale: `users`, `profiles`, `games`, `challenges`, `attempts`, `favorites` (e record delle preferenze); challenge ID legato a data, game ID, versione e livello; una chiave univoca per la prima prova giornaliera accettata. Definire migrazioni e indici, test di concorrenza, privacy, esportazione/eliminazione account e recupero dati. Il server deve determinare giorno/identità/seed, controllare e validare gli invii, filtrare duplicati e abuso, e non fidarsi ciecamente di timer/punteggi del client.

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
