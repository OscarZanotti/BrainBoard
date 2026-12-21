# BrainBoard — account, database e privacy (v0.5, progetto)

**Stato:** progetto approvato dal proprietario il 21/12/2026 (login con Google, nome utente, salvataggio su server, conformità UE). Implementazione su branch `feature/account`. **Non attivo in produzione** finché il proprietario non crea le risorse descritte in "Attivazione".

Questo documento è la specifica: codice, informative legali e test devono restarvi coerenti. Le informative legali sono una base tecnica scritta senza consulenza legale: prima dell'apertura al pubblico è consigliata la revisione di un professionista.

## 1. Principi

1. **L'account è facoltativo.** Senza accesso tutto funziona come oggi, solo sul dispositivo (localStorage).
2. **Offline-first.** Ogni partita si salva prima sul dispositivo; se c'è un account, viene inviata al server appena possibile (coda locale). Il server è una copia sincronizzata, non un requisito per giocare.
3. **Minimizzazione.** Il server non conosce email, nome reale, foto o contatti. Da Google si chiede solo lo scope `openid` e si usa solo l'identificativo stabile `sub`, salvato **solo come impronta HMAC** (non reversibile senza la chiave segreta del server).
4. **Nessun tracciamento.** Niente pubblicità, niente analytics di terze parti, niente profilazione. Un solo cookie tecnico di sessione (esente da consenso, art. 5(3) direttiva ePrivacy / art. 122 Codice privacy): nessun banner.
5. **Dati in UE.** Database D1 creato con giurisdizione `eu` (Cloudflare garantisce che il database giri e salvi i dati nell'Unione).
6. **Controllo all'utente.** Dal profilo: esporta tutti i miei dati (JSON), elimina account (cancellazione immediata e definitiva di tutte le righe), esci.

## 2. Architettura

```
Telefono (PWA) ──HTTPS──► Worker "brainboard" (Cloudflare)
   localStorage              ├─ file statici (assets, come oggi)
   coda di invio             └─ /api/*  ──►  D1 "brainboard-db" (jurisdiction: eu)
                                  │
                                  └─► accounts.google.com (OAuth 2.0 / OpenID Connect)
```

- Stesso Worker e stesso dominio dell'app: niente CORS, cookie first-party.
- `wrangler.jsonc`: entry `worker/index.js`; `assets.run_worker_first: ["/api/*"]` così i file statici restano serviti senza costi di invocazione; binding D1 `DB`.
- Nessuna libreria esterna nel Worker: OAuth, verifica JWT (RS256 via WebCrypto) e HMAC sono scritti con le API standard.

## 3. Modello dati (D1 / SQLite)

Migrazioni in `migrations/` (applicate con `wrangler d1 migrations apply`).

```sql
-- utenti: nessun dato di contatto
CREATE TABLE users (
  id            TEXT PRIMARY KEY,           -- UUID casuale interno
  google_hash   TEXT NOT NULL UNIQUE,       -- HMAC-SHA256(ID_PEPPER, 'google:' || sub), hex
  username      TEXT UNIQUE COLLATE NOCASE, -- scelto dall'utente, 3–20 caratteri [a-z0-9_.], null finché non scelto
  settings      TEXT NOT NULL DEFAULT '{}', -- JSON: materiale, suoni, preferiti… (stessi campi di localStorage)
  terms_version TEXT NOT NULL,              -- versione di privacy/termini accettata
  age_confirmed INTEGER NOT NULL,           -- 1 = l'utente dichiara almeno 16 anni
  created_at    TEXT NOT NULL,
  updated_at    TEXT NOT NULL
);

-- sessioni: il token in chiaro esiste solo nel cookie del browser
CREATE TABLE sessions (
  token_hash  TEXT PRIMARY KEY,             -- SHA-256 del token di sessione
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at  TEXT NOT NULL,
  expires_at  TEXT NOT NULL                 -- 90 giorni, rinnovo scorrevole
);

-- risultati: stessa forma del modello locale (README §7), id generato dal client (idempotenza)
CREATE TABLE results (
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  id         TEXT NOT NULL,
  game_id    TEXT NOT NULL,
  date       TEXT NOT NULL,                 -- YYYY-MM-DD della sfida
  mode       TEXT NOT NULL CHECK (mode IN ('daily','practice')),
  difficulty TEXT NOT NULL CHECK (difficulty IN ('easy','normal','hard')),
  time       REAL NOT NULL,
  moves      INTEGER NOT NULL,
  errors     INTEGER NOT NULL,
  accuracy   INTEGER NOT NULL,
  created_at TEXT NOT NULL,                 -- istante di completamento dichiarato dal client
  received_at TEXT NOT NULL,                -- istante di ricezione server
  PRIMARY KEY (user_id, id)
);
CREATE INDEX results_daily ON results (game_id, date, mode);

-- stato temporaneo del login OAuth (10 minuti)
CREATE TABLE oauth_states (
  state         TEXT PRIMARY KEY,
  code_verifier TEXT NOT NULL,              -- PKCE
  nonce         TEXT NOT NULL,
  return_to     TEXT NOT NULL,
  created_at    TEXT NOT NULL
);
```

Regole: `PRAGMA foreign_keys` attivo (D1 lo applica); una sfida giornaliera per utente/gioco/data (indice unico parziale `WHERE mode='daily'`), coerente con la regola locale; i nomi utente riservati (admin, brainboard, support, ecc.) e offensivi evidenti sono rifiutati.

**Cifratura.** D1 cifra i dati a riposo e il traffico è sempre HTTPS (Cloudflare). In più, a livello applicativo: l'identità Google è solo un'impronta HMAC con chiave segreta (`ID_PEPPER`), i token di sessione sono salvati solo come hash, nessun dato di contatto esiste nel database. Non c'è quindi un dato identificativo diretto da cifrare in modo reversibile.

## 4. Accesso con Google (OpenID Connect, Authorization Code + PKCE)

1. `GET /api/auth/google/start?return=/#profile` → crea `state`, `nonce`, `code_verifier` (salvati in `oauth_states`), redirect a Google con `scope=openid`, `prompt=select_account`, `code_challenge` S256.
2. `GET /api/auth/google/callback?code&state` → verifica e consuma `state` (≤ 10 min), scambia il codice con il token (client secret + verifier), **verifica l'`id_token`**: firma RS256 con le chiavi JWKS di Google (cache), `iss`, `aud` = client id, `exp`, `nonce`.
3. Calcola `google_hash`. Se l'utente non esiste: **non lo crea subito**; crea una registrazione in sospeso legata a un cookie temporaneo e reindirizza a `/#account-new`, dove l'utente conferma "ho almeno 16 anni" e accetta termini e informativa (link), poi sceglie il nome utente. Solo allora `POST /api/account` crea la riga `users`. Se esiste: crea la sessione.
4. Cookie: `__Host-bb_session` (HttpOnly, Secure, SameSite=Lax, Path=/, Max-Age 90 giorni). Token casuale 256 bit.
5. `POST /api/auth/logout` elimina la sessione.

Protezioni: le richieste che modificano dati sono solo `POST/PUT/DELETE` con `Content-Type: application/json` e controllo `Origin` uguale al sito (difesa CSRF insieme a SameSite); limiti di dimensione (es. 200 risultati per invio, 64 KB per corpo); validazione stretta di ogni campo; risposte d'errore senza dettagli interni.

## 5. API

| Metodo e percorso | Descrizione |
| --- | --- |
| `GET /api/health` | `{ ok, auth: true/false }` — la PWA mostra "Accedi" solo se l'account è disponibile |
| `GET /api/auth/google/start` | inizio login |
| `GET /api/auth/google/callback` | ritorno da Google |
| `POST /api/account` | completa la registrazione (età, accettazione, nome utente) |
| `GET /api/me` | `{ username, settings, createdAt }` |
| `PUT /api/me/username` | cambia nome utente (unico) |
| `POST /api/sync` | corpo `{ results:[…], settings? , since? }` → salva in modo idempotente; risponde con i risultati del server non presenti sul dispositivo e le impostazioni più recenti |
| `GET /api/me/export` | scarica tutti i dati dell'utente in JSON |
| `DELETE /api/me` | elimina account, sessioni e risultati (irreversibile) |
| `POST /api/auth/logout` | esci |

Validazione dei risultati lato server: `gameId` tra i 17 ID, `mode`/`difficulty` ammessi, `date` non nel futuro (tolleranza fuso +1 giorno), `time` tra 1 s e 24 h, `moves`/`errors` interi 0–10000, `accuracy` 0–100. Per le future classifiche si potranno aggiungere controlli sui tempi minimi per gioco; oggi i dati servono solo all'utente.

## 6. Sincronizzazione nella PWA

- Nuovo modulo `sync.js`: coda in `localStorage` (`brainboard:sync:v1`), invio dopo ogni `saveResult`, all'avvio, al ritorno online (`online` event). Errori di rete: si riprova più tardi, senza perdere nulla.
- Primo accesso su un dispositivo con dati: i risultati locali vengono caricati sull'account (unione per `id`, nessuna cancellazione). Accesso su un nuovo dispositivo: i risultati del server vengono aggiunti al locale.
- Impostazioni: vince la modifica più recente (`updatedAt`).
- `logout` lascia i dati sul dispositivo; "elimina account" chiede conferma scritta e poi cancella sul server (i dati locali restano finché l'utente non li cancella dal profilo).

## 7. Privacy e conformità (UE e resto del mondo)

| Tema | Scelta |
| --- | --- |
| Titolare | Il proprietario del progetto (nome e contatto da completare in `legal/`) |
| Dati trattati | impronta dell'ID Google, nome utente, risultati, impostazioni, date di creazione; log tecnici Cloudflare (IP, user agent) per sicurezza |
| Dati NON trattati | email, nome reale, foto, posizione, contatti, pubblicità, profilazione |
| Base giuridica | esecuzione del servizio richiesto (art. 6.1.b GDPR) per account e sincronizzazione; legittimo interesse (art. 6.1.f) per sicurezza e prevenzione abusi |
| Età | account solo da 16 anni (dichiarazione); sotto: gioco completo senza account. 16 è la soglia massima dell'art. 8 GDPR (in Italia la soglia è 14, art. 2-quinquies Codice privacy) e supera i 13 anni della COPPA statunitense |
| Responsabili / fornitori | Cloudflare (hosting, database UE), Google (solo autenticazione) |
| Trasferimenti extra UE | database in UE; Cloudflare e Google possono trattare dati tecnici fuori dall'UE con le garanzie dei loro accordi (EU-US Data Privacy Framework / clausole contrattuali standard) |
| Conservazione | account e risultati finché l'utente non elimina l'account; sessioni 90 giorni; stati OAuth 10 minuti; account inattivi da 24 mesi: eliminazione con preavviso non possibile (nessuna email), quindi eliminazione automatica documentata |
| Diritti | accesso ed esportazione (pulsante), rettifica (nome utente), cancellazione (pulsante), opposizione, reclamo al Garante; per gli utenti extra UE stessi diritti (California CCPA/CPRA: nessuna vendita o condivisione di dati) |
| Cookie | solo `__Host-bb_session` tecnico; localStorage per il funzionamento offline |
| Sicurezza | HTTPS, cifratura a riposo, hash/HMAC, segreti nel Worker, minimo privilegio, nessun dato di contatto |
| Violazioni | registro interno e notifica al Garante entro 72 ore se applicabile (art. 33) |
| Lingue | informative in italiano e inglese (`legal/*-it.html`, `legal/*-en.html`), link dalla PWA e dalla schermata di consenso Google |

## 8. Costi

Piano gratuito Cloudflare Workers + D1 (verificato il 21/12/2026): 100.000 richieste API al giorno, 5 milioni di righe lette e 100.000 scritte al giorno, 5 GB. Oltre i limiti le query si fermano fino al giorno dopo, senza addebiti; la PWA continua a funzionare offline. Piano a pagamento solo se servirà: 5 $/mese minimo. Google OAuth: gratuito. Apple: escluso per ora (richiede l'Apple Developer Program a pagamento).

## 9. Attivazione (azioni del proprietario, una volta)

1. **Cloudflare**: `npx wrangler d1 create brainboard-db --jurisdiction=eu` (o dal pannello: D1 → Create → Data location: EU). Copiare il `database_id` in `wrangler.jsonc`. Applicare le migrazioni: `npx wrangler d1 migrations apply brainboard-db --remote`.
2. **Google Cloud Console** → nuovo progetto → schermata di consenso OAuth (tipo "Esterno", nome BrainBoard, link a privacy e termini, dominio dell'app, solo scope `openid`) → Credenziali → ID client OAuth "Applicazione web" con URI di reindirizzamento `https://<dominio>/api/auth/google/callback`.
3. **Segreti del Worker**: `npx wrangler secret put GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `ID_PEPPER` (stringa casuale lunga, es. `openssl rand -hex 32`; **non va mai cambiata né persa**, altrimenti gli utenti non ritrovano il proprio account).
4. Completare in `legal/` nome del titolare ed email di contatto.
5. Unire il branch su `main` (deploy automatico) e provare l'accesso.

Senza questi passi il codice resta inattivo: `GET /api/health` risponde `auth:false` e la PWA non mostra "Accedi".
