import { desc, eq } from "drizzle-orm";
import { getDb, schema } from "../../db/index.js";
import type { AccountKind, TransactionType } from "../../db/index.js";

/**
 * Lecturas que usan las herramientas del LLM.
 *
 * Vive en `core/tools` y consulta `core/db` directamente (core → core). No
 * importa los repositorios de `features/`, porque `core` no puede depender de
 * `features`: la regla está en `SKILL.md`.
 */

export interface AccountSnapshot {
    readonly id: string;
    readonly kind: AccountKind;
    readonly alias: string;
    readonly balance: number;
    readonly currency: string;
}

export async function loadAccounts(userId: string): Promise<AccountSnapshot[]> {
    const rows = await getDb()
        .select()
        .from(schema.accounts)
        .where(eq(schema.accounts.userId, userId));

    return rows.map((row) => ({
        id: row.id,
        kind: row.kind,
        alias: row.alias,
        balance: Number(row.balance),
        currency: row.currency,
    }));
}

export interface BalanceSummary {
    readonly currency: string;
    readonly available: number;
    readonly savings: number;
    readonly taxes: number;
    readonly emergencies: number;
    readonly card: number;
    readonly total: number;
    readonly accounts: readonly AccountSnapshot[];
}

const round2 = (value: number): number =>
    Math.round((value + Number.EPSILON) * 100) / 100;

/** Saldos del usuario, agrupados por tipo de cuenta. */
export async function loadBalances(userId: string): Promise<BalanceSummary> {
    const accounts = await loadAccounts(userId);
    const byKind = new Map<AccountKind, number>();

    for (const account of accounts) {
        byKind.set(account.kind, (byKind.get(account.kind) ?? 0) + account.balance);
    }

    const total = accounts.reduce((sum, account) => sum + account.balance, 0);

    return {
        currency: accounts[0]?.currency ?? "MXN",
        available: round2(byKind.get("debito") ?? 0),
        savings: round2(byKind.get("ahorro") ?? 0),
        taxes: round2(byKind.get("impuestos") ?? 0),
        emergencies: round2(byKind.get("emergencias") ?? 0),
        card: round2(byKind.get("tarjeta") ?? 0),
        total: round2(total),
        accounts,
    };
}

export interface TransactionSnapshot {
    readonly id: string;
    readonly type: TransactionType;
    readonly description: string;
    readonly category: string | null;
    readonly amount: number;
    readonly currency: string;
    readonly occurredAt: string;
    readonly agent: string | null;
}

/** Últimos movimientos del usuario, del más reciente al más antiguo. */
export async function loadRecentTransactions(
    userId: string,
    limit: number,
): Promise<TransactionSnapshot[]> {
    const rows = await getDb()
        .select()
        .from(schema.transactions)
        .where(eq(schema.transactions.userId, userId))
        .orderBy(desc(schema.transactions.occurredAt))
        .limit(Math.max(1, Math.min(limit, 50)));

    return rows.map((row) => ({
        id: row.id,
        type: row.type,
        description: row.description,
        category: row.category,
        amount: Number(row.amount),
        currency: row.currency,
        occurredAt: row.occurredAt.toISOString(),
        agent: row.agent,
    }));
}
