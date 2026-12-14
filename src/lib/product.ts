/** Nombre y variantes de un producto. Sin dependencias de Astro: lo usan la web, el servidor y las pruebas. */
import type { Product } from './schemas';

/** Nombre que identifica marca y presentación exactas (carrito, pedidos, WhatsApp, stock). */
export function fullName(p: Pick<Product, 'name' | 'brand' | 'presentation' | 'variantName'>): string {
  const size = p.variantName || p.presentation;
  const name = p.brand && !p.name.includes(p.brand) ? `${p.name} ${p.brand}` : p.name;
  return size ? `${name} (${size})` : name;
}

/** Presentaciones del mismo producto (incluido él), de menor a mayor precio. */
export function variantsOf(product: Product, all: Product[]): Product[] {
  if (!product.variantId) return [product];
  return all.filter((p) => p.variantId === product.variantId).sort((a, b) => a.price - b.price);
}

/** Para listados: una sola tarjeta por grupo de variantes (la más barata), en la posición de la primera. */
export function groupVariants(products: Product[]): { product: Product; variants: Product[] }[] {
  const seen = new Set<string>();
  const groups: { product: Product; variants: Product[] }[] = [];
  for (const p of products) {
    if (p.variantId) {
      if (seen.has(p.variantId)) continue;
      seen.add(p.variantId);
    }
    const variants = variantsOf(p, products);
    groups.push({ product: variants[0], variants });
  }
  return groups;
}

/**
 * «También te podría interesar»: hasta `limit` grupos, sin el del producto actual.
 * Primero los de su misma categoría; si no alcanzan, los destacados y luego el resto
 * del catálogo, para que la sección nunca quede vacía o a medias.
 */
export function relatedGroups(
  product: Product,
  products: Product[],
  featured: string[] = [],
  limit = 4,
): { product: Product; variants: Product[] }[] {
  const groups = groupVariants(products).filter((g) => !g.variants.some((v) => v.id === product.id));
  const sameCategory = groups.filter((g) => g.product.categories.some((c) => product.categories.includes(c)));
  const featuredGroups = featured.flatMap((id) => groups.filter((g) => g.variants.some((v) => v.id === id)));
  const out: typeof groups = [];
  for (const g of [...sameCategory, ...featuredGroups, ...groups]) {
    if (out.length === limit) break;
    if (!out.includes(g)) out.push(g);
  }
  return out;
}
