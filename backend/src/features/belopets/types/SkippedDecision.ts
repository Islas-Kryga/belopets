import type { RuleId } from "./RuleId.js";
import type { WorkerPetType } from "./WorkerPetType.js";

/** Una regla que no propuso nada para no dejar sin plata a otra de más prioridad. */
export interface SkippedDecision {
    readonly id: string;
    readonly petType: WorkerPetType;
    readonly rule: RuleId;
    /** En simple, p. ej. "Piggie esperó: mañana pagas Arriendo ($350) y no quiso dejarte corta." */
    readonly reason: string;
    readonly createdAt: string;
}
