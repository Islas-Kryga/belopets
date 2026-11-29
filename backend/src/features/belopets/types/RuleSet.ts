import type { PetMode } from "./PetMode.js";

/** Reglas fijas de cada pet. Los montos salen de aquí, nunca del LLM. */
export interface RuleSet {
    readonly taxie: {
        readonly percent: 10 | 15 | 20 | 25;
        /** Tope de lo que Taxie separa en un mes (opcional). */
        readonly maxPerMonth?: number | undefined;
    };
    readonly piggie: {
        /** Saldo libre que nunca se toca. */
        readonly minFree: number;
        /** Máximo a mover a rendimiento por pago. */
        readonly maxToYield: number;
        readonly mode: PetMode;
        /** Meta del fondo de emergencias: Piggie lo llena antes de poner plata a rendir. */
        readonly emergencyGoal: number;
    };
    readonly spike: {
        readonly duplicates: boolean;
        readonly unused: boolean;
        readonly unusual: boolean;
    };
}
