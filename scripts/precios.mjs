#!/usr/bin/env node
/**
 * Compara el precio de venta de cada producto con su precio de referencia (`reference` en el YAML).
 *
 *   npm run precios                 tabla con margen y precio sugerido
 *   npm run precios -- --consultar  además compara precio, tamaño y envase con la web de origen (tiendas WooCommerce)
 *   npm run precios -- --ocultos    fichas listas pero ocultas (recomendados y por confirmar)
 *
 * Solo informa: los precios se cambian en stores/<tienda>/content/products/.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { parse } from 'yaml';

const STORE = process.env.STORE || 'omegasalud';
const dir = `stores/${STORE}/content/products`;
const markup = parse(readFileSync(`stores/${STORE}/store.yml`, 'utf8')).pricing?.markup ?? 0.15;
const consultar = process.argv.includes('--consultar');
const ocultos = process.argv.includes('--ocultos');

/** Sube al siguiente .50 o .90. Trabaja en céntimos. */
const redondear = (soles) => {
  const c = Math.round(soles * 100);
  const base = Math.floor(c / 100) * 100;
  return (c <= base + 50 ? base + 50 : c <= base + 90 ? base + 90 : base + 150) / 100;
};

function sugerido(r) {
  // Precio de tienda: ya es al público; solo se redondean los céntimos raros (14.32 → 14.50).
  if (r.type === 'tienda') return [0, 50, 90].includes(Math.round(r.price * 100) % 100) ? r.price : redondear(r.price);
  const p = redondear(r.price * (1 + markup));
  // No pasar del supermercado, pero dejando al menos 5 % sobre el fabricante.
  if (!r.market || r.market >= p) return p;
  return r.market >= r.price * 1.05 ? r.market : redondear(r.price * 1.05);
}

/** Tamaños de un texto en ml o g: «1 lt» → ml1000, «285g» → g285. */
const tamanos = (t) => [...t.toLowerCase().matchAll(/(\d+(?:[.,]\d+)?)\s*(ml|lt|l|kg|gr|g)\b/g)].map(([, n, u]) => {
  const v = Number(n.replace(',', '.'));
  return u === 'ml' ? `ml${v}` : u[0] === 'l' ? `ml${v * 1000}` : u === 'kg' ? `g${v * 1000}` : `g${v}`;
});
const envase = (t) => (/vidrio/i.test(t) ? 'vidrio' : /\bpet\b|pl[aá]stic/i.test(t) ? 'plástico' : /bolsa/i.test(t) ? 'bolsa' : /enlatado|\blata\b/i.test(t) ? 'lata' : null);

async function origen(url) {
  const u = new URL(url);
  const slug = u.pathname.split('/').filter(Boolean).pop();
  const res = await fetch(`${u.origin}/wp-json/wc/store/v1/products?slug=${slug}`, { signal: AbortSignal.timeout(20_000) });
  const p = res.ok ? (await res.json())[0] : null;
  return p ? { precio: Number(p.prices.price) / 10 ** p.prices.currency_minor_unit, nombre: p.name.replace(/<[^>]+>/g, ' ') } : null;
}

const filas = [];
for (const f of readdirSync(dir).filter((x) => /\.ya?ml$/.test(x))) {
  const p = parse(readFileSync(`${dir}/${f}`, 'utf8'));
  if ((p.active === false) !== ocultos || (ocultos && !p.reference)) continue;
  const r = p.reference;
  const fila = { producto: f.replace(/\.ya?ml$/, ''), venta: p.price.toFixed(2) };
  if (r) {
    const s = sugerido(r);
    const dias = Math.floor((Date.now() - new Date(r.checked)) / 86_400_000);
    Object.assign(fila, {
      referencia: r.price.toFixed(2), tipo: r.type, super: r.market?.toFixed(2) ?? '', sugerido: s.toFixed(2),
      recargo: `${Math.round((p.price / r.price - 1) * 100)} %`,
      aviso: [Math.abs(s - p.price) > 0.001 && 'distinto al sugerido', dias > 60 && `hace ${dias} días`, r.confirm && 'PRECIO POR CONFIRMAR', !p.container && 'envase sin confirmar'].filter(Boolean).join(', '),
    });
    if (consultar) {
      const o = await origen(r.url).catch(() => null);
      fila.hoy = o ? o.precio.toFixed(2) : 'sin dato';
      if (o) {
        const suyos = tamanos(o.nombre), nuestros = tamanos(p.presentation ?? '');
        const e = envase(o.nombre);
        fila.aviso = [
          fila.aviso,
          o.precio !== r.price && 'CAMBIÓ EN ORIGEN',
          suyos.length && !suyos.some((t) => nuestros.includes(t)) && `TAMAÑO DISTINTO (${o.nombre.trim()})`,
          e && p.container && e !== p.container && `ENVASE DISTINTO (${e})`,
        ].filter(Boolean).join(', ');
      }
    }
  } else fila.aviso = 'sin referencia de precio';
  filas.push(fila);
}
console.table(filas);
