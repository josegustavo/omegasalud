/**
 * Esquemas del contenido de una tienda (stores/<tienda>/).
 * Se validan al compilar: un YAML mal escrito rompe el build, no la web.
 */
import { z } from 'astro/zod';

export const imageSchema = z.object({
  src: z.string().min(1),
  alt: z.string().min(1),
  title: z.string().optional(),
});

export const productSchema = z
  .object({
    name: z.string().min(1),
    brand: z.string().default(''),
    presentation: z.string().default(''),
    /** Precio de venta en la moneda de la tienda (p. ej. 32.9 = S/ 32.90). */
    price: z.number().positive(),
    /** Precio anterior (tachado). 0 o vacío = sin descuento. */
    originalPrice: z.preprocess((v) => (v === 0 || v === null || v === '' ? undefined : v), z.number().positive().optional()),
    productImages: z.object({
      main: imageSchema,
      mainDecorated: imageSchema.optional(),
      gallery: z.array(imageSchema).default([]),
      social: imageSchema.optional(),
    }),
    description: z.string().min(1),
    properties: z.array(z.string()).default([]),
    categories: z.array(z.string()).min(1),
    tags: z.array(z.string()).default([]),
    benefits: z.string().optional(),
    usage: z.string().optional(),
    video: z.string().optional(),
    variantId: z.string().optional(),
    variantName: z.string().optional(),
    /** false = oculto en la web y no se puede pedir. */
    active: z.boolean().default(true),
    /**
     * Si el producto es un pack: sus componentes. Vender un pack descuenta
     * el stock de cada componente; el pack no tiene stock propio.
     */
    pack: z
      .array(z.object({ product: z.string(), qty: z.number().int().positive() }))
      .min(1)
      .optional(),
  })
  .refine((p) => !p.originalPrice || p.originalPrice > p.price, {
    message: 'originalPrice debe ser mayor que price',
    path: ['originalPrice'],
  });

export const categorySchema = z.object({
  name: z.string().min(1),
  icon: z.string().default(''),
  order: z.number().default(0),
});

export const heroSchema = z.object({
  title: z.string(),
  description: z.string().default(''),
  buttonText: z.string().default('Ver más'),
  link: z.string(),
  bgClass: z.string().default(''),
  image: z.string(),
  order: z.number().default(0),
});

export const promotionSchema = z.object({
  title: z.string(),
  subtitle: z.string().default(''),
  buttonText: z.string().default('Ver más'),
  link: z.string(),
  image: z.string(),
  color: z.enum(['orange', 'yellow', 'red', 'green', 'blue', 'purple']).default('green'),
  order: z.number().default(0),
});

export const storeSchema = z.object({
  name: z.string(),
  shortName: z.string(),
  tagline: z.string().default(''),
  description: z.string().default(''),
  url: z.url(),
  logo: z.string(),
  lang: z.string().default('es'),
  theme: z.string().default('emerald'),
  darkTheme: z.string().default('dracula'),
  seo: z.object({
    defaultTitle: z.string(),
    defaultDescription: z.string(),
    socialImage: z.string(),
  }),
  address: z.object({
    street: z.string(),
    city: z.string(),
    region: z.string(),
    postalCode: z.string(),
    country: z.string().length(2),
  }),
  contact: z.object({
    phone: z.string().default(''),
    whatsapp: z.string().default(''),
    email: z.string().default(''),
  }),
  social: z
    .object({
      facebook: z.string().default(''),
      instagram: z.string().default(''),
      twitter: z.string().default(''),
    })
    .default({ facebook: '', instagram: '', twitter: '' }),
  commerce: z.object({
    currency: z.string().length(3),
    currencySymbol: z.string(),
    locale: z.string(),
    dialCode: z.string().regex(/^\d{1,4}$/),
    mobilePattern: z.string(),
    mobilePlaceholder: z.string().default(''),
  }),
  orders: z
    .object({
      autoCancelHours: z.number().int().positive().nullable().default(72),
      maxItemsPerOrder: z.number().int().positive().default(30),
      maxQuantityPerItem: z.number().int().positive().default(50),
    })
    .prefault({}),
  inventory: z
    .object({ lowStockThreshold: z.number().int().nonnegative().default(3) })
    .prefault({}),
  notifications: z
    .object({
      ownerWhatsapp: z.string().default(''),
      newOrder: z.boolean().default(true),
      lowStock: z.boolean().default(true),
      dailySummary: z.boolean().default(true),
      /** Hora (UTC) del resumen diario. 13 UTC = 8:00 en Lima. */
      dailySummaryHourUtc: z.number().int().min(0).max(23).default(13),
    })
    .prefault({}),
  messages: z.object({ orderConfirmation: z.string() }),
});

export type Product = z.infer<typeof productSchema> & { id: string };
export type ProductImage = z.infer<typeof imageSchema>;
export type Category = z.infer<typeof categorySchema> & { id: string };
export type StoreConfig = z.infer<typeof storeSchema>;
