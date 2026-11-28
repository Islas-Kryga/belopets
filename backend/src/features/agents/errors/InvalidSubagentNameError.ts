import { BadRequestError } from "../../../core/http/errors/index.js";

/** El nombre enviado no produce un slug utilizable por el LLM. */
export class InvalidSubagentNameError extends BadRequestError {
    constructor(
        name: string,
        reason: string = "no genera un identificador válido",
    ) {
        super(`El nombre "${name}" ${reason}`, {
            code: "INVALID_SUBAGENT_NAME",
            details: { name },
        });
    }
}
