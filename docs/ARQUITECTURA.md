# Arquitectura — tiendas (OmegaSalud y siguientes)

Actualizado: 2026-12-12. Reemplaza las propuestas v1 (Cloudflare + Decap) y v2 (Amplify + VPS + CMS).

## Decisión

Se mantiene **Cloudflare** (gratis, sin pausas por límite) y se descartan Amplify, CMS headless y MCP:
para hasta ~200 productos editados por personas que usan Claude, **YAML en git + Claude** es el CMS
más simple, versionado y revisable. Lo que cambia es la organización del código y la seguridad de pedidos.

| Pieza | Elección | Por qué |
|---|---|---|
| Hosting | Cloudflare **Workers** + assets estáticos | El adaptador de Astro 7 ya no soporta Pages. CLI `cf` (reemplaza wrangler). |
| Web | Astro 7, catálogo 100 % pre-renderizado | Rápido y casi sin cómputo; solo `/api/*` corre en el Worker. |
| Contenido | YAML en `stores/<t>/` validado con esquemas zod | Un error de contenido rompe el build, no la web. |
| Base de datos | D1 (SQLite) | Pedidos, clientes, stock, historial. |
| WhatsApp | Evolution API en el **VPS** | Necesita un servidor encendido; es lo único fuera de Cloudflare. |
| Edición | Claude + skill `tienda` + `npm run admin` | Contenido por PR; stock/pedidos por API con token. |
| Tareas | Cron del Worker (cada hora) | Cancela pendientes vencidos; resumen diario. Sin depender del VPS. |

## Estructura

```
stores/<tienda>/        store.yml · content/{products,categories,hero,promotions} · pages/ · public/ · cloudflare.json
stores/_plantilla/      base para `npm run nueva-tienda`
src/lib/                esquemas, catálogo, config de tienda, dinero, teléfono
src/server/             pedidos, stock, notificaciones, WhatsApp (sin dependencias de Astro → con pruebas)
src/pages/api/          order (público), stock (público), admin/* (token)
src/worker.ts           fetch (Astro) + scheduled (cron)
migrations/             D1
scripts/                admin.mjs · precios.mjs · db-migrate.mjs · nueva-tienda.mjs
tests/                  pedidos y stock sobre SQLite real
```

La tienda activa la elige `STORE` (por defecto `omegasalud`): alias `@store`, `publicDir`, colecciones
y `cloudflare.config.ts` leen de `stores/$STORE`. Cada tienda = su Worker, su D1, su dominio.

## Pedidos

1. Validar celular (patrón de la tienda) y límite (3 por IP cada 5 min; 1 por celular por minuto).
2. Precios y total desde el catálogo; el navegador solo envía `{id, quantity}`.
3. En **un solo `batch`** (todo o nada): cliente, pedido, líneas (`order_items`, precio congelado), stock.
4. WhatsApp al cliente. Si el número no tiene WhatsApp → se anula el pedido y vuelve el stock.
   Si falla el servicio → el pedido queda guardado y el cliente ve el botón de WhatsApp manual.
5. En segundo plano: aviso al dueño y alerta de stock bajo.

Reintento con número corregido: el carrito manda el mismo `checkoutId`; dentro de 30 min el pedido
pendiente anterior se cancela en la misma transacción (sin duplicar pedidos ni reservar stock dos veces).

Estados: `pending → confirmed → delivered`; `pending|confirmed → cancelled`. Pendientes sin confirmar
en `orders.autoCancelHours` (72 h) se cancelan solos.

## Catálogo: presentaciones y precios

- Cada tamaño es un producto propio (precio, stock, EAN y URL); `variantId` los une. Los listados muestran una
  tarjeta por grupo y el pedido guarda el nombre con su tamaño: «Aceite de Coco Orgánico Olivos del Sur (350 ml)».
- El envase (`container`) distingue productos: 1 L en vidrio y 1 L en plástico tienen precios distintos. El build falla
  si dos variantes de un grupo se muestran con el mismo texto.
- `reference` guarda de dónde salió cada precio. No se muestra en la web. `npm run precios` compara y sugiere
  (solo informa, no cambia nada).

## Landings

Páginas de venta para un grupo de productos (`/aceite-de-oliva`): contenido en `stores/<t>/content/landings/*.yml`,
página común `src/pages/[landing].astro`, lógica probada en `src/lib/landing.ts`. No guardan precios: los leen del catálogo.
El build falla si una landing apunta a un producto que no existe o recomienda uno oculto. Movimiento con `motion`
(scroll y entradas) y CSS; con «reducir movimiento» se muestra todo quieto.

## Hoja de Google

`scripts/hoja.mjs` une la hoja «Stock y precios» con la tienda: exporta el catálogo y aplica precios, visibilidad y stock
con vista previa. La hoja es para capturar datos; la verdad sigue en los YAML (catálogo) y en D1 (stock). El costo vive solo en la hoja.

## Stock

- Solo controlan stock los productos con fila en `inventory` (la primera entrada o ajuste la crea).
  Los demás están siempre disponibles: así el cambio no dejó la tienda «agotada».
- `CHECK (stock >= 0)` en la tabla: si dos clientes compran la última unidad, el segundo lote falla entero.
- Packs (`pack:` en el YAML): sin stock propio; venderlos descuenta cada componente; disponibilidad = componente más escaso.
- Todo cambio en `inventory_movements` (entrada, venta, cancelación, ajuste, merma, devolución) con quién y por qué.
  Cancelar devuelve exactamente lo descontado por ese pedido.
- La web muestra «Agotado» / «¡Últimas N unidades!» consultando `/api/stock` al cargar (sin caché).

No incluido (a propósito): lotes y vencimientos, varios almacenes, venta sin stock por producto.
Si hacen falta, se agregan como nueva migración sin romper lo actual.

## Operación automática

| Riesgo | Qué lo cubre |
|---|---|
| Dependencias viejas | Renovate: menores se integran solas si pasa CI; mayores por PR revisado |
| Errores de contenido o código | GitHub Actions: tests + build por tienda en cada PR |
| Pedidos olvidados | Cancelación automática y resumen diario por WhatsApp al dueño |
| Stock bajo | Aviso por WhatsApp al bajar del umbral |

Pendiente fuera del repo: monitor externo de disponibilidad del Worker y de Evolution (p. ej. UptimeRobot)
y copias de seguridad de D1 (Time Travel de D1 cubre 30 días en el plan gratuito; verificar).

## Riesgos conocidos

- Evolution API depende del VPS: si cae, los pedidos entran igual pero el cliente ve el WhatsApp manual.
- El adaptador de Astro crea automáticamente un KV `SESSION` al desplegar aunque no se usa (gratis).
- El cron no se puede probar en local con esta versión de `cf`; se verificó que el build incluye el trigger.
