import type { BoxResponseDTO } from "./BoxResponseDTO.js";
import type { ProposalResponseDTO } from "./ProposalResponseDTO.js";

/** Respuesta de aprobar y deshacer: la propuesta y las cajitas ya actualizadas. */
export type ProposalWithBoxesResponseDTO = ProposalResponseDTO & { readonly boxes: readonly BoxResponseDTO[] };
