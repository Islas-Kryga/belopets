import { NotFoundError } from "../../../core/http/errors/index.js";

export class CustomPetNotFoundError extends NotFoundError {
    constructor(id: string) {
        super("No encontramos ese pet.", { code: "CUSTOM_PET_NOT_FOUND", details: { id } });
    }
}
