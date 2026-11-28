import { NotFoundError } from "../../../core/http/errors/index.js";

/** El usuario del header/sesión no existe en la base. */
export class UserNotFoundError extends NotFoundError {
    constructor(id: string) {
        super(`No existe el usuario "${id}"`, {
            code: "USER_NOT_FOUND",
            details: { id },
        });
    }
}
