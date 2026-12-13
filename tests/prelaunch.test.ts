import { afterEach, expect, it, vi } from 'vitest';
import worker from '../src/worker';

vi.mock('@astrojs/cloudflare/handler', () => ({ handle: () => new Response('Astro') }));
afterEach(() => { vi.unstubAllEnvs(); });

function visit(path: string, method = 'GET', extra: Record<string, string> = {}) {
  vi.stubEnv('DEV', false);
  const env = {
    PRELAUNCH: '1',
    ...extra,
    ASSETS: { fetch: async (req: Request) => new Response(new URL(req.url).pathname) },
  };
  const request = new Request(new URL(path, 'https://example.org'), { method });
  return worker.fetch!(request as Parameters<NonNullable<typeof worker.fetch>>[0], env as unknown as Env, {} as ExecutionContext);
}

it('sirve solo la portada temporal y aparta el catálogo', async () => {
  const res = await visit('/');
  expect(await res.text()).toBe('/proximamente/');
  expect(res.headers.get('X-Robots-Tag')).toBe('noindex');
  expect((await visit('/aceite-de-oliva')).headers.get('Location')).toBe('https://example.org/');
  expect((await visit('https://www.example.org/')).headers.get('Location')).toBe('https://example.org/');
});

it('bloquea pedidos y mensajes antes de que alcancen Astro, y conserva la administración', async () => {
  for (const path of ['/api/order', '/api/whatsapp']) expect((await visit(path, 'POST')).status).toBe(503);
  expect(await (await visit('/api/admin/stock')).text()).toBe('Astro');
});

it('lleva las páginas de otros hosts al dominio principal, pero no las API', async () => {
  const canon = { CANONICAL_HOST: 'example.org' };
  for (const pre of ['1', '0']) {
    const env = { ...canon, PRELAUNCH: pre };
    const res = await visit('https://tienda.cuenta.workers.dev/aceite?x=1', 'GET', env);
    expect(res.status).toBe(308);
    expect(res.headers.get('Location')).toBe('https://example.org/aceite?x=1');
    expect((await visit('https://www.example.org/', 'GET', env)).headers.get('Location')).toBe('https://example.org/');
  }
  expect(await (await visit('https://tienda.cuenta.workers.dev/api/admin/stock', 'GET', canon)).text()).toBe('Astro');
  expect(await (await visit('https://example.org/', 'GET', canon)).text()).toBe('/proximamente/');
});
