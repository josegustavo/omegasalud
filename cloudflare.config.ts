import { readFileSync } from 'node:fs';
import { bindings, defineConfig, triggers } from 'cf/config';
import { storeDirAbs } from './store.config.mjs';
import * as entrypoint from './src/worker.ts' with { type: 'cf-worker' };

/** Datos de despliegue de cada tienda: stores/<tienda>/cloudflare.json */
const store = JSON.parse(readFileSync(`${storeDirAbs}cloudflare.json`, 'utf8')) as {
  workerName: string;
  domains?: string[];
  prelaunch?: boolean;
  d1: { id?: string; name: string };
  vars?: Record<string, string>;
};

export default defineConfig(({ mode }) => ({
  worker: {
    name: store.workerName,
    domains: store.domains,
    workersDev: true, // URL de la API de administración; sus páginas redirigen al dominio
    previewUrls: false,
    // En desarrollo Vite debe servir sus propios módulos y estilos.
    assets: { runWorkerFirst: store.prelaunch === true && mode !== 'development' },
    compatibilityDate: '2026-12-01',
    entrypoint,
    env: {
      PRELAUNCH: bindings.text(store.prelaunch ? '1' : '0'),
      // Dominio principal: cualquier otro host (workers.dev, www) redirige sus páginas aquí.
      CANONICAL_HOST: bindings.text(store.domains?.[0] ?? ''),
      STORE_DB: bindings.d1(store.d1),
      ...Object.fromEntries(Object.entries(store.vars ?? {}).map(([k, v]) => [k, bindings.text(v)])),
      // Secretos: se cargan con `cf deploy --secrets-file` o .dev.vars en local.
      EVOLUTION_API_TOKEN: bindings.secret(),
      ADMIN_TOKEN: bindings.secret(),
      WHATSAPP_WEBHOOK_TOKEN: bindings.secret(),
    },
    triggers: store.prelaunch ? [] : [
      // Cada hora: cancela pedidos vencidos. 13:00 UTC (8:00 Lima): resumen diario.
      triggers.scheduled({ schedule: '0 * * * *' }),
    ],
  },
}));
