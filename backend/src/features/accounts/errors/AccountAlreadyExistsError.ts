import { ConflictError } from "../../../core/http/errors/index.js";

/** El usuario ya tiene una cuenta de ese tipo (índice único user_id + kind). */
export class AccountAlreadyExistsError extends ConflictError {
    constructor(kind: string) {
        super(`El usuario ya tiene una cuenta de tipo "${kind}"`, {
            code: "ACCOUNT_ALREADY_EXISTS",
            details: { kind },
        });
    }
}
