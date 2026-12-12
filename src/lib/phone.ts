/**
 * Normaliza un celular a su forma nacional (sin código de país).
 * Devuelve null si no cumple el patrón de la tienda.
 */
export function normalizeMobile(input: string, dialCode: string, pattern: string): string | null {
  let digits = String(input ?? '').replace(/\D/g, '');
  if (digits.startsWith('00' + dialCode)) digits = digits.slice(2 + dialCode.length);
  const re = new RegExp(pattern);
  if (!re.test(digits) && digits.startsWith(dialCode) && re.test(digits.slice(dialCode.length))) {
    digits = digits.slice(dialCode.length);
  }
  return re.test(digits) ? digits : null;
}

/** Enlace wa.me con código de país. */
export function whatsappUrl(national: string, dialCode: string, text?: string): string {
  const number = `${dialCode}${national.replace(/\D/g, '')}`;
  return `https://wa.me/${number}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
}
