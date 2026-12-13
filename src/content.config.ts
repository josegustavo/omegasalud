import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { categorySchema, heroSchema, landingSchema, productSchema, promotionSchema } from './lib/schemas';
import { storeDir } from '../store.config.mjs';

const content = (folder: string) =>
  glob({ pattern: '*.{yml,yaml}', base: `${storeDir}/content/${folder}` });

export const collections = {
  products: defineCollection({ loader: content('products'), schema: productSchema }),
  categories: defineCollection({ loader: content('categories'), schema: categorySchema }),
  hero: defineCollection({ loader: content('hero'), schema: heroSchema }),
  landings: defineCollection({ loader: content('landings'), schema: landingSchema }),
  promotions: defineCollection({ loader: content('promotions'), schema: promotionSchema }),
};
