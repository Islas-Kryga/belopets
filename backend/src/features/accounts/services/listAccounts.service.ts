import { accountsRepository } from "../index.js";
import type { Account } from "../types/index.js";

/** Cuentas del usuario autenticado. */
export const listAccountsService = async (
    userId: string,
): Promise<Account[]> => accountsRepository.findByUserId(userId);
