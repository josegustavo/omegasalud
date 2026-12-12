#!/usr/bin/env node
// Aplica las migraciones de migrations/ a la base D1 de la tienda (STORE).
// Uso: npm run db:migrate          (producción)
//      npm run db:migrate -- --local (base local de desarrollo)
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const store = process.env.STORE || 'omegasalud';
const { d1 } = JSON.parse(readFileSync(`stores/${store}/cloudflare.json`, 'utf8'));
if (!d1?.id) {
  console.error(`stores/${store}/cloudflare.json no tiene d1.id. Crea la base con: npx cf d1 create <nombre>`);
  process.exit(1);
}
const args = ['cf', 'd1', 'migrations', 'apply', d1.id, ...process.argv.slice(2)];
console.log(`Tienda ${store}: npx ${args.join(' ')}`);
const r = spawnSync('npx', args, { stdio: 'inherit', env: { ...process.env, STORE: store } });
process.exit(r.status ?? 1);
