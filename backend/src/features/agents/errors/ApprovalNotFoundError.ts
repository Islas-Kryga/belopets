import { NotFoundError } from "../../../core/http/errors/index.js";

/** La solicitud de aprobación no existe o no es del usuario. */
export class ApprovalNotFoundError extends NotFoundError {
    constructor(id: string) {
        super(`No existe la solicitud de aprobación "${id}"`, {
            code: "APPROVAL_NOT_FOUND",
            details: { id },
        });
    }
}
