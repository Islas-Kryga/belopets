import type { BoxId, PetType } from "../types/index.js";

/** `Box` de `frontend/core/types.ts`. */
export interface BoxResponseDTO {
    readonly id: BoxId;
    readonly name: string;
    readonly group: "disponible" | "reservado";
    readonly amount: number;
    readonly petType: PetType | null;
    readonly note?: string;
    /** Meta de la cajita (las reservadas). */
    readonly goal?: number;
}
