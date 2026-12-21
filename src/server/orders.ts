/**
 * Pedidos: precios calculados en el servidor, stock y pedido en una sola transacción.
 *
 * Estados: pending → confirmed → delivered; pending|confirmed → cancelled.
 * Cancelar devuelve exactamente el stock que la venta descontó.
 */
import type { DB, Stmt } from './db';
import { isConstraintError, nowIso } from './db';
import type { Product } from '../lib/schemas';
import { toCents } from '../lib/money';
import { fullName } from '../lib/product';
import { findShortages, getStockRows, movementStatements, stockNeeds } from './inventory';

export type OrderStatus = 'pending' | 'confirmed' | 'delivered' | 'cancelled';
export const ORDER_STATUSES: OrderStatus[] = ['pending', 'confirmed', 'delivered', 'cancelled'];

const TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['delivered', 'cancelled'],
  delivered: [],
  cancelled: [],
};

/** Un reenvío del mismo checkout reemplaza el pedido anterior solo dentro de esta ventana. */
const REPLACE_WINDOW_MS = 30 * 60_000;

export class OrderError extends Error {
  constructor(
    public code: 'INVALID_INPUT' | 'UNKNOWN_PRODUCT' | 'OUT_OF_STOCK' | 'RATE_LIMIT_EXCEEDED' | 'NOT_FOUND' | 'INVALID_TRANSITION',
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

export interface OrderLine {
  productId: string;
  name: string;
  unitCents: number;
  quantity: number;
  subtotalCents: number;
}

export interface PricedOrder {
  lines: OrderLine[];
  totalCents: number;
}

export interface CartInput {
  id: string;
  quantity: number;
}

/** Calcula líneas y total con los precios del catálogo. Ignora cualquier precio del cliente. */
export function priceOrder(
  items: CartInput[],
  products: Map<string, Product>,
  limits: { maxItemsPerOrder: number; maxQuantityPerItem: number },
): PricedOrder {
  if (!Array.isArray(items) || items.length === 0) throw new OrderError('INVALID_INPUT', 'El carrito está vacío');

  // Agrupa líneas repetidas del mismo producto.
  const qtyById = new Map<string, number>();
  for (const item of items) {
    const qty = Number(item?.quantity);
    if (typeof item?.id !== 'string' || !Number.isInteger(qty) || qty < 1) {
      throw new OrderError('INVALID_INPUT', 'Cantidad inválida');
    }
    qtyById.set(item.id, (qtyById.get(item.id) ?? 0) + qty);
  }
  if (qtyById.size > limits.maxItemsPerOrder) {
    throw new OrderError('INVALID_INPUT', `Máximo ${limits.maxItemsPerOrder} productos distintos por pedido`);
  }

  const lines: OrderLine[] = [];
  for (const [id, quantity] of qtyById) {
    const product = products.get(id);
    if (!product || !product.active) {
      throw new OrderError('UNKNOWN_PRODUCT', 'Un producto de tu carrito ya no está disponible', { productId: id });
    }
    if (quantity > limits.maxQuantityPerItem) {
      throw new OrderError('INVALID_INPUT', `Máximo ${limits.maxQuantityPerItem} unidades por producto`);
    }
    const unitCents = toCents(product.price);
    lines.push({ productId: id, name: fullName(product), unitCents, quantity, subtotalCents: unitCents * quantity });
  }
  return { lines, totalCents: lines.reduce((s, l) => s + l.subtotalCents, 0) };
}

export function generateOrderCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return 'ORD-' + Array.from(bytes, (b) => chars[b % chars.length]).join('');
}

/** Límite de pedidos: por IP (3 cada 5 min) y por celular (1 por minuto, salvo reintento del mismo checkout). */
export async function checkRateLimit(db: DB, opts: { ip: string | null; phone: string; checkoutId?: string; now?: Date }) {
  const now = opts.now ?? new Date();
  const fiveMin = new Date(now.getTime() - 5 * 60_000).toISOString();
  const oneMin = new Date(now.getTime() - 60_000).toISOString();

  if (opts.ip) {
    const byIp = await db
      .prepare("SELECT count(*) AS n FROM orders WHERE json_extract(metadata, '$.ip') = ? AND created_at > ?")
      .bind(opts.ip, fiveMin)
      .first<{ n: number }>();
    if ((byIp?.n ?? 0) >= 3) {
      throw new OrderError('RATE_LIMIT_EXCEEDED', 'Has excedido el límite de intentos. Espera unos minutos.');
    }
  }
  const byPhone = await db
    .prepare(
      `SELECT count(*) AS n FROM orders o JOIN customers c ON c.id = o.customer_id
       WHERE c.phone = ? AND o.created_at > ? AND (? IS NULL OR o.checkout_id IS NOT ?)`,
    )
    .bind(opts.phone, oneMin, opts.checkoutId ?? null, opts.checkoutId ?? null)
    .first<{ n: number }>();
  if ((byPhone?.n ?? 0) >= 1) {
    throw new OrderError('RATE_LIMIT_EXCEEDED', 'Ya existe un pedido reciente con este número. Espera un minuto.');
  }
}

export type Fulfillment = 'pickup' | 'delivery';

export interface CreatedOrder {
  fulfillment: Fulfillment;
  id: string;
  code: string;
  totalCents: number;
  lines: OrderLine[];
  /** Productos controlados que quedaron en o bajo su umbral. */
  touchedProducts: string[];
  replacedOrderCode: string | null;
}

/**
 * Crea el pedido. Si llega un `checkoutId` con un pedido pendiente previo (el cliente corrigió
 * su número y reenvió), ese pedido se cancela y su stock vuelve, en la misma transacción.
 */
export async function createOrder(
  db: DB,
  input: {
    name: string;
    phone: string;
    items: CartInput[];
    checkoutId?: string;
    fulfillment?: Fulfillment;
    metadata?: Record<string, unknown>;
  },
  products: Map<string, Product>,
  limits: { maxItemsPerOrder: number; maxQuantityPerItem: number },
): Promise<CreatedOrder> {
  const name = String(input.name ?? '').trim().replace(/\s+/g, ' ');
  if (name.length < 2 || name.length > 60) throw new OrderError('INVALID_INPUT', 'Nombre inválido');

  const priced = priceOrder(input.items, products, limits);
  const needs = stockNeeds(priced.lines, products);

  // Pedido previo del mismo checkout que se reemplaza.
  const previous = input.checkoutId
    ? await db
        .prepare(
          `SELECT id, order_code FROM orders
           WHERE checkout_id = ? AND status = 'pending' AND created_at > ? ORDER BY created_at DESC LIMIT 1`,
        )
        .bind(input.checkoutId, new Date(Date.now() - REPLACE_WINDOW_MS).toISOString())
        .first<{ id: string; order_code: string }>()
    : null;

  // Verificación previa para dar un mensaje claro (la restricción de la tabla cubre las carreras).
  const rows = await getStockRows(db);
  if (previous) {
    for (const r of await soldByOrder(db, previous.id)) {
      const row = rows.get(r.product_id);
      if (row) row.stock += r.qty;
    }
  }
  const shortages = findShortages(needs, rows);
  if (shortages.length) throw outOfStock(shortages, products);

  const at = nowIso();
  const orderId = crypto.randomUUID();
  const code = generateOrderCode();
  const stmts: Stmt[] = [];

  if (previous) stmts.push(...(await cancelStatements(db, previous.id, at, 'reemplazado por ' + code, 'cliente')));

  stmts.push(
    db
      .prepare(
        `INSERT INTO customers (id, phone, name, created_at, last_order_at) VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(phone) DO UPDATE SET name = excluded.name, last_order_at = excluded.last_order_at`,
      )
      .bind(crypto.randomUUID(), input.phone, name, at, at),
    db
      .prepare(
        `INSERT INTO orders (id, order_code, customer_id, items, total, total_cents, status, checkout_id,
                             notification_status, metadata, created_at, updated_at)
         VALUES (?, ?, (SELECT id FROM customers WHERE phone = ?), ?, ?, ?, 'pending', ?, 'pending', ?, ?, ?)`,
      )
      .bind(
        orderId,
        code,
        input.phone,
        JSON.stringify(priced.lines.map((l) => ({ id: l.productId, name: l.name, price: l.unitCents / 100, quantity: l.quantity }))),
        priced.totalCents / 100,
        priced.totalCents,
        input.checkoutId ?? null,
        JSON.stringify({ ...input.metadata, fulfillment: input.fulfillment ?? 'delivery' }),
        at,
        at,
      ),
  );
  for (const l of priced.lines) {
    stmts.push(
      db
        .prepare('INSERT INTO order_items (order_id, product_id, name, unit_price_cents, quantity) VALUES (?, ?, ?, ?, ?)')
        .bind(orderId, l.productId, l.name, l.unitCents, l.quantity),
    );
  }
  for (const [productId, qty] of needs) {
    stmts.push(...movementStatements(db, productId, -qty, 'venta', { orderId, at, reason: code }));
  }

  try {
    await db.batch(stmts);
  } catch (e) {
    if (isConstraintError(e) && /stock/i.test(String((e as Error).message))) {
      const fresh = findShortages(needs, await getStockRows(db));
      throw outOfStock(fresh, products);
    }
    if (/UNIQUE constraint failed: orders.order_code/i.test(String((e as Error).message))) {
      return createOrder(db, input, products, limits); // colisión de código (muy improbable)
    }
    throw e;
  }

  return {
    id: orderId,
    fulfillment: input.fulfillment ?? 'delivery',
    code,
    totalCents: priced.totalCents,
    lines: priced.lines,
    touchedProducts: [...needs.keys()].filter((id) => rows.has(id)),
    replacedOrderCode: previous?.order_code ?? null,
  };
}

function outOfStock(shortages: { productId: string; requested: number; available: number }[], products: Map<string, Product>) {
  const label = (id: string) => {
    const p = products.get(id);
    return p ? fullName(p) : id;
  };
  const names = shortages.map((s) => `${label(s.productId)} (quedan ${Math.max(0, s.available)})`);
  return new OrderError('OUT_OF_STOCK', `Sin stock suficiente: ${names.join(', ')}`, shortages);
}

/** Stock que descontó un pedido, por producto. */
async function soldByOrder(db: DB, orderId: string) {
  const { results } = await db
    .prepare(
      `SELECT product_id, -SUM(delta) AS qty FROM inventory_movements
       WHERE order_id = ? AND type IN ('venta', 'cancelacion') GROUP BY product_id HAVING SUM(delta) < 0`,
    )
    .bind(orderId)
    .all<{ product_id: string; qty: number }>();
  return results;
}

async function cancelStatements(db: DB, orderId: string, at: string, reason: string, actor: string): Promise<Stmt[]> {
  const stmts: Stmt[] = [
    db
      .prepare("UPDATE orders SET status = 'cancelled', status_note = ?, updated_at = ? WHERE id = ?")
      .bind(reason, at, orderId),
  ];
  for (const r of await soldByOrder(db, orderId)) {
    stmts.push(...movementStatements(db, r.product_id, r.qty, 'cancelacion', { orderId, at, reason, actor }));
  }
  return stmts;
}

export async function getOrderByCode(db: DB, code: string) {
  const order = await db
    .prepare(
      `SELECT o.id, o.order_code, o.status, o.status_note, o.total_cents, o.notification_status,
              o.created_at, o.updated_at, c.name, c.phone
       FROM orders o JOIN customers c ON c.id = o.customer_id WHERE o.order_code = ?`,
    )
    .bind(code.toUpperCase())
    .first<{
      id: string; order_code: string; status: OrderStatus; status_note: string | null; total_cents: number;
      notification_status: string; created_at: string; updated_at: string; name: string; phone: string;
    }>();
  if (!order) throw new OrderError('NOT_FOUND', `No existe el pedido ${code}`);
  const { results: items } = await db
    .prepare('SELECT product_id, name, unit_price_cents, quantity FROM order_items WHERE order_id = ? ORDER BY id')
    .bind(order.id)
    .all();
  return { ...order, items };
}

export async function listOrders(db: DB, opts: { status?: OrderStatus; limit?: number } = {}) {
  const { results } = await db
    .prepare(
      `SELECT o.order_code, o.status, o.total_cents, o.notification_status, o.created_at, c.name, c.phone,
              (SELECT group_concat(quantity || 'x ' || name, ', ') FROM order_items WHERE order_id = o.id) AS items
       FROM orders o JOIN customers c ON c.id = o.customer_id
       WHERE (? IS NULL OR o.status = ?) ORDER BY o.created_at DESC LIMIT ?`,
    )
    .bind(opts.status ?? null, opts.status ?? null, opts.limit ?? 50)
    .all();
  return results;
}

/** Cambia el estado respetando las transiciones válidas. Cancelar devuelve el stock. */
export async function setOrderStatus(db: DB, code: string, status: OrderStatus, opts: { note?: string; actor?: string } = {}) {
  const order = await getOrderByCode(db, code);
  if (!TRANSITIONS[order.status].includes(status)) {
    throw new OrderError('INVALID_TRANSITION', `No se puede pasar de "${order.status}" a "${status}"`);
  }
  const at = nowIso();
  if (status === 'cancelled') {
    await db.batch(await cancelStatements(db, order.id, at, opts.note ?? 'cancelado', opts.actor ?? 'admin'));
  } else {
    await db
      .prepare('UPDATE orders SET status = ?, status_note = ?, updated_at = ? WHERE id = ?')
      .bind(status, opts.note ?? null, at, order.id)
      .run();
  }
  return getOrderByCode(db, code);
}

/** Cancela los pedidos pendientes más antiguos que `hours`. Devuelve los códigos cancelados. */
export async function expirePendingOrders(db: DB, hours: number, now = new Date()): Promise<string[]> {
  const limit = new Date(now.getTime() - hours * 3_600_000).toISOString();
  const { results } = await db
    .prepare("SELECT id, order_code FROM orders WHERE status = 'pending' AND auto_cancel = 1 AND created_at < ? LIMIT 100")
    .bind(limit)
    .all<{ id: string; order_code: string }>();
  for (const o of results) {
    await db.batch(await cancelStatements(db, o.id, nowIso(), `vencido tras ${hours} h sin confirmar`, 'sistema'));
  }
  return results.map((o) => o.order_code);
}

/** Cancela un pedido recién creado cuyo número no existe en WhatsApp. */
export async function cancelOrderById(db: DB, orderId: string, reason: string) {
  await db.batch(await cancelStatements(db, orderId, nowIso(), reason, 'sistema'));
}

export async function setNotificationStatus(db: DB, orderId: string, status: 'sent' | 'failed' | 'invalid_number') {
  await db.prepare('UPDATE orders SET notification_status = ? WHERE id = ?').bind(status, orderId).run();
}

/** Resumen de ventas de los últimos `days` días. */
export async function salesSummary(db: DB, days: number, now = new Date()) {
  const since = new Date(now.getTime() - days * 86_400_000).toISOString();
  const totals = await db
    .prepare(
      `SELECT count(*) AS orders, coalesce(sum(CASE WHEN status != 'cancelled' THEN total_cents END), 0) AS total_cents,
              sum(status = 'pending') AS pending, sum(status = 'confirmed') AS confirmed,
              sum(status = 'delivered') AS delivered, sum(status = 'cancelled') AS cancelled
       FROM orders WHERE created_at >= ?`,
    )
    .bind(since)
    .first<Record<string, number>>();
  const { results: top } = await db
    .prepare(
      `SELECT i.product_id, i.name, sum(i.quantity) AS units, sum(i.quantity * i.unit_price_cents) AS revenue_cents
       FROM order_items i JOIN orders o ON o.id = i.order_id
       WHERE o.created_at >= ? AND o.status != 'cancelled'
       GROUP BY i.product_id ORDER BY units DESC LIMIT 10`,
    )
    .bind(since)
    .all();
  return { since, ...totals, top };
}
