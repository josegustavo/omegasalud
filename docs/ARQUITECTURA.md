# Propuesta de arquitectura v2 — OmegaSalud en AWS Amplify + CMS headless con MCP

Fecha: 2026-12-12. Reemplaza la v1 (Cloudflare + Decap). Cifras verificadas en las páginas de AWS y npm
en esa fecha; ver «Fuentes» y «Qué falta verificar».

## Veredicto

- **Hosting y backend: el nuevo Amplify, plan Basic ($0/mes).** Trae Astro con SSR, **PostgreSQL serverless**,
  **Better Auth** gestionado y una API de datos compatible con PostgREST. Al llegar al límite se pausa, no cobra.
- **Contenido: Sanity** (SaaS, plan gratuito) en lugar de Decap. Tiene **servidor MCP oficial alojado**
  (`mcp.sanity.io`), editor web sin git, y CDN de imágenes (elimina `sync-images`).
- **Pedidos manejables por MCP**: la app expone su propio endpoint MCP (`/api/mcp`, con token) con
  herramientas de pedidos. Contenido por el MCP de Sanity + operación por el MCP de la tienda.
- **Todo actualizado**: Astro 5.16 → 7.5, Tailwind 4.3, daisyUI 5.8, marked 18, motion 15, Drizzle 0.45.

## Arquitectura

```
                  ┌──────────── Claude / agentes (MCP) ────────────┐
                  │                                                 │
          mcp.sanity.io (oficial)                     /api/mcp (propio, token)
                  │                                                 │
┌─────────────────▼───────┐   webhook «publicado»   ┌───────────────▼─────────────────────┐
│ Sanity (plan Free)      │ ──────────────────────▶ │ Amplify app (Astro 7, adaptador SSR) │
│ productos, categorías,  │   (rebuild en Amplify)  │  · catálogo pre-renderizado          │
│ hero, promos, páginas   │                         │  · Astro Actions: crear pedido       │
│ + CDN de imágenes       │ ◀── GROQ en build ───── │  · /admin/pedidos (Better Auth)      │
└─────────────────────────┘                         │  · /api/mcp                          │
                                                    └───────────────┬─────────────────────┘
                                                                    │ Drizzle
                                                    ┌───────────────▼─────────────────────┐
                                                    │ Amplify backend: PostgreSQL + Auth   │
                                                    │ customers · orders · order_items     │
                                                    └───────────────┬─────────────────────┘
                                                                    │ (en segundo plano)
                                                              Evolution API → WhatsApp
```

```
src/
├─ content/sanity.ts         # cliente + consultas GROQ tipadas (sanity typegen)
├─ pages/                    # catálogo estático; admin y API en SSR
├─ actions/orders.ts         # createOrder: zod, total calculado en servidor
├─ server/
│  ├─ orders/                # dominio: precios, código, estados
│  ├─ db/                    # Drizzle: schema + migraciones (Postgres)
│  ├─ notify/                # Notifier → adaptador Evolution
│  └─ mcp/                   # herramientas MCP de la tienda
studio/                      # Sanity Studio (esquemas); se despliega gratis en *.sanity.studio
```

## Por qué estas piezas

### Amplify (nuevo) — plan Basic

| Recurso (por mes) | Basic $0 | Pro $20 |
|---|---|---|
| Cómputo de hosting (builds + SSR comparten) | 5 vCPU-h, 400 GB-h memoria | 100 vCPU-h, 1.000 GB-h |
| Transferencia | 100 GB | 1 TB |
| Backend (Postgres + data API + auth) | 100 BCU-h por backend | 300 BCU-h compartidas |
| Almacenamiento de base de datos | 1 GB por backend | 10 GB |
| Apps / backends | 25 / 2 | — |

- Basic «pauses until next month» al agotar un recurso: **nunca cobra, pero la tienda se cae** si se pasa.
- Builds y SSR comparten las 5 vCPU-h: por eso el catálogo va **pre-renderizado** y solo pedidos/admin
  usan SSR. Cada rebuild por publicación en Sanity gasta cómputo: agrupar publicaciones o limitar rebuilds.
