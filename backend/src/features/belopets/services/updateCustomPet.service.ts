import type { UpdateCustomPetRequest } from "../dto/belopets.request.dto.js";
import { CustomPetNotFoundError } from "../errors/index.js";
import { getBelopetsState } from "../state/belopetsStore.js";
import type { CustomPet } from "../types/index.js";

/**
 * Cambia un Belopet propio. `toggle` alterna el encendido (para `/toggle`).
 *
 * @throws {CustomPetNotFoundError}
 */
export const updateCustomPetService = async (
    userId: string,
    id: string,
    changes: UpdateCustomPetRequest & { readonly toggle?: boolean },
): Promise<CustomPet> => {
    const state = getBelopetsState(userId);
    const current = state.customPets.find((p) => p.id === id);
    if (!current) throw new CustomPetNotFoundError(id);

    const next: CustomPet = {
        ...current,
        name: changes.name ?? current.name,
        job: changes.job === undefined ? current.job : changes.job || "Mi Belopet",
        icon: changes.icon ?? current.icon,
        tools: changes.tools ? [...new Set(changes.tools)] : current.tools,
        maxPerMove: changes.maxPerMove === undefined ? current.maxPerMove : Math.round(changes.maxPerMove),
        mode: changes.mode ?? current.mode,
        enabled: changes.toggle ? !current.enabled : current.enabled,
    };
    state.customPets = state.customPets.map((p) => (p.id === id ? next : p));
    return next;
};
