/**
 * Ubicación de entrega: se pide por WhatsApp tras el pedido y se guarda si el cliente la manda.
 * Nunca se expone por la API: solo se envía por WhatsApp al propio número del cliente.
 */
import type { StoreConfig } from '../lib/schemas';
import { normalizeMobile } from '../lib/phone';
import type { DB } from './db';
import { nowIso } from './db';
import { fillTemplate } from './whatsapp';

export interface CustomerLocation {
  url: string;
  /** Nombre o dirección que WhatsApp adjunta a veces («Mercado Huaycán, Av. …»). */
  label: string | null;
}

/** Solo se guarda la ubicación de quien pidió hace poco; otras se descartan. */
const RECENT_ORDER_DAYS = 7;

const MAPS_LINK = /https:\/\/(?:maps\.app\.goo\.gl|goo\.gl\/maps|maps\.google\.com|(?:www\.)?google\.com(?:\.pe)?\/maps)(?=[/?@]|$)\S*/i;

export async function getLocation(db: DB, phone: string): Promise<CustomerLocation | null> {
  const row = await db
    .prepare('SELECT location_url AS url, location_label AS label FROM customers WHERE phone = ? AND location_url IS NOT NULL')
    .bind(phone)
    .first<CustomerLocation>();
  return row ?? null;
}

/** Guarda la ubicación si ese celular tiene un pedido reciente. Devuelve si la guardó. */
export async function saveLocation(db: DB, phone: string, location: CustomerLocation, now = new Date()): Promise<boolean> {
  const since = new Date(now.getTime() - RECENT_ORDER_DAYS * 86_400_000).toISOString();
  const r = await db
    .prepare(
      `UPDATE customers SET location_url = ?, location_label = ?, location_at = ?
       WHERE phone = ? AND EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = customers.id AND o.created_at > ?)`,
    )
    .bind(location.url, location.label, nowIso(), phone, since)
    .run();
  return (r.meta.changes ?? 0) > 0;
}

/** Segundo mensaje al cliente: pide la ubicación o confirma la última que mandó. */
export function locationMessage(store: StoreConfig, name: string, last: CustomerLocation | null): string {
  if (!last) return fillTemplate(store.messages.askLocation, { name });
  return fillTemplate(store.messages.confirmLocation, { name, location: [last.label, last.url].filter(Boolean).join('\n') });
}

/**
 * Lee un aviso de Evolution (messages.upsert) y devuelve la ubicación si el mensaje la trae:
 * ubicación de WhatsApp, ubicación en vivo o enlace de Google Maps. Cualquier otro mensaje es null.
 */
export function readLocation(body: any, store: StoreConfig): { phone: string; location: CustomerLocation } | null {
  if (String(body?.event).toLowerCase().replace('_', '.') !== 'messages.upsert') return null;
  const data = Array.isArray(body.data) ? body.data[0] : body.data;
  const key = data?.key;
  // Solo lo que escribe el cliente en un chat directo: ni grupos ni lo que envía la tienda.
  if (!key || key.fromMe !== false || String(key.remoteJid).endsWith('@g.us')) return null;

  // WhatsApp puede dar un identificador interno (@lid); el número real viene en otro campo.
  const jid = [key.remoteJid, key.remoteJidAlt, key.senderPn, data.senderPn].find(
    (j) => typeof j === 'string' && j.endsWith('@s.whatsapp.net'),
  ) as string | undefined;
  const { dialCode, mobilePattern } = store.commerce;
  const phone = jid ? normalizeMobile(jid.split('@')[0].split(':')[0], dialCode, mobilePattern) : null;
  if (!phone) return null;

  const m = data.message?.ephemeralMessage?.message ?? data.message;
  const pin = m?.locationMessage ?? m?.liveLocationMessage;
  if (pin) {
    const lat = Number(pin.degreesLatitude);
    const lng = Number(pin.degreesLongitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || (lat === 0 && lng === 0)) return null;
    const label = [pin.name, pin.address].filter((x) => typeof x === 'string' && x.trim()).join(', ').slice(0, 200);
    return { phone, location: { url: `https://maps.google.com/?q=${lat.toFixed(6)},${lng.toFixed(6)}`, label: label || null } };
  }
  const link = MAPS_LINK.exec(m?.conversation ?? m?.extendedTextMessage?.text ?? '');
  return link ? { phone, location: { url: link[0].slice(0, 500), label: null } } : null;
}
