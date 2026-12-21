/**
 * Esquemas del contenido de una tienda (stores/<tienda>/).
 * Se validan al compilar: un YAML mal escrito rompe el build, no la web.
 */
import { z } from 'astro/zod';

export const imageSchema = z.object({
  src: z.string().min(1),
  alt: z.string().min(1),
  title: z.string().optional(),
  /** Tipo de foto de galería (docs/IMAGENES.md): uso en casa o detalle del envase. */
  kind: z.enum(['uso', 'detalle']).optional(),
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
      /** Producto solo, fondo transparente, encuadre único (fotos.mjs normalizar). Carrito, landing, ficha. */
      main: imageSchema,
      /** Escena de la tarjeta: el producto real con su materia prima (fotos.mjs escena). Listados. */
      card: imageSchema.optional(),
      /** Fondo sin envase para tarjetas con movimiento independiente. */
      cardBackground: z.string().trim().min(1).optional(),
      mainDecorated: imageSchema.optional(),
      gallery: z.array(imageSchema).default([]),
      social: imageSchema.optional(),
    }),
    description: z.string().min(1),
    origin: z.object({
      title: z.string().trim().min(1),
      text: z.string().trim().min(1),
      image: imageSchema.optional(),
    }).optional(),
    properties: z.array(z.string()).default([]),
    /** «¿Qué es?» (markdown): qué es el producto, en palabras simples. Solo si no es un producto conocido por todos. */
    about: z.string().optional(),
    categories: z.array(z.string()).min(1),
    tags: z.array(z.string()).default([]),
    benefits: z.string().optional(),
    usage: z.string().optional(),
    video: z.string().optional(),
    /** Mismo variantId = mismo producto en otra presentación; en los listados sale una sola tarjeta. */
    variantId: z.string().optional(),
    /** Texto corto de la presentación: «350 ml», «1 kg». */
    variantName: z.string().optional(),
    /** Material del envase. El mismo tamaño en otro envase es otro producto, con otro precio. */
    container: z.enum(['vidrio', 'plástico', 'lata', 'bolsa', 'caja', 'cartón']).optional(),
    /** Código de barras (EAN) del envase. */
    ean: z.string().regex(/^\d{8,14}$/).optional(),
    /** Orden en los listados (menor primero). */
    order: z.number().default(100),
    /**
     * De dónde salió el precio. Uso interno: no se muestra en la web.
     * `npm run precios` compara estos datos con el precio de venta.
     */
    reference: z
      .object({
        source: z.string().min(1),
        type: z.enum(['fabricante', 'tienda']),
        url: z.url(),
        price: z.number().positive(),
        checked: z.coerce.date(),
        /** Precio del mismo producto en un supermercado: tope para no quedar más caros. */
        market: z.number().positive().optional(),
        marketUrl: z.url().optional(),
        /** true = precio indirecto o antiguo: hay que confirmarlo antes de vender. */
        confirm: z.boolean().optional(),
      })
      .optional(),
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
  tone: z.enum(['emerald', 'aqua', 'olive']).default('emerald'),
  /** Centro horizontal (% del ancho), tamaño y margen inferior (% del alto de la escena). */
  products: z.array(z.object({
    id: z.string().min(1),
    x: z.number().min(0).max(100),
    size: z.number().positive().max(100),
    floor: z.number().min(0).max(100),
  }).refine(p => p.floor + p.size * 0.88 <= 100, 'El envase sobresale por arriba')).default([]),
  title: z.string(),
  description: z.string().default(''),
  buttonText: z.string().default('Ver más'),
  link: z.string(),
  bgClass: z.string().default(''),
  image: z.string(),
  order: z.number().default(0),
});

/**
 * Tarjeta de la portada que lleva a una categoría: stores/<tienda>/content/promotions/*.yml.
 * Muestra de 1 a 3 envases del catálogo (`products`, por id) o, sin ellos, una imagen suelta.
 * `tone` usa los colores del tema, así combina con el logo y con el modo oscuro.
 */
export const promotionSchema = z.object({
  title: z.string().min(1),
  /** Rótulo pequeño sobre el título («Sales y condimentos»). */
  subtitle: z.string().default(''),
  /** Línea corta bajo el título. Solo nombra productos o usos ya escritos en sus fichas. */
  text: z.string().default(''),
  buttonText: z.string().default('Ver más'),
  link: z.string(),
  products: z.array(z.string().min(1)).max(3).default([]),
  image: z.string().optional(),
  tone: z.enum(['primary', 'secondary', 'accent']).default('primary'),
  order: z.number().default(0),
}).refine((p) => p.products.length > 0 || p.image, 'Indica `products` o `image`');

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'color en formato #rrggbb');

/**
 * Landing de un grupo de productos: stores/<tienda>/content/landings/<slug>.yml → /<slug>.
 * Los precios nunca se escriben aquí: salen del catálogo.
 */
