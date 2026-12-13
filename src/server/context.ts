/** Acceso al entorno del Worker, la base y el catálogo desde las rutas de Astro. */
import { env } from 'cloudflare:workers';
import type { DB } from './db';
import type { WhatsappEnv } from './whatsapp';
import { getAllProducts } from '../lib/catalog';

export interface StoreEnv extends WhatsappEnv {
  STORE_DB: DB;
  ADMIN_TOKEN?: string;
  /** Clave con la que Evolution se identifica en /api/whatsapp. */
  WHATSAPP_WEBHOOK_TOKEN?: string;
}

export const storeEnv = env as unknown as StoreEnv;

export async function productMap() {
  const products = await getAllProducts();
  return { products, byId: new Map(products.map((p) => [p.id, p])) };
}

/** Ejecuta trabajo después de responder (sin hacer esperar al cliente). */
export function background(locals: App.Locals, task: Promise<unknown>) {
  const ctx = (locals as any).cfContext as ExecutionContext | undefined;
  const safe = task.catch((e) => console.error('[background]', e));
  if (ctx?.waitUntil) ctx.waitUntil(safe);
}
