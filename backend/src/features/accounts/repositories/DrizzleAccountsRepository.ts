import { randomUUID } from "node:crypto";
import { and, asc, eq, inArray } from "drizzle-orm";
import {
    getDb,
    isDuplicateEntryError,
    schema,
    withTransaction,
} from "../../../core/db/index.js";
import type { AccountRow } from "../../../core/db/index.js";
import { AccountAlreadyExistsError } from "../errors/index.js";
import type { Account, CreateAccountInput } from "../types/index.js";
import type { AccountDelta, AccountsRepository } from "./AccountsRepository.js";

const table = schema.accounts;

/** Fila de MySQL → dominio (`balance` sale como string). */
function toDomain(row: AccountRow): Account {
    return {
        id: row.id,
        userId: row.userId,
        kind: row.kind,
        alias: row.alias,
        currency: row.currency,
        balance: Number(row.balance),
        isActive: row.isActive,
        createdAt: row.createdAt,
    };
}

export class DrizzleAccountsRepository implements AccountsRepository {
    public async findByUserId(userId: string): Promise<Account[]> {
        const rows = await getDb()
            .select()
            .from(table)
            .where(eq(table.userId, userId))
            .orderBy(asc(table.createdAt));

        return rows.map(toDomain);
    }

    public async findById(id: string, userId: string): Promise<Account | null> {
        const [row] = await getDb()
            .select()
            .from(table)
            .where(and(eq(table.id, id), eq(table.userId, userId)))
            .limit(1);

        return row ? toDomain(row) : null;
    }

    public async create(input: CreateAccountInput): Promise<Account> {
        const row: AccountRow = {
            id: randomUUID(),
            userId: input.userId,
            kind: input.kind,
            alias: input.alias,
            currency: input.currency,
            balance: input.balance.toFixed(2),
            isActive: true,
            createdAt: new Date(),
            updatedAt: new Date(),
        };

        try {
            await getDb().insert(table).values(row);
        } catch (error) {
            if (isDuplicateEntryError(error)) {
                throw new AccountAlreadyExistsError(input.kind);
            }

            throw error;
        }

        return toDomain(row);
    }

    public async applyDeltas(userId: string, deltas: readonly AccountDelta[]): Promise<boolean> {
        const ids = deltas.map((d) => d.accountId);

        return withTransaction(async (tx) => {
            // FOR UPDATE: dos aprobaciones simultáneas no pueden leer el mismo saldo.
            const rows = await tx
                .select()
                .from(table)
                .where(and(eq(table.userId, userId), inArray(table.id, ids)))
                .for("update");

            const next = deltas.map((d) => {
                const row = rows.find((r) => r.id === d.accountId);
                return row ? { id: row.id, balance: Number(row.balance) + d.delta } : null;
            });

            if (next.some((n) => n === null || n.balance < -0.004)) return false;

            for (const n of next) {
                if (!n) continue;
                await tx
                    .update(table)
                    .set({ balance: n.balance.toFixed(2) })
                    .where(and(eq(table.id, n.id), eq(table.userId, userId)));
            }

            return true;
        });
    }
}
