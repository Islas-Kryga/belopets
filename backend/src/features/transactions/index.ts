import { METACONFIG } from "../../core/metaconfig/index.js";
import {
    DrizzleTransactionsRepository,
    InMemoryTransactionsRepository,
} from "./repositories/index.js";
import type { TransactionsRepository } from "./repositories/index.js";

/** Instancia única del repositorio de movimientos (`PERSISTENCE` elige). */
export const transactionsRepository: TransactionsRepository =
    METACONFIG.db.persistence === "memory"
        ? new InMemoryTransactionsRepository()
        : new DrizzleTransactionsRepository();

export type { TransactionsRepository } from "./repositories/index.js";
export { DrizzleTransactionsRepository, InMemoryTransactionsRepository } from "./repositories/index.js";
export type { CreateTransactionInput, Transaction } from "./types/index.js";
