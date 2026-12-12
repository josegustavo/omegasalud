/**
 * Stock por producto en D1.
 *
 * Reglas:
 * - Un producto SIN fila en `inventory` no controla stock (siempre disponible).
 *   El control empieza con la primera entrada o ajuste.
 * - `inventory.stock` tiene CHECK (stock >= 0): una venta sin stock hace fallar
 *   todo el lote del pedido, así dos clientes no compran la última unidad.
 * - Los packs no tienen stock propio: su disponibilidad es la del componente más escaso
 *   y venderlos descuenta cada componente.
 * - Todo cambio queda en `inventory_movements`.
 */
import type { DB, Stmt } from './db';
import { nowIso } from './db';
import type { Product } from '../lib/schemas';

export type MovementType = 'entrada' | 'venta' | 'cancelacion' | 'ajuste' | 'merma' | 'devolucion';
export type Availability = { status: 'available' | 'low' | 'out'; qty: number | null };

export interface StockRow {
  product_id: string;
  stock: number;
  low_threshold: number | null;
}

/** Cantidades a descontar por producto físico (expande packs). */
export function stockNeeds(
  lines: { productId: string; quantity: number }[],
  products: Map<string, Product>,
): Map<string, number> {
  const needs = new Map<string, number>();
  const add = (id: string, qty: number) => needs.set(id, (needs.get(id) ?? 0) + qty);
  for (const line of lines) {
    const p = products.get(line.productId);
    if (p?.pack) for (const c of p.pack) add(c.product, c.qty * line.quantity);
    else add(line.productId, line.quantity);
  }
  return needs;
}

export async function getStockRows(db: DB): Promise<Map<string, StockRow>> {
  const { results } = await db
    .prepare('SELECT product_id, stock, low_threshold FROM inventory')
    .all<StockRow>();
  return new Map(results.map((r) => [r.product_id, r]));
}

/** Disponibilidad pública de cada producto controlado (los no controlados no aparecen). */
export function computeAvailability(
  products: Product[],
  rows: Map<string, StockRow>,
  defaultThreshold: number,
): Record<string, Availability> {
  const byId = new Map(products.map((p) => [p.id, p]));
  const single = (id: string): Availability | null => {
    const row = rows.get(id);
    if (!row) return null;
    const threshold = row.low_threshold ?? defaultThreshold;
    const status = row.stock <= 0 ? 'out' : row.stock <= threshold ? 'low' : 'available';
    return { status, qty: row.stock };
  };
  const out: Record<string, Availability> = {};
  for (const p of products) {
    if (p.pack) {
      // Unidades de pack posibles = mínimo entre componentes controlados.
      let units: number | null = null;
      for (const c of p.pack) {
        const row = rows.get(c.product);
        if (!row || !byId.has(c.product)) continue;
        const possible = Math.floor(row.stock / c.qty);
        units = units === null ? possible : Math.min(units, possible);
      }
      if (units !== null) {
        out[p.id] = { status: units <= 0 ? 'out' : units <= defaultThreshold ? 'low' : 'available', qty: units };
      }
    } else {
      const a = single(p.id);
      if (a) out[p.id] = a;
    }
  }
  return out;
}

/** Productos que no alcanzan para las cantidades pedidas. */
export function findShortages(needs: Map<string, number>, rows: Map<string, StockRow>) {
  const short: { productId: string; requested: number; available: number }[] = [];
  for (const [productId, requested] of needs) {
    const row = rows.get(productId);
    if (row && row.stock < requested) short.push({ productId, requested, available: row.stock });
  }
  return short;
}

/**
 * Sentencias que mueven stock (solo afectan productos controlados).
 * `delta` negativo descuenta. Van dentro del mismo `batch` que el pedido.
 */
