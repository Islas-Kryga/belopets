import type { ProposalEffect } from "./ProposalEffect.js";
import type { RuleId } from "./RuleId.js";
import type { Snapshot } from "./Snapshot.js";
import type { WorkerPetType } from "./WorkerPetType.js";

/** Propuesta de un pet. Nada se mueve hasta que el usuario la aprueba. */
export interface Proposal {
    readonly id: string;
    readonly petType: WorkerPetType;
    readonly rule: RuleId;
    /** Prioridad de la regla (1 = pagos fijos). */
    readonly order: number;
    readonly title: string;
    readonly ruleTitle: string;
    readonly explanation: string;
    readonly amount: number;
    readonly reviewedByAuditor: boolean;
    /** Motivo por el que el Auditor la detiene; se recalcula en cada lectura. */
    readonly auditorBlocked: string | null;
    readonly status: "pending" | "approved" | "rejected";
    readonly approvedAt: string | null;
    readonly effect: ProposalEffect;
    readonly before: Snapshot;
    readonly after: readonly Snapshot[];
    readonly doneTitle: string;
    readonly doneWhy: string;
    readonly createdAt: string;
    /** Cambia al aprobar, rechazar o deshacer (`GET /proposals?since=`). */
    readonly updatedAt: string;
    /** Una propuesta vieja no se aprueba: el Auditor la marca vencida. */
    readonly expiresAt: string;
    /** Movimiento que generó al aprobarse (para marcarlo `undone`). Interno. */
    readonly movementId: string | null;
}
