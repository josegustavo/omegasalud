# Repo de tiendas

- Contenido de una tienda: solo en `stores/<tienda>/`. Código común: `src/`. Ver la skill `tienda`.
- Montos internos en céntimos (enteros). El servidor nunca acepta precios del cliente.
- Stock y pedidos solo por `src/server/*` (API admin / `npm run admin`); nunca SQL suelto en producción.
- Cambios de esquema de D1: nueva migración en `migrations/` (nunca editar las ya aplicadas) y prueba en `tests/`.
- Antes de commit: `npm test` y `npm run build`.
- Cloudflare: CLI `cf` (no wrangler). Config del Worker en `cloudflare.config.ts` + `stores/<t>/cloudflare.json`.

- Antes de editar textos de Omega Salud, consulta [sus criterios de comunicación](stores/omegasalud/AGENTS.md) sobre público general y beneficios locales.
