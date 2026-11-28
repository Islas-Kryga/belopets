import { AppError } from "../../../core/http/errors/index.js";

/** Pasó el tiempo máximo para decidir (10 min). */
export class ApprovalExpiredError extends AppError {
    constructor(id: string) {
        super("La solicitud de aprobación expiró", 410, {
            code: "APPROVAL_EXPIRED",
            details: { id },
            isOperational: true,
        });
    }
}
