import { ConflictError } from "../../../core/http/errors/index.js";

export class BelopetsPausedError extends ConflictError {
    constructor() {
        super("Tus pets están en pausa. Reanúdalos para aprobar.", { code: "BELOPETS_PAUSED" });
    }
}
