#!/usr/bin/env node
/**
 * Administración de la tienda desde la terminal (o desde Claude).
 * Habla con /api/admin del Worker; las reglas viven en el servidor.
 *
 * Configuración (en este orden):
 *   ADMIN_URL y ADMIN_TOKEN en el entorno, o
 *   stores/<STORE>/.admin.env con esas dos líneas (no se sube a git).
 *
 * Uso: npm run admin -- <comando>   (ver «ayuda»)
 */
import { existsSync, readFileSync } from 'node:fs';

for (const ev of ['uncaughtException', 'unhandledRejection']) {
  process.on(ev, (e) => {
    console.error(`Error: ${e?.message ?? e}`);
    process.exit(1);
  });
}

const STORE = process.env.STORE || 'omegasalud';
const envFile = `stores/${STORE}/.admin.env`;
const fileEnv = existsSync(envFile)
  ? Object.fromEntries(
      readFileSync(envFile, 'utf8')
        .split('\n')
        .filter((l) => /^\w+=/.test(l))
        .map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]),
    )
  : {};
const URL_BASE = (process.env.ADMIN_URL || fileEnv.ADMIN_URL || '').replace(/\/$/, '');
const TOKEN = process.env.ADMIN_TOKEN || fileEnv.ADMIN_TOKEN;
const ACTOR = process.env.ADMIN_ACTOR || process.env.USER || 'admin';

const ESTADOS = {
  pendiente: 'pending', pending: 'pending',
  confirmado: 'confirmed', confirmed: 'confirmed',
  entregado: 'delivered', delivered: 'delivered',
  cancelado: 'cancelled', cancelled: 'cancelled',
};
const NOMBRE_ESTADO = { pending: 'pendiente', confirmed: 'confirmado', delivered: 'entregado', cancelled: 'cancelado' };

const AYUDA = `
Tienda: ${STORE}  (cambia con STORE=<tienda>)

Stock
  stock                                  lista de productos con su stock
  stock entrada <producto> <n> [motivo]  suma unidades (empieza a controlar stock)
  stock merma <producto> <n> [motivo]    resta unidades dañadas o perdidas
  stock devolucion <producto> <n> [motivo]
  stock ajuste <producto> <n> [motivo]   fija el stock exacto (conteo físico)
  stock umbral <producto> <n|ninguno>    aviso de «últimas unidades» para ese producto
  stock movimientos <producto>           historial
  stock dejar <producto>                 deja de controlar (siempre disponible)

Pedidos
  pedidos [pendiente|confirmado|entregado|cancelado]
  pedido <código>
  estado <código> <confirmado|entregado|cancelado> [nota]
  resumen [días]                         ventas y productos más vendidos (7 días por defecto)

Tareas
  cron [--resumen]                       ejecuta ahora las tareas programadas
`;

