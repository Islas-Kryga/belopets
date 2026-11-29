import type { Bill } from "../types/index.js";
import { LOCAL_DUE_DAYS } from "./catalog.js";
import { round2 } from "./money.js";

/** "1,234.50 MXN": montos en moneda local (simulada). */
export const formatLocal = (n: number, currency = "MXN"): string =>
    `${n.toLocaleString("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`;

/** Pagos fijos en moneda local que vencen pronto y no están pagados. */
export const localDueSoon = (bills: readonly Bill[]): Bill[] =>
    bills.filter((b) => !b.paid && b.dueInDays <= LOCAL_DUE_DAYS).sort((a, b) => a.dueInDays - b.dueInDays);

/** Lo que falta en moneda local para cubrir esos pagos (0 si alcanza). */
export const localShortfall = (balance: number, bills: readonly Bill[]): number =>
    round2(Math.max(0, localDueSoon(bills).reduce((sum, b) => sum + b.amount, 0) - balance));

/**
 * USDT justos para cubrir `shortfall` cuando 1 USDT rinde `perUsdc` en moneda
 * local. Redondea hacia arriba al centavo para no quedarse corto. Solo aritmética.
 */
export const usdcFor = (shortfall: number, perUsdc: number): number =>
    shortfall > 0 && perUsdc > 0 ? Math.ceil(round2((shortfall / perUsdc) * 100)) / 100 : 0;
