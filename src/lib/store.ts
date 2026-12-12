/** Configuración de la tienda activa (stores/<tienda>/store.yml), validada. */
import raw from '@store/store.yml';
import { storeSchema } from './schemas';
import { whatsappUrl } from './phone';

const parsed = storeSchema.safeParse(raw);
if (!parsed.success) {
  throw new Error(`store.yml inválido:\n${parsed.error.issues.map((i) => `- ${i.path.join('.')}: ${i.message}`).join('\n')}`);
}

export const store = parsed.data;

/** Enlace de WhatsApp de la tienda, con mensaje opcional. */
export const storeWhatsappUrl = (text?: string) =>
  whatsappUrl(store.contact.whatsapp, store.commerce.dialCode, text);
