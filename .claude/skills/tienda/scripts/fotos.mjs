#!/usr/bin/env node
/**
 * Herramientas para cargar productos desde fotos (ver PRODUCTOS-DESDE-FOTOS.md). Desde la raíz del repo:
 *   node .claude/skills/tienda/scripts/fotos.mjs zonas <carpeta-salida> <foto...>      6 zonas ampliadas por foto
 *   node .claude/skills/tienda/scripts/fotos.mjs detalle <salida.jpg> <foto> <x> <y> <ancho> <alto>
 *   node .claude/skills/tienda/scripts/fotos.mjs comparar <salida.jpg> <carpeta>       hoja con todas las imágenes y su nombre
 *   node .claude/skills/tienda/scripts/fotos.mjs preparar <imagen> <id-producto>       quita el fondo y crea -principal.png y -social.jpg
 *   node .claude/skills/tienda/scripts/fotos.mjs normalizar [id...] [--desde <png>]   mismo encuadre para todas (o las indicadas)
 *   node .claude/skills/tienda/scripts/fotos.mjs escena <id> <escena.png>              pega el producto real en la escena: -tarjeta.jpg y -social.jpg
 *   node .claude/skills/tienda/scripts/fotos.mjs foto <imagen> <nombre>                 guarda una foto de uso u origen (jpg 1200 px)
 * «preparar» usa el motor de visión de macOS (necesita swift).
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const [cmd, ...a] = process.argv.slice(2);
const aqui = dirname(fileURLToPath(import.meta.url));
const letrero = (t, w) => Buffer.from(`<svg width="${w}" height="26"><text x="4" y="19" font-size="18" font-family="Arial">${t.replace(/[<&]/g, ' ')}</text></svg>`);

async function zonas([out, ...fotos]) {
  mkdirSync(out, { recursive: true });
  for (const f of fotos) {
    const img = await sharp(f).rotate().toBuffer();
    const m = await sharp(img).metadata();
    const w = Math.round(m.width * 0.55), h = Math.round(m.height * 0.38); // con solape para no partir etiquetas
    for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) {
      const dest = join(out, `${basename(f).replace(/\.\w+$/, '')}-${r + 1}${c ? 'b' : 'a'}.jpg`);
      await sharp(img).extract({ left: c ? m.width - w : 0, top: Math.round((r * (m.height - h)) / 2), width: w, height: h })
        .resize(1400).sharpen().jpeg({ quality: 88 }).toFile(dest);
      console.log(dest);
    }
  }
}

async function detalle([out, f, ...n]) {
  const [left, top, width, height] = n.map(Number);
  const img = await sharp(f).rotate().toBuffer();
  await sharp(img).extract({ left, top, width, height }).resize(1400, 1400, { fit: 'inside', kernel: 'lanczos3' })
    .normalise().sharpen({ sigma: 1.5 }).jpeg({ quality: 90 }).toFile(out);
  console.log(out);
}

async function comparar([out, dir]) {
  const capas = [];
  let i = 0;
  for (const f of readdirSync(dir).filter((x) => !x.startsWith('.')).sort()) {
    const b = await sharp(join(dir, f)).resize(330, 330, { fit: 'contain', background: '#fff' }).flatten({ background: '#fff' }).toBuffer().catch(() => null);
    if (!b) { console.log('no es imagen:', f); continue; }
    const left = (i % 6) * 340, top = Math.floor(i++ / 6) * 365;
    capas.push({ input: letrero(f, 330), left, top }, { input: b, left, top: top + 26 });
  }
  await sharp({ create: { width: 2040, height: Math.ceil(i / 6) * 365, channels: 3, background: '#fff' } }).composite(capas).jpeg({ quality: 85 }).toFile(out);
  console.log(out, i);
}

const store = `stores/${process.env.STORE || 'omegasalud'}`;
const transparente = { r: 0, g: 0, b: 0, alpha: 0 };

/**
 * Encuadre único de las fotos principales: 1000×1000 transparente, producto centrado, apoyado a 40 px del borde
 * inferior y como máximo 880 px de alto o de ancho. Así todas las tarjetas quedan a la misma altura.
 */
