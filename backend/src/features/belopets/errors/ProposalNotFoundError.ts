import { NotFoundError } from "../../../core/http/errors/index.js";

export class ProposalNotFoundError extends NotFoundError {
    constructor(id: string) {
        super("No encontramos esa propuesta.", { code: "NOT_FOUND", details: { id } });
    }
}
