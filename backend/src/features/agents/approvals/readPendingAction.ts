/** Acción que LangGraph dejó pendiente de aprobación. */
export interface PendingAction {
    readonly tool: string;
    readonly args: Record<string, unknown>;
}

interface HitlActionRequest {
    readonly name?: unknown;
    readonly args?: unknown;
}

interface InterruptLike {
    readonly value?: unknown;
}

/**
 * Extrae el primer `interrupt` del resultado de `invoke`.
 *
 * LangChain deja en `__interrupt__[0].value` un `HITLRequest` con
 * `actionRequests`, una por cada tool que espera decisión humana.
 */
export function readPendingAction(result: unknown): PendingAction | null {
    const interrupts = (result as { __interrupt__?: unknown }).__interrupt__;

    if (!Array.isArray(interrupts) || interrupts.length === 0) {
        return null;
    }

    const value = (interrupts[0] as InterruptLike | undefined)?.value as
        | { actionRequests?: unknown }
        | undefined;

    const requests = Array.isArray(value?.actionRequests)
        ? value.actionRequests
        : [];
    const action = requests[0] as HitlActionRequest | undefined;

    const tool = typeof action?.name === "string" ? action.name : "desconocida";
    const args =
        typeof action?.args === "object" && action.args !== null
            ? (action.args as Record<string, unknown>)
            : {};

    return { tool, args };
}
