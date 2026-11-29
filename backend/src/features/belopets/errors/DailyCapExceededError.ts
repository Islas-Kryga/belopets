import { ConflictError } from "../../../core/http/errors/index.js";

/** Supera el tope diario del pet o el general ($1.000 entre todos). */
export class DailyCapExceededError extends ConflictError {
    constructor(message: string) {
        super(message, { code: "DAILY_CAP_EXCEEDED" });
    }
}
