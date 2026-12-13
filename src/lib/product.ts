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
