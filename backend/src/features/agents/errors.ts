import {
    BadRequestError,
    ConflictError,
    NotFoundError,
    TooManyRequestsError,
} from "../../core/http/errors/index.js";

/**
 * Reglas de negocio del feature de agentes.
 *
 * Cada error extiende la clase HTTP de core que ya trae el status, así que el
 * `AgentsController` no necesita saber nada de códigos ni de `instanceof`: solo
 * lanza, y el `errorHandler` central responde.
 *
 * `UnknownToolError` NO vive aquí: pertenece a `core/tools/errors.ts` porque el
 * registro de herramientas es infraestructura y `core` no debe depender de
 * `features`.
 */

/** Ya existe un subagente con ese slug para el mismo usuario. */
export class SubagentSlugConflictError extends ConflictError {
    constructor(slug: string) {
        super(`Ya existe un subagente con el identificador "${slug}"`, {
            code: "SUBAGENT_SLUG_CONFLICT",
            details: { slug },
        });
    }
}

/** Se alcanzó el límite de subagentes por usuario. */
export class SubagentLimitReachedError extends TooManyRequestsError {
    constructor(limit: number) {
        super(`Alcanzaste el límite de ${limit} subagentes`, {
            code: "SUBAGENT_LIMIT_REACHED",
            details: { limit },
        });
    }
}

/** El nombre enviado no produce un slug utilizable por el LLM. */
export class InvalidSubagentNameError extends BadRequestError {
    constructor(
        name: string,
        reason: string = "no genera un identificador válido",
    ) {
        super(`El nombre "${name}" ${reason}`, {
            code: "INVALID_SUBAGENT_NAME",
            details: { name },
        });
    }
}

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
