/**
 * Errores de aplicación.
 *
 * Regla de arquitectura: el **status HTTP vive en el error**, no en el
 * controller. Así cada feature declara sus reglas de negocio una sola vez y el
 * `errorHandler` central es el único que traduce a respuesta HTTP.
 */

export interface AppErrorOptions {
    /** Código de negocio estable, ej. `SUBAGENT_SLUG_CONFLICT`. */
    readonly code?: string;
    /** Datos extra para el cliente (slug, tools, issues de Zod...). */
    readonly details?: unknown;
    /** Error original que causó este (se registra en el log, no se envía). */
    readonly cause?: unknown;
    /**
     * `true` = error esperado (4xx): se registra sin stack.
     * `false` = fallo inesperado (5xx): se registra completo.
     */
    readonly isOperational?: boolean;
}

const DEFAULT_CODES: Readonly<Record<number, string>> = {
    400: "BAD_REQUEST",
    401: "UNAUTHORIZED",
    403: "FORBIDDEN",
    404: "NOT_FOUND",
    409: "CONFLICT",
    422: "UNPROCESSABLE_ENTITY",
    429: "TOO_MANY_REQUESTS",
    500: "INTERNAL_ERROR",
    502: "BAD_GATEWAY",
    503: "SERVICE_UNAVAILABLE",
};

export class AppError extends Error {
    public readonly statusCode: number;
    public readonly code: string;
    public readonly details: unknown;
    public readonly isOperational: boolean;

    constructor(message: string, statusCode = 500, options: AppErrorOptions = {}) {
        super(message, options.cause === undefined ? undefined : { cause: options.cause });

        // `new.target` hereda automáticamente el nombre de la subclase, así que
        // no hay que repetir `this.name = "..."` en cada una.
        this.name = new.target.name;
        this.statusCode = statusCode;
        this.code = options.code ?? DEFAULT_CODES[statusCode] ?? "ERROR";
        this.details = options.details;
        this.isOperational = options.isOperational ?? statusCode < 500;
    }
}

/* -------------------------------------------------------------------------- */
/* Subclases con el status ya decidido                                        */
/* -------------------------------------------------------------------------- */

export class BadRequestError extends AppError {
    constructor(message = "Solicitud inválida", options: AppErrorOptions = {}) {
        super(message, 400, options);
    }
}

export class UnauthorizedError extends AppError {
    constructor(message = "No autenticado", options: AppErrorOptions = {}) {
        super(message, 401, options);
    }
}

export class ForbiddenError extends AppError {
    constructor(message = "Acceso denegado", options: AppErrorOptions = {}) {
        super(message, 403, options);
    }
}

export class NotFoundError extends AppError {
    constructor(message = "Recurso no encontrado", options: AppErrorOptions = {}) {
        super(message, 404, options);
    }
}

export class ConflictError extends AppError {
    constructor(message = "Conflicto con el estado actual", options: AppErrorOptions = {}) {
        super(message, 409, options);
    }
}

export class TooManyRequestsError extends AppError {
    constructor(message = "Demasiadas peticiones", options: AppErrorOptions = {}) {
        super(message, 429, options);
    }
}

export class InternalError extends AppError {
    constructor(message = "Error interno del servidor", options: AppErrorOptions = {}) {
        super(message, 500, options);
    }
}

/** Fallo de un servicio externo: el LLM, un broker, una pasarela de pago. */
export class BadGatewayError extends AppError {
    constructor(message = "Servicio externo no disponible", options: AppErrorOptions = {}) {
        super(message, 502, options);
    }
}

export class ServiceUnavailableError extends AppError {
    constructor(message = "Servicio no disponible", options: AppErrorOptions = {}) {
        // 503 es esperado (falta config o la BD está caída): no ensucia el log
        // con stack traces.
        super(message, 503, { isOperational: true, ...options });
    }
}
