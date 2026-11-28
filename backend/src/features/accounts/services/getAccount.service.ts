import { accountsRepository } from "../index.js";
import { AccountNotFoundError } from "../errors/index.js";
import type { Account } from "../types/index.js";

/**
 * Una cuenta del usuario autenticado.
 *
 * @throws {AccountNotFoundError} si no existe o pertenece a otro usuario.
 */
export const getAccountService = async (
    userId: string,
    id: string,
): Promise<Account> => {
    const account = await accountsRepository.findById(id, userId);

    if (!account) {
        throw new AccountNotFoundError(id);
    }

    return account;
};
