# Anteprima alternativa: Chalk Edition

Questa branch contiene il prototipo Codex (account e sincronizzazione demo, non produzione). [Avvio, specifica, QA e integrazione](docs/CHALK-CODEX.md).

---

# BrainBoard

**Il quaderno — v0.4 (in integrazione sul branch `feature/quaderno`)** · Allenamento mentale quotidiano, gratuito, progettato prima di tutto per smartphone. La v0.3 «Quiet Play» resta quella pubblicata su `main` finché il proprietario non autorizza il rilascio.

- **App pubblica:** [brainboard.oscar-zanotti-oz.workers.dev](https://brainboard.oscar-zanotti-oz.workers.dev/)
- **Repository:** [OscarZanotti/BrainBoard](https://github.com/OscarZanotti/BrainBoard)
- **Stato:** PWA funzionante; 17 giochi × 3 livelli di allenamento, cinque categorie. Sul branch `feature/quaderno` l'interfaccia diventa un quaderno disegnato a mano (direzione D dei prototipi) con tre materiali di carta; non ancora rilasciata.
- **Account e sincronizzazione (v0.5, branch `feature/account`):** accesso facoltativo con Google, nome utente, Paese facoltativo con statistiche aggregate per Paese («Oggi nel mondo», solo con ≥ 5 giocatori), salvataggio dei progressi su Cloudflare D1 in UE, informative IT/EN. Implementato e testato con D1 e Google simulati e con `wrangler dev` locale; **non attivo** finché il proprietario non crea database e credenziali ([docs/backend.md](docs/backend.md) §9).
- **Ultimo collaudo funzionale documentato:** 20 dicembre 2026, [QA v0.3](docs/QA-v03.md) (produzione). La v0.4 del branch è verificata solo in Chromium headless (vedi sezione 9).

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
| Backend API, database e account | Worker `worker/` + D1 `brainboard-db` (UE) + Google OpenID Connect | Implementati sul branch `feature/account`, **non attivi** (database, segreti e client Google da creare: [docs/backend.md](docs/backend.md)) |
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
├── app.js                 # Registro dei giochi, router, pagine del quaderno, ciclo di vita della partita
├── styles.css             # Stile della shell: carta, copertina, linguette, cartelline, pagine
├── data.js                # Persistenza, normalizzazione, classifiche e aggregazioni (+ subscribe/mergeResults per il sync)
├── sync.js                # v0.5: account facoltativo, coda offline brainboard:sync:v1, sincronizzazione
├── stats.js               # Statistiche personali (markup usato nel Profilo)
├── audio.js               # Effetti e musica originale via WebAudio
├── ui/                    # Kit a matita condiviso e moduli della shell
│   ├── pencil.js          #   tratti a mano seminati (Pen, ink, raw)
│   ├── materials.js       #   3 materiali (quadretti, avorio, puntini) → custom properties
│   ├── kit.js             #   paper(), gridBoard(), wordButton()… per i giochi; setMaterial()
│   ├── paper.css          #   font, tracciatura, impaginazione delle partite
│   ├── shell-draw.js      #   decorate(): disegna a matita gli elementi [data-ink] della shell
│   ├── shell-brain.js     #   il cervello della copertina (5 aree)
│   ├── shell-icons.js     #   vignette dei 17 giochi
│   └── countries.js       #   v0.5: codici ISO dei Paesi e nomi in italiano (Intl.DisplayNames)
├── fonts/                 # 10 font scritti a mano in woff2, locali (offline)
├── games/                 # 17 minigiochi isolati (file ES Module per gioco)
├── dev/                   # Banco di prova dei giochi e screenshot (non pubblicato)
├── sw.js                  # Service worker, cache offline e aggiornamenti
├── manifest.webmanifest   # Metadati PWA, scope/start_url relativi
├── icon.svg / icon-*.png  # Identità e icone PWA
├── worker/                # v0.5: Worker delle API /api/* (OAuth Google, sessioni, sync, export) — non pubblicato come asset
├── migrations/            # v0.5: schema D1 (0001_init.sql, 0002_country.sql) — non pubblicato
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

Installazione PWA: Safari su iPhone → **Condividi → Aggiungi alla schermata Home**. Su Android utilizzare la funzione di installazione del browser se disponibile. Non è al momento un'app distribuita dagli store.

## 5. Frontend e navigazione

**Implementato sul branch `feature/quaderno` (v0.4, non ancora su `main`).** L'app è un quaderno/agenda disegnato a mano: copertina con il cervello a matita, linguette colorate a destra (copertina, 5 categorie, Calendario, Preferiti, Profilo), cartelline dei giochi in ogni sezione, pagina del gioco con statistiche, partita a tutta altezza, vittoria disegnata.

Il router in `app.js` usa `location.hash` (il «indietro» del browser funziona) e scrive il markup di ogni pagina come stringa con escaping dentro `#app` (`.page`), con delega degli eventi su attributi `data-*` (`data-nav`, `data-play`, `data-favorite`, `data-result`, `data-material`, `data-setting`…). Tutti i comandi sono veri `<button>` con testo o `aria-label`. Il disegno a matita è un passaggio successivo e facoltativo: gli elementi marcati `data-ink="<tipo>"` sono disegnati da `decorate()` di `ui/shell-draw.js` dopo il layout, solo nel browser; ai ridisegni (resize, materiale) il tratto si rifà senza animazione. Nel DOM sostitutivo dei test il disegno non avviene e la logica funziona lo stesso.

| Route | Pagina del quaderno |
| --- | --- |
| `#home` (o hash vuoto) | Copertina: cervello con 5 aree toccabili (→ cartellina), data, progresso di oggi /17 e serie scritti a mano; tocco altrove → indice |
| `#index` | Indice delle cartelline con «numeri di pagina», riquadro «Oggi» con i giochi da fare (nuova in v0.4) |
| `#category/<categoryId>` | Sezione: cartelline dei giochi, stato della sfida di oggi, cuore |
| `#favorites` | Giochi preferiti, con cuore per toglierli |
| `#calendar[/YYYY-MM-DD]` | Mese a quadretti: crocetta nei giorni giocati davvero (`getPlayedDate`), numero di sfide di quella data, oggi cerchiato; elenco delle 17 sfide del giorno scelto; date future non giocabili |
| `#practice/<gameId>` | Pagina del gioco: cuore, sfida di oggi (o «fatta in…»), allenamento Facile/Normale/Difficile, v0.5: riquadro «Oggi nel mondo» (tempi mediani per Paese, solo se l'API ha dati), statistiche (partite, migliore e media delle sfide, correttezza), grafico a matita degli ultimi 14 giorni, record per livello |
| `#play/<gameId>/<daily\|practice>/<easy\|normal\|hard>/<date>` | Partita: intestazione a matita (‹ indietro, titolo, modalità/livello, timer) e contenitore a tutta altezza; linguette nascoste |
| `#result/<gameId>/<resultId>` | Vittoria: «Fatto!» (o «Record!») cerchiato, tempo, mosse, errori, correttezza; «allenati/ancora», «alla pagina», classifica |
| `#ranking` | Classifica personale (modalità, gioco, periodo, livello, ordinamento) |
| `#profile` | Nome sul cartellino, riepilogo, materiali, statistiche (`stats.js`); v0.5: sezione **Account** (solo se `/api/health` → `auth:true`): «Accedi con Google», nome utente, Paese facoltativo, stato del sync, esporta, esci, elimina con conferma scritta, avviso «Termini aggiornati»; link a informativa privacy e termini sempre presenti. `#profile/errore-accesso` dopo un login fallito |
| `#account-new` | v0.5: registrazione dopo il primo accesso con Google: «ho almeno 16 anni», «accetto i termini» (link alle informative), nome utente |
| `#settings` | Materiale, suoni e volumi, musica, animazioni, vibrazione (se supportata) |

**Materiali.** `ui/materials.js` definisce `quadretti` (matita HB e pastelli), `avorio` (grafite e acquerello, usa il filtro SVG `#wc` definito una volta in `index.html`) e `puntini` (stilografica ed evidenziatori). La shell chiama `applyMaterial(id)` (custom properties di carta, inchiostro, aree, font e grana) e `setMaterial(id)` di `ui/kit.js`, così anche i giochi disegnano col materiale scelto. I colori delle aree sono `--a-<categoria>` (campitura) e `--ai-<categoria>` (inchiostro); dentro un elemento con `data-area` valgono `--a`/`--ai`.

**Movimento.** Con le animazioni spente (impostazione) `<html data-motion="reduced">`; con `prefers-reduced-motion` del sistema le tracciature e le pagine che girano si fermano comunque. La copertina traccia il cervello al primo avvio in ~1,5 s; un tocco salta l'intro.

**Layout.** Mobile-first 390×844, verificato anche a 360×640 e 768×1024; safe area iOS sulle pagine e sulle linguette; target ≥ 44 px; nessuno scroll orizzontale; durante la partita la pagina non scorre (la tavola di `paper()` si restringe). Su `.play-mount` resta una piccola compatibilità CSS per eventuali giochi con le vecchie classi v0.3 (`.game-grid`, `.game-cell`…); oggi tutti i 17 giochi usano `paper()`.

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
3. Importare e inserire il modulo in `categories` di `app.js`; aggiungere la vignetta in `ui/shell-icons.js`. Usare `paper()` del kit e i colori `--a`/`--ai`, provando i tre materiali, senza dipendenze globali inutili.
4. Aggiungere il modulo alla lista `CORE` in `sw.js`; verificare `.assetsignore`, manifest/descrizione e testi del catalogo solo se necessario.
5. Aggiungere test del generatore per più seed, determinismo, correttezza/risolvibilità e tre livelli. Aggiornare le aspettative di registro/asset in `tests/release-v4.mjs` (il grafo degli asset è calcolato: basta aggiungere il modulo a `CORE`) e i test di navigazione compatibili, non disabilitarli.
6. Provare il gioco in tutte le modalità e su viewport mobile. Controllare timer, esito, preferiti, statistiche, calendario, audio e cleanup.

## 7. Modello dati e statistiche

Tutta la persistenza effettiva passa da `data.js`. Le chiavi correnti in `localStorage` sono:

| Chiave | Contenuto |
| --- | --- |
| `brainboard:profile:v1` | Nickname locale (`name`), non login/autenticazione |
| `brainboard:settings:v1` | `material` (v0.4), preferiti, `motion`, `sound`, `music`, `haptics`, `volume`, `musicVolume`; campi legacy `theme`, `background`, `pieces` |
| `brainboard:results:v1` | Array dei risultati normalizzati |
| `brainboard:sync:v1` | v0.5 (il Profilo offre «Cancella i dati da questo dispositivo»: `clearDeviceData()` rimuove solo le chiavi `brainboard:*`), solo con account: id dell'account collegato, coda degli id da inviare, cursore del server, date delle impostazioni, ultimo sync |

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

**Campo `material` (v0.4).** Valori `quadretti` (default), `avorio`, `puntini` (`MATERIAL_IDS`); un valore mancante o non valido torna a `quadretti`, quindi le impostazioni della v0.3 restano valide. **Campi legacy:** `theme`, `background` e `pieces` della v0.3 sono ancora normalizzati, letti e riscritti (non cancellati), ma la shell del quaderno non li usa più; potranno essere rimossi solo con una migrazione dichiarata.

Le funzioni pubbliche di `data.js` includono `getProfile/setProfile`, `getSettings/setSettings`, `getFavorites/toggleFavorite`, `getResults/saveResult`, `getRanking`, `getStats/getAnalytics`, `filterResults/summarizeResults`. `stats.js` presenta il modello restituito da `getAnalytics` con `renderAnalytics`. La shell v0.4 usa inoltre `getStreak`, `getPlayedDate` e `summarizeResults` per copertina, calendario e pagina del gioco: nessun dato di esempio, solo i risultati veri del dispositivo.

Compatibilità: i risultati vecchi senza `difficulty` sono normalizzati a `normal`; le chiavi `v1` e gli ID dei risultati sono mantenuti. Aggiungere campi in modo compatibile, con default e validazione. Non azzerare storage, nickname, preferiti o cronologia durante un upgrade. Con storage indisponibile l'app resta utilizzabile in memoria, ma i progressi non possono essere garantiti dopo la chiusura. Cancellare i dati browser elimina i dati locali. Senza account non esiste sincronizzazione tra dispositivi/browser/origini.

**Sincronizzazione (v0.5, branch `feature/account`, non attiva in produzione).** Con un account, `sync.js` invia i risultati (unione per `id`, idempotente) e le impostazioni (vince la più recente) al Worker e scarica quelli degli altri dispositivi; il dispositivo resta la fonte primaria e il gioco non aspetta mai la rete. Il server salva gli stessi campi tranne `name` (il nickname locale). Una seconda sfida giornaliera dello stesso gioco/data diventa allenamento anche sul server. Dettagli: [docs/backend.md](docs/backend.md) §5–6.

## 8. PWA e offline

`manifest.webmanifest` imposta `display: standalone`, icone, start URL e scope relativi. `sw.js` precarica `CORE` nella cache `brainboard-shell-v5` (v0.5: shell, `sync.js`, `ui/*.js`, `ui/paper.css`, i 10 font in `fonts/`, i 17 giochi), aggiornamento network-first e fallback offline. Le richieste `/api/*` non passano mai dalla cache (network only, anche le navigazioni del login). All'attivazione elimina solo le altre cache `brainboard-shell-*`; `localStorage` non viene toccato. `.assetsignore` pubblica anche `ui/*.js`, `ui/*.css`, `fonts/*.woff2`, `sync.js` e `legal/*.html`; `dev/`, `prototypes/`, `worker/`, `migrations/`, `docs/`, `tests/` restano esclusi. `tests/release-v5.mjs` ricostruisce il grafo degli asset (link di `index.html`, import ES ricorsivi, `url()` nei CSS, icone del manifest) e verifica che `CORE` e l'allowlist coincidano con esso. Al cambio di versione non rimuovere cache di altre applicazioni, né memorie dati del giocatore. Per una release che modifica asset o aggiunge file, aggiornare la lista `CORE`, valutare un bump della versione cache e verificare l'installazione completa. Mantenere anche `.assetsignore` coerente. Evitare cache aggressive per future API/autenticazione; definire esplicitamente le politiche di caching dei dati riservati.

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
node tests/shell-v4.mjs
node tests/release-v5.mjs
node tests/worker-v5.mjs   # v0.5, richiede Node 22+ (node:sqlite)
node tests/sync-v5.mjs     # v0.5, richiede Node 22+
```

`tests/integration-v2.mjs` è una verifica storica del layout v0.2 e **non** è la suite UI corrente. In v0.4 `shell-v3`/`release-v3` sono sostituite da `tests/shell-v4.mjs` (tutte le route su DOM sostitutivo, 17 cartelline per categoria, preferiti, calendario con giorno di gioco reale, una sfida di Sudoku giocata davvero dalla shell, risultato giornaliero unico, impostazioni, escaping, classifica) e `tests/release-v4.mjs` (registro, grafo degli asset = `CORE`, cache v4, pulizia limitata, allowlist senza dev/prototipi, manifest). `data-v3` copre anche il campo `material`. Per la verifica visiva: `dev/shot.py` e `dev/gioco.html` (non pubblicati). I test originali dei generatori rimangono regressioni valide. Aggiungere nuove suite versionate dove serve. **v0.5 (account):** `release-v4` è sostituita da `tests/release-v5.mjs` (cache v5, `sync.js` in CORE, `/api/*` mai in cache, allowlist con `legal/*.html` e senza `worker/`/`migrations/`, `wrangler.jsonc` con Worker, D1 e cron); `tests/worker-v5.mjs` esegue il Worker con un D1 finto (`tests/d1-fake.mjs`: node:sqlite + migrazioni vere) e un Google finto (RSA WebCrypto, `fetch` intercettata): health senza configurazione, login completo con PKCE, rifiuto di state/cookie/nonce/aud/iss/exp/iat/firma/alg/kid sbagliati, registrazione con e senza età/accettazione, nomi non validi/riservati/duplicati, claim di profilo Google mai salvati/loggati/restituiti, Paese (validazione, revoca, export, mai da IP) e statistiche per Paese (soglia 5, «altri Paesi», nessun nome), CSRF, limiti, sync idempotente e validazione, daily unica, export, eliminazione a cascata, logout, flag dei cookie, niente `sub` o token in chiaro nel DB, cron giornaliero con `last_seen_at`, riaccettazione dei termini; `tests/sync-v5.mjs` prova `sync.js` contro il vero Worker con due «dispositivi» (coda offline, unione, impostazioni, account diverso sullo stesso telefono, eliminazione).
**Verifica v0.5 (21 dicembre 2026, branch).** Verificato: 14 suite PASS; `wrangler dev` 4.176 con D1 locale (migrazione applicata, health, start OAuth, callback errato, `/api/me`, termini, CSRF, sync con daily convertita, nome utente, export, cron `scheduled`, eliminazione; `worker/`, `migrations/`, `docs/` non serviti); screenshot Chromium 390×844 e 360×640 della sezione Account (fuori, dentro con eliminazione aperta, termini aggiornati) e di `#account-new` con API simulata. **Non verificato:** login con il vero Google (in particolare lo scope solo `openid`), D1 remoto in UE, cron su Cloudflare, deploy con la nuova configurazione, telefoni reali. **Verifica v0.4 (21 dicembre 2026, branch).** Verificato: 12 suite PASS; Chromium headless a 390×844, 360×640 e 768×1024 con screenshot di copertina (vuota e con dati), indice, sezione, pagina del gioco, partita, vittoria, calendario, preferiti, classifica, profilo e impostazioni nei tre materiali; una sfida di oggi di Sudoku vinta con tocchi reali dalla copertina (risultato salvato, crocetta nel calendario, serie a 1, seconda apertura → risultato, indietro del browser); i 17 giochi montati dalla shell in sfida e in allenamento difficile senza errori di console né scroll. **Non verificato:** Safari/iOS e Android reali (safe area, touch, fps della tracciatura), lettori di schermo, installazione PWA e offline reale con la cache v4, audio su dispositivo.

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

**Stato (dicembre 2026): direzione D scelta e in integrazione** sul branch `feature/quaderno` (vedi sezione 5). Le direzioni A–C restano solo come riferimento. L'integrazione richiede un branch dedicato e il rispetto dei vincoli di questo documento: ID, seed, dati locali, `sw.js`, `.assetsignore`, test e doppio hosting. Prima del rilascio servirà una verifica su telefoni reali (fps, touch, Safari).

### Priorità B — utenti e classifiche online

**In corso sul branch `feature/account` (v0.5):** account facoltativo con Google, nome utente, sincronizzazione di risultati e impostazioni su D1 (UE), export/eliminazione, informative IT/EN — implementati e testati, non attivi (vedi [docs/backend.md](docs/backend.md)). Restano da fare: attivazione da parte del proprietario, classifiche condivise, validazione server dei punteggi, moderazione e rate limit.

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
