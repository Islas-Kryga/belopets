import { DrizzleAccountsRepository } from "./repositories/index.js";
import type { AccountsRepository } from "./repositories/index.js";

/** Instancia única del repositorio de cuentas. */
export const accountsRepository: AccountsRepository =
    new DrizzleAccountsRepository();

export type { AccountsRepository } from "./repositories/index.js";
export { DrizzleAccountsRepository } from "./repositories/index.js";
export type { Account, CreateAccountInput } from "./types/index.js";
