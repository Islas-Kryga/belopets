import {
    AppError,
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

/* ------------------------- human-in-the-loop ------------------------- */

/** La solicitud de aprobación no existe o no es del usuario. */
export class ApprovalNotFoundError extends NotFoundError {
    constructor(id: string) {
        super(`No existe la solicitud de aprobación "${id}"`, {
            code: "APPROVAL_NOT_FOUND",
            details: { id },
        });
    }
}

/** Pasó el tiempo máximo para decidir (10 min). */
export class ApprovalExpiredError extends AppError {
    constructor(id: string) {
        super("La solicitud de aprobación expiró", 410, {
            code: "APPROVAL_EXPIRED",
            details: { id },
            isOperational: true,
        });
    }
}

/** Ya se aprobó o rechazó (doble clic). */
export class ApprovalAlreadyResolvedError extends ConflictError {
    constructor(id: string) {
        super("La solicitud de aprobación ya fue resuelta", {
            code: "APPROVAL_ALREADY_RESOLVED",
            details: { id },
        });
    }
}

/** El hilo tiene una aprobación abierta; hay que resolverla primero. */
export class ApprovalPendingError extends ConflictError {
    constructor(id: string) {
        super(
            "Hay una solicitud pendiente en esta conversación; resuélvela antes de continuar",
            {
                code: "APPROVAL_PENDING",
                details: { approvalId: id },
            },
        );
    }
}
