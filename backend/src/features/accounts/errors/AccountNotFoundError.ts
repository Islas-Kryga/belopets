import { NotFoundError } from "../../../core/http/errors/index.js";

/** La cuenta no existe o no pertenece al usuario. */
export class AccountNotFoundError extends NotFoundError {
    constructor(id: string) {
        super(`No existe la cuenta "${id}"`, {
            code: "ACCOUNT_NOT_FOUND",
            details: { id },
        });
    }
}
