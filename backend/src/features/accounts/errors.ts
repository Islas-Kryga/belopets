import { ConflictError, NotFoundError } from "../../core/http/errors/index.js";

/** La cuenta no existe o no pertenece al usuario. */
export class AccountNotFoundError extends NotFoundError {
    constructor(id: string) {
        super(`No existe la cuenta "${id}"`, {
            code: "ACCOUNT_NOT_FOUND",
            details: { id },
        });
    }
}

/** El usuario ya tiene una cuenta de ese tipo (índice único user_id + kind). */
export class AccountAlreadyExistsError extends ConflictError {
    constructor(kind: string) {
        super(`El usuario ya tiene una cuenta de tipo "${kind}"`, {
            code: "ACCOUNT_ALREADY_EXISTS",
            details: { kind },
        });
    }
}
