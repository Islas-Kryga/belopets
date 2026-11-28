import { ConflictError } from "../../../core/http/errors/index.js";

/** El Auditor detuvo la propuesta; `reason` ya está en lenguaje simple. */
export class AuditorBlockedError extends ConflictError {
    constructor(id: string, reason: string) {
        super(reason, { code: "AUDITOR_BLOCKED", details: { id } });
    }
}
