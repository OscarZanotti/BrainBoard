# legal/ — note per il proprietario (non pubblicato)

Pagine statiche servite dal Worker (allowlist in `.assetsignore`: solo `legal/*.html`; questo README resta privato al deploy ma **è visibile nel repository pubblico GitHub**).

| File | Contenuto |
| --- | --- |
| `privacy-it.html` / `privacy-en.html` | Informativa art. 13 GDPR (con e senza account), con riassunto semplice in 8 punti |
| `termini-it.html` / `terms-en.html` | Termini d'uso brevi |

**Aggiornamento v0.6 (Chalk + account, 21/12/2026, branch `feature/chalk-account`):** le quattro pagine descrivono anche indizi, verifiche, versione delle regole e del punteggio, il punteggio calcolato dal server, il rifiuto dei risultati non plausibili (restano sul dispositivo) e la domanda «aggiungere le partite giocate senza account?» al primo accesso. La versione resta `2026-12-21`: nessun utente ha ancora accettato i termini (account mai attivato). Dopo l'attivazione, ogni modifica richiede una nuova versione.

Versione **2026-12-21**: è scritta nella pagina e in `<html data-terms-version="2026-12-21">`, e deve coincidere con `TERMS_VERSION` in `worker/validate.js`. Per una nuova versione: aggiornare data in tutte e quattro le pagine, l'attributo, `TERMS_VERSION` e il riferimento nella PWA. In caso di differenze prevale la versione italiana (dichiarato nelle pagine).

Stato: **base tecnica scritta senza consulenza legale** (vedi `docs/backend.md`). Descrive il sistema come da specifica e dal codice del branch `feature/account` al 21/12/2026. Va rivista da un professionista prima dell'apertura al pubblico.

## 1. Segnaposto da completare (identici in IT ed EN)

Cercare e sostituire in tutti i file `legal/*.html`:

- `[NOME E COGNOME DEL TITOLARE]`
- `[EMAIL DI CONTATTO]` — usare una casella dedicata (es. alias), controllata regolarmente: è il canale per i diritti GDPR, segnalazioni di sicurezza e genitori.
- `[CITTÀ, PAESE]` — basta il comune e lo Stato; valutare con il legale se serve un indirizzo completo (art. 13.1.a GDPR chiede «identità e dati di contatto»).

Le pagine evidenziano i segnaposto in giallo: un controllo veloce prima del merge è `grep -n "\[" legal/*.html`.

## 2. Punti da far controllare a un legale

