import type { PetMode } from "../types/index.js";

/** `CustomPet` de `frontend/core/types.ts`. */
export interface CustomPetResponseDTO {
    readonly id: string;
    readonly name: string;
    readonly job: string;
    readonly icon: string;
    readonly tools: readonly string[];
    readonly maxPerMove: number;
    readonly mode: PetMode;
    readonly enabled: boolean;
    readonly createdAt: string;
}
