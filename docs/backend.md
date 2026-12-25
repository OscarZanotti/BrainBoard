# BrainBoard — account, database e privacy (v0.5, aggiornato per la v0.6 Chalk + account)

**Aggiornamento v0.8 (25/12/2026):** migrazione `0004_countdown_scoring.sql` (punteggio 2, `hints` 0–999, `score` 0–1100), da applicare dopo la 0003. Provata solo su SQLite locale, non su D1 vero.

**Aggiornamento v0.6 (21/12/2026, branch `feature/chalk-account`):** lo stesso backend serve la Chalk Edition. Novità: migrazione `0003_chalk_scoring.sql` (5 livelli, indizi, verifiche, versioni delle regole e del punteggio, punteggio calcolato dal server), validazione e plausibilità dei nuovi campi, punteggio ricalcolato con `scoring.js` (lo stesso modulo della PWA), statistiche per Paese solo sulle regole attuali, export `brainboard-export-v2`, domanda nella PWA prima di caricare le partite giocate senza account. Tutto testato con D1 e Google finti (anche nel browser, `dev/local-api.mjs`); **ancora non attivo**.

**Stato (21/12/2026):** progetto approvato dal proprietario il 21/12/2026 (login con Google, nome utente, salvataggio su server, conformità UE). **Implementato e testato sul branch `feature/account`; non attivo in produzione** finché il proprietario non esegue i passi di "Attivazione" (§9) e unisce il branch su `main`.

| | Stato |
| --- | --- |
| Worker `worker/` (API, OAuth Google, sessioni, sync, export, eliminazione, cron) | Implementato. Test Node con D1 finto e Google finto (`tests/worker-v5.mjs`); giro reale con `wrangler dev` + D1 locale (v4.176) su health, start OAuth, callback errato, `/api/me`, termini, CSRF, sync, nome utente, export, cron, delete |
| Migrazioni `migrations/0001_init.sql`, `0002_country.sql`, `0003_chalk_scoring.sql` | 0001–0002 applicate a D1 **locale** con `wrangler` (v0.5); tutte e tre nei test Node (node:sqlite) e nel banco `dev/local-api.mjs`; 0003 **non** ancora provata con `wrangler` né su D1 remoto |
| PWA `sync.js` + sezione Account nel Profilo + `#account-new` | Implementate; test contro il vero Worker (`tests/sync-v5.mjs`); screenshot Chromium 390×844 e 360×640 con API simulata |
| Login reale con Google, D1 remoto in UE, cron su Cloudflare | **Non verificati** (servono le risorse del proprietario) |
| Informative `legal/` | Scritte (IT/EN, versione 2026-12-21), da completare con i dati del titolare e far rivedere a un legale (vedi `legal/README.md`) |

Questo documento è la specifica: codice, informative legali e test devono restarvi coerenti. Le informative legali sono una base tecnica scritta senza consulenza legale: prima dell'apertura al pubblico è consigliata la revisione di un professionista.

## 1. Principi

1. **L'account è facoltativo.** Senza accesso tutto funziona come oggi, solo sul dispositivo (localStorage). Senza API (GitHub Pages, `python -m http.server`, offline) la sezione Account non compare.
2. **Offline-first.** Ogni partita si salva prima sul dispositivo; se c'è un account, viene inviata al server appena possibile (coda locale). Il server è una copia sincronizzata, non un requisito per giocare.
3. **Minimizzazione.** Il server non conosce email, nome reale, foto o contatti. Da Google si chiede lo scope `openid profile` (Google richiede `profile` o `email` oltre a `openid`; `profile` è il minimo) e si usa solo l'identificativo stabile `sub`, salvato **solo come impronta HMAC** (non reversibile senza la chiave segreta del server). Nome, foto, lingua e ogni altro claim dell'`id_token` sono scartati subito dopo la verifica: mai salvati, mai registrati nei log, mai restituiti (test dedicato).
7. **Paese facoltativo.** L'utente può indicare il proprio Paese di residenza (ISO 3166-1 alpha-2) per le statistiche aggregate per Paese; di default "preferisco non dirlo". Mai dedotto da IP o header di Cloudflare.
4. **Nessun tracciamento.** Niente pubblicità, niente analytics di terze parti, niente profilazione. Solo **tre cookie tecnici** di prima parte, tutti `HttpOnly; Secure; SameSite=Lax; Path=/` (esenti da consenso, art. 5(3) direttiva ePrivacy / art. 122 Codice privacy): nessun banner.
   - `__Host-bb_session` — sessione, 90 giorni (rinnovo scorrevole);
   - `__Host-bb_oauth` — lega lo `state` del login a questo browser, 10 minuti;
   - `__Host-bb_pending` — registrazione in sospeso (impronta firmata, nessun dato in chiaro), 15 minuti.
