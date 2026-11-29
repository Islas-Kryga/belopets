import type { TransactionType } from "../../../core/db/index.js";
import { InternalError } from "../../../core/http/errors/index.js";
import { beloMcp } from "../../beloMcp/index.js";
import type { McpOperation } from "../../beloMcp/index.js";
import { transactionsRepository } from "../../transactions/index.js";
import type { Transaction } from "../../transactions/index.js";
import { InsufficientBalanceError } from "../errors/index.js";

/** El movimiento recién registrado por el MCP, para devolverlo al frontend. */
export const findMovement = async (userId: string, id: string | null): Promise<Transaction> => {
    const tx = (await transactionsRepository.findByUserId(userId, 50)).find((t) => t.id === id);
    if (!tx) throw new InternalError("No encontramos el movimiento que se acaba de registrar.");
    return tx;
};

/**
 * Movimiento que hace el propio usuario sobre su saldo libre (ingresar,
 * enviar). No pasa por los pets: es una acción directa suya, aprobada por él,
 * ejecutada por el MCP de Belo. Datos simulados.
 *
 * @throws {InsufficientBalanceError} si dejaría el saldo libre en negativo.
 */
export const applyWalletMovement = async (
    userId: string,
    delta: number,
    entry: { readonly type: TransactionType; readonly description: string; readonly note: string },
): Promise<Transaction> => {
    const amount = Math.abs(delta);
    const operation: McpOperation =
        delta >= 0
            ? { kind: "deposit", toKind: "debito", amount }
            : { kind: "pay", fromKind: "debito", amount, payee: entry.description };
    const receipt = await beloMcp.executeApprovedOperation(userId, operation, { by: "user" }, { ...entry, agent: null });
    if (!receipt) throw new InsufficientBalanceError("No te alcanza el saldo libre para ese monto.");
    return findMovement(userId, receipt.transactionId);
};
