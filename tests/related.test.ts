import { describe, expect, it } from 'vitest';
import { relatedGroups } from '../src/lib/product';
import type { Product } from '../src/lib/schemas';

const base = {
  brand: '', presentation: '', description: 'x', properties: [], tags: [], active: true, order: 0,
  productImages: { main: { src: '/a.png', alt: 'a' }, gallery: [] },
};
const p = (x: Partial<Product> & { id: string; categories: string[] }) =>
  ({ ...base, name: x.id, price: 10, ...x }) as Product;

const catalog = [
  p({ id: 'agua-330', variantId: 'agua', categories: ['bebidas'] }),
  p({ id: 'agua-1l', variantId: 'agua', categories: ['bebidas'], price: 20 }),
  p({ id: 'oliva', categories: ['aceites'] }),
  p({ id: 'coco', categories: ['aceites'] }),
  p({ id: 'palta', categories: ['aceites'] }),
  p({ id: 'miel', categories: ['miel'] }),
  p({ id: 'atun', categories: ['conservas'] }),
];
const ids = (gs: { product: Product }[]) => gs.map((g) => g.product.id);

describe('relatedGroups', () => {
  it('prefiere la misma categoría y no repite el producto ni sus presentaciones', () => {
    expect(ids(relatedGroups(catalog[2], catalog, [], 2))).toEqual(['coco', 'palta']);
  });

  it('completa con destacados y luego con el catálogo cuando la categoría no alcanza', () => {
    const r = relatedGroups(catalog[0], catalog, ['atun', 'miel']);
    expect(ids(r)).toEqual(['atun', 'miel', 'oliva', 'coco']);
    expect(ids(r)).not.toContain('agua-330');
  });

  it('no repite un destacado que ya salió por categoría', () => {
    expect(ids(relatedGroups(catalog[3], catalog, ['oliva', 'atun']))).toEqual(['oliva', 'palta', 'atun', 'agua-330']);
  });
});
