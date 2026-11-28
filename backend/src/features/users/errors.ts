import { ConflictError, NotFoundError } from "../../core/http/errors/index.js";

/** El usuario del header/sesión no existe en la base. */
export class UserNotFoundError extends NotFoundError {
    constructor(id: string) {
        super(`No existe el usuario "${id}"`, {
            code: "USER_NOT_FOUND",
            details: { id },
        });
    }
}

/** Ya hay un usuario con ese email o id. */
export class UserAlreadyExistsError extends ConflictError {
    constructor(email: string) {
        super(`Ya existe un usuario con el email "${email}"`, {
            code: "USER_ALREADY_EXISTS",
            details: { email },
        });
    }
}
