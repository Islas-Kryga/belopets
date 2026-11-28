import type { ProposalResponseDTO } from "../../belopets/dto/index.js";

/** Respuesta de `POST /voice/turn`. */
export interface VoiceTurnResponseDTO {
    readonly replyText: string;
    readonly proposals: readonly ProposalResponseDTO[];
    readonly intent: string;
}
