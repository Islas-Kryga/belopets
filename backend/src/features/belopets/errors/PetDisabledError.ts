import { ConflictError } from "../../../core/http/errors/index.js";

export class PetDisabledError extends ConflictError {
    constructor(petType: string, name: string) {
        super(`${name} está apagado.`, { code: "PET_DISABLED", details: { petType } });
    }
}
