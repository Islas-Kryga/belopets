import { sql } from "drizzle-orm";
import {
    boolean,
    char,
    datetime,
    decimal,
    index,
    mysqlEnum,
    mysqlTable,
    uniqueIndex,
    varchar,
} from "drizzle-orm/mysql-core";
import { users } from "./users.js";

/** Tipos de cuenta que maneja la app (las "cajitas" del diseño). */
export const ACCOUNT_KINDS = [
    "debito",
    "ahorro",
    "impuestos",
    "emergencias",
    "tarjeta",
] as const;

export type AccountKind = (typeof ACCOUNT_KINDS)[number];

/**
 * Cuentas (y cajitas) por usuario.
 *
 * `balance` es `decimal(14,2)` y no `float`: el dinero no se representa con
 * binario. Drizzle lo devuelve como string; el repositorio lo convierte.
 */
export const accounts = mysqlTable(
    "accounts",
    {
        id: varchar("id", { length: 36 }).primaryKey(),
        userId: varchar("user_id", { length: 64 })
            .notNull()
            .references(() => users.id, { onDelete: "cascade" }),
        kind: mysqlEnum("kind", ACCOUNT_KINDS).notNull(),
        alias: varchar("alias", { length: 80 }).notNull(),
        currency: char("currency", { length: 3 }).notNull().default("MXN"),
        balance: decimal("balance", { precision: 14, scale: 2 })
            .notNull()
            .default("0.00"),
        isActive: boolean("is_active").notNull().default(true),
        createdAt: datetime("created_at", { mode: "date", fsp: 3 })
            .notNull()
            .default(sql`CURRENT_TIMESTAMP(3)`),
        updatedAt: datetime("updated_at", { mode: "date", fsp: 3 })
            .notNull()
            .default(sql`CURRENT_TIMESTAMP(3)`)
            .$onUpdate(() => new Date()),
    },
    (table) => [
        // Un usuario no puede tener dos cuentas del mismo tipo (MVP).
        uniqueIndex("accounts_user_kind_uq").on(table.userId, table.kind),
        index("accounts_user_idx").on(table.userId),
    ],
);

export type AccountRow = typeof accounts.$inferSelect;
export type NewAccountRow = typeof accounts.$inferInsert;
