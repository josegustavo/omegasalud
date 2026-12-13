import { describe, expect, it } from 'vitest';
import MiniSearch from 'minisearch';
import { normalize, runSearch, searchConfig, synonymMap, toSearchDoc, type SearchDoc } from '../src/lib/search';
import type { Product } from '../src/lib/schemas';

const base = {
  brand: '', presentation: '', description: 'x', properties: [], tags: [], categories: ['aceites'], active: true, order: 0,
  productImages: { main: { src: '/a.png', alt: 'a' }, gallery: [] },
};
const p = (x: Partial<Product> & { id: string; name: string; price: number }) => ({ ...base, ...x }) as Product;

const ctx = { categoryNames: { aceites: 'Aceites Naturales', endulzantes: 'Endulzantes' }, url: '/x', image: '/x.webp' };
const doc = (product: Product, variants = [product]) => toSearchDoc({ product, variants }, { ...ctx, url: `/${product.id}` });

const docs: SearchDoc[] = [
  doc(p({ id: 'ajonjoli', name: 'Aceite de Ajonjolí Tostado', price: 20, description: 'Para saltados y wok.' })),
  doc(
    p({ id: 'coco-100', name: 'Aceite de Coco Orgánico', price: 15, variantName: '100 ml', tags: ['Vegano'] }),
    [
      p({ id: 'coco-100', name: 'Aceite de Coco Orgánico', price: 15, variantName: '100 ml' }),
      p({ id: 'coco-350', name: 'Aceite de Coco Orgánico', price: 35, variantName: '350 ml' }),
    ],
  ),
  doc(p({ id: 'stevia', name: 'Stevia Líquida', price: 18, categories: ['endulzantes'], description: 'Endulza sin calorías.' })),
  doc(p({ id: 'kion', name: 'Jengibre (Kión) en Polvo', price: 12, categories: ['endulzantes'] })),
  doc(p({ id: 'miel', name: 'Miel de Abeja', brand: 'Oxapampa', price: 25, categories: ['endulzantes'] })),
];

const synonyms = [['ajonjolí', 'sésamo'], ['kión', 'jengibre'], ['stevia', 'estevia']];
const index = new MiniSearch<SearchDoc>(searchConfig(synonyms));
index.addAll(docs);
const ids = (q: string) => runSearch(index, q).map((r) => r.id);

describe('normalize', () => {
  it('quita tildes y mayúsculas, conserva la ñ', () => {
    expect(normalize('Ajonjolí KIÓN')).toBe('ajonjoli kion');
    expect(normalize('Piña')).toBe('piña');
  });
});

describe('synonymMap', () => {
  it('relaciona todas las palabras del grupo', () => {
    expect(synonymMap([['a', 'b', 'c']]).get('b')).toEqual(['a', 'c']);
  });
});

describe('toSearchDoc', () => {
  it('una tarjeta por grupo, con todas las medidas y el precio más bajo', () => {
    const coco = docs[1];
    expect(coco.sizes).toBe('100 ml · 350 ml');
    expect(coco.price).toBe(15);
    expect(coco.from).toBe(true);
    expect(coco.categories).toBe('Aceites Naturales');
  });
});

describe('buscar', () => {
  it('sin tildes', () => expect(ids('ajonjoli')[0]).toBe('ajonjoli'));
  it('por sinónimo', () => {
    expect(ids('sesamo')[0]).toBe('ajonjoli');
    expect(ids('kion')).toContain('kion');
    expect(ids('jengibre')).toContain('kion');
  });
  it('mientras se escribe (prefijo)', () => expect(ids('ace')).toEqual(expect.arrayContaining(['ajonjoli', 'coco-100'])));
  it('con errores de tipeo', () => {
    expect(ids('aseite coco')[0]).toBe('coco-100');
    expect(ids('stebia')[0]).toBe('stevia');
  });
  it('varias palabras: todas deben coincidir', () => expect(ids('aceite coco')).toEqual(['coco-100']));
  it('por medida de otra variante', () => expect(ids('350 ml')[0]).toBe('coco-100'));
  it('por categoría y marca', () => {
    expect(ids('endulzantes')).toEqual(expect.arrayContaining(['stevia', 'kion', 'miel']));
    expect(ids('oxapampa')).toEqual(['miel']);
  });
  it('si ninguna combinación coincide, busca con cualquier palabra', () => expect(ids('miel xyzw')).toEqual(['miel']));
  it('ignora palabras vacías y consultas en blanco', () => {
    expect(ids('aceite de coco')).toEqual(['coco-100']);
    expect(ids('   ')).toEqual([]);
  });
});
