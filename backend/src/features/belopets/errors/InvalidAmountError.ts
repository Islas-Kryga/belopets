import { BadRequestError } from "../../../core/http/errors/index.js";

export class InvalidAmountError extends BadRequestError {
    constructor(message: string) {
        super(message, { code: "VALIDATION_ERROR" });
    }
}
