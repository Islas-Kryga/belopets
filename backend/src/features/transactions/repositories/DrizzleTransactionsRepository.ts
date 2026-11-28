import { randomUUID } from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import { getDb, schema } from "../../../core/db/index.js";
import type { TransactionRow, TransactionStatus } from "../../../core/db/index.js";
import type { CreateTransactionInput, Transaction } from "../types/index.js";
import type { TransactionsRepository } from "./TransactionsRepository.js";

const table = schema.transactions;

function toDomain(row: TransactionRow): Transaction {
    return {
        id: row.id,
        userId: row.userId,
        accountId: row.accountId,
        type: row.type,
        description: row.description,
        category: row.category,
        amount: Number(row.amount),
        currency: row.currency,
        occurredAt: row.occurredAt,
        agent: row.agent,
        status: row.status,
        note: row.note,
    };
}

export class DrizzleTransactionsRepository implements TransactionsRepository {
    public async findByUserId(
        userId: string,
        limit: number,
    ): Promise<Transaction[]> {
        const rows = await getDb()
            .select()
            .from(table)
            .where(eq(table.userId, userId))
            .orderBy(desc(table.occurredAt))
            .limit(Math.max(1, Math.min(limit, 50)));

        return rows.map(toDomain);
    }

    public async create(input: CreateTransactionInput): Promise<Transaction> {
        const row: TransactionRow = {
            id: randomUUID(),
            userId: input.userId,
            accountId: input.accountId,
            type: input.type,
            description: input.description,
            category: input.category,
            amount: input.amount.toFixed(2),
            currency: input.currency,
            occurredAt: input.occurredAt,
            agent: input.agent,
            status: input.status ?? "done",
            note: input.note ?? null,
            createdAt: new Date(),
        };

        await getDb().insert(table).values(row);

        return toDomain(row);
    }

    public async updateStatus(
        id: string,
        userId: string,
        status: TransactionStatus,
        note: string,
    ): Promise<void> {
        await getDb()
            .update(table)
            .set({ status, note })
            .where(and(eq(table.id, id), eq(table.userId, userId)));
    }
}
