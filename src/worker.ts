/**
 * Entrada del Worker: Astro atiende las peticiones y el cron horario
 * dispara las tareas programadas a través de la API de administración.
 */
import { handle } from '@astrojs/cloudflare/handler';

const worker: ExportedHandler<Env> = {
  fetch: handle,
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
