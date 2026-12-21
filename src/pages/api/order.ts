import type { APIRoute } from 'astro';
export const prerender = false;

import { store } from '../../lib/store';
import { normalizeMobile } from '../../lib/phone';
import { json } from '../../server/http';
import { background, productMap, storeEnv } from '../../server/context';
import { OrderError, cancelOrderById, checkRateLimit, createOrder, setNotificationStatus } from '../../server/orders';
import { askDeliveryLocation, notifyCustomer, notifyLowStock, notifyOwnerNewOrder } from '../../server/notify';

const STATUS: Record<OrderError['code'], number> = {
  INVALID_INPUT: 400, UNKNOWN_PRODUCT: 409, OUT_OF_STOCK: 409, RATE_LIMIT_EXCEEDED: 429, NOT_FOUND: 404, INVALID_TRANSITION: 409,
};

export const POST: APIRoute = async ({ request, locals }) => {
  const db = storeEnv.STORE_DB;
  let body: any;
  try {
    body = await request.json();
  } catch {
    return json({ success: false, code: 'INVALID_INPUT', error: 'Solicitud inválida' }, 400);
  }

  // 1. Validar ANTES de escribir nada.
  const phone = normalizeMobile(body?.phone, store.commerce.dialCode, store.commerce.mobilePattern);
  if (!phone) return json({ success: false, code: 'INVALID_NUMBER', error: 'Número de celular inválido' }, 400);
  const checkoutId = typeof body?.checkoutId === 'string' && /^[\w-]{8,64}$/.test(body.checkoutId) ? body.checkoutId : undefined;
  const fulfillment = body?.fulfillment ?? 'delivery';
  if (fulfillment !== 'delivery' && !(fulfillment === 'pickup' && store.localDelivery)) {
    return json({ success: false, code: 'INVALID_INPUT', error: 'Modalidad de entrega inválida' }, 400);
  }
  const ip = request.headers.get('CF-Connecting-IP');

  try {
    await checkRateLimit(db, { ip, phone, checkoutId });
    const { products, byId } = await productMap();

    // 2. Precios del catálogo + stock + pedido, en una sola transacción.
    const order = await createOrder(
      db,
      {
        fulfillment,
        name: body?.name,
        phone,
        items: Array.isArray(body?.items) ? body.items.map((i: any) => ({ id: i?.id, quantity: i?.quantity })) : [],
        checkoutId,
        metadata: { ip, userAgent: request.headers.get('User-Agent'), referer: request.headers.get('Referer') },
      },
      byId,
      store.orders,
    );

    // 3. WhatsApp al cliente. Si el número no existe en WhatsApp, el pedido se anula y vuelve el stock.
    const sent = await notifyCustomer(storeEnv, store, phone, body.name, order);
    if (!sent.ok && sent.reason === 'invalid_number') {
      await cancelOrderById(db, order.id, 'número sin WhatsApp');
      return json({ success: false, code: 'INVALID_NUMBER', error: 'Ese número no tiene WhatsApp' }, 400);
    }
    await setNotificationStatus(db, order.id, sent.ok ? 'sent' : 'failed');

    background(locals, (async () => {
      if (sent.ok && order.fulfillment === 'delivery') await askDeliveryLocation(storeEnv, store, db, phone, body.name);
      await notifyOwnerNewOrder(storeEnv, store, order, { name: body.name, phone }, sent.ok ? 'enviado' : 'FALLÓ');
      await notifyLowStock(storeEnv, store, db, products, order.touchedProducts);
    })());

    return json({
      success: true,
      orderId: order.code,
      total: order.totalCents / 100,
      items: order.lines.map((l) => ({ id: l.productId, name: l.name, price: l.unitCents / 100, quantity: l.quantity })),
      notification: sent.ok ? 'sent' : 'failed',
    });
  } catch (e) {
    if (e instanceof OrderError) {
      return json({ success: false, code: e.code, error: e.message, details: e.details }, STATUS[e.code]);
    }
    console.error('[order] error interno', e);
    return json({ success: false, code: 'INTERNAL_ERROR', error: 'Ocurrió un error al procesar tu pedido. Intenta nuevamente.' }, 500);
  }
};
