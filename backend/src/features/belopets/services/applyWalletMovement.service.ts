import type { TransactionType } from "../../../core/db/index.js";
import { AccountNotFoundError } from "../../accounts/errors/index.js";
import { accountsRepository } from "../../accounts/index.js";
import { transactionsRepository } from "../../transactions/index.js";
import type { Transaction } from "../../transactions/index.js";
import { InsufficientBalanceError } from "../errors/index.js";
import { loadBoxAccounts } from "./loadBoxAccounts.service.js";

/**
 * Movimiento que hace el propio usuario sobre su saldo libre (ingresar, enviar,
 * convertir). No pasa por los pets: es una acción directa suya. Datos simulados.
 *
 * @throws {InsufficientBalanceError} si dejaría el saldo libre en negativo.
 */
export const applyWalletMovement = async (
    userId: string,
    delta: number,
    entry: { readonly type: TransactionType; readonly description: string; readonly note: string },
): Promise<Transaction> => {
    const { disponible } = await loadBoxAccounts(userId);
    if (!disponible) throw new AccountNotFoundError("debito");

    const moved = await accountsRepository.applyDeltas(userId, [{ accountId: disponible.id, delta }]);
    if (!moved) throw new InsufficientBalanceError("No te alcanza el saldo libre para ese monto.");

    return transactionsRepository.create({
        userId,
        accountId: disponible.id,
        type: entry.type,
        description: entry.description,
        category: null,
        amount: delta,
        currency: disponible.currency,
        occurredAt: new Date(),
        agent: null,
        note: entry.note,
    });
};
