import type { Transaction, CreateTransactionInput } from "./transaction.types.js";

/**
 * Contrato de persistencia de `transactions`.
 *
 * Toda lectura filtra por `userId`: no existe `findById(id)` sin usuario.
 */
export interface TransactionsRepository {
    findByUserId(userId: string, limit: number): Promise<Transaction[]>;

    create(input: CreateTransactionInput): Promise<Transaction>;
}
