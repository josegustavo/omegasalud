/** Mensajes de WhatsApp de la tienda: cliente, dueño, stock bajo y resumen diario. */
import type { StoreConfig, Product } from '../lib/schemas';
import { formatMoney } from '../lib/money';
import { fullName } from '../lib/product';
import type { DB } from './db';
import type { CreatedOrder } from './orders';
import { salesSummary, listOrders } from './orders';
import { computeAvailability, getStockRows } from './inventory';
import { getLocation, locationMessage } from './location';
import { fillTemplate, sendWhatsapp, type WhatsappEnv } from './whatsapp';

const intl = (store: StoreConfig, national: string) => `${store.commerce.dialCode}${national.replace(/\D/g, '')}`;
const money = (store: StoreConfig, cents: number) => formatMoney(cents, store.commerce.currencySymbol);

export function customerMessage(store: StoreConfig, name: string, order: CreatedOrder) {
  return fillTemplate(store.messages.orderConfirmation, {
    name,
    code: order.code,
    fulfillment: order.fulfillment === 'pickup'
      ? 'Recojo gratis en el puesto. Te confirmaremos disponibilidad y te avisaremos cuando tu pedido esté listo. Espera nuestro aviso antes de venir a pagar y recoger.'
      : 'Envío. Confirmaremos disponibilidad, costo de envío y total según tu dirección antes del pago.',
    total: money(store, order.totalCents),
    items: order.lines.map((l) => `- ${l.quantity}x ${l.name}`).join('\n'),
  });
}

export async function notifyCustomer(env: WhatsappEnv, store: StoreConfig, phone: string, name: string, order: CreatedOrder) {
  return sendWhatsapp(env, intl(store, phone), customerMessage(store, name, order));
}

/** Segundo mensaje: pide la ubicación de entrega o confirma la última que mandó. */
export async function askDeliveryLocation(env: WhatsappEnv, store: StoreConfig, db: DB, phone: string, name: string) {
  const r = await sendWhatsapp(env, intl(store, phone), locationMessage(store, name, await getLocation(db, phone)));
  if (!r.ok) console.error('[notify] no se pudo pedir la ubicación:', r.reason);
}

async function toOwner(env: WhatsappEnv, store: StoreConfig, text: string) {
  if (!store.notifications.ownerWhatsapp) return;
  const r = await sendWhatsapp(env, intl(store, store.notifications.ownerWhatsapp), text);
  if (!r.ok) console.error('[notify] no se pudo avisar al dueño:', r.reason);
}

export async function notifyOwnerNewOrder(
  env: WhatsappEnv, store: StoreConfig, order: CreatedOrder, customer: { name: string; phone: string }, customerNotified: string,
) {
  if (!store.notifications.newOrder) return;
  const lines = order.lines.map((l) => `- ${l.quantity}x ${l.name} (${money(store, l.subtotalCents)})`).join('\n');
  const extra = order.replacedOrderCode ? `\nReemplaza a #${order.replacedOrderCode} (cancelado).` : '';
  await toOwner(
    env, store,
    `🛒 Nuevo pedido *#${order.code}*\n${customer.name} · +${intl(store, customer.phone)}\n${order.fulfillment === 'pickup' ? '*RECOJO EN PUESTO* · Confirmar stock y avisar cuando esté listo.' : '*ENVÍO* · Confirmar cobertura y costo.'}\n${lines}\nProductos: ${money(store, order.totalCents)}\nWhatsApp al cliente: ${customerNotified}${extra}`,
  );
}

export async function notifyLowStock(env: WhatsappEnv, store: StoreConfig, db: DB, products: Product[], productIds: string[]) {
  if (!store.notifications.lowStock || productIds.length === 0) return;
  const avail = computeAvailability(products, await getStockRows(db), store.inventory.lowStockThreshold);
  const names = new Map(products.map((p) => [p.id, fullName(p)]));
  const low = productIds.filter((id) => avail[id] && avail[id].status !== 'available');
  if (!low.length) return;
  const lines = low.map((id) => `- ${names.get(id) ?? id}: ${avail[id].qty} ${avail[id].status === 'out' ? '❌ AGOTADO' : '⚠️'}`);
  await toOwner(env, store, `📦 Stock bajo\n${lines.join('\n')}\n\nRegistra la reposición con: npm run admin -- stock entrada <producto> <cantidad>`);
}

export async function sendDailySummary(env: WhatsappEnv, store: StoreConfig, db: DB, products: Product[]) {
  if (!store.notifications.dailySummary) return;
  const s = (await salesSummary(db, 1)) as any;
  const pending = await listOrders(db, { status: 'pending', limit: 20 });
  const avail = computeAvailability(products, await getStockRows(db), store.inventory.lowStockThreshold);
  const names = new Map(products.map((p) => [p.id, fullName(p)]));
  const low = Object.entries(avail).filter(([, a]) => a.status !== 'available');
  const text = [
    `📊 Resumen de ${store.name} (últimas 24 h)`,
    `Pedidos: ${s.orders ?? 0} · Total: ${money(store, s.total_cents ?? 0)}`,
    `Pendientes por confirmar: ${pending.length}`,
    ...pending.slice(0, 10).map((o: any) => `- #${o.order_code} ${o.name} ${money(store, o.total_cents)}`),
    low.length ? `\nStock bajo:\n${low.map(([id, a]) => `- ${names.get(id) ?? id}: ${a.qty}`).join('\n')}` : '\nStock: todo en orden ✅',
  ].join('\n');
  await toOwner(env, store, text);
}
