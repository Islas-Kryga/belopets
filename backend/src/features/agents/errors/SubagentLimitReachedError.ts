import { TooManyRequestsError } from "../../../core/http/errors/index.js";

/** Se alcanzó el límite de subagentes por usuario. */
export class SubagentLimitReachedError extends TooManyRequestsError {
    constructor(limit: number) {
        super(`Alcanzaste el límite de ${limit} subagentes`, {
            code: "SUBAGENT_LIMIT_REACHED",
            details: { limit },
        });
    }
}
