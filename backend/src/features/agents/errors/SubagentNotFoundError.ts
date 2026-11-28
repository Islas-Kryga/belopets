import { NotFoundError } from "../../../core/http/errors/index.js";

/**
 * Subagente inexistente o que no pertenece al usuario.
 *
 * Mismo 404 para "no existe" y "no es tuyo": no se filtra si un id ajeno existe
 * (evita enumeración).
 */
export class SubagentNotFoundError extends NotFoundError {
    constructor(id: string) {
        super(`No existe el subagente "${id}"`, {
            code: "SUBAGENT_NOT_FOUND",
            details: { id },
        });
    }
}