async function api(method, path, body) {
  if (!URL_BASE || !TOKEN) {
    console.error(`Falta configuración. Crea ${envFile} con:\nADMIN_URL=https://tu-tienda.com\nADMIN_TOKEN=...`);
    process.exit(1);
  }
  const res = await fetch(`${URL_BASE}/api/admin/${path}`, {
    method,
    headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json', 'X-Actor': ACTOR },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({ error: `Respuesta inválida (${res.status})` }));
  if (!res.ok) {
    console.error(`Error: ${data.error ?? res.status}`);
    process.exit(1);
  }
  return data;
}

const money = (cents) => `${(cents / 100).toFixed(2)}`;
const fecha = (iso) => (iso ? new Date(iso).toLocaleString('es-PE', { dateStyle: 'short', timeStyle: 'short' }) : '');
const table = (rows) => (rows.length ? console.table(rows) : console.log('(sin resultados)'));

const [cmd, sub, ...rest] = process.argv.slice(2);

switch (cmd) {
  case 'stock': {
    if (sub === 'json') {
      console.log(JSON.stringify(await api('GET', 'stock')));
      break;
    }
    if (!sub) {
      const { products, defaultLowThreshold } = await api('GET', 'stock');
      const label = { available: 'ok', low: 'BAJO', out: 'AGOTADO', untracked: 'sin control' };
      table(
        products.map((p) => ({
          producto: p.id,
          nombre: p.name + (p.pack ? ' (pack)' : '') + (p.active ? '' : ' [inactivo]'),
          stock: p.stock ?? '—',
          estado: label[p.status],
          umbral: p.lowThreshold ?? (p.status === 'untracked' ? '' : `${defaultLowThreshold}*`),
        })),
      );
      break;
    }
    const [producto, n, ...motivo] = rest;
    if (['entrada', 'merma', 'devolucion', 'ajuste'].includes(sub)) {
      if (!producto || n === undefined) throw new Error(`Uso: stock ${sub} <producto> <cantidad> [motivo]`);
      const r = await api('POST', 'stock', { product: producto, type: sub, qty: Number(n), reason: motivo.join(' ') || undefined });
      console.log(`✓ ${r.product}: stock ${r.stock}`);
    } else if (sub === 'umbral') {
      const t = n === 'ninguno' ? null : Number(n);
      await api('POST', `stock/${producto}/umbral`, { threshold: t });
      console.log(`✓ ${producto}: umbral ${t ?? 'por defecto'}`);
    } else if (sub === 'movimientos') {
      const r = await api('GET', `stock/${producto}/movimientos`);
      table(r.movements.map((m) => ({ fecha: fecha(m.created_at), tipo: m.type, cambio: m.delta, queda: m.stock_after, motivo: m.reason ?? '', por: m.actor ?? '' })));
    } else if (sub === 'dejar') {
      await api('DELETE', `stock/${producto}`);
      console.log(`✓ ${producto} ya no controla stock`);
    } else {
      console.log(AYUDA);
    }
    break;
  }
  case 'pedidos': {
    const status = sub ? ESTADOS[sub] : undefined;
    if (sub && !status) throw new Error(`Estado desconocido: ${sub}`);
    const { orders } = await api('GET', `orders${status ? `?status=${status}` : ''}`);
    table(orders.map((o) => ({ código: o.order_code, fecha: fecha(o.created_at), cliente: o.name, celular: o.phone, total: money(o.total_cents), estado: NOMBRE_ESTADO[o.status], productos: o.items })));
    break;
  }
  case 'pedido': {
    const { order: o } = await api('GET', `orders/${sub}`);
    console.log(`#${o.order_code} · ${NOMBRE_ESTADO[o.status]}${o.status_note ? ` (${o.status_note})` : ''} · ${fecha(o.created_at)}`);
    console.log(`${o.name} · ${o.phone} · WhatsApp: ${o.notification_status}`);
    table(o.items.map((i) => ({ producto: i.product_id, nombre: i.name, cant: i.quantity, precio: money(i.unit_price_cents), subtotal: money(i.unit_price_cents * i.quantity) })));
    console.log(`Total: ${money(o.total_cents)}`);
    break;
  }
  case 'estado': {
    const status = ESTADOS[rest[0]];
    if (!sub || !status) throw new Error('Uso: estado <código> <confirmado|entregado|cancelado> [nota]');
    const { order: o } = await api('POST', `orders/${sub}/status`, { status, note: rest.slice(1).join(' ') || undefined });
    console.log(`✓ #${o.order_code}: ${NOMBRE_ESTADO[o.status]}`);
    break;
  }
  case 'resumen': {
    const s = await api('GET', `summary?days=${Number(sub ?? 7)}`);
    console.log(`Desde ${fecha(s.since)}: ${s.orders} pedidos · total ${money(s.total_cents)}`);
    console.log(`pendientes ${s.pending ?? 0} · confirmados ${s.confirmed ?? 0} · entregados ${s.delivered ?? 0} · cancelados ${s.cancelled ?? 0}`);
    table(s.top.map((t) => ({ producto: t.product_id, nombre: t.name, unidades: t.units, ventas: money(t.revenue_cents) })));
    break;
  }
  case 'cron': {
    console.log(await api('POST', 'cron', { forceSummary: sub === '--resumen' }));
    break;
  }
  default:
    console.log(AYUDA);
}
