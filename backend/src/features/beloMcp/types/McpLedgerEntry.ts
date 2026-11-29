import type { TransactionStatus, TransactionType } from "../../../core/db/index.js";

/** Cómo queda la operación en el historial (lo explica en simple). */
export interface McpLedgerEntry {
    readonly type: TransactionType;
    readonly agent: string | null;
    readonly description: string;
    readonly note: string;
    readonly status?: TransactionStatus;
}
