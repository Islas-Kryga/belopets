import type { ApprovalResponseDTO } from "../approvals/types/index.js";
import type { ChatActionResultDTO } from "./ChatActionResultDTO.js";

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
