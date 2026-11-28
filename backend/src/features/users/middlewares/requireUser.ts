import type { Request, RequestHandler } from "express";
import { ApiResponse } from "../../../core/http/ApiResponse.js";
import { usersRepository } from "../index.js";

/**
 * Exige que el usuario exista en `users`.
 *
 * A diferencia de `identifyUser` (que acepta cualquier id y cae en "general"),
 * este middleware valida contra la base: sin él cualquiera podría inventarse un
 * `x-user-id` y ver cuentas ajenas.
 *
 * Vive en `features/users` y no en `core/` porque necesita el repositorio, y
 * `core` no puede depender de `features`.
 */
interface RequestWithIdentity extends Request {
    userId?: string;
}

interface RequestWithSession extends Request {
    user?: { id?: string };
}

const USER_ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

function resolveRequestedId(request: Request): string {
    const fromSession = (request as RequestWithSession).user?.id;
    const fromHeader = request.header("x-user-id");

    return (fromSession ?? fromHeader ?? "").trim();
}

export const requireUser: RequestHandler = (
    request,
    response,
    next,
): void => {
    const requested = resolveRequestedId(request);

    if (requested === "") {
        ApiResponse.error(
            response,
            "Falta autenticación: envía el header x-user-id",
            401,
            { errorCode: "USER_NOT_AUTHENTICATED" },
        );
        return;
    }

    if (!USER_ID_PATTERN.test(requested)) {
        ApiResponse.error(
            response,
            "Identificador de usuario inválido",
            400,
            { errorCode: "USER_ID_INVALID" },
        );
        return;
    }

    void usersRepository
        .findById(requested)
        .then((user) => {
            if (!user) {
                ApiResponse.error(
                    response,
                    `No existe el usuario "${requested}"`,
                    401,
                    { errorCode: "USER_NOT_FOUND" },
                );
                return;
            }

            if (!user.isActive) {
                ApiResponse.error(
                    response,
                    "El usuario está desactivado",
                    403,
                    { errorCode: "USER_INACTIVE" },
                );
                return;
            }

            (request as RequestWithIdentity).userId = user.id;
            next();
        })
        .catch(next);
};

/**
 * Devuelve el usuario validado por `requireUser`.
 *
 * @throws {Error} si se usa en una ruta sin el middleware (error de programación).
 */
export function getAuthenticatedUserId(request: Request): string {
    const userId = (request as RequestWithIdentity).userId;

    if (userId === undefined) {
        throw new Error(
            "getAuthenticatedUserId() requiere el middleware requireUser en la ruta",
        );
    }

    return userId;
}
