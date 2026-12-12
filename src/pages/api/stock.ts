import type { APIRoute } from 'astro';
export const prerender = false;

import { store } from '../../lib/store';
import { json } from '../../server/http';
import { productMap, storeEnv } from '../../server/context';
import { computeAvailability, getStockRows } from '../../server/inventory';

/** Disponibilidad pública. Solo aparecen productos que controlan stock; el resto está siempre disponible. */
export const GET: APIRoute = async () => {
  const { products } = await productMap();
  const avail = computeAvailability(products, await getStockRows(storeEnv.STORE_DB), store.inventory.lowStockThreshold);
  // Al público no se le muestra la cantidad exacta salvo cuando quedan pocas.
  const pub = Object.fromEntries(
    Object.entries(avail).map(([id, a]) => [id, a.status === 'low' ? a : { status: a.status }]),
  );
  return json({ products: pub }, 200, { 'Cache-Control': 'public, max-age=30' });
};
