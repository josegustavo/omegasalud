/**
 * Avisos de Evolution API. Lo único que hace es guardar la ubicación que manda un cliente
 * con un pedido reciente. El resto de mensajes se descarta sin guardarlo ni registrarlo, y
 * nunca responde: la conversación la lleva una persona.
 */
import type { APIRoute } from 'astro';
export const prerender = false;

import { store } from '../../lib/store';
import { hasToken, json } from '../../server/http';
import { storeEnv } from '../../server/context';
import { readLocation, saveLocation } from '../../server/location';

export const POST: APIRoute = async ({ request }) => {
  if (!hasToken(request, storeEnv.WHATSAPP_WEBHOOK_TOKEN)) return json({ error: 'No autorizado' }, 401);
  const found = readLocation(await request.json().catch(() => null), store);
  if (found) await saveLocation(storeEnv.STORE_DB, found.phone, found.location);
  return json({ ok: true });
};