1. **Titolare persona fisica e foro/legge**: i termini assumono che il titolare risieda in Italia (legge italiana, Garante come autorità capofila). Se il titolare non è in Italia/UE servono modifiche (art. 27 GDPR, rappresentante UE).
2. **Base giuridica 6.1.b con utenti 16–17 anni**: la soglia dell'art. 8 GDPR riguarda il consenso; qui la base è l'esecuzione del servizio. Verificare la capacità contrattuale dei minori (in Italia la maggiore età è 18) e se la sola autodichiarazione dell'età è sufficiente.
3. **Ruolo di Google**: indicato come titolare autonomo per la parte di autenticazione (sue pagine). Verificare la qualificazione e il richiamo ai Google API Services User Data Policy / termini OAuth.
4. **Ruolo di Cloudflare**: responsabile (DPA v6.4 del 3/4/2026, accettato con i termini del servizio self-serve) e titolare autonomo per alcuni dati di sicurezza della rete. Verificare che il DPA sia effettivamente applicabile al piano gratuito e che non serva un'accettazione separata.
5. **Trasferimenti**: DPF (decisione 2023/1795) + SCC 2021/914. L'impugnazione C-703/25 P è pendente: se la Corte annulla la decisione, aggiornare il §6.
6. **Cookie**: tre cookie tecnici di prima parte (`__Host-bb_session` 90 gg, `__Host-bb_oauth` 10 min, `__Host-bb_pending` 15 min) + localStorage/Cache Storage. Tutti ritenuti strettamente necessari (art. 122 Codice privacy; Linee guida cookie del Garante 10/6/2021; EDPB Guidelines 2/2023). Nessun banner. Confermare.
7. **Cancellazione automatica dopo 24 mesi senza preavviso** (nessuna email). Verificare che l'assenza di preavviso sia accettabile; in alternativa mostrare un avviso nell'app dopo ~20 mesi.
8. **Registro dei trattamenti** (art. 30): l'esenzione per < 250 dipendenti non vale per trattamenti non occasionali. Probabilmente va tenuto un registro semplice. Anche il **registro delle violazioni** (art. 33.5) va tenuto comunque.
9. **CCPA/CPRA**: dichiariamo che il titolare non rientra nelle soglie (fatturato > 25 M$ — importo aggiornato periodicamente —, ≥ 100.000 consumatori/famiglie californiani comprati/venduti/condivisi, ≥ 50% dei ricavi dalla vendita). Le informazioni sono date volontariamente.
10. **Termini**: clausole su sospensione, limitazione di responsabilità, garanzia di conformità dei contenuti digitali (artt. 135-octies ss. Codice del consumo, d.lgs. 173/2021, applicabili anche quando il consumatore «paga» con dati personali), foro del consumatore (art. 66-bis e art. 33, c. 2, lett. u Codice del consumo; art. 18 Reg. UE 1215/2012), legge applicabile (art. 6 Reg. Roma I). Verificare anche gli obblighi del **Digital Services Act** (Reg. UE 2022/2065) per i nomi utente come contenuto ospitato: punto di contatto (artt. 11–12), motivazione delle restrizioni (art. 17), termini (art. 14).
11. **Licenza del codice**: i termini rinviano alla licenza «indicata nel repository», ma oggi nel repository non c'è un file `LICENSE`. Decidere la licenza o togliere il rinvio.
12. **Lingua prevalente**: dichiarata l'italiana. Confermare.

13. **Scope Google `openid profile`** (Google non consente il solo `openid` per questo flusso): nome, foto e lingua arrivano al server e sono scartati subito. Verificare che la descrizione basti e che la schermata di consenso Google non dichiari usi diversi.
14. **Paese facoltativo con consenso (art. 6.1.a)**: statistiche pubbliche solo aggregate e con soglia minima di 5 giocatori distinti. Verificare che la soglia sia sufficiente a evitare la reidentificazione (Paesi piccoli, sfide con pochi giocatori, confronti tra giorni diversi) e che la formula del consenso nel profilo sia libera, specifica e informata (art. 7, art. 4.11). Scelta motivata: Paese e non nazionalità (art. 5.1.c, art. 9).

## 3. Impegni presi nelle pagine che il codice/processo deve rispettare

Verificare prima del rilascio (alcuni non sono ancora implementati o sono solo procedure):

