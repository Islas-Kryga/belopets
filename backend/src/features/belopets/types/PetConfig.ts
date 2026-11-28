import type { PetMode } from "./PetMode.js";
import type { PetType } from "./PetType.js";

/** Lo que el usuario puede cambiar de un pet. El resto vive en `PET_CATALOG`. */
export interface PetConfig {
    readonly type: PetType;
    readonly enabled: boolean;
    /** Tope por movimiento, validado por el Auditor en el servidor. */
    readonly maxPerMove: number;
    readonly mode: PetMode;
}
