import type { TransactionType } from "../../core/db/index.js";

/**
 * Movimiento de un usuario.
 *
 * `amount` va con signo: positivo entra, negativo sale.
 */
export interface Transaction {
    readonly id: string;
    readonly userId: string;
    readonly accountId: string | null;
    readonly type: TransactionType;
    readonly description: string;
    readonly category: string | null;
    readonly amount: number;
    readonly currency: string;
    readonly occurredAt: Date;
    readonly agent: string | null;
}

export interface CreateTransactionInput {
    readonly userId: string;
    readonly accountId: string | null;
    readonly type: TransactionType;
    readonly description: string;
    readonly category: string | null;
    readonly amount: number;
    readonly currency: string;
    readonly occurredAt: Date;
    readonly agent: string | null;
}
