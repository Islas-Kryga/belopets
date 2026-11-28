import { ConflictError } from "../../../core/http/errors/index.js";

export class PetLockedError extends ConflictError {
    constructor(petType: string) {
        super("El Auditor siempre está activo para protegerte.", { code: "PET_LOCKED", details: { petType } });
    }
}
