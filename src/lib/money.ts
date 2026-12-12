/** Todos los montos internos van en céntimos (enteros) para evitar errores de redondeo. */
export const toCents = (amount: number): number => Math.round(amount * 100);

export const formatMoney = (cents: number, symbol: string): string =>
  `${symbol} ${(cents / 100).toFixed(2)}`;
