import type { PetMode, PetType } from "../types/index.js";

/** `Pet` de `frontend/core/types.ts`. */
export interface PetResponseDTO {
    readonly type: PetType;
    readonly name: string;
    readonly job: string;
    readonly description: string;
    readonly can: readonly string[];
    readonly cannot: readonly string[];
    readonly maxPerMove: number;
    readonly mode: PetMode;
    readonly enabled: boolean;
    readonly locked: boolean;
}
