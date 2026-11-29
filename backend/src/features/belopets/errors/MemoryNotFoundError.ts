import { NotFoundError } from "../../../core/http/errors/index.js";

export class MemoryNotFoundError extends NotFoundError {
    constructor(id: string) {
        super("Pulpi ya no recuerda eso.", { code: "NOT_FOUND", details: { id } });
    }
}
