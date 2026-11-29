import { ForbiddenError } from "../../../core/http/errors/index.js";

/** Nadie mueve dinero sin una aprobación: ni un pet, ni un bug. */
export class OperationNotApprovedError extends ForbiddenError {
    constructor() {
        super("Esta operación necesita tu aprobación.", { code: "PERMISSION_DENIED" });
    }
}