- Esporta / elimina account / cambia nome utente / esci **visibili nel profilo** (API `GET /api/me/export`, `DELETE /api/me`, `PUT /api/me/username`, `POST /api/auth/logout`).
- Schermata di registrazione con: dichiarazione «ho almeno 16 anni», accettazione termini + presa visione informativa con link a queste pagine, scelta nome utente; nessuna riga in `users` prima della conferma (già così nel Worker).
- **Avviso nell'app** per modifiche importanti di termini/informativa e per eventuale chiusura del servizio account con 30 giorni di preavviso: oggi non esiste un meccanismo dedicato (si può confrontare `termsVersion` di `/api/me` con quello corrente e chiedere di riaccettare).
- **Pulizia degli inattivi a 24 mesi**: nel Worker è "lazy" (a ogni login/registrazione) e con cron facoltativo; senza cron e senza traffico la cancellazione può ritardare. Attivare un `triggers.crons` giornaliero.
- **Sospensione account**: non esiste una funzione; oggi si può solo agire a mano dal pannello D1 (es. rinominare o eliminare). Annotare ogni intervento.
- **Observability/Workers Logs**: le pagine dicono che i dati tecnici restano nei sistemi Cloudflare per poco tempo e non sono usati per altro. Se si attivano Workers Logs/Logpush o analytics, aggiornare l'informativa (retention, finalità).
- **Nessun dato personale nei log applicativi** (`console.*`): mantenere così.
- Link a privacy e termini nella PWA (profilo, schermata di registrazione) e nella **schermata di consenso OAuth di Google** (URL pubblici `/legal/privacy-en.html` o `-it`, `/legal/terms-en.html` o `termini-it`).
- **Login Google**: nome, foto e lingua (`name`, `picture`, `locale` dell'`id_token`) non devono essere salvati, loggati né restituiti al client; si usa solo `sub` → HMAC.
- **Paese**: selettore nel Profilo con default «Preferisco non dirlo», testo di consenso accanto (finalità + link a `privacy-*.html#paese` / `#country`), mai dedotto da IP o `cf.country`; incluso in `/api/me/export`; cancellato con l'account; statistiche pubbliche senza nomi e solo con ≥ 5 giocatori distinti per Paese/sfida; revoca = smetti di essere conteggiato.
- Procedura per le richieste via email: identificare l'utente tramite nome utente + conferma dall'app; risposta entro 1 mese.

## 4. Fonti consultate (21/12/2026)

Normativa e autorità
- GDPR, Reg. (UE) 2016/679 — https://eur-lex.europa.eu/eli/reg/2016/679/oj
- Direttiva ePrivacy 2002/58/CE (art. 5.3) — https://eur-lex.europa.eu/eli/dir/2002/58/oj
- Codice privacy art. 2-quinquies (14 anni) — https://brocardi.it/codice-della-privacy/parte-i/titolo-i/capo-ii/art2quinquies.html ; Garante, minori — https://www.garanteprivacy.it/temi/minori
- Garante, modello di reclamo (PEC protocollo@pec.gpdp.it, Piazza Venezia 11, 00187 Roma) — https://www.garanteprivacy.it/home/docweb/-/docweb-display/docweb/4535524
- EDPB, elenco autorità nazionali — https://www.edpb.europa.eu/about-edpb/about-edpb/members_en
- EDPB Guidelines 2/2023 sull'ambito tecnico dell'art. 5.3 ePrivacy (v2, 2024) — https://edpb.europa.eu/system/files/2024-10/edpb_guidelines_202302_technical_scope_art_53_eprivacydirective_v2_en_0.pdf
- Decisione di adeguatezza EU-US DPF (UE) 2023/1795; Tribunale UE 3/9/2025, T-553/23 Latombe — https://eucrim.eu/news/general-court-confirms-adequacy-of-us-data-protection/ ; impugnazione C-703/25 P (depositata il 31/10/2025) — https://eur-lex.europa.eu/eli/C/2025/6610/oj/eng
- California AG, CCPA (soglie e diritti) — https://oag.ca.gov/privacy/ccpa

Fornitori
- Cloudflare DPA (v6.4, 3/4/2026: DPF §6.4, SCC §6.2) — https://www.cloudflare.com/cloudflare-customer-dpa/
- Cloudflare privacy policy (in vigore 4/11/2025; nuova versione dal 15/1/2027 — ricontrollare allora) — https://www.cloudflare.com/privacypolicy/
- Cloudflare GDPR / DPF — https://www.cloudflare.com/trust-hub/gdpr/
- D1 giurisdizione `eu` — https://developers.cloudflare.com/d1/configuration/data-location/
- D1 cifratura a riposo AES-256-GCM e TLS — https://developers.cloudflare.com/d1/reference/data-security/
- D1 Time Travel (7 giorni gratis / 30 a pagamento) — https://developers.cloudflare.com/d1/reference/time-travel/
- Google, quadri giuridici per i trasferimenti (DPF Google LLC, SCC) — https://policies.google.com/privacy/frameworks
- Google privacy policy — https://policies.google.com/privacy

Non verificato online in questa sessione (riferimenti noti, da confermare col legale): testo dell'art. 66-bis e 33 Codice del consumo, artt. 135-octies ss., Roma I art. 6, Reg. 1215/2012 art. 18, Linee guida cookie del Garante del 10/6/2021, lista DPF su dataprivacyframework.gov (pagina solo JavaScript; adesione confermata dalle pagine di Cloudflare e Google).
