import { BadRequestError } from "../../http/errors/index.js";

/**
 * Se pidió hidratar una herramienta que no existe en el registro central.
 *
 * Vive en `core/tools` (y no en el feature de agentes) para que `core` nunca
 * dependa de `features`: el registro es infraestructura y sus errores también.
 */
export class UnknownToolError extends BadRequestError {
    public readonly toolIds: readonly string[];

    constructor(toolIds: readonly string[]) {
        super(`Herramientas desconocidas: ${toolIds.join(", ")}`, {
            code: "UNKNOWN_TOOL",
            details: { toolIds },
        });

        this.toolIds = toolIds;
    }
}
