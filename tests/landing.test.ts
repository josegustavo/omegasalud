import { describe, expect, it } from 'vitest';
import { buildLineup, centsPer100, landingErrors } from '../src/lib/landing';
import type { Landing, Product } from '../src/lib/schemas';

const base = {
  brand: '', presentation: '', description: 'x', properties: [], tags: [], categories: ['aceites'], active: true, order: 0,
  productImages: { main: { src: '/a.png', alt: 'a' }, gallery: [] },
};
const products = [
  { ...base, id: 'chico', name: 'Oliva 250', price: 24.5 },
  { ...base, id: 'litro', name: 'Oliva 1 L', price: 54.9 },
  { ...base, id: 'oculto', name: 'Oliva 750', price: 51.5, active: false },
] as Product[];

const landing = (lineup: string[], extra: Partial<Landing> = {}): Landing =>
  ({
    id: 'oliva',
    hero: { products: ['chico'] },
    uses: { items: [{ product: 'chico' }, { product: 'litro' }] },
    kinds: { items: [{ products: ['chico', 'oculto'] }] },
    lineup: { items: lineup.map((product) => ({ product, ml: product === 'litro' ? 1000 : product === 'oculto' ? 750 : 250, height: 1 })) },
    ...extra,
  }) as unknown as Landing;

describe('landings', () => {
  it('precio por 100 ml en céntimos', () => {
    expect(centsPer100(24.5, 250)).toBe(980);
    expect(centsPer100(34.5, 360)).toBe(958);
  });

  it('compara solo envases con la misma unidad', () => {
    const page = landing([]);
    page.lineup.items = [
      { product: 'chico', g: 500, height: 1 },
      { product: 'litro', g: 1000, height: 1 },
      { product: 'oculto', ml: 2000, height: 1 },
    ];
    const items = buildLineup(page, products);
    expect(items.map(i => [i.unit, i.per100, i.best])).toEqual([
      ['g', 490, true], ['g', 549, false], ['ml', 258, false],
    ]);
  });

  it('marca el que más rinde y deja fuera lo que no está a la venta', () => {
    const visible = products.filter((p) => p.active);
    const items = buildLineup(landing(['chico', 'oculto', 'litro']), visible);
    expect(items.map((i) => [i.product.id, i.per100, i.best])).toEqual([
      ['chico', 980, false],
      ['litro', 549, true],
    ]);
  });

  it('un producto oculto en la lista no rompe el build; uno inexistente sí', () => {
    expect(landingErrors(landing(['chico', 'oculto']), products)).toEqual([]);
    expect(landingErrors(landing(['chico', 'olvia']), products)).toEqual(['oliva (lineup): producto "olvia" no existe']);
  });

  it('lo que se recomienda tiene que estar a la venta', () => {
    const l = landing(['chico'], { hero: { products: ['oculto'] } } as Partial<Landing>);
    expect(landingErrors(l, products)).toEqual(['oliva (hero): "oculto" está oculto (active: false)']);
  });
});
