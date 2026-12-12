/**
 * Subconjunto de la API de D1 que usa la tienda. D1Database lo cumple tal cual;
 * los tests usan un adaptador sobre node:sqlite con la misma forma.
 */
export interface Stmt {
  bind(...values: unknown[]): Stmt;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  run(): Promise<{ meta: { changes?: number } }>;
}

export interface DB {
  prepare(sql: string): Stmt;
  /** Ejecuta todo o nada (transacción). */
  batch(statements: Stmt[]): Promise<unknown[]>;
}

export const nowIso = () => new Date().toISOString();

export const isConstraintError = (e: unknown) =>
  /CHECK constraint failed|constraint failed/i.test(String((e as Error)?.message ?? e));
