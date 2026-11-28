import type { ApprovalActionDTO } from "./ApprovalActionDTO.js";
import type { ApprovalAmountDTO } from "./ApprovalAmountDTO.js";

/** Solicitud de aprobación tal como la consume el frontend. */
export interface ApprovalResponseDTO {
    readonly id: string;
    readonly subagent: string | null;
    readonly tool: string;
    readonly title: string;
    readonly summary: string;
    readonly amount: ApprovalAmountDTO | null;
    readonly action: ApprovalActionDTO | null;
    readonly reason: string | null;
    readonly args: Record<string, unknown>;
    readonly createdAt: string;
    readonly expiresAt: string;
}
