import type { DeepAgent } from "deepagents";

/**
 * Registro de aprobaciones pendientes (human-in-the-loop).
 *
 * Vive en memoria porque el orquestador usa un `MemorySaver`: la pausa del
 * grafo solo existe en este proceso. Al reiniciar, las pendientes se pierden
 * (aceptable para la demo; en producción sería un checkpointer en Postgres).
 *
 * Guarda además la **instancia del agente**, que es la dueña del checkpointer y
 * la única que puede reanudar el hilo.
 */
export interface PendingApproval {
    readonly id: string;
    readonly userId: string;
    /** `thread_id` interno del checkpointer (`user:<id>:<cliente>`). */
    readonly checkpointThreadId: string;
    /** Id que ve el cliente. */
    readonly threadId: string;
    readonly subagent: string | null;
    readonly tool: string;
    readonly args: Record<string, unknown>;
    readonly createdAt: number;
    readonly expiresAt: number;
    readonly agent: DeepAgent;
    status: "pending" | "resolving";
}

const TTL_MS = 10 * 60 * 1000;

const approvals = new Map<string, PendingApproval>();

function isExpired(approval: PendingApproval): boolean {
    return Date.now() > approval.expiresAt;
}

/** Registra una aprobación nueva y devuelve su vista. */
export function registerApproval(input: {
    readonly id: string;
    readonly userId: string;
    readonly checkpointThreadId: string;
    readonly threadId: string;
    readonly subagent: string | null;
    readonly tool: string;
    readonly args: Record<string, unknown>;
    readonly agent: DeepAgent;
}): PendingApproval {
    const now = Date.now();

    const approval: PendingApproval = {
        ...input,
        createdAt: now,
        expiresAt: now + TTL_MS,
        status: "pending",
    };

    approvals.set(approval.id, approval);

    return approval;
}

/** Aprobaciones vigentes de un usuario (poda las expiradas). */
export function listApprovals(userId: string): PendingApproval[] {
    const result: PendingApproval[] = [];

    for (const [id, approval] of approvals) {
        if (isExpired(approval)) {
            approvals.delete(id);
            continue;
        }

        if (approval.userId === userId) {
            result.push(approval);
        }
    }

    return result;
}

export type ApprovalLookup =
    | { readonly kind: "found"; readonly approval: PendingApproval }
    | { readonly kind: "not_found" }
    | { readonly kind: "expired" }
    | { readonly kind: "already_resolved" };

/**
 * Busca una aprobación del usuario.
 *
 * Un id de otro usuario responde `not_found` (no `forbidden`): no se revela si
 * existe.
 */
export function lookupApproval(id: string, userId: string): ApprovalLookup {
    const approval = approvals.get(id);

    if (!approval || approval.userId !== userId) {
        return { kind: "not_found" };
    }

    if (isExpired(approval)) {
        approvals.delete(id);
        return { kind: "expired" };
    }

    if (approval.status !== "pending") {
        return { kind: "already_resolved" };
    }

    return { kind: "found", approval };
}

/** Marca la aprobación como en ejecución (evita el doble clic). */
export function markResolving(id: string): void {
    const approval = approvals.get(id);

    if (approval) {
        approval.status = "resolving";
    }
}

/** Quita la aprobación una vez resuelta o si el grafo falló. */
export function removeApproval(id: string): void {
    approvals.delete(id);
}
