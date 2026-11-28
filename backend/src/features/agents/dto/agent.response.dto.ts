import type { ApprovalResponseDTO } from "../approvals/approval.types.js";
import type { ToolCategory } from "../../../core/tools/types.js";

/** Herramienta expuesta al frontend para construir el formulario de subagente. */
export interface AvailableToolResponseDTO {
    readonly id: string;
    readonly displayName: string;
    readonly description: string;
    readonly category: ToolCategory;
    /** `true` si la herramienta exige aprobación humana antes de ejecutarse. */
    readonly requiresApproval: boolean;
}

export interface ToolsCatalogResponseDTO {
    readonly tools: AvailableToolResponseDTO[];
    readonly total: number;
}

/** Subagente tal como lo consume el frontend. */
export interface SubagentResponseDTO {
    readonly id: string;
    readonly slug: string;
    readonly displayName: string;
    readonly description: string;
    readonly systemPrompt: string;
    readonly tools: string[];
    readonly img: string | null;
    readonly model: string;
    readonly isActive: boolean;
    readonly createdAt: string;
}

/** Respuesta del orquestador financiero. */
export interface ChatResponseDTO {
    readonly reply: string;
    /** Id lógico de la conversación; reenvíalo para mantener el contexto. */
    readonly threadId: string;
    readonly model: string;
    /** Slugs de los subagentes que se cargaron en esta ejecución. */
    readonly subagents: string[];
    /**
     * Solicitud pendiente de aprobación humana. Cuando viene, el grafo está
     * pausado y hay que resolverla con `POST /api/agents/approvals/:id`.
     */
    readonly approval: ApprovalResponseDTO | null;
    /** Resultado de una aprobación ya resuelta (`approve`). */
    readonly result?: ChatActionResultDTO | null;
}

/** Qué pasó con una aprobación resuelta. */
export interface ChatActionResultDTO {
    readonly status: "executed" | "rejected";
    readonly tool: string;
    readonly receipt?: unknown;
}
