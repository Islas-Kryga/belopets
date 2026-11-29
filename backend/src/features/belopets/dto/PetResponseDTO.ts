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
    readonly dailyCap: number;
    /** Herramientas que puede usar; el Auditor bloquea cualquier otra. */
    readonly tools: readonly string[];
    /** Herramientas de su catálogo: las únicas que se le pueden dar. */
    readonly allowedTools: readonly string[];
    readonly mode: PetMode;
    readonly enabled: boolean;
    readonly locked: boolean;
}
