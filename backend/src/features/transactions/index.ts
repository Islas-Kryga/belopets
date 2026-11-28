import { DrizzleTransactionsRepository } from "./DrizzleTransactionsRepository.js";
import type { TransactionsRepository } from "./transactions.repository.js";

/** Instancia única del repositorio de movimientos. */
export const transactionsRepository: TransactionsRepository =
    new DrizzleTransactionsRepository();

export type { TransactionsRepository } from "./transactions.repository.js";
export type {
    CreateTransactionInput,
    Transaction,
} from "./transaction.types.js";
