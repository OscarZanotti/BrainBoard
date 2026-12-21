# BrainBoard — Account Codex (proposta indipendente)

**Branch:** `feature/account-codex`, derivato da `feature/quaderno` al commit `aa95e780fa79687121af7b536bde922b72d8cafe`. Non integra né modifica il branch Claude `feature/account`. Nessun deploy, DB remoto, piano a pagamento o account Google reale è stato creato.

## 1. Architettura e responsabilità

- PWA esistente: 17 giochi, salvataggi offline e preferenze. L'account è facoltativo. GitHub Pages resta solo statico; su Cloudflare le richieste API passano al Worker prima degli asset.
- `backend/worker.js`: API JSON, OAuth Google server-side, sessioni opache, onboarding, profilo, sync, export e delete.
- `backend/crypto.js`: PKCE S256, state e nonce, verifica crittografica RS256 via JWKS Google; verifica issuer, audience, scadenza, iat, nonce e subject. Il cookie temporaneo è AES-GCM; il cookie di sessione contiene 32 byte random. Il DB conserva SHA-256 del token, **non** il token in chiaro o reversibile. Un solo cookie tecnico `__Host-bb_session`, HttpOnly, Secure, SameSite=Lax, Path=/.
- `migrations/0001_accounts.sql`: utenti e sessioni SQL, chiavi univoche pseudonimo Google e username (case-insensitive), FK cascade. Lo pseudonimo è HMAC-SHA256 del subject Google, con segreto separato; è un dato personale pseudonimizzato, non anonimo. Non si persistono raw subject, email, nome, foto o token Google.
- `backend/progress.js`: validazione strict per 17 ID, valori e campi ammessi, limiti dimensione, un risultato giornaliero accettato per gioco/data. Non è un sistema anti-cheat: risultati client, nessuna classifica globale.
- `data.js` + `account.js`: chiavi legacy intatte per ospite; namespace per UUID account. Nessuna importazione automatica; pulsante esplicito importa le partite ospite. Le modifiche locali si salvano prima della rete; sync su modifiche, accesso, focus, ritorno online e richiesta manuale.
- `legal.js` e `legal-config.js`: pagine IT/EN nel profilo; nome/contatto titolare non valorizzati. Attivazione bloccata dal Worker se mancano configurazione, dettagli legali e segreti.

### Flusso

1. Il giocatore conferma 16+ e di aver letto l'informativa prima del redirect a Google.
2. Start POST controlla origine esatta; state, nonce e verifier nella cookie cifrata temporanea (10 min). Scope solo `openid`. Callback server scambia code su endpoint fisso, valida l'ID token, deriva HMAC; i token provider sono scartati.
3. Per un nuovo utente, ritorno a profilo con cookie pending. Nessun record utente prima della registrazione. Username 3–24 caratteri ASCII alfanumerici/trattino/underscore, univoco senza distinzione di maiuscole, conferma 16+, termini e lettura privacy con versione. Una nuova versione richiede re-accesso e riaccettazione.
4. Sessione opaca revocabile, durata assoluta 30 giorni. L'ID account atteso è obbligatorio negli endpoint autenticati: impedisce a una scheda con cache di A di scrivere su B dopo cambio cookie. Mutazioni richiedono Origin esatta e JSON. Nessun CORS.
5. Sync GET legge snapshot e revisione. PUT invia nuove partite e patch impostazioni; aggiornamento CAS `WHERE revision=?`, conflitto 409, client riprova al massimo tre volte. ID esistente immutabile; prima sfida giornaliera accettata dal server vince anche con più dispositivi; allenamenti distinti per ID. Le impostazioni confliggenti usano l'ultimo aggiornamento accettato per campo (intera lista preferiti come campo). Modifiche durante il sync restano in attesa. I risultati sono privati e non verificati competitivamente.
6. Esporta JSON account; copia locale separata comprende eventuali modifiche non sincronizzate. Logout revoca sessione e rimuove copia locale dell'account (con opzione export e conferma se sync fallisce); guest resta integro. Delete richiede conferma esplicita, elimina utente e sessioni in transazione; non può cancellare copie offline di altri dispositivi. Le API e il callback non entrano nella cache del Service Worker.