async function encuadrar(png) {
  const recorte = await sharp(png).ensureAlpha().trim({ threshold: 8 }).toBuffer();
  const p = await sharp(recorte).resize(880, 880, { fit: 'inside', kernel: 'lanczos3' }).png().toBuffer();
  const { width, height } = await sharp(p).metadata();
  return sharp({ create: { width: 1000, height: 1000, channels: 4, background: transparente } })
    .composite([{ input: p, left: Math.round((1000 - width) / 2), top: 960 - height }]).png().toBuffer();
}

async function guardar(base, principal, social) {
  await sharp(base).png({ palette: true, quality: 90, effort: 9 }).toFile(principal);
  if (!social) return console.log(principal);
  const fondo = sharp(base).flatten({ background: '#fffaf0' });
  await (social.endsWith('.png') ? fondo.png() : fondo.jpeg({ quality: 82, mozjpeg: true })).toFile(social);
  console.log(principal);
}

async function preparar([src, id]) {
  const tmp = mkdtempSync(join(tmpdir(), 'recorte-'));
  execFileSync('swift', [join(aqui, 'recortar.swift'), src, join(tmp, 'x.png')], { stdio: 'inherit' });
  const up = `${store}/public/images/uploads/${id}`;
  await guardar(await encuadrar(join(tmp, 'x.png')), `${up}-principal.png`, `${up}-social.jpg`);
}

/** Rutas de la foto principal y social que usa cada producto (según su YAML). */
function fotosDe(id) {
  const y = readFileSync(`${store}/content/products/${id}.yml`, 'utf8');
  const main = y.match(/^  main:\n    src: (\S+)/m)?.[1];
  const social = y.match(/^  social:\n    src: (\S+)/m)?.[1];
  if (!main?.endsWith('.png')) return null;
  const up = (s) => `${store}/public${s}`;
  return { main: up(main), social: /^  card:/m.test(y) ? null : up(social ?? main.replace(/(-principal)?\.png$/, '-social.jpg')) };
}

async function normalizar(a) {
  const i = a.indexOf('--desde');
  const desde = i >= 0 ? a.splice(i, 2)[1] : null;
  // Sin ids: todos los productos con fuente (`reference`); los de ejemplo del prototipo comparten fotos con los banners.
  const ids = a.length ? a : readdirSync(`${store}/content/products`).filter((f) => f.endsWith('.yml'))
    .filter((f) => /^reference:/m.test(readFileSync(`${store}/content/products/${f}`, 'utf8'))).map((f) => f.slice(0, -4));
  for (const id of ids) {
    const f = fotosDe(id);
    if (!f) { console.log('sin PNG principal:', id); continue; }
    const base = await encuadrar(desde ?? readFileSync(f.main));
    if (!desde) { await guardar(base, f.main, f.social); continue; }
    // Foto nueva: nombre nuevo (`<id>-producto-<fecha>.png`) para que ninguna caché siga mostrando la anterior.
    const nombre = `/images/uploads/${id}-producto-${Date.now().toString(36)}.png`;
    const yml = `${store}/content/products/${id}.yml`;
    await guardar(base, `${store}/public${nombre}`, f.social);
    writeFileSync(yml, readFileSync(yml, 'utf8').replace(/^(  main:\n    src: )\S+/m, `$1${nombre}`));
  }
}


/**
 * Tarjeta (docs/IMAGENES.md): la escena hecha por IA con el hueco vacío al centro y, encima, la foto real del producto
 * (`main`, ya normalizada) apoyada con una sombra de contacto.
 */
