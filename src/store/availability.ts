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

export async function applyAvailability() {
  const avail = await fetchAvailability();
  for (const btn of document.querySelectorAll<HTMLButtonElement>('.add-to-cart[data-id], .add-to-cart-detail[data-id]')) {
    const a = avail[btn.dataset.id!];
    if (a?.status === 'out') {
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
