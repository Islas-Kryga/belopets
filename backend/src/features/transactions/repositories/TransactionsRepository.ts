import type { TransactionStatus } from "../../../core/db/index.js";
import type { Transaction, CreateTransactionInput } from "../types/index.js";

/**
 * Contrato de persistencia de `transactions`.
 *
 * Toda lectura filtra por `userId`: no existe `findById(id)` sin usuario.
 */
export interface TransactionsRepository {
    findByUserId(userId: string, limit: number): Promise<Transaction[]>;

    create(input: CreateTransactionInput): Promise<Transaction>;

    /** Cambia estado y nota. No toca saldos: eso lo hace quien deshace. */
    updateStatus(
        id: string,
        userId: string,
        status: TransactionStatus,
        note: string,
    ): Promise<void>;
}