- Astro tiene «adaptador dedicado» para SSR según AWS.
- Agentes: AWS ofrece una *agent skill* de Amplify (Agent Toolkit for AWS) para Claude Code; **no** un MCP.

### CMS: comparación

| | MCP | Encaja con Amplify Basic | Coste | Nota |
|---|---|---|---|---|
| **Sanity** ✅ | Oficial, alojado, OAuth | Sí (es SaaS, no gasta cómputo de Amplify) | Free (10.000 documentos/dataset) | Editor más simple que Decap; imágenes con CDN |
| Payload 3 | Plugin oficial `/api/mcp` | Regular: es una app Next.js aparte que gasta las 5 vCPU-h | Gratis (self-host) | Opción si se quiere todo en Postgres propio |
| Strapi 5 | Integrado (`/mcp`) | No: necesita servidor Node permanente | Self-host | Descartado para Amplify |
| Directus | MCP de producto | No: servidor permanente | Self-host / cloud de pago | Descartado |

### Datos y pedidos (corrige fallos actuales)

- El navegador envía solo `{id, qty}`; **el servidor calcula precios y total** desde Sanity (hoy confía en el cliente).
- Validar teléfono antes de guardar; transacción cliente + pedido; WhatsApp después y sin tumbar el pedido.
- Tablas: `customers`, `orders`, `order_items` (precio congelado), montos en céntimos, estado acotado.
- Antispam: límite por IP/teléfono en Postgres + Cloudflare Turnstile (gratuito) en el checkout.
- Panel `/admin/pedidos` con Better Auth (gestionado por Amplify).
- MCP de la tienda: `listar_pedidos`, `ver_pedido`, `cambiar_estado`, `buscar_cliente`, `ventas_por_producto`.

## Plan por fases

| Fase | Contenido |
|---|---|
| 0 | Rama `refactor/amplify`; quitar Supabase, `.wrangler/` y `debugLogs`; README |
| 1 | Actualizar a Astro 7 y dependencias en el stack actual (aislar roturas antes de migrar) |
| 2 | Sanity: esquemas, script que importa los 27 YAML e imágenes, Studio desplegado, MCP conectado |
| 3 | Amplify: app + backend, Postgres con Drizzle, migrar pedidos de D1 |
| 4 | Pedidos seguros (Actions, total en servidor, WhatsApp en segundo plano, Turnstile) |
| 5 | Panel de pedidos + MCP de la tienda |
| 6 | Cambio de dominio, apagar Cloudflare, pruebas (Vitest + Playwright) y CI |

## Riesgos

- **Pausa al pasar límites en Basic** = tienda caída hasta el mes siguiente. Vigilar consumo; Pro cuesta $20.
- El nuevo Amplify es reciente: no encontré fecha de lanzamiento ni detalles del adaptador de Astro.
- Cloudflare Pages + D1 sigue siendo más generoso gratis; el cambio se justifica por Postgres + auth + agent skill, no por coste.
- Sanity Free: límites de usuarios/API a confirmar si crece el equipo.

## Qué falta verificar

- Usuarios incluidos en Better Auth de Basic y si Postgres escala a cero (afecta las 100 BCU-h).
- Nombre del adaptador oficial de Astro para Amplify y compatibilidad con Astro 7.
- Límites actuales del plan Free de Sanity (usuarios, peticiones API) y del MCP.

## Fuentes (consultadas 2026-12-12)

- AWS Amplify, precios: https://aws.amazon.com/amplify/pricing/ — funciones: https://aws.amazon.com/amplify/features/
- AWS Free Tier: https://aws.amazon.com/free/
- Sanity MCP: https://www.sanity.io/docs/ai/mcp-server — límites: https://www.sanity.io/docs/content-lake/technical-limits
- Payload MCP: https://payloadcms.com/docs/plugins/mcp — Strapi MCP: https://docs.strapi.io/cms/features/strapi-mcp-server — Directus MCP: https://directus.com/docs/guides/ai/mcp
- Versiones: registro de npm.
