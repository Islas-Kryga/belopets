/** Pago fijo simulado (arriendo, internet) que Spike paga a tiempo. */
export interface Bill {
    readonly id: string;
    readonly name: string;
    readonly amount: number;
    /** Monto del mes anterior: si subió, Spike avisa. */
    readonly previousAmount: number;
    readonly dueInDays: number;
    readonly paid: boolean;
}
