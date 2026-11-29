import { ConflictError } from "../../../core/http/errors/index.js";

/** La propuesta venció (24 h) o pasó la ventana para deshacer. */
export class ProposalExpiredError extends ConflictError {
    constructor(message: string) {
        super(message, { code: "PROPOSAL_EXPIRED" });
    }
}