### Compromessi deliberati

Per questa prima versione, un record JSON revisionato per account evita una scrittura SQL per partita e conflitti multi-tab; il limite esplicito è 4.000 risultati e 900.000 byte. Oltre il limite, il client conserva i dati locali e segnala errore; occorrerà migrare a tabella append-only paginata prima della crescita, senza cancellare dati. Il confronto con Claude dovrà considerare granularità SQL, quote, rete, deduplica, UX e gestione di più dispositivi. Nessun cron dedicato: le sessioni scadute sono non utilizzabili e vengono ripulite in lotti durante login, da integrare con manutenzione prima del lancio. La cache dati è nel browser, non cifrata; l'account offline va considerato accessibile a chi ha accesso al dispositivo. Il browser può esaurire lo storage. Su dispositivi condivisi occorre uscire e rimuovere i dati locali; i cambi di scope fra schede provocano reload (una partita in corso può interrompersi).

## 2. Contratto API

Tutte le risposte API sono JSON, no-store, salvo callback 303. Endpoint su stessa origine, HTTPS.

| Metodo / percorso | Funzione |
|---|---|
| GET /api/session | Stato disabled, guest, pending o signed-in |
| POST /api/auth/start | Età + privacy prima di Google, URL di autorizzazione |
| GET /api/auth/callback | Verifica Google, ritorno al profilo |
| POST /api/auth/register | Username + versione + conferme; sessione |
| POST /api/auth/logout | Revoca sessione corrente / cancella pending |
| POST /api/profile | Rename username |
| GET /api/sync | Snapshot privato + revision |
| PUT /api/sync | Patch con revision, results e settingsPatch |
| GET /api/export | JSON scaricabile con account, accettazioni, progressi |
| DELETE /api/account | Conferma DELETE; cancellazione atomica |

Gli endpoint protetti esigono cookie valido e `X-BrainBoard-Account` con ID atteso. Codici 400 validazione, 401 accesso, 403 origine, 409 conflitti, 413 limiti. Nessun dato sensibile nei messaggi d'errore.

## 3. Guida setup **staging separato**

Non eseguire deploy dal branch sul Worker produzione. Usa un Worker e D1 esclusivi del confronto, su un account Cloudflare che hai autorizzato. Il file `wrangler.jsonc` del branch è deliberatamente guest-only: `ACCOUNTS_ENABLED=0`, senza binding D1.

1. Accedi al branch: `git checkout feature/account-codex`. In Cloudflare verifica piano Free, limiti e giurisdizione. Crea un D1 **di test**, non quello della futura produzione:

   `npx wrangler d1 create brainboard-account-codex --jurisdiction eu`

   Oppure dashboard D1 → Create database → Specify jurisdiction → European Union. Non usare solo un location hint: non è la stessa garanzia. Copia l'UUID restituito.
2. Copia `wrangler.jsonc` in `wrangler.account.staging.jsonc` (ignorato da Git). Modifica `name` in `brainboard-account-codex`, `vars.APP_ORIGIN` con l'URL HTTPS esatto di questo Worker, senza slash finale. Aggiungi alla root:

   ```json
   "d1_databases": [
     {
       "binding": "DB",
       "database_name": "brainboard-account-codex",
       "database_id": "UUID_D1_DI_TEST",
       "migrations_dir": "migrations"
     }
   ]
   ```

