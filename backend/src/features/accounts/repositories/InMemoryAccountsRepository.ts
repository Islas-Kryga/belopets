import { randomUUID } from "node:crypto";
import { DEMO_ACCOUNTS } from "../../../core/db/seeds/demoData.js";
import { AccountAlreadyExistsError } from "../errors/index.js";
import type { Account, CreateAccountInput } from "../types/index.js";
import type { AccountDelta, AccountsRepository } from "./AccountsRepository.js";

const round = (n: number) => Math.round(n * 100) / 100;

/**
 * Cuentas en RAM (`PERSISTENCE=memory`), sembradas con los datos demo.
 * Se pierden al reiniciar y no sirven con más de una instancia.
 *
 * ⚠️ PUNTO DE CONEXIÓN A BASE DE DATOS: con MySQL se usa
 * `DrizzleAccountsRepository`.
 */
export class InMemoryAccountsRepository implements AccountsRepository {
    private readonly rows: Account[] = DEMO_ACCOUNTS.map((a) => ({
        id: randomUUID(),
        userId: a.userId,
        kind: a.kind,
        alias: a.alias,
        currency: a.currency ?? "MXN",
        balance: a.balance,
        isActive: true,
        createdAt: new Date(),
    }));

    public async findByUserId(userId: string): Promise<Account[]> {
        return this.rows.filter((row) => row.userId === userId);
    }

    public async findById(id: string, userId: string): Promise<Account | null> {
        return this.rows.find((row) => row.id === id && row.userId === userId) ?? null;
    }

    public async create(input: CreateAccountInput): Promise<Account> {
        if (this.rows.some((row) => row.userId === input.userId && row.kind === input.kind)) {
            throw new AccountAlreadyExistsError(input.kind);
        }
        const row: Account = { ...input, id: randomUUID(), isActive: true, createdAt: new Date() };
        this.rows.push(row);
        return row;
    }

    // Sin await entre leer y escribir: dentro de un proceso de Node es atómico.
    public async applyDeltas(userId: string, deltas: readonly AccountDelta[]): Promise<boolean> {
        const next = deltas.map((d) => {
            const index = this.rows.findIndex((r) => r.id === d.accountId && r.userId === userId);
            const row = this.rows[index];
            return row ? { index, row: { ...row, balance: round(row.balance + d.delta) } } : null;
        });

        if (next.some((n) => n === null || n.row.balance < 0)) return false;

        for (const n of next) if (n) this.rows[n.index] = n.row;
        return true;
    }

    /** Nube (Supabase): filas de un usuario, para guardarlas. */
    public exportUser(userId: string): Account[] {
        return this.rows.filter((row) => row.userId === userId);
    }

    /** Nube (Supabase): reemplaza las filas de un usuario por las guardadas. */
    public importUser(userId: string, rows: readonly Account[]): void {
        for (let i = this.rows.length - 1; i >= 0; i--) if (this.rows[i]?.userId === userId) this.rows.splice(i, 1);
        this.rows.push(...rows.map((row) => ({ ...row, userId, createdAt: new Date(row.createdAt) })));
    }
}
