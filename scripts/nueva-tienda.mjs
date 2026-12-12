#!/usr/bin/env node
// Crea una tienda nueva a partir de stores/_plantilla.
// Uso: npm run nueva-tienda -- <id> "<Nombre visible>"
import { cpSync, existsSync, readFileSync, writeFileSync } from 'node:fs';

const [id, ...nameParts] = process.argv.slice(2);
const name = nameParts.join(' ') || id;
if (!id || !/^[a-z0-9-]+$/.test(id)) {
  console.error('Uso: npm run nueva-tienda -- <id-en-minusculas> "<Nombre visible>"');
  process.exit(1);
}
const dir = `stores/${id}`;
if (existsSync(dir)) {
  console.error(`Ya existe ${dir}`);
  process.exit(1);
}
cpSync('stores/_plantilla', dir, { recursive: true });

const replace = (file, pairs) => {
  let s = readFileSync(file, 'utf8');
  for (const [a, b] of pairs) s = s.split(a).join(b);
  writeFileSync(file, s);
};
const short = name.replace(/\s+/g, '');
replace(`${dir}/store.yml`, [['Mi Tienda', name], ['MiTienda', short], ['mitienda.example', `${id}.example`]]);
replace(`${dir}/public/site.webmanifest`, [['Mi Tienda', name], ['MiTienda', short]]);
for (const f of ['nosotros.yml', 'terminos.yml']) replace(`${dir}/pages/${f}`, [['Mi Tienda', name]]);
replace(`${dir}/cloudflare.json`, [['mi-tienda', id]]);

console.log(`✓ Tienda creada en ${dir}

Siguientes pasos:
  1. Edita ${dir}/store.yml (contacto, moneda, WhatsApp del dueño, URL) y los productos en ${dir}/content/.
  2. Prueba en local:           STORE=${id} npm run dev
  3. Crea la base de datos:     npx cf d1 create ${id}
     y copia el id en          ${dir}/cloudflare.json → d1.id
  4. Aplica las migraciones:    STORE=${id} npm run db:migrate
  5. Secretos:                  crea .secrets con EVOLUTION_API_TOKEN y ADMIN_TOKEN (ver .dev.vars.example)
  6. Publica:                   STORE=${id} npm run deploy
  7. Administración:            crea ${dir}/.admin.env con ADMIN_URL y ADMIN_TOKEN
`);
