import type { WorkerPetType } from "./WorkerPetType.js";

/** Lo que los pets movieron hoy (hora de Bogotá), para los topes diarios. */
export interface SpentToday {
    /** `YYYY-MM-DD`. */
    readonly date: string;
    readonly total: number;
    readonly byPet: Readonly<Partial<Record<WorkerPetType, number>>>;
}
