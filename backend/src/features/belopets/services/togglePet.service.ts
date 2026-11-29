import { PET_CATALOG } from "../engine/catalog.js";
import { PermissionDeniedError } from "../errors/index.js";
import { getBelopetsState } from "../state/belopetsStore.js";
import type { PetConfig, PetType } from "../types/index.js";

/** @throws {PermissionDeniedError} si es el Auditor: nunca se apaga. */
export const togglePetService = async (userId: string, type: PetType): Promise<PetConfig> => {
    if (PET_CATALOG[type].locked) throw new PermissionDeniedError("El Auditor siempre está activo para protegerte.");

    const state = getBelopetsState(userId);
    const next = { ...state.pets[type], enabled: !state.pets[type].enabled };
    state.pets = { ...state.pets, [type]: next };
    return next;
};