async function escena([id, fondo]) {
  const f = fotosDe(id);
  if (!f) throw new Error(`sin PNG principal: ${id}`);
  // Conserva el fondo para el listado. Al reutilizarlo no se vuelve a comprimir.
  const uploads = resolve(store, 'public/images/uploads');
  let nombre = basename(fondo);
  if (dirname(resolve(fondo)) !== uploads || !/^fondo-[\w-]+\.webp$/.test(nombre)) {
    const capa = await sharp(fondo).resize(1200, 1200, { position: 'bottom' }).webp({ quality: 93 }).toBuffer();
    nombre = 'fondo-' + createHash('sha256').update(capa).digest('hex').slice(0, 16) + '.webp';
    writeFileSync(join(uploads, nombre), capa);
  }
  const fondoWeb = '/images/uploads/' + nombre;
  const recorte = await sharp(readFileSync(f.main)).trim({ threshold: 8 }).toBuffer();
  // Las latas anchas necesitan más espacio horizontal para que se lea la etiqueta.
  const tam = await sharp(recorte).metadata();
  const anchoMaximo = tam.width > 1.5 * tam.height ? 0.73 : 0.5;
  async function componer(width, height, piso, escala) {
    const prod = await sharp(recorte).resize(Math.round(width * anchoMaximo), Math.round(height * escala), { fit: 'inside' }).png().toBuffer();
    const { width: ancho, height: alto } = await sharp(prod).metadata();
    const left = Math.round((width - ancho) / 2), top = Math.round(height * piso - alto);
    const contacto = Buffer.from(`<svg width="${ancho}" height="40"><ellipse cx="${ancho / 2}" cy="20" rx="${ancho * 0.46}" ry="10" fill="#000" fill-opacity=".4"/></svg>`);
    return sharp(fondo).resize(width, height, { fit: 'cover', position: 'bottom' }).composite([
      { input: await sharp(contacto).blur(6).png().toBuffer(), left, top: top + alto - 22 },
      { input: prod, left, top },
    ]);
  }
  // Nombre nuevo en cada versión: ninguna caché (navegador, servidor, WhatsApp) sigue mostrando la anterior.
  const v = Date.now().toString(36);
  const tarjeta = `/images/uploads/${id}-tarjeta-${v}.jpg`, social = `/images/uploads/${id}-social-${v}.jpg`;
  await (await componer(1000, 1000, 0.915, 0.66)).jpeg({ quality: 86, mozjpeg: true }).toFile(`${store}/public${tarjeta}`);
  await (await componer(1200, 630, 0.91, 0.82)).jpeg({ quality: 84, mozjpeg: true }).toFile(`${store}/public${social}`);
  const yml = `${store}/content/products/${id}.yml`;
  let y = readFileSync(yml, 'utf8');
  const antes = [...y.matchAll(/^  (?:card|social):\n    src: (\S+)/gm)].map((m) => m[1]);
  y = y.replace(/^  cardBackground: .*\n/m, '').replace(/^  main:$/m, '  cardBackground: ' + fondoWeb + '\n  main:');
  y = y.replace(/^(  card:\n    src: )\S+/m, `$1${tarjeta}`).replace(/^(  social:\n    src: )\S+/m, `$1${social}`);
  if (!/^  card:/m.test(y)) y = y.replace(/^(  main:\n(?:    .*\n)+)/m, `$1  card:\n    src: ${tarjeta}\n    alt: ${id}\n`);
  writeFileSync(yml, y);
  // Borra las versiones anteriores que ya no usa ningún producto.
  const todos = readdirSync(`${store}/content/products`).map((f) => readFileSync(`${store}/content/products/${f}`, 'utf8')).join('\n');
  for (const viejo of antes) if (/^\/images\/uploads\/[\w.-]+\.(jpg|png|webp)$/i.test(viejo) && !todos.includes(viejo)) rmSync(`${store}/public${viejo}`, { force: true });
  console.log(`${store}/public${tarjeta}`);
}

async function foto([src, nombre]) {
  const out = `${store}/public/images/uploads/${nombre}.jpg`;
  await sharp(src).resize(1200, 1200, { fit: 'inside' }).jpeg({ quality: 85, mozjpeg: true }).toFile(out);
  console.log(out);
}

const cmds = { zonas, detalle, comparar, preparar, normalizar, escena, foto };
if (!cmds[cmd]) { console.log('Comandos: ' + Object.keys(cmds).join(', ')); process.exit(1); }
await cmds[cmd](a);
