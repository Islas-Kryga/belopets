import { getAvailableTools } from "../../../core/tools/index.js";
import type { AvailableToolDTO } from "../../../core/tools/types.js";

/**
 * Catálogo de herramientas disponibles para construir subagentes.
 *
 * No recibe `userId`: la información del catálogo es la misma para todos y no
 * expone datos de ninguna cuenta.
 */
export const listAvailableToolsService = (): AvailableToolDTO[] =>
    getAvailableTools();
