#!/usr/bin/env node
/**
 * Puente entre la hoja de Google «Stock y precios» y la tienda.
 *
 *   npm run hoja -- exportar <salida.csv>             filas para la hoja, desde el catálogo
 *   npm run hoja -- aplicar <valores.json>            muestra qué cambiaría (no toca nada)
 *   npm run hoja -- aplicar <valores.json> --confirmar  aplica: precios y «¿Vender?» en los YAML, stock en vivo
 *
 * `valores.json` es lo que devuelve la lectura de la pestaña «Productos»: { values: [[encabezados], [fila]…] }.
 * El costo de compra se queda en la hoja: nunca entra al repositorio ni a la web.
 * Después de aplicar hay que vaciar «Stock contado» en la hoja: es un conteo de ese momento, no un saldo.
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { parse, parseDocument } from 'yaml';

const STORE = process.env.STORE || 'omegasalud';
const dir = `stores/${STORE}/content/products`;
const [cmd, archivo, ...flags] = process.argv.slice(2);

const COL = {
  producto: 'Producto', tamano: 'Tamaño', estado: 'Estado', costo: 'Costo de compra (S/)', stock: 'Stock contado',
  nuevo: 'Precio nuevo (S/)', web: 'Precio en la web (S/)', final: 'Precio final (S/)', ganancia: 'Ganancia (S/)',
  margen: 'Margen', aviso: 'Aviso', vence: 'Vence primero', vender: '¿Vender?', notas: 'Notas',
  ref: 'Precio de referencia (S/)', fuente: 'Fuente', confirmar: 'Por confirmar', id: 'Código (no cambiar)',
};

const productos = () => readdirSync(dir).filter((f) => /\.ya?ml$/.test(f)).map((f) => {
  const texto = readFileSync(`${dir}/${f}`, 'utf8');
  return { id: f.replace(/\.ya?ml$/, ''), archivo: `${dir}/${f}`, texto, ...parse(texto) };
});

function exportar(salida) {
  const filas = productos().filter((p) => !p.pack && p.reference) // los de ejemplo no tienen referencia
    .map((p) => ({ ...p, estado: p.active !== false ? 'En venta' : /^# RECOMENDADO/.test(p.texto) ? 'Recomendado' : 'En revisión' }))
    .sort((a, b) => ['En venta', 'En revisión', 'Recomendado'].indexOf(a.estado) - ['En venta', 'En revisión', 'Recomendado'].indexOf(b.estado)
      || (a.order ?? 100) - (b.order ?? 100) || a.name.localeCompare(b.name) || a.price - b.price);
  const q = (v) => (/[",\n]/.test(String(v)) ? `"${String(v).replaceAll('"', '""')}"` : String(v));
  const lineas = [Object.values(COL)];
  filas.forEach((p, i) => {
    const r = i + 2;
    lineas.push([
      p.name.includes(p.brand) ? p.name : `${p.name} ${p.brand}`, p.presentation, p.estado, '', '', '', p.price,
      `=IF(F${r}="",G${r},F${r})`, `=IF(D${r}="","",H${r}-D${r})`, `=IF(D${r}="","",IF(H${r}=0,0,I${r}/H${r}))`, '',
      '', p.active !== false ? 'Sí' : 'No', '', p.reference.price, p.reference.source, p.reference.confirm ? 'Sí' : '', p.id,
    ]);
  });
  writeFileSync(salida, lineas.map((l) => l.map(q).join(',')).join('\n') + '\n');
  console.log(`${filas.length} productos → ${salida}`);
}

/** «S/ 1,234.50», «12,5» o 12.5 → número. Vacío → null. Texto raro → NaN. */
export function numero(v) {
  let s = String(v ?? '').replace(/S\/\.?|\s/g, '');
  if (!s) return null;
  if (/^\d+,\d{1,2}$/.test(s)) s = s.replace(',', '.');
  s = s.replace(/,(?=\d{3}(\D|$))/g, '');
  return /^-?\d+(\.\d+)?$/.test(s) ? Number(s) : NaN;
}

