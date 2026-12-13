/**
 * Entrada del Worker: Astro atiende las peticiones y el cron horario
 * dispara las tareas programadas a través de la API de administración.
 */
import { handle } from '@astrojs/cloudflare/handler';

const worker: ExportedHandler<Env> = {
  async fetch(request, env, ctx) {
    const { PRELAUNCH, ASSETS, CANONICAL_HOST } = env as Env & { PRELAUNCH: string; ASSETS: Fetcher; CANONICAL_HOST?: string };
    if (import.meta.env.DEV) return handle(request, env, ctx);
    const url = new URL(request.url);

    // Otras direcciones (workers.dev, www) llevan las páginas al dominio. Las API siguen
    // respondiendo en cualquier host: la administración usa workers.dev.
    if (CANONICAL_HOST && url.hostname !== CANONICAL_HOST && !url.pathname.startsWith('/api/')
      && ['GET', 'HEAD'].includes(request.method)) {
      return Response.redirect(new URL(url.pathname + url.search, `https://${CANONICAL_HOST}`), 308);
    }
    if (PRELAUNCH === '0') return handle(request, env, ctx);

    // Los HTML del catálogo también son assets. El Worker debe interceptarlos antes de servirlos.
    if (url.pathname.startsWith('/api/admin/')) return handle(request, env, ctx);
    if (url.pathname.startsWith('/api/') || !['GET', 'HEAD'].includes(request.method)) {
      return Response.json({ error: 'La tienda aún no recibe pedidos.' }, {
        status: 503, headers: { 'Cache-Control': 'no-store' },
      });
    }
    if (url.protocol !== 'https:' || url.hostname.startsWith('www.')) {
      url.protocol = 'https:';
      url.hostname = url.hostname.replace(/^www\./, '');
      return Response.redirect(url, 308);
    }
    if (['/images/uploads/logo.svg', '/images/uploads/miel-origen.jpg', '/favicon.svg'].includes(url.pathname)) {
      return ASSETS.fetch(request);
    }
    if (url.pathname !== '/') return Response.redirect(new URL('/', url), 302);
    const page = await ASSETS.fetch(new Request(new URL('/proximamente/', url), { method: request.method }));
    const response = new Response(page.body, page);
    response.headers.set('Cache-Control', 'no-store');
    response.headers.set('X-Robots-Tag', 'noindex');
    return response;
  },
  async scheduled(_controller: ScheduledController, env: Env, ctx: ExecutionContext) {
    const token = (env as unknown as { ADMIN_TOKEN?: string }).ADMIN_TOKEN;
    if (!token) {
      console.error('[cron] falta ADMIN_TOKEN; no se ejecutan tareas programadas');
      return;
    }
    const req = new Request('https://cron.internal/api/admin/cron', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'X-Actor': 'cron' },
      body: '{}',
    });
    const res = await handle(req, env, ctx);
    console.log('[cron]', res.status, await res.text());
  },
};

export default worker;
