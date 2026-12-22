-- BrainBoard v0.6 (Chalk Edition + account): 5 livelli, indizi, verifiche, versione delle regole e punteggio.
-- Specifica: docs/backend.md §3. SQLite non permette di cambiare un CHECK con ALTER TABLE: la tabella
-- results viene ricostruita copiando le righe CON IL LORO rowid, che è il cursore di sincronizzazione.
-- Applicare con: npx wrangler d1 migrations apply brainboard-db --remote

PRAGMA defer_foreign_keys = true;

CREATE TABLE results_v3 (
  user_id         TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  id              TEXT NOT NULL,
  game_id         TEXT NOT NULL,
  date            TEXT NOT NULL,                -- YYYY-MM-DD della sfida
  mode            TEXT NOT NULL CHECK (mode IN ('daily','practice')),
  difficulty      TEXT NOT NULL CHECK (difficulty IN ('beginner','easy','normal','hard','expert')),
  time            REAL NOT NULL,
  moves           INTEGER NOT NULL,
  errors          INTEGER NOT NULL,
  accuracy        INTEGER NOT NULL,
  hints           INTEGER NOT NULL DEFAULT 0 CHECK (hints BETWEEN 0 AND 3),      -- indizi usati
  checks          INTEGER NOT NULL DEFAULT 0 CHECK (checks BETWEEN 0 AND 5),     -- verifiche manuali usate
  scoring_version INTEGER NOT NULL DEFAULT 0 CHECK (scoring_version IN (0,1)),   -- 0 = risultato precedente, senza bonus
  rules_version   INTEGER NOT NULL DEFAULT 1 CHECK (rules_version IN (1,2)),     -- 1 = fino al quaderno v0.4, 2 = Chalk
  score           INTEGER NULL CHECK (score BETWEEN 0 AND 1000),                -- calcolato dal SERVER (scoring.js); NULL = da calcolare alla lettura
  created_at      TEXT NOT NULL,
  received_at     TEXT NOT NULL,
  PRIMARY KEY (user_id, id)
);

INSERT INTO results_v3 (rowid, user_id, id, game_id, date, mode, difficulty, time, moves, errors, accuracy, created_at, received_at)
  SELECT rowid, user_id, id, game_id, date, mode, difficulty, time, moves, errors, accuracy, created_at, received_at FROM results;

DROP TABLE results;
ALTER TABLE results_v3 RENAME TO results;

CREATE INDEX results_daily ON results (game_id, date, mode);
-- una sola sfida giornaliera per utente, gioco e data (come la regola locale)
CREATE UNIQUE INDEX results_daily_unique ON results (user_id, game_id, date) WHERE mode = 'daily';
