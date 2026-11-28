import { randomUUID } from "node:crypto";
import { and, asc, eq, sql } from "drizzle-orm";
import {
    getDb,
    isDuplicateEntryError,
    schema,
    type UserSubagentRow,
} from "../../../../core/db/index.js";
import { SubagentSlugConflictError } from "../../errors/index.js";
import type { UserSubagentRepository } from "./UserSubagentRepository.js";
import type {
    CreateUserSubagentInput,
    UserSubagent,
} from "../types/index.js";

const table = schema.userSubagents;

/** Fila de MySQL → modelo de dominio. */
function toDomain(row: UserSubagentRow): UserSubagent {
    return {
        id: row.id,
        userId: row.userId,
        slug: row.slug,
        displayName: row.displayName,
        description: row.description,
        systemPrompt: row.systemPrompt,
        // MySQL devuelve el JSON ya parseado, pero puede venir null si la fila
        // se insertó fuera de la app.
        tools: Array.isArray(row.tools) ? [...row.tools] : [],
        img: row.img,
        model: row.model,
        isActive: row.isActive,
        createdAt: row.createdAt,
    };
}

/**
 * Implementación de `user_subagents` sobre MySQL con Drizzle.
 *
 * Notas propias de MySQL:
 *  - No existe `RETURNING`, así que `create` construye el objeto de dominio con
 *    lo que acaba de insertar (el `id` lo genera la app con `randomUUID`).
 *  - `update` no devuelve la fila: `setActive` actualiza y vuelve a leer.
 *  - El slug duplicado lo detecta la base (índice único) y aquí se traduce a
 *    `SubagentSlugConflictError` para que el controller responda 409.
 */
export class DrizzleUserSubagentRepository implements UserSubagentRepository {
    public async create(
        input: CreateUserSubagentInput,
    ): Promise<UserSubagent> {
        const row: UserSubagentRow = {
            id: randomUUID(),
            userId: input.userId,
            slug: input.slug,
            displayName: input.displayName,
            description: input.description,
            systemPrompt: input.systemPrompt,
            tools: [...input.tools],
            img: input.img,
            model: input.model,
            isActive: true,
            createdAt: new Date(),
        };

        try {
            await getDb().insert(table).values(row);
        } catch (error) {
            if (isDuplicateEntryError(error)) {
                throw new SubagentSlugConflictError(input.slug);
            }

            throw error;
        }

        return toDomain(row);
    }

    public async findById(
        id: string,
        userId: string,
    ): Promise<UserSubagent | null> {
        const [row] = await getDb()
            .select()
            .from(table)
            .where(and(eq(table.id, id), eq(table.userId, userId)))
            .limit(1);

        return row ? toDomain(row) : null;
    }

    public async findByUserId(userId: string): Promise<UserSubagent[]> {
        const rows = await getDb()
            .select()
            .from(table)
            .where(eq(table.userId, userId))
            .orderBy(asc(table.createdAt));

        return rows.map(toDomain);
    }

    public async findActiveByUserId(userId: string): Promise<UserSubagent[]> {
        const rows = await getDb()
            .select()
            .from(table)
            .where(and(eq(table.userId, userId), eq(table.isActive, true)))
            .orderBy(asc(table.createdAt));

        return rows.map(toDomain);
    }

    public async existsBySlug(userId: string, slug: string): Promise<boolean> {
        const [row] = await getDb()
            .select({ id: table.id })
            .from(table)
            .where(and(eq(table.userId, userId), eq(table.slug, slug)))
            .limit(1);

        return row !== undefined;
    }

    public async countByUserId(userId: string): Promise<number> {
        const [row] = await getDb()
            .select({ total: sql<number>`count(*)` })
            .from(table)
            .where(eq(table.userId, userId));

        return Number(row?.total ?? 0);
    }

    public async setActive(
        id: string,
        userId: string,
        isActive: boolean,
    ): Promise<UserSubagent | null> {
        await getDb()
            .update(table)
            .set({ isActive })
            .where(and(eq(table.id, id), eq(table.userId, userId)));

        // MySQL no tiene RETURNING: se relee filtrando por dueño, así que
        // devuelve null de forma natural si no existía o no era suyo.
        return this.findById(id, userId);
    }
}
