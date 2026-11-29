import { randomUUID } from "node:crypto";
import type { TransactionStatus } from "../../../core/db/index.js";
import { DEMO_TRANSACTIONS } from "../../../core/db/seeds/demoData.js";
import type { CreateTransactionInput, Transaction } from "../types/index.js";
import type { TransactionsRepository } from "./TransactionsRepository.js";

/**
 * Movimientos en RAM (`PERSISTENCE=memory`), sembrados con los datos demo.
 * Se pierden al reiniciar y no sirven con más de una instancia.
 *
 * ⚠️ PUNTO DE CONEXIÓN A BASE DE DATOS: con MySQL se usa
 * `DrizzleTransactionsRepository`; esta clase no cambia nada más.
 */
export class InMemoryTransactionsRepository implements TransactionsRepository {
    private readonly rows: Transaction[] = DEMO_TRANSACTIONS.map((t) => ({
        id: t.id,
        userId: t.userId,
        accountId: null,
        type: t.type,
        description: t.description,
        category: t.category,
        amount: t.amount,
        currency: t.currency ?? "MXN",
        occurredAt: new Date(t.occurredAt),
        agent: t.agent,
        status: "done",
        note: t.note ?? null,
    }));

    public async findByUserId(userId: string, limit: number): Promise<Transaction[]> {
        return this.rows
            .filter((row) => row.userId === userId)
            .sort((a, b) => b.occurredAt.getTime() - a.occurredAt.getTime())
            .slice(0, Math.max(1, Math.min(limit, 50)));
    }

    public async create(input: CreateTransactionInput): Promise<Transaction> {
        const row: Transaction = {
            ...input,
            id: randomUUID(),
            status: input.status ?? "done",
            note: input.note ?? null,
        };
        this.rows.push(row);
        return row;
    }

    public async updateStatus(
        id: string,
        userId: string,
        status: TransactionStatus,
        note: string,
    ): Promise<void> {
        const index = this.rows.findIndex((row) => row.id === id && row.userId === userId);
        const row = this.rows[index];
        if (row) this.rows[index] = { ...row, status, note };
    }

    /** Nube (Supabase): filas de un usuario, para guardarlas. */
    public exportUser(userId: string): Transaction[] {
        return this.rows.filter((row) => row.userId === userId);
    }

    /** Nube (Supabase): reemplaza las filas de un usuario por las guardadas. */
    public importUser(userId: string, rows: readonly Transaction[]): void {
        for (let i = this.rows.length - 1; i >= 0; i--) if (this.rows[i]?.userId === userId) this.rows.splice(i, 1);
        this.rows.push(...rows.map((row) => ({ ...row, userId, occurredAt: new Date(row.occurredAt) })));
    }
}
