import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { getDefaultSubagentModelName } from "../../llm/index.js";
import { getDb } from "../client.js";
import { schema } from "../index.js";
import {
    DEMO_ACCOUNTS,
    DEMO_SUBAGENTS,
    DEMO_TRANSACTIONS,
    DEMO_USERS,
    DEMO_USER_ID,
} from "./demoData.js";

export interface SeedResult {
    readonly users: number;
    readonly accounts: number;
    readonly transactions: number;
    readonly subagents: number;
    readonly skipped: number;
}

/**
 * Inserta los datos demo que falten.
 *
 * Idempotente: compara por id de usuario, `(userId, kind)` de cuenta y slug de
 * subagente, así que se puede correr N veces sin duplicar.
 *
 * El orden importa: `user_subagents.user_id` y `accounts.user_id` son FK a
 * `users.id`, así que los usuarios van primero.
 */
export async function seed(): Promise<SeedResult> {
    const db = getDb();
    const now = new Date();

    /* 1. Usuarios */
    const existingUsers = await db
        .select({ id: schema.users.id })
        .from(schema.users);
    const knownUserIds = new Set(existingUsers.map((row) => row.id));

    const newUsers = DEMO_USERS.filter((user) => !knownUserIds.has(user.id));

    if (newUsers.length > 0) {
        await db.insert(schema.users).values(
            newUsers.map((user) => ({
                id: user.id,
                email: user.email,
                displayName: user.displayName,
                isActive: true,
                createdAt: now,
                updatedAt: now,
            })),
        );
    }

    /* 2. Cuentas */
    const existingAccounts = await db
        .select({
            userId: schema.accounts.userId,
            kind: schema.accounts.kind,
        })
        .from(schema.accounts);
    const knownAccountKeys = new Set(
        existingAccounts.map((row) => `${row.userId}:${row.kind}`),
    );

    const newAccounts = DEMO_ACCOUNTS.filter(
        (account) => !knownAccountKeys.has(`${account.userId}:${account.kind}`),
    );

    if (newAccounts.length > 0) {
        await db.insert(schema.accounts).values(
            newAccounts.map((account) => ({
                id: randomUUID(),
                userId: account.userId,
                kind: account.kind,
                alias: account.alias,
                currency: account.currency ?? "MXN",
                balance: account.balance.toFixed(2),
                isActive: true,
                createdAt: now,
                updatedAt: now,
            })),
        );
    }

    /* 3. Movimientos */
    const existingTransactions = await db
        .select({ id: schema.transactions.id })
        .from(schema.transactions);
    const knownTransactionIds = new Set(
        existingTransactions.map((row) => row.id),
    );

    const newTransactions = DEMO_TRANSACTIONS.filter(
        (transaction) => !knownTransactionIds.has(transaction.id),
    );

    if (newTransactions.length > 0) {
        await db.insert(schema.transactions).values(
            newTransactions.map((transaction) => ({
                id: transaction.id,
                userId: transaction.userId,
                accountId: null,
                type: transaction.type,
                description: transaction.description,
                category: transaction.category,
                amount: transaction.amount.toFixed(2),
                currency: transaction.currency ?? "MXN",
                occurredAt: new Date(transaction.occurredAt),
                agent: transaction.agent,
                note: transaction.note ?? null,
                createdAt: now,
            })),
        );
    }

    /* 4. Subagentes */
    const model = getDefaultSubagentModelName();
    const existingSubagents = await db
        .select({ slug: schema.userSubagents.slug })
        .from(schema.userSubagents)
        .where(eq(schema.userSubagents.userId, DEMO_USER_ID));

    const knownSlugs = new Set(existingSubagents.map((row) => row.slug));
    const missing = DEMO_SUBAGENTS.filter((s) => !knownSlugs.has(s.slug));

    if (missing.length > 0) {
        await db.insert(schema.userSubagents).values(
            missing.map((subagent) => ({
                id: randomUUID(),
                userId: DEMO_USER_ID,
                slug: subagent.slug,
                displayName: subagent.displayName,
                description: subagent.description,
                systemPrompt: subagent.systemPrompt,
                tools: [...subagent.tools],
                img: subagent.img,
                model,
                isActive: true,
                createdAt: now,
            })),
        );
    }

    return {
        users: newUsers.length,
        accounts: newAccounts.length,
        transactions: newTransactions.length,
        subagents: missing.length,
        skipped: DEMO_SUBAGENTS.length - missing.length,
    };
}
