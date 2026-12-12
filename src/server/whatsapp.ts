/** Envío de WhatsApp por Evolution API (instancia en el VPS). */
export interface WhatsappEnv {
  EVOLUTION_API_URL?: string;
  EVOLUTION_API_TOKEN?: string;
  EVOLUTION_INSTANCE_NAME?: string;
}

export type SendResult = { ok: true } | { ok: false; reason: 'not_configured' | 'invalid_number' | 'service_error' };

/** `number` con código de país, solo dígitos. */
export async function sendWhatsapp(env: WhatsappEnv, number: string, text: string): Promise<SendResult> {
  if (!env.EVOLUTION_API_URL || !env.EVOLUTION_API_TOKEN || !env.EVOLUTION_INSTANCE_NAME) {
    return { ok: false, reason: 'not_configured' };
  }
  try {
    const res = await fetch(`${env.EVOLUTION_API_URL}/message/sendText/${env.EVOLUTION_INSTANCE_NAME}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: env.EVOLUTION_API_TOKEN },
      body: JSON.stringify({ number, text, options: { delay: 1200, presence: 'composing', linkPreview: false } }),
      signal: AbortSignal.timeout(15_000),
    });
    if (res.ok) return { ok: true };
    if (res.status === 400) {
      const data = (await res.json().catch(() => null)) as any;
      if (data?.response?.message?.[0]?.exists === false) return { ok: false, reason: 'invalid_number' };
    }
    console.error(`[whatsapp] Evolution respondió ${res.status}`);
    return { ok: false, reason: 'service_error' };
  } catch (e) {
    console.error('[whatsapp] error de red', (e as Error).message);
    return { ok: false, reason: 'service_error' };
  }
}

/** Rellena una plantilla con {variables}. */
export const fillTemplate = (tpl: string, vars: Record<string, string>) =>
  tpl.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