5. **Dati in UE.** Database D1 creato con giurisdizione `eu` (Cloudflare garantisce che il database giri e salvi i dati nell'Unione).
6. **Controllo all'utente.** Dal profilo: esporta tutti i miei dati (JSON), cambia nome utente, elimina account (cancellazione immediata e definitiva di tutte le righe), esci.

## 2. Architettura

```
Telefono (PWA) ──HTTPS──► Worker "brainboard" (Cloudflare)
   localStorage              ├─ file statici (assets, come oggi)
   coda di invio             ├─ /api/*  ──►  D1 "brainboard-db" (jurisdiction: eu)
                             │     └─► accounts.google.com / oauth2.googleapis.com (OpenID Connect)
                             └─ cron giornaliero ──► pulizia
```

- Stesso Worker e stesso dominio dell'app: niente CORS, cookie first-party.
- `wrangler.jsonc`: `main: worker/index.js`; `assets.binding: ASSETS`, `assets.run_worker_first: ["/api/*"]` (i file statici restano serviti senza invocare il Worker); binding D1 `DB` (`database_name: brainboard-db`, `database_id` **segnaposto** finché il proprietario non crea il database, `migrations_dir: migrations`); `triggers.crons: ["17 3 * * *"]`.
- Moduli: `worker/index.js` (router e API), `worker/google.js` (OIDC), `worker/crypto.js` (base64url, SHA-256, HMAC, RS256), `worker/http.js` (risposte, cookie, CSRF, limiti), `worker/validate.js` (validazione, nomi riservati, `TERMS_VERSION`).
- Nessuna libreria esterna nel Worker: OAuth, verifica JWT (RS256 via WebCrypto) e HMAC sono scritti con le API standard.
- Configurazione mancante: se mancano `env.DB`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` o `ID_PEPPER` (≥ 32 caratteri) → `GET /api/health` risponde `{ ok: true, auth: false }` e le altre API `503 {error:"unavailable"}`; il resto del sito funziona.

## 3. Modello dati (D1 / SQLite)

Migrazioni in `migrations/` (applicate con `wrangler d1 migrations apply`). Schema effettivo: [`migrations/0001_init.sql`](../migrations/0001_init.sql).

```sql
CREATE TABLE users (
  id            TEXT PRIMARY KEY,           -- UUID casuale interno
  google_hash   TEXT NOT NULL UNIQUE,       -- HMAC-SHA256(ID_PEPPER, 'google:' || sub), hex
  username      TEXT UNIQUE COLLATE NOCASE, -- 3–20 caratteri [a-z0-9_.]
  settings      TEXT NOT NULL DEFAULT '{}', -- JSON: stessi campi di localStorage + updatedAt
  terms_version TEXT NOT NULL,              -- versione di privacy/termini accettata
  age_confirmed INTEGER NOT NULL CHECK (age_confirmed = 1),
  created_at    TEXT NOT NULL,
  updated_at    TEXT NOT NULL,              -- ultima modifica della riga
  last_seen_at  TEXT NOT NULL               -- ultimo uso (login, sessione, sync), max 1 scrittura al giorno
);
CREATE TABLE sessions (token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                       created_at TEXT NOT NULL, expires_at TEXT NOT NULL);
CREATE TABLE results (user_id …, id …, game_id, date, mode CHECK daily|practice, difficulty CHECK easy|normal|hard,
                      time REAL, moves, errors, accuracy, created_at, received_at, PRIMARY KEY (user_id, id));
CREATE INDEX results_daily ON results (game_id, date, mode);
CREATE UNIQUE INDEX results_daily_unique ON results (user_id, game_id, date) WHERE mode = 'daily';
CREATE TABLE oauth_states (state PRIMARY KEY, code_verifier, nonce, return_to, created_at);
-- più indici su sessions(user_id), sessions(expires_at), oauth_states(created_at), users(last_seen_at)

-- 0002_country.sql
ALTER TABLE users ADD COLUMN country TEXT NULL;        -- ISO 3166-1 alpha-2 (lista dei 249 codici nel Worker); NULL = non indicato
ALTER TABLE users ADD COLUMN country_set_at TEXT NULL; -- istante della scelta (prova del consenso); NULL se revocato

-- 0003_chalk_scoring.sql (v0.6): results ricostruita copiando le righe CON il loro rowid (cursore di sync)
difficulty CHECK IN ('beginner','easy','normal','hard','expert')
hints           INTEGER NOT NULL DEFAULT 0 CHECK 0–3   -- indizi usati
checks          INTEGER NOT NULL DEFAULT 0 CHECK 0–5   -- verifiche usate
scoring_version INTEGER NOT NULL DEFAULT 0 CHECK 0|1   -- 0 = risultato precedente (nessun bonus)
rules_version   INTEGER NOT NULL DEFAULT 1 CHECK 1|2   -- 1 = fino al quaderno v0.4, 2 = Chalk
score           INTEGER NULL CHECK 0–1000              -- calcolato dal SERVER; NULL (righe precedenti) = calcolato alla lettura
```

Regole: `PRAGMA foreign_keys` attivo (D1 lo applica; il Worker cancella comunque esplicitamente risultati e sessioni prima dell'utente); una sfida giornaliera per utente/gioco/data (indice unico parziale), coerente con la regola locale; nomi utente riservati (admin, brainboard, support, ospite, …, anche con cifre/punti) e offensivi evidenti (lista IT/EN, anche con sostituzioni tipo `0→o`) rifiutati — non è una moderazione completa.

**Differenze rispetto alla prima stesura (motivate):** `last_seen_at` separato da `updated_at` per definire l'inattività (richiesta del 21/12); `CHECK (age_confirmed = 1)`; le impostazioni portano `updatedAt` dentro il JSON (serve al last-write-wins); il cursore di sincronizzazione è il `rowid` implicito di `results` (D1 serializza le scritture, quindi è un ordine di commit senza buchi), così non si perdono righe come con un cursore a orario.

**Cifratura.** D1 cifra i dati a riposo e il traffico è sempre HTTPS (Cloudflare). In più, a livello applicativo: l'identità Google è solo un'impronta HMAC con chiave segreta (`ID_PEPPER`), i token di sessione sono salvati solo come SHA-256, nessun dato di contatto esiste nel database. Non c'è quindi un dato identificativo diretto da cifrare in modo reversibile.

## 4. Accesso con Google (OpenID Connect, Authorization Code + PKCE)

1. `GET /api/auth/google/start?return=/#profile` → `state` (256 bit), `nonce` (256 bit), `code_verifier` (384 bit) salvati in `oauth_states`; cookie `__Host-bb_oauth = state` (10 min); redirect a Google con `scope=openid`, `prompt=select_account`, `code_challenge` S256. `return` accetta solo `/` o `/#…` (niente open redirect).
2. (lo scope è `openid profile`) `GET /api/auth/google/callback?code&state` → consuma `state` (DELETE … RETURNING, uso singolo, ≤ 10 min) e richiede che coincida con il cookie `__Host-bb_oauth` (contro il login CSRF); scambia il codice (client secret + verifier); **verifica l'`id_token`**: `alg` = RS256 e `kid` noto, firma con le chiavi JWKS di Google (cache con `max-age`, ricarica a una rotazione), `iss` ∈ {`https://accounts.google.com`, `accounts.google.com`}, `aud` = client id (se array: deve contenerlo e `azp` = client id), `exp` (tolleranza 60 s), `iat` non nel futuro, `nonce`, `sub` presente. Qualsiasi errore → redirect a `/#profile/errore-accesso` senza dettagli.
3. Calcola `google_hash`. Se l'utente esiste: aggiorna `last_seen_at`, crea la sessione, torna a `return`. Se non esiste: **nessuna riga**; cookie `__Host-bb_pending` = payload `{h: google_hash, e: scadenza}` firmato HMAC (chiave `ID_PEPPER`, dominio separato `pending-v1|…`, base64url canonico), 15 minuti, e redirect a `/#account-new`. Lì l'utente conferma "ho almeno 16 anni", accetta termini e informativa (link) e sceglie il nome utente; `POST /api/account` crea la riga `users` con `terms_version` = `2026-12-21`.
4. Cookie di sessione: `__Host-bb_session` (HttpOnly, Secure, SameSite=Lax, Path=/, Max-Age 90 giorni). Token casuale 256 bit; nel DB solo SHA-256. Rinnovo scorrevole al massimo una volta al giorno.
5. `POST /api/auth/logout` elimina la sessione e cancella i cookie.

Protezioni: le scritture sono solo `POST/PUT/DELETE` con `Content-Type: application/json` e `Origin` uguale al sito (difesa CSRF insieme a SameSite); corpo ≤ 64 KB (anche senza Content-Length), ≤ 200 risultati per invio, impostazioni ≤ 4 KB; validazione stretta di ogni campo; risposte d'errore `{error:"codice"}` senza dettagli interni; log applicativi senza dati personali; header `Cache-Control: no-store`, `nosniff`, `Referrer-Policy: no-referrer`, CSP `default-src 'none'` sulle API.

## 5. API

| Metodo e percorso | Descrizione |
| --- | --- |
| `GET /api/health` | `{ ok, auth }` — la PWA mostra la sezione Account solo con `auth: true` |
| `GET /api/auth/google/start` | inizio login |
| `GET /api/auth/google/callback` | ritorno da Google |
| `POST /api/account` | `{ ageConfirmed:true, acceptTerms:true, termsVersion, username }` → crea l'account (201) e la sessione |
| `GET /api/me` | `{ id, username, country, settings, createdAt, termsVersion, currentTermsVersion, termsOutdated }`; 401 `{ error, pending }` |
| `PUT /api/me/country` | `{ country: "IT" \| null }` → Paese facoltativo (codice ISO 3166-1 alpha-2 assegnato; `null` = preferisco non dirlo, revoca il consenso) |
| `GET /api/stats/countries?game=<id>&date=<YYYY-MM-DD>` | pubblico, solo sfide `daily`, solo aggregati: `{ game, date, minPlayers: 5, countries:[{country, players, medianTime, averageAccuracy}], others }`. Solo i Paesi con **≥ 5 giocatori distinti** quel giorno/gioco; gli altri confluiscono in `others` ("altri Paesi") solo se anche quel gruppo ha ≥ 5, altrimenti omessi. Giocatori senza Paese esclusi. Nessun nome utente né identificativo. `Cache-Control: public, max-age=300` (+ Cache API di Cloudflare) |
| `PUT /api/me/username` | `{ username }` → cambia nome utente (unico, senza distinzione di maiuscole) |
| `POST /api/me/terms` | `{ acceptTerms:true, termsVersion }` → riaccetta termini/informativa aggiornati |
| `POST /api/sync` | `{ results?, settings?, since? }` → `{ accepted, rejected[{id,reason}], adjusted[{id,mode}], results[], cursor, more, settings }` |
| `GET /api/me/export` | tutti i dati dell'utente in JSON (`Content-Disposition: attachment`) |
| `DELETE /api/me` | `{ confirm: username }` → elimina account, sessioni e risultati (irreversibile) |
| `POST /api/auth/logout` | esci |

**Punteggio (v0.6, opzione A decisa dal proprietario):** il client non invia il punteggio (e se lo invia è ignorato); il Worker lo calcola con `scoreResult` di `scoring.js`, lo stesso modulo della PWA (import `../scoring.js`, nessuna copia), e lo salva in `score`. Plausibilità per i risultati con `rulesVersion` 2: tempo ≥ `minPlausibleSeconds` (2% del tempo di riferimento del gioco e livello, almeno 1,5 s e almeno 0,12 s per mossa) e correttezza coerente con mosse ed errori (±1). **Non è una protezione contro chi inventa risultati** (serve l'opzione C: seed assegnato dal server e controllo della partita, roadmap); è adatta alle statistiche personali, non a classifiche competitive. Le statistiche per Paese usano solo risultati con le regole attuali.

Validazione dei risultati lato server: `id` `[A-Za-z0-9_-]{1,80}`; `gameId` tra i 17 ID; `mode`/`difficulty` ammessi (5 livelli solo con `rulesVersion` 2; daily solo `normal`); `hints` 0–limite del gioco, `checks` 0–5, `scoringVersion` 0|1, `rulesVersion` 1|2 (assenti = risultato precedente: 0, 0, 0, 1); `date` valida, dal 2020, non oltre domani (UTC); `time` 1 s–24 h; `moves`/`errors` interi 0–10000; `accuracy` 0–100 (arrotondata); `createdAt` ISO non oltre domani. Un risultato non valido è elencato in `rejected` e resta solo sul dispositivo. Un secondo `daily` dello stesso gioco/data diventa `practice` (come in locale) ed è segnalato in `adjusted`. Il pull restituisce al massimo 500 righe per chiamata (`more`). Impostazioni: solo i campi noti; `updatedAt` nel futuro è riportato all'istante attuale.

## 6. Sincronizzazione nella PWA (`sync.js`)

- Stato in `localStorage` `brainboard:sync:v1`: `{ linked, queue[id], cursor, settingsAt, settingsSentAt, lastSync }`. `data.js` espone `subscribe()` (eventi dopo `saveResult`/`setSettings`) e `mergeResults()` (unione per id).
- Invio dopo ogni salvataggio (attesa 1,5 s), all'avvio, all'evento `online`, a ogni apertura del profilo; errori di rete → stato "offline", nuovo tentativo dopo 60 s o al prossimo evento; nulla si perde (la coda contiene solo id, i dati restano in `brainboard:results:v1`).
- Primo accesso su un dispositivo mai collegato: si scaricano tutti i risultati del server; **le partite locali giocate senza account non partono da sole** (v0.6): il Profilo chiede «Vuoi aggiungerle al tuo account?» (`acceptGuest` → in coda, unione per `id`; `declineGuest` → restano solo sul dispositivo). Gli id in attesa sono in `brainboard:sync:v1` (`guest`). **Dispositivo già collegato a un altro account:** i dati locali non vengono caricati sul nuovo account (privacy sui telefoni condivisi); si sincronizzano solo le partite nuove.
- Impostazioni: vince la modifica più recente (`updatedAt`); impostazioni locali mai modificate dalla v0.5 contano come le più vecchie (un nuovo telefono riceve quelle dell'account); preferiti sconosciuti filtrati prima dell'invio.
- Profilo → "Dati su questo dispositivo" → **"Cancella i dati da questo dispositivo"** (visibile anche senza account, con conferma): se c'è una sessione esegue prima il logout, poi `clearDeviceData()` di `data.js` rimuove solo le chiavi `brainboard:*` (risultati, impostazioni, profilo, coda di sincronizzazione). L'account sul server e i suoi dati restano.
- `logout` lascia i dati sul dispositivo e il collegamento (la coda andrà allo stesso account). "Elimina account" chiede di digitare il nome utente, cancella sul server e azzera il collegamento; i dati locali restano.
- Se `/api/me` segnala `termsOutdated`, il profilo mostra "Termini aggiornati" con i link e il pulsante "accetto i nuovi termini" (`POST /api/me/terms`). La sincronizzazione nel frattempo continua (scelta prudente da confermare col legale: in alternativa si può sospendere il sync finché non si riaccetta).
- Paese: nel Profilo (sezione Account, solo con accesso) il selettore "Il tuo Paese (facoltativo)" con i nomi in italiano (`Intl.DisplayNames`, codice come riserva; lista in `ui/countries.js`, identica a `worker/countries.js`) e "Preferisco non dirlo". Nella pagina del gioco, se l'API risponde con dati, il riquadro "Oggi nel mondo" mostra i Paesi (tempo mediano, giocatori, correttezza media) col proprio Paese evidenziato; senza dati non compare nulla. Le statistiche usano il Paese attuale dell'utente, anche per sfide passate.
- Il service worker non mette mai in cache `/api/*` (network only, anche per le navigazioni del login).

## 7. Privacy e conformità (UE e resto del mondo)

| Tema | Scelta |
| --- | --- |
| Titolare | Il proprietario del progetto (nome e contatto da completare in `legal/`) |
| Dati trattati | impronta dell'ID Google, nome utente, Paese (facoltativo), risultati, impostazioni, versione dei termini, conferma 16+, date di creazione/modifica/ultimo uso, impronte delle sessioni; log tecnici Cloudflare (IP, user agent) per sicurezza |
| Dati NON trattati | email, nome reale, foto, posizione, contatti, pubblicità, profilazione |
| Base giuridica | esecuzione del servizio richiesto (art. 6.1.b GDPR) per account e sincronizzazione; legittimo interesse (art. 6.1.f) per sicurezza e prevenzione abusi; **consenso (art. 6.1.a) per il Paese**, facoltativo e revocabile in qualsiasi momento dal profilo ("Preferisco non dirlo" cancella Paese e data del consenso) |
| Paese | scelto dall'utente, mai dedotto da IP, `CF-IPCountry` o altri header; usato solo per statistiche aggregate con soglia minima di 5 giocatori distinti per Paese/gioco/giorno; incluso nell'export |
| Età | account solo da 16 anni (dichiarazione); sotto: gioco completo senza account. 16 è la soglia massima dell'art. 8 GDPR (in Italia la soglia è 14, art. 2-quinquies Codice privacy) e supera i 13 anni della COPPA statunitense |
| Responsabili / fornitori | Cloudflare (hosting, database UE), Google (solo autenticazione) |
| Trasferimenti extra UE | database in UE; Cloudflare e Google possono trattare dati tecnici fuori dall'UE con le garanzie dei loro accordi (EU-US Data Privacy Framework / clausole contrattuali standard) |
| Conservazione | account e risultati finché l'utente non elimina l'account; sessioni 90 giorni; stati OAuth 10 minuti; registrazione in sospeso 15 minuti (solo cookie); **account inattivi** (nessun login/sessione/sync, cioè `last_seen_at`) **da 24 mesi: eliminazione automatica** dal cron giornaliero, senza preavviso (nessuna email); copie di ripristino D1 (Time Travel) 7/30 giorni |
| Diritti | accesso ed esportazione (pulsante "esporta i miei dati"), rettifica (nome utente), cancellazione (pulsante), opposizione, reclamo al Garante; per gli utenti extra UE stessi diritti (California CCPA/CPRA: nessuna vendita o condivisione di dati) |
| Cookie | tre cookie tecnici (§1): `__Host-bb_session` 90 g, `__Host-bb_oauth` 10 min, `__Host-bb_pending` 15 min; localStorage e Cache Storage per il funzionamento offline |
| Termini | versione corrente `2026-12-21` (`TERMS_VERSION` in `worker/validate.js` e `sync.js`, `data-terms-version` in `legal/*.html`); a ogni nuova versione `/api/me` segnala `termsOutdated` e la PWA chiede di riaccettare |
| Sicurezza | HTTPS, cifratura a riposo, hash/HMAC, segreti nel Worker, minimo privilegio, nessun dato di contatto |
| Violazioni | registro interno e notifica al Garante entro 72 ore se applicabile (art. 33) |
| Lingue | informative in italiano e inglese (`legal/privacy-it.html`, `legal/termini-it.html`, `legal/privacy-en.html`, `legal/terms-en.html`); la PWA linka le pagine IT (EN quando `<html lang="en">`) dal Profilo e da `#account-new`; vanno linkate anche dalla schermata di consenso Google |

## 8. Costi

Piano gratuito Cloudflare Workers + D1 (verificato il 21/12/2026): 100.000 richieste API al giorno, 5 milioni di righe lette e 100.000 scritte al giorno, 5 GB. Oltre i limiti le query si fermano fino al giorno dopo, senza addebiti; la PWA continua a funzionare offline. Piano a pagamento solo se servirà: 5 $/mese minimo. Google OAuth: gratuito. Apple: escluso per ora (richiede l'Apple Developer Program a pagamento). Cron Triggers: inclusi nel piano gratuito.

## 9. Attivazione (azioni del proprietario, una volta)

1. **Cloudflare**: `npx wrangler d1 create brainboard-db --jurisdiction=eu` (o dal pannello: D1 → Create → Data location: EU). Copiare il `database_id` in `wrangler.jsonc` al posto del segnaposto. Applicare le migrazioni: `npx wrangler d1 migrations apply brainboard-db --remote`.
2. **Google Cloud Console** → nuovo progetto → schermata di consenso OAuth (tipo "Esterno", nome BrainBoard, link a `/legal/privacy-it.html` (o `-en`) e `/legal/termini-it.html` (o `terms-en`), dominio dell'app, solo scope `openid`) → Credenziali → ID client OAuth "Applicazione web" con URI di reindirizzamento `https://<dominio>/api/auth/google/callback`.
3. **Segreti del Worker**: `npx wrangler secret put GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `ID_PEPPER` (stringa casuale lunga, es. `openssl rand -hex 32`, almeno 32 caratteri; **non va mai cambiata né persa**, altrimenti gli utenti non ritrovano il proprio account). Per provare in locale: file `.dev.vars` (mai nel repository) con valori di prova.
4. Completare in `legal/` nome del titolare, email e città (vedi `legal/README.md`).
5. Consigliato: una regola di **rate limiting** Cloudflare su `/api/auth/*` e `/api/sync` (il piano gratuito ne include una): il Worker non limita la frequenza delle richieste.
6. Unire il branch su `main` (deploy automatico) e provare l'accesso su telefono reale (login, registrazione, sync su due dispositivi, export, eliminazione).

Senza questi passi il codice resta inattivo: `GET /api/health` risponde `auth:false` e la PWA non mostra "Accedi".

## 10. Rischi e limiti noti

- **Scope `openid profile`:** Google invia nell'`id_token` anche nome, foto e lingua; il Worker li scarta (mai salvati/loggati/restituiti, test dedicato) ma transitano comunque nel Worker: l'informativa deve dirlo. Schermata di consenso Google: dichiarare solo `openid` e `profile`.
- Statistiche per Paese: con soglia k = 5 un Paese piccolo resta comunque riconoscibile se i suoi giocatori si conoscono tra loro; i dati esposti sono solo mediane/medie, mai valori individuali. Risultati dichiarati dal client (non adatti a gare).
- Nessun rate limiting applicativo (vedi §9.5); `oauth_states` può crescere sotto abuso fino alla pulizia.
- I risultati sono dichiarati dal client: adatti alle statistiche personali, **non** a classifiche competitive (servirà validazione server, roadmap B).
- Moderazione dei nomi utente minima (lista di parole); i nomi oggi sono visibili solo al proprietario dell'account.
