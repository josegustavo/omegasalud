import { beforeEach, describe, expect, it } from 'vitest';
import { createTestDb } from './d1-shim';
import type { Product, StoreConfig } from '../src/lib/schemas';
import { createOrder } from '../src/server/orders';
import { getLocation, locationMessage, readLocation, saveLocation } from '../src/server/location';

const store = {
  commerce: { dialCode: '51', mobilePattern: '^9\\d{8}$' },
  messages: { askLocation: 'pide', confirmLocation: 'misma: {location}' },
} as unknown as StoreConfig;
const miel = { id: 'miel', name: 'Miel', brand: '', presentation: '', price: 20, active: true } as unknown as Product;
const PHONE = '987654321';
const casa = { url: 'https://maps.google.com/?q=-12.010000,-76.820000', label: null };

let db: ReturnType<typeof createTestDb>;
beforeEach(() => void (db = createTestDb()));
const order = (name = 'Ana') =>
  createOrder(db, { name, phone: PHONE, items: [{ id: 'miel', quantity: 1 }] }, new Map([['miel', miel]]), { maxItemsPerOrder: 30, maxQuantityPerItem: 50 });

const event = (message: any, key: any = {}) => ({
  event: 'messages.upsert', data: { key: { id: 'A', remoteJid: `51${PHONE}@s.whatsapp.net`, fromMe: false, ...key }, message },
});
const pin = { locationMessage: { degreesLatitude: -12.01, degreesLongitude: -76.82 } };

describe('leer ubicación', () => {
  it('acepta pin, ubicación en vivo y enlace de Maps', () => {
    expect(readLocation(event(pin), store)).toEqual({ phone: PHONE, location: casa });
    expect(readLocation(event({ liveLocationMessage: pin.locationMessage }), store)?.location.url).toBe(casa.url);
    expect(readLocation(event({ locationMessage: { ...pin.locationMessage, name: 'Mercado', address: 'Av. 15 de Julio' } }), store)?.location.label).toBe('Mercado, Av. 15 de Julio');
    expect(readLocation(event({ conversation: 'estoy aquí https://maps.app.goo.gl/AbC123 gracias' }), store)?.location.url).toBe('https://maps.app.goo.gl/AbC123');
  });
  it('encuentra el número real cuando WhatsApp manda un identificador interno', () => {
    expect(readLocation(event(pin, { remoteJid: '888@lid', remoteJidAlt: `51${PHONE}@s.whatsapp.net` }), store)?.phone).toBe(PHONE);
  });
  it('ignora textos, grupos, otros enlaces y lo que envía la tienda', () => {
    expect(readLocation(event({ conversation: 'hola, ¿a qué hora llega?' }), store)).toBeNull();
    expect(readLocation(event({ conversation: 'https://evil.example/maps.google.com' }), store)).toBeNull();
    expect(readLocation(event({ conversation: 'https://maps.google.com.evil.example/x' }), store)).toBeNull();
    expect(readLocation(event(pin, { fromMe: true }), store)).toBeNull();
    expect(readLocation(event(pin, { remoteJid: '1@g.us', senderPn: `51${PHONE}@s.whatsapp.net` }), store)).toBeNull();
  });
});

describe('guardar y volver a preguntar', () => {
  it('cliente nuevo: se la pide; cuando la manda, el siguiente pedido la confirma', async () => {
    await order();
    expect(locationMessage(store, 'Ana', await getLocation(db, PHONE))).toBe('pide');
    expect(await saveLocation(db, PHONE, casa)).toBe(true);
    await order('Ana María');
    expect(locationMessage(store, 'Ana', await getLocation(db, PHONE))).toBe(`misma: ${casa.url}`);
  });
  it('si manda otra, reemplaza la anterior', async () => {
    await order();
    await saveLocation(db, PHONE, casa);
    await saveLocation(db, PHONE, { url: 'https://maps.app.goo.gl/nueva', label: 'Trabajo' });
    expect(await getLocation(db, PHONE)).toEqual({ url: 'https://maps.app.goo.gl/nueva', label: 'Trabajo' });
  });
  it('no guarda la de quien no pidió o pidió hace mucho', async () => {
    expect(await saveLocation(db, PHONE, casa)).toBe(false);
    await order();
    expect(await saveLocation(db, PHONE, casa, new Date(Date.now() + 8 * 86_400_000))).toBe(false);
    expect(await getLocation(db, PHONE)).toBeNull();
  });
});
