import { sql } from "drizzle-orm";
import {
    boolean,
    datetime,
    index,
    json,
    mysqlTable,
    text,
    uniqueIndex,
    varchar,
} from "drizzle-orm/mysql-core";
import { users } from "./users.js";

/**
 * Subagentes personalizados creados por los usuarios.
 *
 * Decisiones de schema y por qué:
 *  - `id` es `varchar(36)` con UUID generado en la app: MySQL no tiene tipo UUID
 *    ni `gen_random_uuid()`.
 *  - `user_id` es `varchar(64)` y no `text` porque MySQL no puede indexar `text`
 *    sin longitud de prefijo, y necesitamos el índice único compuesto.
 *  - `tools` es `json`: MySQL lo valida y lo devuelve como array; no es
 *    indexable, pero aquí solo se lee completo.
 *  - `created_at` es `datetime(3)` y no `timestamp`: `timestamp` convierte zona
 *    horaria solo y topa en 2038.
 */
export const userSubagents = mysqlTable(
    "user_subagents",
    {
        id: varchar("id", { length: 36 }).primaryKey(),
        userId: varchar("user_id", { length: 64 })
            .notNull()
            .references(() => users.id, { onDelete: "cascade" }),
        slug: varchar("slug", { length: 64 }).notNull(),
        displayName: varchar("display_name", { length: 120 }).notNull(),
        description: varchar("description", { length: 500 }).notNull(),
        systemPrompt: text("system_prompt").notNull(),
        tools: json("tools").$type<string[]>().notNull(),
        img: varchar("img", { length: 500 }),
        model: varchar("model", { length: 100 }).notNull(),
        isActive: boolean("is_active").notNull().default(true),
        createdAt: datetime("created_at", { mode: "date", fsp: 3 })
            .notNull()
            .default(sql`CURRENT_TIMESTAMP(3)`),
    },
    (table) => [
        // Garantía a nivel de base de datos: un usuario no puede tener dos
        // subagentes con el mismo slug (el LLM necesita distinguirlos).
        uniqueIndex("user_subagents_user_slug_uq").on(table.userId, table.slug),
        // Consulta que hace /api/agents/chat al cargar los subagentes activos.
        index("user_subagents_user_active_idx").on(table.userId, table.isActive),
    ],
);

/** Fila tal como sale de MySQL. */
export type UserSubagentRow = typeof userSubagents.$inferSelect;

/** Datos para un `INSERT`. */
export type NewUserSubagentRow = typeof userSubagents.$inferInsert;
