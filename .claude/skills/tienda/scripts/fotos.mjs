#!/usr/bin/env node
/**
 * Herramientas para cargar productos desde fotos (ver PRODUCTOS-DESDE-FOTOS.md). Desde la raíz del repo:
 *   node .claude/skills/tienda/scripts/fotos.mjs zonas <carpeta-salida> <foto...>      6 zonas ampliadas por foto
 *   node .claude/skills/tienda/scripts/fotos.mjs detalle <salida.jpg> <foto> <x> <y> <ancho> <alto>
 *   node .claude/skills/tienda/scripts/fotos.mjs comparar <salida.jpg> <carpeta>       hoja con todas las imágenes y su nombre
 *   node .claude/skills/tienda/scripts/fotos.mjs preparar <imagen> <id-producto>       quita el fondo y crea -principal.png y -social.jpg
 * «preparar» usa el motor de visión de macOS (necesita swift).
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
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

async function preparar([src, id]) {
  const tmp = mkdtempSync(join(tmpdir(), 'recorte-'));
  execFileSync('swift', [join(aqui, 'recortar.swift'), src, join(tmp, 'x.png')], { stdio: 'inherit' });
  const t = { r: 0, g: 0, b: 0, alpha: 0 };
  const base = await sharp(join(tmp, 'x.png')).resize(920, 920, { fit: 'contain', background: t })
    .extend({ top: 40, bottom: 40, left: 40, right: 40, background: t }).png().toBuffer();
  const up = `stores/${process.env.STORE || 'omegasalud'}/public/images/uploads/${id}`;
  await sharp(base).png({ palette: true, quality: 88, effort: 9 }).toFile(`${up}-principal.png`);
  await sharp(base).flatten({ background: '#fffaf0' }).jpeg({ quality: 82, mozjpeg: true }).toFile(`${up}-social.jpg`);
  console.log(`${up}-principal.png`);
}

const cmds = { zonas, detalle, comparar, preparar };
if (!cmds[cmd]) { console.log('Comandos: ' + Object.keys(cmds).join(', ')); process.exit(1); }
await cmds[cmd](a);
