import { ConflictError } from "../../../core/http/errors/index.js";

/** Ya hay un usuario con ese email o id. */
export class UserAlreadyExistsError extends ConflictError {
    constructor(email: string) {
        super(`Ya existe un usuario con el email "${email}"`, {
            code: "USER_ALREADY_EXISTS",
            details: { email },
        });
    }
}
