/**
 * Índice del buscador, generado en el build. Solo lo descarga la página /buscar.
 * Miniaturas WebP de 160 px para que los resultados no pesen.
 */
import type { APIRoute } from 'astro';
import { getImage } from 'astro:assets';
import { getCardImage, getCategories, getProducts, groupVariants, productUrl } from '../lib/catalog';
import { toSearchDoc } from '../lib/search';

export const prerender = true;

const images = import.meta.glob<{ default: ImageMetadata }>(
  '/stores/*/public/images/uploads/*.{png,jpg,jpeg,gif,webp,avif}',
  { eager: true },
);
const storeUploads = `/stores/${import.meta.env.STORE}/public/images/uploads/`;

async function thumb(src: string): Promise<string> {
  const meta = src.startsWith('/images/uploads/') ? images[storeUploads + src.slice('/images/uploads/'.length)] : undefined;
  if (!meta) return src;
  return (await getImage({ src: meta.default, width: 160, format: 'webp', quality: 70 })).src;
}

export const GET: APIRoute = async () => {
  const categoryNames = Object.fromEntries((await getCategories()).map((c) => [c.id, c.name]));
  const groups = groupVariants(await getProducts());
  const docs = await Promise.all(
    groups.map(async (g) =>
      toSearchDoc(g, { categoryNames, url: productUrl(g.product), image: await thumb(getCardImage(g.product).src) }),
    ),
  );
  return new Response(JSON.stringify(docs), { headers: { 'Content-Type': 'application/json' } });
};
