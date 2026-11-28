import type { Response } from "express";

/** Bloque de error con código de negocio estable para el frontend. */
export interface ApiErrorBody {
    readonly code: string;
    readonly details?: unknown;
}

export interface ApiResponsePayload<T = unknown> {
    code: number;
    data: T | null;
    msg: string;
    error?: ApiErrorBody;
}

/** Opciones del bloque `error` de la respuesta. */
export interface ApiErrorOptions {
    /** Código de negocio, ej. `SUBAGENT_SLUG_CONFLICT`. */
    readonly errorCode?: string;
    /** Datos extra (slug, tools, issues de validación...). */
    readonly details?: unknown;
}

export class ApiResponse {

    public static ok<T>(
        res: Response, 
        data: T, 
        msg: string = "Operación exitosa", 
        code: number = 200
    ): Response {
        const payload: ApiResponsePayload<T> = {
            code,
            data,
            msg,
        };
        return res.status(code).json(payload);
    }

    // Respuesta para recursos creados (201 Created)
    public static created<T>(
        res: Response, 
        data: T, 
        msg: string = "Recurso creado correctamente"
    ): Response {
        return this.ok(res, data, msg, 201);
    }

    /**
     * Respuesta de error.
     *
     * El `data` siempre va en `null`; los detalles viven en
     * `error.details` para no mezclar datos de éxito con datos de error.
     *
     * Normalmente NO se llama desde los controllers: los errores se lanzan y
     * el `errorHandler` central arma esta respuesta.
     */
    public static error(
        res: Response, 
        msg: string = "Error interno del servidor", 
        code: number = 500, 
        options: ApiErrorOptions = {}
    ): Response {
        const payload: ApiResponsePayload = {
            code,
            data: null,
            msg,
        };

        if (options.errorCode !== undefined) {
            payload.error = {
                code: options.errorCode,
                ...(options.details === undefined
                    ? {}
                    : { details: options.details }),
            };
        }

        return res.status(code).json(payload);
    }
}
