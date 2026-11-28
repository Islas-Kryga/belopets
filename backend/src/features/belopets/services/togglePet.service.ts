import { PET_CATALOG } from "../engine/catalog.js";
import { PetLockedError } from "../errors/index.js";
import { getBelopetsState } from "../state/belopetsStore.js";
import type { PetConfig, PetType } from "../types/index.js";

/** @throws {PetLockedError} si es el Auditor: nunca se apaga. */
export const togglePetService = async (userId: string, type: PetType): Promise<PetConfig> => {
    if (PET_CATALOG[type].locked) throw new PetLockedError(type);

    const state = getBelopetsState(userId);
    const next = { ...state.pets[type], enabled: !state.pets[type].enabled };
    state.pets = { ...state.pets, [type]: next };
    return next;
};
