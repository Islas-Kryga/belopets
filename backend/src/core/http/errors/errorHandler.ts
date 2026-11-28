import type { ErrorRequestHandler, Request } from "express";
import { ZodError } from "zod";
import { ApiResponse } from "../ApiResponse.js";
import { isDatabaseUnavailableError } from "../../db/errors.js";
import { AppError } from "./AppError.js";
import { formatZodIssues } from "./zodIssues.js";

/**
 * Registro de errores.
 *
 * Errores esperados (4xx y 503) se registran en una línea, sin stack: son parte
 * del flujo normal. Los inesperados se registran completos para poder depurar.
 */
function logError(request: Request, error: unknown, statusCode: number): void {
    const route = `${request.method} ${request.originalUrl}`;

    if (error instanceof AppError) {
        const line = `[${error.code}] ${route}: ${error.message}`;

        if (error.isOperational) {
            console.warn(line);
            return;
        }

        console.error(line, error);
        return;
    }

    if (statusCode < 500) {
        console.warn(`[warn] ${route}:`, error instanceof Error ? error.message : error);
        return;
    }

    console.error(`[error] ${route}`, error);
}

/**
 * Status HTTP que ya trae el error (estilo `http-errors`, que es lo que usa
 * `body-parser` para el JSON malformado). Devuelve `null` si no aplica.
 */
function getHttpStatus(error: unknown): number | null {
    if (typeof error !== "object" || error === null) {
        return null;
    }

    const candidate = error as { statusCode?: unknown; status?: unknown };
    const raw = candidate.statusCode ?? candidate.status;

    return typeof raw === "number" && raw >= 400 && raw < 600 ? raw : null;
}

/**
 * Middleware de errores de la API.
 *
 * Debe registrarse **al final**, después de las rutas y del 404. Necesita los
 * 4 parámetros (`error, request, response, next`) para que Express lo reconozca
 * como manejador de errores: si se omite `next`, lo trata como ruta normal.
 *
 * Todas las features lanzan `AppError` (o subclases) y aquí se traduce a HTTP.
 * Ningún controller necesita `try/catch` ni `instanceof`.
 */
export const errorHandler: ErrorRequestHandler = (
    error: unknown,
    request: Request,
    response,
    next,
): void => {
    // Si la respuesta ya empezó a enviarse, no se puede cambiar el status.
    if (response.headersSent) {
        next(error);
        return;
    }

    if (error instanceof ZodError) {
        logError(request, error, 400);
        ApiResponse.error(response, "Datos inválidos", 400, {
            errorCode: "VALIDATION_ERROR",
            details: formatZodIssues(error),
        });
        return;
    }

    if (error instanceof AppError) {
        logError(request, error, error.statusCode);
        ApiResponse.error(response, error.message, error.statusCode, {
            errorCode: error.code,
            ...(error.details === undefined ? {} : { details: error.details }),
        });
        return;
    }

    // JSON malformado u otros errores de middleware que ya traen status.
    const httpStatus = getHttpStatus(error);

    if (httpStatus !== null) {
        logError(request, error, httpStatus);

        const isJsonParseError =
            (error as { type?: unknown }).type === "entity.parse.failed";

        ApiResponse.error(
            response,
            isJsonParseError
                ? "El cuerpo de la solicitud no es JSON válido"
                : "Solicitud inválida",
            httpStatus,
            { errorCode: isJsonParseError ? "INVALID_JSON" : "BAD_REQUEST" },
        );
        return;
    }

    if (isDatabaseUnavailableError(error)) {
        logError(request, error, 503);
        ApiResponse.error(
            response,
            "La base de datos no está disponible, intenta de nuevo en unos segundos",
            503,
            { errorCode: "DATABASE_UNAVAILABLE" },
        );
        return;
    }

    // Desconocido: se loguea completo, pero al cliente no se le filtran internos.
    console.error(`[error] ${request.method} ${request.originalUrl}`, error);
    ApiResponse.error(response, "Error interno del servidor", 500, {
        errorCode: "INTERNAL_ERROR",
    });
};
