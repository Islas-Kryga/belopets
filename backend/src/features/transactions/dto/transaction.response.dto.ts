import type { TransactionType } from "../../../core/db/index.js";

export interface TransactionResponseDTO {
    readonly id: string;
    readonly type: TransactionType;
    readonly description: string;
    readonly category: string | null;
    readonly amount: number;
    readonly currency: string;
    readonly occurredAt: string;
    readonly agent: string | null;
}