export const landingSchema = z.object({
  category: z.string().optional(),
  /** Nombre corto: enlaces y migas («Aceite de oliva»). */
  name: z.string().min(1),
  seo: z.object({ title: z.string().min(1), description: z.string().min(1), image: z.string().min(1) }),
  /** Fondo del hero, texto, fondo claro y sección oscura; `thread` es el hilo que baja por la página. */
  theme: z.object({ ground: hex, ink: hex, paper: hex, deep: hex, thread: hex, threadEdge: hex, threadLight: hex }),
  hero: z.object({
    title: z.string().min(1),
    text: z.string().min(1),
    button: z.string().min(1),
    /** Ids de producto, de izquierda a derecha. */
    products: z.array(z.string()).min(1).max(3),
    /** PNG transparente que se mece sobre el hero y proyecta sombra. */
    decoration: z.string().optional(),
    cover: imageSchema.optional(),
  }),
  uses: z.object({
    title: z.string().min(1),
    items: z
      .array(
        z.object({
          name: z.string().min(1),
          title: z.string().min(1),
          text: z.string().min(1),
          image: imageSchema,
          product: z.string(),
          reason: z.string().min(1),
        }),
      )
      .min(2)
      .max(4),
  }),
  kinds: z.object({
    title: z.string().min(1),
    text: z.string().default(''),
    items: z
      .array(
        z.object({
          name: z.string().min(1),
          color: hex,
          facts: z.array(z.object({ label: z.string(), value: z.string() })).min(1),
          products: z.array(z.string()).min(1),
        }),
      )
      .min(2)
      .max(4),
  }),
  lineup: z.object({
    title: z.string().min(1),
    text: z.string().default(''),
    /** Cantidad total en gramos o mililitros. `height`: alto relativo de la foto (1 = la más alta). */
    items: z
      .array(z.object({
        product: z.string(),
        ml: z.number().positive().optional(),
        g: z.number().positive().optional(),
        height: z.number().min(0.3).max(1).default(1),
      }).refine(i => (i.g == null) !== (i.ml == null), 'Indica solo una cantidad, en g o ml'))
      .min(1),
  }),
  finale: z.object({ title: z.string().min(1), text: z.string().default(''), button: z.string().min(1), image: imageSchema }),
  buying: z.object({ title: z.string().min(1), steps: z.array(z.object({ title: z.string(), text: z.string() })).min(2).max(4) }),
  faq: z.array(z.object({ q: z.string().min(1), a: z.string().min(1) })).default([]),
  note: z.string().default(''),
  active: z.boolean().default(true),
});

export const storeSchema = z.object({
  name: z.string(),
  shortName: z.string(),
  tagline: z.string().default(''),
  localDelivery: z.object({
    freeFrom: z.number().nonnegative(),
    pickupInstructions: z.string().min(1),
  }).optional(),
  pickup: z.object({
    title: z.string().min(1),
    text: z.string().min(1),
    banner: z.string().min(1),
  }).optional(),
  /**
   * Franja de beneficios bajo la portada (hasta 4). Solo promesas que la tienda cumple siempre.
   * `link: whatsapp` abre el chat de la tienda; cualquier otro valor es una ruta o URL.
   */
  benefits: z.array(z.object({
    icon: z.enum(['pago', 'envio', 'tiempo', 'whatsapp', 'recojo']),
    title: z.string().min(1),
    text: z.string().default(''),
    link: z.string().optional(),
  })).max(4).default([]),
  /** Ids de productos para la sección «Destacados», al inicio del catálogo de la portada. */
  featured: z.array(z.string().min(1)).max(8).default([]),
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
  pricing: z
    .object({
      /** Recargo sobre el precio web del fabricante (ganancia + envío gratis). 0.15 = 15 %. */
      markup: z.number().nonnegative().default(0.15),
    })
    .prefault({}),
  inventory: z
    .object({ lowStockThreshold: z.number().int().nonnegative().default(3) })
    .prefault({}),
  search: z
    .object({
      /** Palabras que significan lo mismo para quien busca: [[ajonjolí, sésamo], [kión, jengibre]]. */
      synonyms: z.array(z.array(z.string().min(1)).min(2)).default([]),
    })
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
  messages: z.object({
    orderConfirmation: z.string(),
    /** Segundo mensaje tras el pedido, a quien aún no mandó su ubicación. {name} */
    askLocation: z.string(),
    /** Segundo mensaje a quien ya la mandó antes. {name} {location} */
    confirmLocation: z.string(),
  }),
});

export type Product = z.infer<typeof productSchema> & { id: string };
export type ProductImage = z.infer<typeof imageSchema>;
export type Category = z.infer<typeof categorySchema> & { id: string };
export type Landing = z.infer<typeof landingSchema> & { id: string };
export type StoreConfig = z.infer<typeof storeSchema>;
