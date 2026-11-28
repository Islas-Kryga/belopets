import { transactionsRepository } from "../index.js";
import type { Transaction } from "../transaction.types.js";

/** Movimientos del usuario autenticado, del más reciente al más antiguo. */
export const listTransactionsService = async (
    userId: string,
    limit: number,
): Promise<Transaction[]> => transactionsRepository.findByUserId(userId, limit);
