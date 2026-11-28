import { getDb } from "./client.js";

type Database = ReturnType<typeof getDb>;

/** Cliente que recibe el callback: solo sirve dentro de la transacción. */
export type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];

/**
 * Ejecuta un bloque dentro de una transacción.
 *
 * MySQL exige InnoDB para esto (es el default en MySQL 8). Úsalo cuando una
 * operación toca varias tablas: mover saldo en una transferencia, guardar un
 * subagente junto con sus herramientas normalizadas, etc.
 *
 * @example
 * await withTransaction(async (tx) => {
 *   await tx.insert(userSubagents).values(row);
 *   await tx.update(wallets).set({ balance: sql`balance - ${amount}` });
 * });
 */
export async function withTransaction<T>(
    run: (tx: Transaction) => Promise<T>,
): Promise<T> {
    return getDb().transaction(run);
}
