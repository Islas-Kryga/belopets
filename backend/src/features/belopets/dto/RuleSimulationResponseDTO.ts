import type { WorkerPetType } from "../types/index.js";

/** `GET /rules/:petType/simulate`: la regla actual sobre el último mes. */
export interface RuleSimulationResponseDTO {
    readonly petType: WorkerPetType;
    /** Pagos (Taxie, Piggie) o cobros repetidos (Spike) del último mes. */
    readonly payments: number;
    readonly amount: number;
    /** Solo Piggie: rendimiento estimado al año. */
    readonly yearlyEarnings: number | null;
    readonly text: string;
}
