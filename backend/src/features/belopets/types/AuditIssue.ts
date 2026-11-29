/** Códigos con los que el Auditor detiene una propuesta (los mismos del error HTTP). */
export type AuditCode =
    | "PET_DISABLED"
    | "PERMISSION_DENIED"
    | "PROPOSAL_EXPIRED"
    | "ALREADY_RESOLVED"
    | "VALIDATION_ERROR"
    | "CAP_EXCEEDED"
    | "DAILY_CAP_EXCEEDED"
    | "INSUFFICIENT_BALANCE";

/** Por qué el Auditor detiene una propuesta; `reason` ya está en lenguaje simple. */
export interface AuditIssue {
    readonly code: AuditCode;
    readonly reason: string;
}
