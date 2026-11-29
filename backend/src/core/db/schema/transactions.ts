import { sql } from "drizzle-orm";
import {
    char,
    datetime,
    decimal,
    index,
    mysqlEnum,
    mysqlTable,
    varchar,
} from "drizzle-orm/mysql-core";
import { accounts } from "./accounts.js";
import { users } from "./users.js";

/** Tipos de movimiento que registra la app. */
export const TRANSACTION_TYPES = [
    "income",
    "expense",
    "transfer",
    "saving",
    "tax",
    "security",
] as const;

export type TransactionType = (typeof TRANSACTION_TYPES)[number];

/**
 * Estado del movimiento. `rejected` y `undone` no mueven saldo: quedan en el
 * historial para explicar lo que un pet propuso y no se hizo.
 */
export const TRANSACTION_STATUSES = ["done", "rejected", "undone"] as const;

export type TransactionStatus = (typeof TRANSACTION_STATUSES)[number];

/**
 * Movimientos por usuario.
 *
 * `amount` va **con signo**: positivo entra, negativo sale. Así sumar el saldo
 * de un periodo es un `SUM(amount)` y no hay que interpretar el tipo.
 *
 * `agent` guarda quién lo provocó (`Piggie`, `Taxie`, `Spike`) o `null` si fue
 * el usuario directamente.
 */
export const transactions = mysqlTable(
    "transactions",
    {
        id: varchar("id", { length: 36 }).primaryKey(),
        userId: varchar("user_id", { length: 64 })
            .notNull()
            .references(() => users.id, { onDelete: "cascade" }),
        /** Cuenta afectada; `null` si fue una operación sin cuenta (ej. mercado). */
        accountId: varchar("account_id", { length: 36 }).references(
            () => accounts.id,
            { onDelete: "set null" },
        ),
        type: mysqlEnum("type", TRANSACTION_TYPES).notNull(),
        description: varchar("description", { length: 200 }).notNull(),
        category: varchar("category", { length: 80 }),
        amount: decimal("amount", { precision: 14, scale: 2 }).notNull(),
        currency: char("currency", { length: 3 }).notNull().default("MXN"),
        occurredAt: datetime("occurred_at", { mode: "date", fsp: 3 }).notNull(),
        agent: varchar("agent", { length: 40 }),
        status: mysqlEnum("status", TRANSACTION_STATUSES).notNull().default("done"),
        /** El "por qué" en lenguaje simple que ve el usuario en el historial. */
        note: varchar("note", { length: 300 }),
        createdAt: datetime("created_at", { mode: "date", fsp: 3 })
            .notNull()
            .default(sql`CURRENT_TIMESTAMP(3)`),
    },
    (table) => [
        // La consulta real: últimos movimientos de un usuario.
        index("transactions_user_occurred_idx").on(
            table.userId,
            table.occurredAt,
        ),
    ],
);

export type TransactionRow = typeof transactions.$inferSelect;
export type NewTransactionRow = typeof transactions.$inferInsert;