async function aplicar(ruta, confirmar) {
  const { values } = JSON.parse(readFileSync(ruta, 'utf8'));
  const [enc, ...filas] = values;
  const idx = Object.fromEntries(Object.entries(COL).map(([k, t]) => [k, enc.indexOf(t)]));
  for (const k of ['id', 'stock', 'nuevo', 'vender']) if (idx[k] < 0) throw new Error(`Falta la columna «${COL[k]}»`);

  const cat = new Map(productos().map((p) => [p.id, p]));
  const errores = [], cambios = [], vistos = new Set();
  for (const f of filas) {
    const id = String(f[idx.id] ?? '').trim();
    if (!id) continue;
    const p = cat.get(id);
    if (!p) { errores.push(`${id}: no existe en el catálogo`); continue; }
    if (vistos.has(id)) { errores.push(`${id}: está repetido en la hoja`); continue; }
    vistos.add(id);
    const precio = numero(f[idx.nuevo]), stock = numero(f[idx.stock]), costo = idx.costo < 0 ? null : numero(f[idx.costo]);
    const vender = String(f[idx.vender] ?? '').trim().toLowerCase();
    if (Number.isNaN(precio) || (precio !== null && precio <= 0)) errores.push(`${id}: precio inválido «${f[idx.nuevo]}»`);
    else if (precio !== null && Math.abs(precio * 100 - Math.round(precio * 100)) > 1e-6) errores.push(`${id}: el precio tiene más de dos decimales`);
    else if (precio !== null && precio !== p.price) {
      if (precio < p.price * 0.5 || precio > p.price * 2) errores.push(`${id}: de S/ ${p.price} a S/ ${precio} es un cambio muy grande; confírmalo`);
      cambios.push({ id, tipo: 'precio', antes: p.price, despues: precio });
    }
    if (Number.isNaN(stock) || (stock !== null && (stock < 0 || !Number.isInteger(stock)))) errores.push(`${id}: stock inválido «${f[idx.stock]}»`);
    else if (stock !== null) cambios.push({ id, tipo: 'stock', antes: '', despues: stock });
    if (vender && !['sí', 'si', 'no'].includes(vender)) errores.push(`${id}: «¿Vender?» debe ser Sí o No`);
    else if (vender && (vender !== 'no') !== (p.active !== false)) cambios.push({ id, tipo: 'vender', antes: p.active !== false ? 'Sí' : 'No', despues: vender === 'no' ? 'No' : 'Sí' });
    const final = precio ?? p.price;
    if (costo !== null && (!Number.isFinite(costo) || costo < 0)) errores.push(`${id}: costo inválido`);
    else if (costo && final <= costo) errores.push(`${id}: se vendería a S/ ${final} con un costo de S/ ${costo} (sin ganancia)`);
  }
  if (cambios.some((c) => c.tipo === 'stock')) {
    const vivo = new Map(stockEnVivo().map((p) => [p.id, p.stock]));
    for (const c of cambios) if (c.tipo === 'stock') {
      if (!vivo.has(c.id)) errores.push(`${c.id}: la tienda publicada no lo tiene todavía; despliega primero`);
      c.antes = vivo.get(c.id) ?? 'sin control';
    }
  }
  const reales = cambios.filter((c) => c.antes !== c.despues);
  reales.length ? console.table(reales) : console.log('Sin cambios.');
  if (errores.length) console.log(`Revisar:\n- ${errores.join('\n- ')}`);
  if (!confirmar) return console.log('\nSolo vista previa. Para aplicar agrega --confirmar.');
  if (errores.length) { console.error('\nNo se aplicó nada: corrige lo anterior en la hoja.'); process.exit(1); }

  for (const c of reales.filter((x) => x.tipo !== 'stock')) {
    const { archivo: ruta2 } = cat.get(c.id);
    let t = readFileSync(ruta2, 'utf8');
    if (c.tipo === 'precio') t = t.replace(/^price:.*$/m, `price: ${c.despues}`);
    else if (c.despues === 'No') t = `active: false\n${t.replace(/^active:.*\n/m, '')}`;
    else t = t.replace(/^(#.*\n|\n)+/, '').replace(/^active:.*\n/m, '');
    if (parseDocument(t).errors.length) throw new Error(`${c.id}: el archivo quedaría mal escrito`);
    writeFileSync(ruta2, t);
  }
  for (const c of reales.filter((x) => x.tipo === 'stock')) {
    execFileSync('node', ['scripts/admin.mjs', 'stock', 'ajuste', c.id, String(c.despues), 'conteo en la hoja'], { stdio: 'inherit' });
  }
  console.log('\nAplicado. Falta: npm run build, desplegar y vaciar «Stock contado» y «Precio nuevo» en la hoja.');
}

function stockEnVivo() {
  const json = execFileSync('node', ['scripts/admin.mjs', 'stock', 'json'], { encoding: 'utf8' });
  return JSON.parse(json).products;
}

if (cmd === 'exportar' && archivo) exportar(archivo);
else if (cmd === 'aplicar' && archivo && existsSync(archivo)) await aplicar(archivo, flags.includes('--confirmar'));
else if (process.argv[1]?.endsWith('hoja.mjs')) console.log('Uso: hoja exportar <salida.csv> | hoja aplicar <valores.json> [--confirmar]');
