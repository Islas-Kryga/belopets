import { DrizzleTransactionsRepository } from "./repositories/index.js";
import type { TransactionsRepository } from "./repositories/index.js";

/** Instancia única del repositorio de movimientos. */
export const transactionsRepository: TransactionsRepository =
    new DrizzleTransactionsRepository();

export type { TransactionsRepository } from "./repositories/index.js";
export { DrizzleTransactionsRepository } from "./repositories/index.js";
export type { CreateTransactionInput, Transaction } from "./types/index.js";
