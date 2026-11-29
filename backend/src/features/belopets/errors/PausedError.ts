import { ConflictError } from "../../../core/http/errors/index.js";

export class PausedError extends ConflictError {
    constructor() {
        super("Tus pets están en pausa. Reanúdalos para aprobar.", { code: "PAUSED" });
    }
}
