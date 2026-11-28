import type { StructuredTool } from "@langchain/core/tools";

/** Categoría de una herramienta, para agrupar el catálogo en el frontend. */
export type ToolCategory =
    | "portafolio"
    | "mercado"
    | "movimientos"
    | "riesgo";

/**
 * Definición de una herramienta registrada.
 *
 * Se registra la tool ya construida (`tool`), porque en este MVP los endpoints
 * son generales y las herramientas no dependen de la sesión. Si más adelante
 * necesitas datos por usuario, cambia `tool` por una factory
 * `build: (context) => StructuredTool` y pásale el contexto desde el
 * orquestador; el resto del catálogo no cambia.
 */
export interface AgentToolDefinition {
    /** Identificador estable que el frontend envía en `tools[]`. */
    readonly id: string;
    readonly displayName: string;
    /** Texto que ve el LLM para decidir cuándo usar la herramienta. */
    readonly description: string;
    readonly category: ToolCategory;
    readonly tool: StructuredTool;
}

/** Proyección pública de una herramienta (sin la instancia de LangChain). */
export interface AvailableToolDTO {
    readonly id: string;
    readonly displayName: string;
    readonly description: string;
    readonly category: ToolCategory;
}
