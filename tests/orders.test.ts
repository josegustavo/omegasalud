import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { storeSchema } from "../src/lib/schemas";
import { customerMessage } from "../src/server/notify";
import { describe, expect, it, beforeEach } from 'vitest';
import { createTestDb } from './d1-shim';
import type { Product } from '../src/lib/schemas';
import {
  OrderError, checkRateLimit, createOrder, expirePendingOrders, getOrderByCode, priceOrder, setOrderStatus,
} from '../src/server/orders';
import { computeAvailability, getStockRows, recordMovement, stopTracking } from '../src/server/inventory';
import { normalizeMobile } from '../src/lib/phone';
import { groupVariants } from '../src/lib/product';

const base = {
  brand: '', presentation: '', description: 'x', properties: [], tags: [], categories: ['c'], active: true, order: 0,
  productImages: { main: { src: '/a.png', alt: 'a' }, gallery: [] },
};
const products: Product[] = [
  { ...base, id: 'miel', name: 'Miel', price: 20 },
  { ...base, id: 'stevia', name: 'Stevia', price: 9.9 },
  { ...base, id: 'sal', name: 'Sal', price: 12.5 },
  { ...base, id: 'pack', name: 'Pack Dulce', price: 25, pack: [{ product: 'miel', qty: 1 }, { product: 'stevia', qty: 2 }] },
  { ...base, id: 'viejo', name: 'Viejo', price: 5, active: false },
] as Product[];
const byId = new Map(products.map((p) => [p.id, p]));
const limits = { maxItemsPerOrder: 30, maxQuantityPerItem: 50 };

let db: ReturnType<typeof createTestDb>;
beforeEach(() => {
  db = createTestDb();
});

const order = (items: { id: string; quantity: number }[], extra: Partial<{ phone: string; checkoutId: string }> = {}) =>
  createOrder(db, { name: 'Ana Pérez', phone: extra.phone ?? '987654321', items, checkoutId: extra.checkoutId }, byId, limits);

const stock = async (id: string) => (await getStockRows(db)).get(id)?.stock;

describe('presentaciones', () => {
  it('el pedido dice qué marca y tamaño se compró', () => {
    const p = { ...base, id: 'coco-350', name: 'Aceite de Coco', brand: 'Olivos del Sur', price: 32.5, variantName: '350 ml' } as unknown as Product;
    expect(priceOrder([{ id: p.id, quantity: 1 }], new Map([[p.id, p]]), limits).lines[0].name).toBe('Aceite de Coco Olivos del Sur (350 ml)');
  });

  it('los listados agrupan variantes en una tarjeta, la más barata primero', () => {
    const v = (id: string, price: number) => ({ ...base, id, name: 'Coco', price, variantId: 'coco' }) as unknown as Product;
    const g = groupVariants([v('grande', 60), products[0], v('chico', 13)]);
    expect(g.map((x) => [x.product.id, x.variants.length])).toEqual([['chico', 2], ['miel', 1]]);
  });
});

describe('precios', () => {
  it('usa el precio del catálogo e ignora el del cliente', () => {
    const r = priceOrder([{ id: 'stevia', quantity: 3, price: 0.01 } as any], byId, limits);
    expect(r.totalCents).toBe(2970);
  });
  it('agrupa líneas repetidas', () => {
    const r = priceOrder([{ id: 'miel', quantity: 1 }, { id: 'miel', quantity: 2 }], byId, limits);
    expect(r.lines).toHaveLength(1);
    expect(r.lines[0].quantity).toBe(3);
  });
  it('rechaza productos inactivos, inexistentes y cantidades inválidas', () => {
    expect(() => priceOrder([{ id: 'viejo', quantity: 1 }], byId, limits)).toThrow(OrderError);
    expect(() => priceOrder([{ id: 'nope', quantity: 1 }], byId, limits)).toThrow(OrderError);
    expect(() => priceOrder([{ id: 'miel', quantity: 0 }], byId, limits)).toThrow(OrderError);
    expect(() => priceOrder([{ id: 'miel', quantity: 1.5 }], byId, limits)).toThrow(OrderError);
    expect(() => priceOrder([{ id: 'miel', quantity: 51 }], byId, limits)).toThrow(OrderError);
  });
});

