import { DrizzleAccountsRepository } from "./DrizzleAccountsRepository.js";
import type { AccountsRepository } from "./accounts.repository.js";

/** Instancia única del repositorio de cuentas. */
export const accountsRepository: AccountsRepository =
    new DrizzleAccountsRepository();

export type { AccountsRepository } from "./accounts.repository.js";
export type { Account, CreateAccountInput } from "./account.types.js";
