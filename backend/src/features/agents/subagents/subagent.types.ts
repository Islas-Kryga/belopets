/**
 * Modelo de dominio de un subagente personalizado.
 *
 * Mapea 1:1 la tabla `user_subagents` descrita en el esquema sugerido:
 * `id, userId, slug, displayName, description, systemPrompt, tools, img,
 * model, isActive, createdAt`.
 */
export interface UserSubagent {
    readonly id: string;
    /** Dueño del subagente. Toda consulta se filtra por este campo. */
    readonly userId: string;
    /** Identificador técnico para el LLM (`task.subagent_type`). */
    readonly slug: string;
    readonly displayName: string;
    readonly description: string;
    readonly systemPrompt: string;
    /** Ids de herramientas del registro central. */
    readonly tools: readonly string[];
    readonly img: string | null;
    readonly model: string;
    readonly isActive: boolean;
    readonly createdAt: Date;
}

/** Datos necesarios para crear un subagente (el `id` lo genera el repositorio). */
export interface CreateUserSubagentInput {
    readonly userId: string;
    readonly slug: string;
    readonly displayName: string;
    readonly description: string;
    readonly systemPrompt: string;
    readonly tools: readonly string[];
    readonly img: string | null;
    readonly model: string;
}