describe('teléfono', () => {
  it('normaliza celulares peruanos', () => {
    const n = (v: string) => normalizeMobile(v, '51', '^9\\d{8}$');
    expect(n('987 654 321')).toBe('987654321');
    expect(n('+51 987654321')).toBe('987654321');
    expect(n('0051987654321')).toBe('987654321');
    expect(n('12345')).toBeNull();
    expect(n('887654321')).toBeNull();
  });
});

describe('stock', () => {
  it('sin fila de inventario el producto no controla stock', async () => {
    await order([{ id: 'sal', quantity: 40 }]);
    expect(await stock('sal')).toBeUndefined();
  });

  it('descuenta stock y registra la venta', async () => {
    await recordMovement(db, { productId: 'miel', type: 'entrada', qty: 5 });
    const o = await order([{ id: 'miel', quantity: 2 }]);
    expect(await stock('miel')).toBe(3);
    expect(o.totalCents).toBe(4000);
    const detail = await getOrderByCode(db, o.code);
    expect(detail.items).toHaveLength(1);
    expect(detail.total_cents).toBe(4000);
  });

  it('no deja vender más de lo que hay y no guarda nada', async () => {
    await recordMovement(db, { productId: 'miel', type: 'entrada', qty: 1 });
    await expect(order([{ id: 'miel', quantity: 2 }])).rejects.toMatchObject({ code: 'OUT_OF_STOCK' });
    expect(await stock('miel')).toBe(1);
    expect(db.raw.prepare('SELECT count(*) n FROM orders').get()).toEqual({ n: 0 });
  });

  it('la restricción de la tabla frena una venta simultánea', async () => {
    await recordMovement(db, { productId: 'miel', type: 'entrada', qty: 1 });
    // Simula otra venta que se coló entre la verificación y la escritura.
    const p = order([{ id: 'miel', quantity: 1 }]);
    db.raw.exec("UPDATE inventory SET stock = 0 WHERE product_id = 'miel'");
    await expect(p).rejects.toMatchObject({ code: 'OUT_OF_STOCK' });
    expect(db.raw.prepare('SELECT count(*) n FROM orders').get()).toEqual({ n: 0 });
  });

  it('un pack descuenta sus componentes', async () => {
    await recordMovement(db, { productId: 'miel', type: 'entrada', qty: 3 });
    await recordMovement(db, { productId: 'stevia', type: 'entrada', qty: 5 });
    await order([{ id: 'pack', quantity: 2 }]);
    expect(await stock('miel')).toBe(1);
    expect(await stock('stevia')).toBe(1);
    const avail = computeAvailability(products, await getStockRows(db), 3);
    expect(avail.pack).toEqual({ status: 'out', qty: 0 });
    expect(avail.miel).toEqual({ status: 'low', qty: 1 });
    expect(avail.sal).toBeUndefined();
  });

  it('cancelar devuelve exactamente lo vendido, una sola vez', async () => {
    await recordMovement(db, { productId: 'miel', type: 'entrada', qty: 3 });
    const o = await order([{ id: 'miel', quantity: 2 }]);
    await setOrderStatus(db, o.code, 'cancelled', { note: 'cliente desistió' });
    expect(await stock('miel')).toBe(3);
    await expect(setOrderStatus(db, o.code, 'cancelled')).rejects.toMatchObject({ code: 'INVALID_TRANSITION' });
    expect(await stock('miel')).toBe(3);
  });

  it('respeta las transiciones de estado', async () => {
    const o = await order([{ id: 'sal', quantity: 1 }]);
    await setOrderStatus(db, o.code, 'confirmed');
    await setOrderStatus(db, o.code, 'delivered');
    await expect(setOrderStatus(db, o.code, 'pending')).rejects.toMatchObject({ code: 'INVALID_TRANSITION' });
  });

  it('reenviar el mismo checkout reemplaza el pedido anterior sin duplicar stock', async () => {
    await recordMovement(db, { productId: 'miel', type: 'entrada', qty: 2 });
    const a = await order([{ id: 'miel', quantity: 2 }], { checkoutId: 'chk-12345678', phone: '911111111' });
    const b = await order([{ id: 'miel', quantity: 2 }], { checkoutId: 'chk-12345678', phone: '922222222' });
    expect(b.replacedOrderCode).toBe(a.code);
    expect((await getOrderByCode(db, a.code)).status).toBe('cancelled');
    expect(await stock('miel')).toBe(0);
  });

  it('cancela pedidos pendientes vencidos y devuelve el stock', async () => {
    await recordMovement(db, { productId: 'miel', type: 'entrada', qty: 2 });
    const o = await order([{ id: 'miel', quantity: 2 }]);
    db.raw.prepare('UPDATE orders SET created_at = ?').run(new Date(Date.now() - 80 * 3600_000).toISOString());
    expect(await expirePendingOrders(db, 72)).toEqual([o.code]);
    expect(await stock('miel')).toBe(2);
  });

  it('no cancela solos los pedidos anteriores al sistema de estados', async () => {
    const o = await order([{ id: 'sal', quantity: 1 }]);
    db.raw.prepare('UPDATE orders SET created_at = ?, auto_cancel = 0').run(new Date(Date.now() - 900 * 3600_000).toISOString());
    expect(await expirePendingOrders(db, 72)).toEqual([]);
    expect((await getOrderByCode(db, o.code)).status).toBe('pending');
  });

  it('movimientos manuales: ajuste, merma y dejar de controlar', async () => {
    await expect(recordMovement(db, { productId: 'miel', type: 'merma', qty: 1 })).rejects.toThrow();
    await recordMovement(db, { productId: 'miel', type: 'ajuste', qty: 10 });
    await recordMovement(db, { productId: 'miel', type: 'merma', qty: 2, reason: 'rotos' });
    expect(await stock('miel')).toBe(8);
    await expect(recordMovement(db, { productId: 'miel', type: 'merma', qty: 9 })).rejects.toThrow(/insuficiente/);
    await stopTracking(db, 'miel');
    expect(await stock('miel')).toBeUndefined();
  });
});

