import { ConflictError } from "../../../core/http/errors/index.js";

/** Ya existe un subagente con ese slug para el mismo usuario. */
export class SubagentSlugConflictError extends ConflictError {
    constructor(slug: string) {
        super(`Ya existe un subagente con el identificador "${slug}"`, {
            code: "SUBAGENT_SLUG_CONFLICT",
            details: { slug },
        });
    }
}
