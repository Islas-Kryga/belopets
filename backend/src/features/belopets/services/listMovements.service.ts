import { transactionsRepository } from "../../transactions/index.js";
import type { Transaction } from "../../transactions/index.js";

/** Historial explicado: los últimos 50 movimientos (tope del repositorio). */
export const listMovementsService = async (userId: string): Promise<Transaction[]> =>
    transactionsRepository.findByUserId(userId, 50);
