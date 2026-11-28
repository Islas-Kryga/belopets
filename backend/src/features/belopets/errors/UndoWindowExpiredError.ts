import { ConflictError } from "../../../core/http/errors/index.js";

export class UndoWindowExpiredError extends ConflictError {
    constructor(id: string, seconds: number) {
        super(`Pasaron más de ${seconds} segundos; ya no se puede deshacer.`, {
            code: "UNDO_WINDOW_EXPIRED",
            details: { id, seconds },
        });
    }
}
