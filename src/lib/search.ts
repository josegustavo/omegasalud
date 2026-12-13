/**
 * Buscador del catálogo. Sin dependencias de Astro: lo usan el índice (build),
 * la página /buscar (navegador) y las pruebas.
 *
 * El índice es un JSON estático (/buscar.json) que solo descarga la página /buscar;
 * el resto de páginas no carga nada extra.
 */
import type { Options, SearchOptions } from 'minisearch';
import type { Product } from './schemas';

/** Lo que el navegador recibe por cada tarjeta (un grupo de variantes = una tarjeta). */
export type SearchDoc = {
  id: string;
  name: string;
  brand: string;
  sizes: string;
  categories: string;
  tags: string;
  text: string;
  url: string;
  image: string;
  /** Solo para mostrar: el pedido se calcula en el servidor. */
  price: number;
  /** true = hay varias presentaciones y `price` es la más barata. */
  from: boolean;
};

/** Minúsculas y sin tildes: «Ajonjolí» = «ajonjoli». La ñ se conserva. */
export function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/ñ/g, '\u0000')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\u0000/g, 'ñ');
}

const STOPWORDS = new Set(['de', 'del', 'la', 'el', 'los', 'las', 'con', 'para', 'y', 'en', 'a', 'al', 'por', 'un', 'una']);

/** Grupos de sinónimos (store.yml → search.synonyms) a un mapa palabra → otras palabras. */
export function synonymMap(groups: string[][]): Map<string, string[]> {
  const map = new Map<string, string[]>();
  for (const group of groups) {
    const words = group.map(normalize);
    for (const w of words) map.set(w, [...new Set([...(map.get(w) ?? []), ...words.filter((x) => x !== w)])]);
  }
  return map;
}

/** Opciones de MiniSearch. Los sinónimos se agregan al indexar, así la consulta queda simple. */
export function searchConfig(synonyms: string[][] = []): Options<SearchDoc> {
  const syn = synonymMap(synonyms);
  const clean = (term: string) => {
    const t = normalize(term);
    return t && !STOPWORDS.has(t) ? t : null;
  };
  const searchOptions: SearchOptions = {
    boost: { name: 4, brand: 2, categories: 2, sizes: 1.5, tags: 1.5 },
    prefix: true,
    fuzzy: (term) => (term.length > 4 ? 0.2 : term.length > 3 ? 1 : false),
    combineWith: 'AND',
    processTerm: clean,
  };
  return {
    idField: 'id',
    fields: ['name', 'brand', 'sizes', 'categories', 'tags', 'text'],
    storeFields: ['name', 'brand', 'sizes', 'url', 'image', 'price', 'from'],
    processTerm: (term) => {
      const t = clean(term);
      if (!t) return null;
      const extra = syn.get(t);
      return extra ? [t, ...extra] : t;
    },
    searchOptions,
  };
}

/** Un documento por tarjeta: el producto más barato del grupo, con las medidas de todas sus variantes. */
export function toSearchDoc(
  group: { product: Product; variants: Product[] },
  ctx: { categoryNames: Record<string, string>; url: string; image: string },
): SearchDoc {
  const { product: p, variants } = group;
  const sizes = [...new Set(variants.map((v) => v.variantName || v.presentation).filter(Boolean))];
  return {
    id: p.id,
    name: p.name,
    brand: p.brand,
    sizes: sizes.join(' · '),
    categories: p.categories.map((c) => ctx.categoryNames[c] ?? c).join(' '),
    tags: p.tags.join(' '),
    text: [...new Set([p.description, ...p.properties, ...variants.flatMap((v) => [v.container ?? '', v.presentation])])]
      .filter(Boolean)
      .join(' '),
    url: ctx.url,
    image: ctx.image,
    price: Math.min(...variants.map((v) => v.price)),
    from: variants.length > 1 && new Set(variants.map((v) => v.price)).size > 1,
  };
}

/** Busca con todas las palabras; si no hay nada, con cualquiera de ellas. */
export function runSearch<T extends { search: (q: string, o?: SearchOptions) => R[] }, R>(index: T, query: string): R[] {
  const q = query.trim();
  if (!q) return [];
  const all = index.search(q);
  return all.length ? all : index.search(q, { combineWith: 'OR' });
}
