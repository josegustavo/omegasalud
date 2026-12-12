/** Acceso al catálogo (colecciones de contenido) con validaciones cruzadas. */
import { getCollection } from 'astro:content';
import type { Category, Product, ProductImage } from './schemas';

export { fullName, groupVariants, variantsOf } from './product';

const PLACEHOLDER: ProductImage = { src: '/favicon.svg', alt: '' };

let cache: { products: Product[]; categories: Category[] } | undefined;

async function load() {
  if (cache) return cache;
  const products = (await getCollection('products'))
    .map((e) => ({ ...e.data, id: e.id }))
    .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name) || a.price - b.price);
  const categories = (await getCollection('categories'))
    .map((e) => ({ ...e.data, id: e.id }))
    .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));

  // Validaciones que el esquema por archivo no puede ver.
  const ids = new Set(products.map((p) => p.id));
  const catIds = new Set(categories.map((c) => c.id));
  const errors: string[] = [];
  for (const p of products) {
    for (const c of p.categories) if (!catIds.has(c)) errors.push(`${p.id}: categoría "${c}" no existe`);
    for (const item of p.pack ?? []) {
      if (!ids.has(item.product)) errors.push(`${p.id}: componente "${item.product}" no existe`);
      else if (products.find((x) => x.id === item.product)?.pack) errors.push(`${p.id}: un pack no puede contener otro pack`);
    }
  }
  // Dos variantes con el mismo texto no se distinguen en la web ni en el pedido (p. ej. 1 L vidrio y 1 L plástico).
  const labels = new Map<string, string>();
  for (const p of products.filter((x) => x.active && x.variantId)) {
    const key = `${p.variantId}|${p.variantName || p.presentation}`;
    if (labels.has(key)) errors.push(`${p.id}: misma variantName que "${labels.get(key)}"; agrega el envase o el tipo`);
    labels.set(key, p.id);
  }
  if (errors.length) throw new Error(`Catálogo inválido:\n- ${errors.join('\n- ')}`);

  cache = { products, categories };
  return cache;
}

/** Productos visibles en la web. */
export async function getProducts(): Promise<Product[]> {
  return (await load()).products.filter((p) => p.active);
}

/** Todos los productos, incluidos los inactivos (para el servidor). */
export async function getAllProducts(): Promise<Product[]> {
  return (await load()).products;
}

export async function getCategories(): Promise<Category[]> {
  const { categories } = await load();
  const used = new Set((await getProducts()).flatMap((p) => p.categories));
  return categories.filter((c) => used.has(c.id));
}

export const productUrl = (p: Pick<Product, 'id' | 'categories'>) => `/${p.categories[0]}/${p.id}`;

export const getMainImage = (p: Product): ProductImage => p.productImages.main ?? PLACEHOLDER;
export const getHeroImage = (p: Product): ProductImage => p.productImages.mainDecorated ?? getMainImage(p);
export const getSocialImage = (p: Product): ProductImage => p.productImages.social ?? getMainImage(p);
export const getProductGallery = (p: Product): ProductImage[] => [getMainImage(p), ...p.productImages.gallery];
