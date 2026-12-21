-- BrainBoard v0.5 — account, sessioni, risultati sincronizzati (D1 / SQLite).
-- Specifica: docs/backend.md §3. Nessun dato di contatto: l'identità Google è solo un'impronta HMAC.
-- Applicare con: npx wrangler d1 migrations apply brainboard-db --remote

-- utenti: nessun dato di contatto
CREATE TABLE users (
  id            TEXT PRIMARY KEY,           -- UUID casuale interno
  google_hash   TEXT NOT NULL UNIQUE,       -- HMAC-SHA256(ID_PEPPER, 'google:' || sub), hex
  username      TEXT UNIQUE COLLATE NOCASE, -- 3–20 caratteri [a-z0-9_.]
  settings      TEXT NOT NULL DEFAULT '{}', -- JSON: stessi campi di localStorage + updatedAt
  terms_version TEXT NOT NULL,              -- versione di privacy/termini accettata
  age_confirmed INTEGER NOT NULL CHECK (age_confirmed = 1), -- l'utente dichiara almeno 16 anni
  created_at    TEXT NOT NULL,
  updated_at    TEXT NOT NULL,              -- ultima modifica della riga (nome utente, impostazioni, termini)
  last_seen_at  TEXT NOT NULL               -- ultimo uso (login, sessione, sync), al massimo una volta al giorno;
                                            -- dopo 24 mesi senza uso l'account è eliminato (cron giornaliero)
);

-- sessioni: il token in chiaro esiste solo nel cookie del browser
CREATE TABLE sessions (
  token_hash  TEXT PRIMARY KEY,             -- SHA-256 del token di sessione, hex
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at  TEXT NOT NULL,
  expires_at  TEXT NOT NULL                 -- 90 giorni, rinnovo scorrevole
);
CREATE INDEX sessions_user ON sessions (user_id);
CREATE INDEX sessions_expiry ON sessions (expires_at);

-- risultati: stessa forma del modello locale, id generato dal client (idempotenza).
-- Il rowid implicito è il cursore di sincronizzazione (D1 serializza le scritture).
CREATE TABLE results (
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  id          TEXT NOT NULL,
  game_id     TEXT NOT NULL,
  date        TEXT NOT NULL,                -- YYYY-MM-DD della sfida
  mode        TEXT NOT NULL CHECK (mode IN ('daily','practice')),
  difficulty  TEXT NOT NULL CHECK (difficulty IN ('easy','normal','hard')),
  time        REAL NOT NULL,
  moves       INTEGER NOT NULL,
  errors      INTEGER NOT NULL,
  accuracy    INTEGER NOT NULL,
  created_at  TEXT NOT NULL,                -- istante di completamento dichiarato dal client
  received_at TEXT NOT NULL,                -- istante di ricezione server
  PRIMARY KEY (user_id, id)
);
CREATE INDEX results_daily ON results (game_id, date, mode);
-- una sola sfida giornaliera per utente, gioco e data (come la regola locale)
CREATE UNIQUE INDEX results_daily_unique ON results (user_id, game_id, date) WHERE mode = 'daily';

-- stato temporaneo del login OAuth (10 minuti)
CREATE TABLE oauth_states (
  state         TEXT PRIMARY KEY,
  code_verifier TEXT NOT NULL,              -- PKCE
  nonce         TEXT NOT NULL,
  return_to     TEXT NOT NULL,
  created_at    TEXT NOT NULL
);
CREATE INDEX oauth_states_created ON oauth_states (created_at);
CREATE INDEX users_last_seen ON users (last_seen_at);
