import { ConflictError } from "../../../core/http/errors/index.js";

/** El hilo tiene una aprobación abierta; hay que resolverla primero. */
export class ApprovalPendingError extends ConflictError {
    constructor(id: string) {
        super(
            "Hay una solicitud pendiente en esta conversación; resuélvela antes de continuar",
            {
                code: "APPROVAL_PENDING",
                details: { approvalId: id },
            },
        );
    }
}
