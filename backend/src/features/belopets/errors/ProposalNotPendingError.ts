import { ConflictError } from "../../../core/http/errors/index.js";

/** Ya se aprobó, se rechazó o se está procesando (doble clic). */
export class ProposalNotPendingError extends ConflictError {
    constructor(id: string) {
        super("Esta propuesta ya no está pendiente.", { code: "PROPOSAL_NOT_PENDING", details: { id } });
    }
}
