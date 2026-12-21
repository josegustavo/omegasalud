/**
 * Disponibilidad en vivo (GET /api/stock). Las páginas son estáticas; este script
 * marca en el navegador los productos agotados o con pocas unidades.
 *
 * Marcado esperado:
 *  - botones con clase `add-to-cart` o `add-to-cart-detail` y `data-id`
 *  - opcional: `<span data-stock-label="<id>">` para el texto de disponibilidad
 */
type Avail = { status: 'available' | 'low' | 'out'; qty?: number };

let cache: Promise<Record<string, Avail>> | null = null;

export function fetchAvailability(): Promise<Record<string, Avail>> {
  cache ??= fetch('/api/stock', { cache: 'no-store' })
    .then((r) => (r.ok ? r.json() : { products: {} }))
    .then((d: any) => d.products ?? {})
    .catch(() => ({}));
  return cache;
}

/**
 * Botón de un producto agotado: en vez de quedar gris, abre WhatsApp con el nombre
 * del producto para que la tienda avise cuando llegue. Conserva el tamaño del botón
 * (mismas clases btn-*), así la página no salta.
 */
function notifyLink(btn: HTMLButtonElement, whatsapp: string): HTMLAnchorElement {
  const url = new URL(whatsapp);
  url.searchParams.set('text', `Hola, vi que ${btn.dataset.name} está agotado. ¿Me avisan cuando llegue?`);
  const a = document.createElement('a');
  a.href = url.toString();
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  const drop = new Set(['btn-primary', 'add-to-cart', 'add-to-cart-detail']);
  a.className = [...btn.classList]
    .filter((c) => !drop.has(c) && !c.startsWith('shadow'))
    .concat('btn-outline', 'btn-success', 'notify-stock')
    .join(' ');
  // Ícono de WhatsApp; en las tarjetas el texto corto (el botón es angosto), en la ficha el completo.
  const compact = btn.classList.contains('add-to-cart');
  a.innerHTML = `<svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="currentColor" viewBox="0 0 24 24"><path d="M12.04 2a9.9 9.9 0 0 0-8.5 15l-1.4 5 5.2-1.36A9.9 9.9 0 1 0 12.04 2Zm5.8 14.06c-.25.7-1.43 1.33-2 1.41-.51.08-1.16.11-1.87-.12-.43-.14-.98-.32-1.7-.62-2.98-1.29-4.93-4.3-5.08-4.5-.15-.2-1.21-1.61-1.21-3.07 0-1.47.77-2.19 1.04-2.49.27-.3.6-.37.8-.37h.57c.18 0 .43-.07.67.51.25.6.84 2.06.91 2.21.08.15.13.32.03.52-.1.2-.15.32-.3.5-.15.17-.31.39-.45.52-.15.15-.3.31-.13.6.17.3.77 1.27 1.65 2.06 1.14 1.01 2.1 1.33 2.39 1.48.3.15.47.12.64-.08.17-.2.74-.86.94-1.16.2-.3.4-.25.67-.15.27.1 1.73.82 2.03.97.3.15.5.22.57.35.07.12.07.72-.18 1.42Z"/></svg>`;
  a.append(compact ? 'Avísame' : 'Avísame cuando llegue');
  a.setAttribute('aria-label', `Pedir aviso por WhatsApp cuando llegue ${btn.dataset.name}`);
  return a;
}

export async function applyAvailability() {
  const avail = await fetchAvailability();
  const whatsapp = document.body.dataset.whatsapp;
  for (const btn of document.querySelectorAll<HTMLButtonElement>('.add-to-cart[data-id], .add-to-cart-detail[data-id]')) {
    const a = avail[btn.dataset.id!];
    if (a?.status !== 'out') continue;
    if (whatsapp) {
      btn.replaceWith(notifyLink(btn, whatsapp));
    } else {
      btn.disabled = true;
      btn.textContent = 'Agotado';
      btn.classList.add('btn-disabled');
    }
  }
  for (const el of document.querySelectorAll<HTMLElement>('[data-stock-label]')) {
    const a = avail[el.dataset.stockLabel!];
    if (!a || a.status === 'available') continue;
    el.textContent = a.status === 'out' ? 'Agotado' : `¡Últimas ${a.qty} unidades!`;
    el.classList.remove('hidden');
    el.classList.add(a.status === 'out' ? 'badge-error' : 'badge-warning');
  }
}
