/**
 * API de administración (stock, pedidos, resumen, tareas programadas).
 * Requiere `Authorization: Bearer <ADMIN_TOKEN>`. La usa scripts/admin.mjs.
 */
import { fullName } from '../../../lib/product';
import type { APIRoute } from 'astro';
export const prerender = false;

import { store } from '../../../lib/store';
import { hasToken, json } from '../../../server/http';
import { productMap, storeEnv } from '../../../server/context';
import {
  InventoryError, computeAvailability, getMovements, getStockRows, recordMovement, setLowThreshold, stopTracking,
} from '../../../server/inventory';
import {
  ORDER_STATUSES, OrderError, expirePendingOrders, getOrderByCode, listOrders, salesSummary, setOrderStatus,
  type OrderStatus,
} from '../../../server/orders';
import { notifyLowStock, sendDailySummary } from '../../../server/notify';

const MOVEMENTS = ['entrada', 'merma', 'devolucion', 'ajuste'] as const;

const handler: APIRoute = async ({ request, params, url }) => {
  if (!hasToken(request, storeEnv.ADMIN_TOKEN)) return json({ error: 'No autorizado' }, 401);

  const db = storeEnv.STORE_DB;
  const parts = (params.path ?? '').split('/').filter(Boolean);
  const method = request.method;
  const body: any = method === "POST" ? await request.json().catch(() => ({})) : {};
  const actor = (request.headers.get('X-Actor') ?? 'admin').slice(0, 60);
  const { products, byId } = await productMap();

  try {
    // GET /stock — todos los productos con su stock (o «sin control»).
    if (parts[0] === 'stock' && parts.length === 1 && method === 'GET') {
      const rows = await getStockRows(db);
      const avail = computeAvailability(products, rows, store.inventory.lowStockThreshold);
      return json({
        products: products.map((p) => ({
          id: p.id,
          name: fullName(p),
          active: p.active,
          pack: p.pack ?? null,
          tracked: p.pack ? p.pack.some((c) => rows.has(c.product)) : rows.has(p.id),
          stock: avail[p.id]?.qty ?? null,
          status: avail[p.id]?.status ?? 'untracked',
          lowThreshold: rows.get(p.id)?.low_threshold ?? null,
        })),
        defaultLowThreshold: store.inventory.lowStockThreshold,
      });
    }

    // POST /stock — { product, type: entrada|merma|devolucion|ajuste, qty, reason }
    if (parts[0] === 'stock' && parts.length === 1 && method === 'POST') {
      const product = byId.get(body.product);
      if (!product) return json({ error: `No existe el producto "${body.product}"` }, 404);
      if (product.pack) return json({ error: 'Los packs no tienen stock propio: registra sus componentes' }, 400);
      if (!MOVEMENTS.includes(body.type)) return json({ error: `Tipo inválido. Usa: ${MOVEMENTS.join(', ')}` }, 400);
      const row = await recordMovement(db, {
        productId: product.id, type: body.type, qty: Number(body.qty), reason: body.reason, actor,
      });
      await notifyLowStock(storeEnv, store, db, products, [product.id]);
      return json({ product: product.id, stock: row.stock });
    }

    // POST /stock/:id/umbral — { threshold: number|null }
    if (parts[0] === 'stock' && parts[2] === 'umbral' && method === 'POST') {
      const t = body.threshold === null ? null : Number(body.threshold);
      if (t !== null && (!Number.isInteger(t) || t < 0)) return json({ error: 'Umbral inválido' }, 400);
      await setLowThreshold(db, parts[1], t);
      return json({ product: parts[1], lowThreshold: t });
    }

    // GET /stock/:id/movimientos
    if (parts[0] === 'stock' && parts[2] === 'movimientos' && method === 'GET') {
      return json({ product: parts[1], movements: await getMovements(db, parts[1], Number(url.searchParams.get('limit') ?? 50)) });
    }

    // DELETE /stock/:id — deja de controlar stock
    if (parts[0] === 'stock' && parts.length === 2 && method === 'DELETE') {
      await stopTracking(db, parts[1], actor);
      return json({ product: parts[1], tracked: false });
    }

    // GET /orders?status=pending&limit=50
    if (parts[0] === 'orders' && parts.length === 1 && method === 'GET') {
      const status = url.searchParams.get('status') as OrderStatus | null;
      if (status && !ORDER_STATUSES.includes(status)) return json({ error: `Estado inválido. Usa: ${ORDER_STATUSES.join(', ')}` }, 400);
      return json({ orders: await listOrders(db, { status: status ?? undefined, limit: Number(url.searchParams.get('limit') ?? 50) }) });
    }

    // GET /orders/:code
    if (parts[0] === 'orders' && parts.length === 2 && method === 'GET') {
      return json({ order: await getOrderByCode(db, parts[1]) });
    }

    // POST /orders/:code/status — { status, note }
    if (parts[0] === 'orders' && parts[2] === 'status' && method === 'POST') {
      if (!ORDER_STATUSES.includes(body.status)) return json({ error: `Estado inválido. Usa: ${ORDER_STATUSES.join(', ')}` }, 400);
      return json({ order: await setOrderStatus(db, parts[1], body.status, { note: body.note, actor }) });
    }

    // GET /summary?days=7
    if (parts[0] === 'summary' && method === 'GET') {
      return json(await salesSummary(db, Number(url.searchParams.get('days') ?? 7)));
    }

    // POST /cron — lo llama el Worker cada hora (src/worker.ts).
    if (parts[0] === 'cron' && method === 'POST') {
      const expired = store.orders.autoCancelHours ? await expirePendingOrders(db, store.orders.autoCancelHours) : [];
      const hour = new Date().getUTCHours();
      const summary = body.forceSummary || hour === store.notifications.dailySummaryHourUtc;
      if (summary) await sendDailySummary(storeEnv, store, db, products);
      return json({ expired, summary });
    }

    return json({ error: 'Ruta no encontrada' }, 404);
  } catch (e) {
    if (e instanceof InventoryError) return json({ error: e.message }, 400);
    if (e instanceof OrderError) return json({ error: e.message, code: e.code }, e.code === 'NOT_FOUND' ? 404 : 409);
    console.error('[admin]', e);
    return json({ error: 'Error interno' }, 500);
  }
};

export const GET = handler;
export const POST = handler;
export const DELETE = handler;
