import { accountsRepository } from "../index.js";
import type { Account } from "../account.types.js";

/** Cuentas del usuario autenticado. */
export const listAccountsService = async (
    userId: string,
): Promise<Account[]> => accountsRepository.findByUserId(userId);
