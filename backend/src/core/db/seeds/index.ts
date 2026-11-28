import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { getDefaultSubagentModelName } from "../../llm/index.js";
import { getDb } from "../client.js";
import { schema } from "../index.js";
import { DEMO_SUBAGENTS, DEMO_USER_ID } from "./demoData.js";

export interface SeedResult {
    readonly inserted: number;
    readonly skipped: number;
}

/**
 * Inserta los subagentes demo que falten para el usuario "general".
 *
 * Idempotente: se puede correr N veces sin duplicar, porque compara por slug.
 */
export async function seed(): Promise<SeedResult> {
    const db = getDb();
    const table = schema.userSubagents;
    const model = getDefaultSubagentModelName();

    const existing = await db
        .select({ slug: table.slug })
        .from(table)
        .where(eq(table.userId, DEMO_USER_ID));

    const existingSlugs = new Set(existing.map((row) => row.slug));
    const missing = DEMO_SUBAGENTS.filter(
        (subagent) => !existingSlugs.has(subagent.slug),
    );

    if (missing.length === 0) {
        return { inserted: 0, skipped: DEMO_SUBAGENTS.length };
    }

    await db.insert(table).values(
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
            createdAt: new Date(),
        })),
    );

    return {
        inserted: missing.length,
        skipped: DEMO_SUBAGENTS.length - missing.length,
    };
}
