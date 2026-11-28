import type { Request, RequestHandler } from "express";

/**
 * Identidad del usuario para un MVP abierto.
 *
 * No hay autenticación: cualquier cliente puede llamar a los endpoints. Este
 * middleware solo resuelve un identificador para separar los subagentes
 * guardados, con este orden de prioridad:
 *
 *   1. `req.user.id`, si algún día agregas JWT/sesión;
 *   2. el header opcional `x-user-id`;
 *   3. `GENERAL_USER_ID`.
 *
 * Es decir: sin header, todo el mundo comparte el espacio "general" (que es el
 * comportamiento esperado para la demo). Cuando conectes auth real, basta con
 * que tu middleware escriba `req.user.id`: el resto del módulo no cambia.
 */
export const GENERAL_USER_ID = "general";

interface RequestWithIdentity extends Request {
    userId?: string;
}

interface RequestWithSession extends Request {
    user?: { id?: string };
}

/** Igual que el validador de ids: evita basura como llave de almacenamiento. */
const USER_ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

/**
 * Deja `req.userId` siempre definido. Nunca rechaza la petición.
 */
export const identifyUser: RequestHandler = (req, _res, next): void => {
    const fromSession = (req as RequestWithSession).user?.id;
    const fromHeader = req.header("x-user-id");
    const candidate = (fromSession ?? fromHeader ?? "").trim();

    (req as RequestWithIdentity).userId = USER_ID_PATTERN.test(candidate)
        ? candidate
        : GENERAL_USER_ID;

    next();
};

/** Usuario que resolvió `identifyUser` (nunca falla). */
export function getUserId(req: Request): string {
    return (req as RequestWithIdentity).userId ?? GENERAL_USER_ID;
}
