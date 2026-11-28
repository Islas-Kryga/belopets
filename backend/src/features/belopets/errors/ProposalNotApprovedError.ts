import { ConflictError } from "../../../core/http/errors/index.js";

export class ProposalNotApprovedError extends ConflictError {
    constructor(id: string) {
        super("No hay nada que deshacer.", { code: "PROPOSAL_NOT_APPROVED", details: { id } });
    }
}
