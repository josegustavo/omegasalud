/** Lógica de las landings. Sin dependencias de Astro para poder probarla. */
import type { Landing, Product } from './schemas';
import { toCents } from './money';

/** Céntimos por cada 100 ml. */
export const centsPer100ml = (price: number, ml: number): number => Math.round((toCents(price) * 100) / ml);

export type LineupItem = { product: Product; ml: number; height: number; per100: number; best: boolean };

/** Productos a la venta de la landing, con su precio por 100 ml; `best` marca el que más rinde. */
export function buildLineup(landing: Landing, products: Product[]): LineupItem[] {
  const items = landing.lineup.items.flatMap(({ product: id, ml, height }) => {
    const product = products.find((p) => p.id === id);
    return product ? [{ product, ml, height, per100: centsPer100ml(product.price, ml), best: false }] : [];
  });
  const min = Math.min(...items.map((i) => i.per100));
  if (items.length > 1) for (const i of items) i.best = i.per100 === min;
  return items;
}

/**
 * Ids mal escritos o usados donde el producto debe estar a la venta.
 * En `lineup` y `kinds` un producto oculto se omite solo: aparece al activarlo.
 */
export function landingErrors(landing: Landing, all: Product[]): string[] {
  const byId = new Map(all.map((p) => [p.id, p]));
  const errors: string[] = [];
  const check = (id: string, where: string, mustBeActive: boolean) => {
    const p = byId.get(id);
    if (!p) errors.push(`${landing.id} (${where}): producto "${id}" no existe`);
    else if (mustBeActive && !p.active) errors.push(`${landing.id} (${where}): "${id}" está oculto (active: false)`);
  };
  landing.hero.products.forEach((id) => check(id, 'hero', true));
  landing.uses.items.forEach((u) => check(u.product, 'uses', true));
  landing.kinds.items.forEach((k) => k.products.forEach((id) => check(id, 'kinds', false)));
  landing.lineup.items.forEach((i) => check(i.product, 'lineup', false));
  if (!landing.lineup.items.some((i) => byId.get(i.product)?.active)) errors.push(`${landing.id} (lineup): ningún producto a la venta`);
  return errors;
}
