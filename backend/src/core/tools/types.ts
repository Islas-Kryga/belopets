import type { StructuredTool } from "@langchain/core/tools";

/** Categoría de una herramienta, para agrupar el catálogo en el frontend. */
export type ToolCategory =
    | "portafolio"
    | "mercado"
    | "movimientos"
    | "riesgo";

/**
 * Contexto de ejecución de una herramienta.
 *
 * El `userId` **nunca** forma parte del `schema` de entrada: se inyecta al
 * construir la tool, así que el LLM no puede cambiarlo ni leer datos de otra
 * cuenta.
 */
export interface ToolContext {
    readonly userId: string;
}

/**
 * Definición de una herramienta del catálogo.
 *
 * Se guarda una **factory**, no una instancia: cada orquestador construye sus
 * tools amarradas al usuario de la sesión.
 */
export interface AgentToolDefinition {
    /** Identificador estable que el frontend envía en `tools[]`. */
    readonly id: string;
    readonly displayName: string;
    /** Texto que ve el LLM para decidir cuándo usar la herramienta. */
    readonly description: string;
    readonly category: ToolCategory;
    /**
     * `true` = el grafo se pausa antes de ejecutarla y el usuario debe aprobar
     * (human-in-the-loop). El orquestador lo traduce a `interruptOn`.
     */
    readonly requiresApproval?: boolean;
    readonly build: (context: ToolContext) => StructuredTool;
}

/** Proyección pública de una herramienta (sin la factory). */
export interface AvailableToolDTO {
    readonly id: string;
    readonly displayName: string;
    readonly description: string;
    readonly category: ToolCategory;
    readonly requiresApproval: boolean;
}
