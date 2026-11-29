import { ConflictError } from "../../../core/http/errors/index.js";

/** Supera el tope por movimiento del pet o el general ($500). */
export class CapExceededError extends ConflictError {
    constructor(message: string) {
        super(message, { code: "CAP_EXCEEDED" });
    }
}
