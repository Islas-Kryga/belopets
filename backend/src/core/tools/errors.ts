import { BadRequestError } from "../http/errors/index.js";

/**
 * Errores del catálogo de herramientas.
 *
 * Viven en `core/tools` (y no en el feature de agentes) para que `core` nunca
 * dependa de `features`: el registro es infraestructura y sus errores también.
 *
 * Extienden `AppError`, así que el `errorHandler` central las traduce a HTTP sin
 * que ningún controller conozca esta clase.
 */

/** Se pidió hidratar una herramienta que no existe en el registro central. */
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
