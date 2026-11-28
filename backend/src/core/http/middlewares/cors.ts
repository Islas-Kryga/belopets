import type { RequestHandler } from "express";
import { METACONFIG } from "../../metaconfig/index.js";

/**
 * CORS para el MVP.
 *
 * Sin esto no se puede probar el API desde un HTML abierto con `file://`
 * (`Origin: null`) ni desde un frontend en otro puerto: el navegador bloquea la
 * respuesta y, además, el header `x-user-id` dispara un preflight `OPTIONS` que
 * Express respondería 404.
 *
 * No es una dependencia: son 30 líneas y el comportamiento queda explícito.
 * Se controla con `CORS_ORIGINS` (lista separada por comas; `*` por defecto).
 */
const ALLOWED_METHODS = "GET, POST, PATCH, PUT, DELETE, OPTIONS";
const ALLOWED_HEADERS = "Content-Type, Authorization, x-user-id, Idempotency-Key";
const PREFLIGHT_MAX_AGE_SECONDS = "600";

export const cors: RequestHandler = (request, response, next): void => {
    const origin = request.headers.origin;
    const allowedOrigins = METACONFIG.http.corsOrigins;
    const allowAll = allowedOrigins.includes("*");

    if (allowAll) {
        response.setHeader("Access-Control-Allow-Origin", "*");
    } else if (origin !== undefined && allowedOrigins.includes(origin)) {
        // Reflejar el origen concreto permite usar credenciales en el futuro.
        response.setHeader("Access-Control-Allow-Origin", origin);
        response.setHeader("Vary", "Origin");
    }

    response.setHeader("Access-Control-Allow-Methods", ALLOWED_METHODS);
    response.setHeader("Access-Control-Allow-Headers", ALLOWED_HEADERS);
    response.setHeader("Access-Control-Max-Age", PREFLIGHT_MAX_AGE_SECONDS);

    // El preflight no debe llegar a las rutas: se responde y se corta.
    if (request.method === "OPTIONS") {
        response.status(204).end();
        return;
    }

    next();
};
