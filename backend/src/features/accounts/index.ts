import { METACONFIG } from "../../core/metaconfig/index.js";
import {
    DrizzleAccountsRepository,
    InMemoryAccountsRepository,
} from "./repositories/index.js";
import type { AccountsRepository } from "./repositories/index.js";

/** Instancia única del repositorio de cuentas. */
export const accountsRepository: AccountsRepository =

    METACONFIG.db.persistence === "memory"
        ? new InMemoryAccountsRepository()
        : new DrizzleAccountsRepository();

export type { AccountDelta, AccountsRepository } from "./repositories/index.js";
export { DrizzleAccountsRepository, InMemoryAccountsRepository } from "./repositories/index.js";
export type { Account, CreateAccountInput } from "./types/index.js";
