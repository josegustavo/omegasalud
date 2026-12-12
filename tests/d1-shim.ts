/** Adaptador mínimo con la forma de D1 sobre node:sqlite, para pruebas. */
import { DatabaseSync } from 'node:sqlite';
import { readdirSync, readFileSync } from 'node:fs';
import type { DB, Stmt } from '../src/server/db';

class ShimStmt implements Stmt {
  constructor(private db: DatabaseSync, public sql: string, public params: unknown[] = []) {}
  bind(...values: unknown[]) {
    return new ShimStmt(this.db, this.sql, values);
  }
  private args() {
    return this.params.map((v) => (v === undefined ? null : typeof v === 'boolean' ? Number(v) : v)) as any[];
  }
  async first<T>() {
    return (this.db.prepare(this.sql).get(...this.args()) as T) ?? null;
  }
  async all<T>() {
    return { results: this.db.prepare(this.sql).all(...this.args()) as T[] };
  }
  async run() {
    const r = this.db.prepare(this.sql).run(...this.args());
    return { meta: { changes: Number(r.changes) } };
  }
}

export function createTestDb(): DB & { raw: DatabaseSync } {
  const raw = new DatabaseSync(':memory:');
  for (const f of readdirSync('migrations').sort()) raw.exec(readFileSync(`migrations/${f}`, 'utf8'));
  return {
    raw,
    prepare: (sql) => new ShimStmt(raw, sql),
    async batch(stmts) {
      raw.exec('BEGIN');
      try {
        const out = [];
        for (const s of stmts) out.push(await s.run());
        raw.exec('COMMIT');
        return out;
      } catch (e) {
        raw.exec('ROLLBACK');
        throw e;
      }
    },
  };
}
