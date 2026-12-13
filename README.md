# Tiendas

Código común para tiendas online pequeñas: catálogo estático, carrito, pedidos por WhatsApp y stock.
Corre en **Cloudflare Workers** (plan gratuito) con **D1** como base de datos. Cada tienda vive en
`stores/<tienda>/`; hoy: `omegasalud`.

## Cómo está hecho

| Pieza | Dónde | Notas |
|---|---|---|
| Web | `src/pages`, `src/components` | Astro 7. Todo el catálogo se genera estático. |
| Contenido de cada tienda | `stores/<t>/content`, `store.yml`, `pages/`, `public/` | YAML validado al compilar (`src/lib/schemas.ts`). |
| Pedidos | `src/pages/api/order.ts` → `src/server/orders.ts` | El servidor calcula precios y total; stock y pedido en una transacción. |
| Stock | `src/server/inventory.ts` | Solo controla los productos con entradas; packs descuentan componentes. |
| WhatsApp | `src/server/whatsapp.ts`, `notify.ts` | Evolution API en el VPS. Cliente, dueño, stock bajo y resumen diario. |
| Ubicación de entrega | `src/server/location.ts`, `src/pages/api/whatsapp.ts` | La pide por WhatsApp y la recuerda. Ver [docs/WHATSAPP.md](docs/WHATSAPP.md). |
| Administración | `src/pages/api/admin/` + `npm run admin` | Token `ADMIN_TOKEN`. |
| Tareas programadas | `src/worker.ts` (cron cada hora) | Cancela pendientes vencidos, resumen diario. |
| Base de datos | `migrations/` | D1 (SQLite). |

Detalle y decisiones: [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md).

## Uso diario

```bash
npm install
npm run dev                         # http://localhost:4321 (tienda por defecto)
STORE=otra npm run dev              # otra tienda
npm test                            # pruebas de pedidos y stock
npm run build                       # valida contenido y compila
npm run admin -- ayuda              # stock y pedidos en producción
```

Primera vez en local: `cp .dev.vars.example .dev.vars` y `npm run db:migrate -- --local`.

## Publicar

```bash
npm run db:migrate                  # migraciones pendientes en D1 de producción
npm run deploy                      # compila y sube el Worker (usa .secrets)
```

`.secrets` (no se sube a git) lleva `EVOLUTION_API_TOKEN` y `ADMIN_TOKEN`, como `.dev.vars.example`.

## Tienda nueva

```bash
npm run nueva-tienda -- mitienda "Mi Tienda"
```

## Editar con Claude

La skill del repo (`.claude/skills/tienda`) explica a Claude cómo agregar productos, registrar stock y
gestionar pedidos. Los cambios de contenido van por PR; el stock y los pedidos por `npm run admin`.
