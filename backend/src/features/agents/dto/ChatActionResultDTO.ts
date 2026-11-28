/** Qué pasó con una aprobación resuelta. */
export interface ChatActionResultDTO {
    readonly status: "executed" | "rejected";
    readonly tool: string;
    readonly receipt?: unknown;
}
