import { ConflictError } from "../../../core/http/errors/index.js";

/** Ya se aprobó, se rechazó, se está procesando (doble clic) o ya no hace falta. */
export class AlreadyResolvedError extends ConflictError {
    constructor(message = "Esta propuesta ya no está pendiente.") {
        super(message, { code: "ALREADY_RESOLVED" });
    }
}