export function movementStatements(
  db: DB,
  productId: string,
  delta: number,
  type: MovementType,
  opts: { reason?: string; orderId?: string; actor?: string; at?: string } = {},
): Stmt[] {
  const at = opts.at ?? nowIso();
  return [
    db
      .prepare('UPDATE inventory SET stock = stock + ?, updated_at = ? WHERE product_id = ?')
      .bind(delta, at, productId),
    db
      .prepare(
        `INSERT INTO inventory_movements (product_id, delta, type, reason, order_id, actor, stock_after, created_at)
         SELECT product_id, ?, ?, ?, ?, ?, stock, ? FROM inventory WHERE product_id = ?`,
      )
      .bind(delta, type, opts.reason ?? null, opts.orderId ?? null, opts.actor ?? null, at, productId),
  ];
}

/**
 * Movimiento manual (entrada, merma, devolución o ajuste a un valor exacto).
 * La primera entrada o ajuste de un producto empieza a controlar su stock.
 */
export async function recordMovement(
  db: DB,
  input: { productId: string; type: 'entrada' | 'merma' | 'devolucion' | 'ajuste'; qty: number; reason?: string; actor?: string },
): Promise<StockRow> {
  const { productId, type, qty } = input;
  if (!Number.isInteger(qty) || qty < 0) throw new InventoryError('La cantidad debe ser un entero mayor o igual a 0');
  if (type !== 'ajuste' && qty === 0) throw new InventoryError('La cantidad debe ser mayor que 0');

  const at = nowIso();
  const current = await db
    .prepare('SELECT product_id, stock, low_threshold FROM inventory WHERE product_id = ?')
    .bind(productId)
    .first<StockRow>();

  if (!current && (type === 'merma' || type === 'devolucion')) {
    throw new InventoryError(`"${productId}" no controla stock todavía. Registra primero una entrada o un ajuste.`);
  }

  const before = current?.stock ?? 0;
  const delta = type === 'ajuste' ? qty - before : type === 'merma' ? -qty : qty;
  if (before + delta < 0) throw new InventoryError(`Stock insuficiente: hay ${before} y se quieren quitar ${-delta}`);

  const stmts: Stmt[] = [];
  if (!current) {
    stmts.push(
      db.prepare('INSERT INTO inventory (product_id, stock, updated_at) VALUES (?, 0, ?)').bind(productId, at),
    );
  }
  stmts.push(...movementStatements(db, productId, delta, type, { reason: input.reason, actor: input.actor, at }));
  await db.batch(stmts);

  return (await db
    .prepare('SELECT product_id, stock, low_threshold FROM inventory WHERE product_id = ?')
    .bind(productId)
    .first<StockRow>())!;
}

export async function setLowThreshold(db: DB, productId: string, threshold: number | null) {
  const res = await db
    .prepare('UPDATE inventory SET low_threshold = ?, updated_at = ? WHERE product_id = ?')
    .bind(threshold, nowIso(), productId)
    .run();
  if (!res.meta.changes) throw new InventoryError(`"${productId}" no controla stock`);
}

/** Deja de controlar el stock de un producto (pasa a «siempre disponible»). */
export async function stopTracking(db: DB, productId: string, actor?: string) {
  const at = nowIso();
  await db.batch([
    db
      .prepare(
        `INSERT INTO inventory_movements (product_id, delta, type, reason, actor, stock_after, created_at)
         SELECT product_id, 0, 'ajuste', 'deja de controlar stock', ?, stock, ? FROM inventory WHERE product_id = ?`,
      )
      .bind(actor ?? null, at, productId),
    db.prepare('DELETE FROM inventory WHERE product_id = ?').bind(productId),
  ]);
}

export async function getMovements(db: DB, productId: string, limit = 50) {
  const { results } = await db
    .prepare(
      `SELECT created_at, type, delta, stock_after, reason, order_id, actor
       FROM inventory_movements WHERE product_id = ? ORDER BY id DESC LIMIT ?`,
    )
    .bind(productId, limit)
    .all();
  return results;
}

export class InventoryError extends Error {}
