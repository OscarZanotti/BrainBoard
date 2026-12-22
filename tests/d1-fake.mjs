// D1 finto per i test: stessa interfaccia usata dal Worker (prepare/bind/first/all/run, batch) su node:sqlite in memoria.
// Esegue le vere migrazioni di migrations/. Richiede Node 22+ (node:sqlite).
import { DatabaseSync } from 'node:sqlite';
import { readFile, readdir } from 'node:fs/promises';
import { resolve } from 'node:path';

class Statement {
  constructor(db, sql, params = []) { this.db = db; this.sql = sql; this.params = params; }
  bind(...params) {
    for (const p of params) if (!(p === null || ['string', 'number', 'bigint'].includes(typeof p))) throw new TypeError('D1_TYPE_ERROR: unsupported bind type ' + typeof p);
    return new Statement(this.db, this.sql, params);
  }
  _stmt() { this.db.log.push(this.sql); return this.db.sqlite.prepare(this.sql); }
  async first(col) { const row = this._stmt().get(...this.params); if (!row) return null; const plain = { ...row }; return col ? plain[col] ?? null : plain; }
  async all() { return { success: true, results: this._stmt().all(...this.params).map(r => ({ ...r })), meta: {} }; }
  async run() { const r = this._stmt().run(...this.params); return { success: true, meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } }; }
}

export async function createD1(root) {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec('PRAGMA foreign_keys = ON');
  const dir = resolve(root, 'migrations');
  for (const f of (await readdir(dir)).filter(f => f.endsWith('.sql')).sort()) sqlite.exec(await readFile(resolve(dir, f), 'utf8'));
  const db = {
    sqlite, log: [],
    prepare: sql => new Statement(db, sql),
    async batch(stmts) {
      sqlite.exec('BEGIN');
      try { const out = []; for (const s of stmts) out.push(/^\s*(SELECT|WITH)/i.test(s.sql) ? await s.all() : await s.run()); sqlite.exec('COMMIT'); return out; }
      catch (e) { sqlite.exec('ROLLBACK'); throw e; }
    },
    async exec(sql) { sqlite.exec(sql); return { count: 1 }; },
    // accesso diretto per le asserzioni dei test
    rows: (sql, ...p) => sqlite.prepare(sql).all(...p).map(r => ({ ...r })),
  };
  return db;
}
