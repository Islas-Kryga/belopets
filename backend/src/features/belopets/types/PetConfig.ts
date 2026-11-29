import type { PetMode } from "./PetMode.js";
import type { PetType } from "./PetType.js";
import type { ToolId } from "./ToolId.js";

/** Lo que el usuario puede cambiar de un pet. El resto vive en `PET_CATALOG`. */
export interface PetConfig {
    readonly type: PetType;
    readonly enabled: boolean;
    /** Tope por movimiento, validado por el Auditor en el servidor. */
    readonly maxPerMove: number;
    /** Tope de lo que este pet puede mover en un día. */
    readonly dailyCap: number;
    /** Herramientas permitidas: el Auditor bloquea cualquier otra. */
    readonly tools: readonly ToolId[];
    readonly mode: PetMode;
}
