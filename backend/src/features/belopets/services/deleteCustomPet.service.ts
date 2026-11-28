import { getBelopetsState } from "../state/belopetsStore.js";

/** Borrar es idempotente, como en el mock: si ya no existe, igual responde ok. */
export const deleteCustomPetService = async (userId: string, id: string): Promise<void> => {
    const state = getBelopetsState(userId);
    state.customPets = state.customPets.filter((p) => p.id !== id);
};
