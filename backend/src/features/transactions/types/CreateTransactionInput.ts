import type { TransactionStatus, TransactionType } from "../../../core/db/index.js";

/** Datos para registrar un movimiento. */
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
    /** `done` si se omite. */
    readonly status?: TransactionStatus;
    readonly note?: string | null;
}
