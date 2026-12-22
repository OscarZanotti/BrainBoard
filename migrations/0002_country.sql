-- BrainBoard v0.5 — Paese facoltativo scelto dall'utente (ISO 3166-1 alpha-2), per statistiche aggregate.
-- NULL = "preferisco non dirlo" (default). Mai dedotto da IP o header. Base giuridica: consenso (art. 6.1.a GDPR), revocabile.
ALTER TABLE users ADD COLUMN country TEXT NULL;
ALTER TABLE users ADD COLUMN country_set_at TEXT NULL; -- istante della scelta (prova del consenso); NULL quando revocato
