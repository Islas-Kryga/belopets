import type { RequestHandler } from "express";
import { ApiResponse } from "../ApiResponse.js";

/**
 * 404 para rutas que no existen.
 *
 * Sin esto, Express responde HTML y rompe el sobre `{code, data, msg}` que
 * consume el frontend. Se registra después de las rutas y antes del
 * `errorHandler`.
 */
export const notFoundHandler: RequestHandler = (request, response): void => {
    ApiResponse.error(
        response,
        `Ruta no encontrada: ${request.method} ${request.originalUrl}`,
        404,
        { errorCode: "ROUTE_NOT_FOUND" },
    );
};
