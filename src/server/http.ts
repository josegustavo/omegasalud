export const json = (data: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers },
  });

/** Comprueba `Authorization: Bearer <token>` en tiempo constante. */
export function hasToken(request: Request, token: string | undefined): boolean {
  if (!token || token.length < 24) return false;
  const given = request.headers.get('Authorization')?.replace(/^Bearer\s+/i, '') ?? '';
  const a = new TextEncoder().encode(given);
  const b = new TextEncoder().encode(token);
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  return diff === 0;
}
