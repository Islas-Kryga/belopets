import { sql } from "drizzle-orm";
import {
    boolean,
    datetime,
    mysqlTable,
    uniqueIndex,
    varchar,
} from "drizzle-orm/mysql-core";

/**
 * Usuarios del sistema.
 *
 * `id` es `varchar(64)` y no `uuid` a propósito: `user_subagents.user_id` ya es
 * `varchar(64)` y contiene el valor `'general'`. Si el tipo no coincide, el FK
 * no se puede crear.
 */
export const users = mysqlTable(
    "users",
    {
        id: varchar("id", { length: 64 }).primaryKey(),
        email: varchar("email", { length: 255 }).notNull(),
        displayName: varchar("display_name", { length: 120 }).notNull(),
        isActive: boolean("is_active").notNull().default(true),
        createdAt: datetime("created_at", { mode: "date", fsp: 3 })
            .notNull()
            .default(sql`CURRENT_TIMESTAMP(3)`),
        updatedAt: datetime("updated_at", { mode: "date", fsp: 3 })
            .notNull()
            .default(sql`CURRENT_TIMESTAMP(3)`)
            // `onUpdateNow()` solo existe para `timestamp`; con `datetime` se
            // actualiza desde el cliente en cada UPDATE.
            .$onUpdate(() => new Date()),
    },
    (table) => [uniqueIndex("users_email_uq").on(table.email)],
);

/** Fila tal como sale de MySQL. */
export type UserRow = typeof users.$inferSelect;

/** Datos para un `INSERT`. */
export type NewUserRow = typeof users.$inferInsert;
