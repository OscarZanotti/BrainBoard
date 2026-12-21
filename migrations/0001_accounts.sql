-- D1, isolated per-account progress; no Google raw subject/email/tokens.
CREATE TABLE users (
  id TEXT PRIMARY KEY NOT NULL,
  google_key TEXT NOT NULL UNIQUE,
  username TEXT NOT NULL COLLATE NOCASE UNIQUE,
  created_at INTEGER NOT NULL,
  terms_version TEXT NOT NULL,
  privacy_version TEXT NOT NULL,
  accepted_at INTEGER NOT NULL,
  age_attested INTEGER NOT NULL CHECK (age_attested = 1),
  revision INTEGER NOT NULL DEFAULT 0,
  progress TEXT NOT NULL DEFAULT '{"results":[],"settings":{}}',
  updated_at INTEGER NOT NULL
);
CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);
CREATE INDEX sessions_user ON sessions(user_id);
CREATE INDEX sessions_expiry ON sessions(expires_at);
