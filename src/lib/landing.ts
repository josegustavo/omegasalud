/** Lógica de las landings. Sin dependencias de Astro para poder probarla. */
import type { Landing, Product } from './schemas';
import { toCents } from './money';

export const centsPer100 = (price: number, amount: number): number => Math.round((toCents(price) * 100) / amount);

export type LineupItem = { product: Product; unit: 'ml' | 'g'; height: number; per100: number; best: boolean };

export function buildLineup(landing: Landing, products: Product[]): LineupItem[] {
  const items = landing.lineup.items.flatMap<LineupItem>(({ product: id, ml, g, height }) => {
    const product = products.find((p) => p.id === id);
    if (!product) return [];
    return [{ product, unit: g ? 'g' : 'ml', height, per100: centsPer100(product.price, g ?? ml!), best: false }];
  });
  // El peso y el volumen no son comparables entre sí.
  for (const unit of ['ml', 'g']) {
    const group = items.filter(i => i.unit === unit);
    if (group.length < 2) continue;
    const min = Math.min(...group.map(i => i.per100));
    for (const item of group) item.best = item.per100 === min;
  }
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
