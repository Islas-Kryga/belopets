import type { Proposal } from "../types/index.js";

/** `Proposal` de `frontend/core/types.ts` (sin el campo interno `movementId`). */
export type ProposalResponseDTO = Omit<Proposal, "movementId">;
