import { ConflictError } from "../../../core/http/errors/index.js";

export class PetDisabledError extends ConflictError {
    constructor(message: string) {
        super(message, { code: "PET_DISABLED" });
    }
}