3. In Google Cloud Console configura OAuth consent screen / Google Auth Platform, app di test, utenti test, scope openid (senza profile/email), credenziale OAuth **Web application**, redirect URI esatta `https://<worker-staging>/api/auth/callback`. Verifica policy Google e pubblicazione prima di rendere accessibile ad altri. Inserisci il client ID (pubblico) come `vars.GOOGLE_CLIENT_ID` nel config staging.
4. Crea due segreti indipendenti e ad alta entropia (32 byte random in base64url; esempio `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`, eseguito due volte). Configura tre secret, senza incollarli in chat o Git:

   ```sh
   npx wrangler secret put GOOGLE_CLIENT_SECRET --config wrangler.account.staging.jsonc
   npx wrangler secret put SESSION_SECRET --config wrangler.account.staging.jsonc
   npx wrangler secret put IDENTITY_SECRET --config wrangler.account.staging.jsonc
   ```

   Se Wrangler chiede di creare/deployare il Worker, verificare sempre il nome staging; non usare `brainboard`. Per sviluppo locale usa `.dev.vars` ignorato da Git con credenziali esclusivamente di test. Non ruotare IDENTITY_SECRET senza migrazione: gli utenti esistenti non sarebbero più riconosciuti.
5. Completa `legal-config.js` con nome e indirizzo email pubblicabili e approvati dal titolare, dopo revisione. Le informative sono **bozze**. Verifica condizioni applicabili ai minori, basi giuridiche, capacità contrattuale, DPA Cloudflare, trasferimenti Google/Cloudflare, conservazione effettiva dei log e procedure per diritti/reclami. La soglia 16 è scelta prudenziale del prodotto, non garanzia di conformità mondiale; per il consenso ai servizi della società dell'informazione in Italia l'art. 2-quinquies prevede 14 anni. D1 UE non garantisce che l'intero trattamento di rete/autenticazione sia nell'UE.
6. Migra staging e verifica che la giurisdizione sia EUR:

   ```sh
   npx wrangler d1 migrations apply brainboard-account-codex --remote --config wrangler.account.staging.jsonc
   ```

   Solo dopo aver superato i gate, imposta `vars.ACCOUNTS_ENABLED="1"` nel config staging. Deploy esplicito:

   ```sh
   npx wrangler deploy --config wrangler.account.staging.jsonc
   ```

7. Verifica UI da due browser/dispositivi Google test: guest preservato, età/termini, alias univoci, login annullato, import esplicito, offline e riconnessione, sync contemporaneo, export, logout, rientro, eliminazione da più sessioni. Verifica cookie Secure/HttpOnly/SameSite, nessun accesso cross-account, nessun segreto negli asset, nessuna cache API. Monitorare consumo D1/Worker; predisporre controllo abuso/rate limiting disponibile nel piano, alert e backup/restore con gestione utenti eliminati. Valutare reautenticazione recente per cancellazioni, revoca tutte le sessioni e audit privacy prima del lancio.

**Produzione:** solo dopo confronto con Claude, QA reale, approvazione del proprietario, revisione legale e scelta di migrazione/rollout. Su Free l'uso è gratuito entro quote: non è promessa di illimitatezza. Al 21/12/2026 la documentazione D1 indica 5 milioni righe lette/giorno, 100.000 scritte/giorno, 5 GB storage totale, 500 MB per database Free e 7 giorni Time Travel. Il Worker API ha quote separate; gli asset statici sono gratuiti. Confermare i limiti nel dashboard prima dell'attivazione.

## 4. Fonti ufficiali e collaudo

- [Cloudflare D1: data location](https://developers.cloudflare.com/d1/configuration/data-location/), [limits](https://developers.cloudflare.com/d1/platform/limits/), [pricing](https://developers.cloudflare.com/d1/platform/pricing/), [asset routing](https://developers.cloudflare.com/workers/static-assets/binding/).
- [Google OpenID Connect](https://developers.google.com/identity/openid-connect/openid-connect).
- [GDPR artt. 6, 8, 13, 15–22, 44–49](https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng), [Garante: minori](https://www.garanteprivacy.it/web/guest/temi/minori), [Garante: cookie](https://www.garanteprivacy.it/faq/cookie).

Vedi [QA account Codex](QA-account-codex.md).
