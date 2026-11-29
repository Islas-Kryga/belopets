/** Suscripción simulada que vigila Spike. */
export interface Subscription {
    readonly id: string;
    readonly name: string;
    readonly amount: number;
    readonly chargesThisMonth: number;
    readonly daysSinceLastUse: number;
    readonly duplicateFrozen: boolean;
    readonly cancelled: boolean;
}