describe('límite de pedidos', () => {
  it('bloquea el mismo celular dentro del minuto salvo el mismo checkout', async () => {
    await order([{ id: 'sal', quantity: 1 }], { checkoutId: 'chk-aaaaaaaa' });
    await expect(checkRateLimit(db, { ip: null, phone: '987654321' })).rejects.toMatchObject({ code: 'RATE_LIMIT_EXCEEDED' });
    await expect(checkRateLimit(db, { ip: null, phone: '987654321', checkoutId: 'chk-aaaaaaaa' })).resolves.toBeUndefined();
  });
});

describe('modalidad de entrega', () => {
  it.each(['pickup', 'delivery'] as const)('guarda %s y confirma la lista al cliente', async (fulfillment) => {
    const created = await createOrder(db, {
      name: 'Ana', phone: '987654321', fulfillment,
      items: [{ id: 'miel', quantity: 2 }, { id: 'sal', quantity: 1 }],
    }, byId, limits);
    const row = await db.prepare('SELECT metadata FROM orders WHERE id = ?').bind(created.id).first<{ metadata: string }>();
    expect(JSON.parse(row!.metadata).fulfillment).toBe(fulfillment);
    const store = storeSchema.parse(parse(readFileSync('stores/omegasalud/store.yml', 'utf8')));
    const message = customerMessage(store, 'Ana', created);
    expect(message).toContain('2x Miel');
    expect(message).toContain('1x Sal');
    expect(message).toContain(fulfillment === 'pickup' ? 'Espera nuestro aviso' : 'costo de envío');
    if (fulfillment === 'pickup') expect(message).not.toContain('dirección');
  });
});
