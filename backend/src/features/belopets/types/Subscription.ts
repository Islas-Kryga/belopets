/** Suscripción simulada que vigila Spike. */
export interface Subscription {
    readonly id: string;
    readonly name: string;
    readonly amount: number;
    readonly chargesThisMonth: number;
    readonly daysSinceLastUse: number;
    readonly duplicateFrozen: boolean;
    readonly cancelled: boolean;
    /** Precio anterior si subió (Spike lo muestra). */
    readonly previousAmount?: number;
    /** Días que faltan para el próximo cobro (alertas antes del cobro). */
    readonly nextChargeInDays?: number;
}
