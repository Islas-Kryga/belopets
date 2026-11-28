import { ConflictError } from "../../../core/http/errors/index.js";

/** Ya se aprobó o rechazó (doble clic). */
export class ApprovalAlreadyResolvedError extends ConflictError {
    constructor(id: string) {
        super("La solicitud de aprobación ya fue resuelta", {
            code: "APPROVAL_ALREADY_RESOLVED",
            details: { id },
        });
    }
}
