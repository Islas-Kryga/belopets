/** Redondeo a centavos: todo monto que sale del motor pasa por aquí. */
export const round2 = (n: number): number => Math.round(n * 100) / 100;

const whole = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const cents = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2 });

/** `$75`, `$9.99`, `$4.50`: como `formatUSDShort` del frontend, pero sin `$4.5`. */
export const formatUSD = (n: number): string => (Number.isInteger(n) ? whole : cents).format(n);
