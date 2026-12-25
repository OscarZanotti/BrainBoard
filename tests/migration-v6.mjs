// v0.6: la migrazione 0003 ricostruisce `results` (5 livelli, indizi, verifiche, versioni, punteggio)
// conservando righe, rowid (cursore di sincronizzazione), vincoli e indici. Richiede Node 22+ (node:sqlite).
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFile } from 'node:fs/promises';

const sql = f => readFile(new URL('../migrations/' + f, import.meta.url), 'utf8');
const db = new DatabaseSync(':memory:');
db.exec('PRAGMA foreign_keys = ON');
db.exec(await sql('0001_init.sql'));
db.exec(await sql('0002_country.sql'));

const now = '2026-12-21T10:00:00.000Z';
const user = (id, h) => db.prepare(`INSERT INTO users (id, google_hash, username, terms_version, age_confirmed, created_at, updated_at, last_seen_at) VALUES (?, ?, ?, '2026-12-21', 1, ?, ?, ?)`).run(id, h, id, now, now, now);
user('u1', 'h1'); user('u2', 'h2');
const ins = db.prepare(`INSERT INTO results (user_id, id, game_id, date, mode, difficulty, time, moves, errors, accuracy, created_at, received_at) VALUES (?, ?, 'sudoku', ?, ?, ?, 40, 30, 2, 93, ?, ?)`);
ins.run('u1', 'a', '2026-12-20', 'daily', 'normal', now, now);
ins.run('u2', 'b', '2026-12-20', 'practice', 'hard', now, now);
ins.run('u1', 'c', '2026-12-21', 'practice', 'easy', now, now);
db.prepare("DELETE FROM results WHERE id = 'b'").run(); // un buco nei rowid deve restare un buco
const before = db.prepare('SELECT rowid, * FROM results ORDER BY rowid').all().map(r => ({ ...r }));

db.exec(await sql('0003_chalk_scoring.sql'));
const after = db.prepare('SELECT rowid, * FROM results ORDER BY rowid').all().map(r => ({ ...r }));
assert.deepEqual(after.map(r => [r.rowid, r.id]), before.map(r => [r.rowid, r.id]), 'rows and rowids (sync cursor) preserved');
for (const r of after) assert.deepEqual([r.hints, r.checks, r.scoring_version, r.rules_version, r.score], [0, 0, 0, 1, null], 'defaults for older rows');
// il prossimo rowid continua dopo l'ultimo (nessun riuso che confonderebbe i cursori)
db.prepare(`INSERT INTO results (user_id, id, game_id, date, mode, difficulty, time, moves, errors, accuracy, hints, checks, scoring_version, rules_version, score, created_at, received_at)
  VALUES ('u2', 'd', 'eco', '2026-12-21', 'practice', 'expert', 50, 10, 0, 100, 2, 0, 1, 2, 870, ?, ?)`).run(now, now);
assert(db.prepare("SELECT rowid FROM results WHERE id = 'd'").get().rowid > Math.max(...before.map(r => r.rowid)));
// vincoli
const bad = (cols, vals) => assert.throws(() => db.prepare(`INSERT INTO results (user_id, id, game_id, date, mode, difficulty, time, moves, errors, accuracy, created_at, received_at${cols}) VALUES ('u2', 'x' || random(), 'eco', '2026-12-21', 'practice', ?, 50, 10, 0, 100, ?, ?${vals.q})`).run(...vals.v, now, now), /CHECK/);
bad('', { q: '', v: ['legend'] });
bad(', hints', { q: ', 4', v: ['easy'] });
bad(', checks', { q: ', 6', v: ['easy'] });
bad(', rules_version', { q: ', 3', v: ['easy'] });
bad(', score', { q: ', 1001', v: ['easy'] });
// v0.8: la 0004 conserva righe, rowid e punteggi; accetta punteggio 2, indizi illimitati e 1100 punti
const all = () => db.prepare('SELECT rowid, * FROM results ORDER BY rowid').all().map(r => ({ ...r })), rows3 = all();
db.exec(await sql('0004_countdown_scoring.sql'));
assert.deepEqual(all(), rows3, 'migration 0004 keeps every row, rowid and score');
db.prepare(`INSERT INTO results (user_id, id, game_id, date, mode, difficulty, time, moves, errors, accuracy, hints, checks, scoring_version, rules_version, score, created_at, received_at)
  VALUES ('u2', 'e', 'eco', '2026-12-25', 'practice', 'easy', 50, 10, 0, 100, 40, 0, 2, 2, 1100, ?, ?)`).run(now, now);
bad(', hints', { q: ', 1000', v: ['easy'] }); bad(', score', { q: ', 1101', v: ['easy'] }); bad(', scoring_version', { q: ', 3', v: ['easy'] });
// indice unico della sfida giornaliera e cascata sull'utente
assert.throws(() => db.prepare(`INSERT INTO results (user_id, id, game_id, date, mode, difficulty, time, moves, errors, accuracy, created_at, received_at) VALUES ('u1', 'a2', 'sudoku', '2026-12-20', 'daily', 'normal', 1, 1, 0, 100, ?, ?)`).run(now, now), /UNIQUE/);
const idx = db.prepare("SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'results' ORDER BY name").all().map(r => r.name);
assert.deepEqual(idx.filter(n => !n.startsWith('sqlite_autoindex')), ['results_daily', 'results_daily_unique']);
db.prepare("DELETE FROM users WHERE id = 'u1'").run();
assert.equal(db.prepare("SELECT COUNT(*) AS n FROM results WHERE user_id = 'u1'").get().n, 0, 'ON DELETE CASCADE kept');
console.log('PASS migrations 0003 and 0004: rows and rowid cursor preserved, defaults for older rows, new CHECKs (5 levels, hints ≤ 3, checks ≤ 5, rules 1|2, score 0–1000), daily unique index and cascade kept.');
