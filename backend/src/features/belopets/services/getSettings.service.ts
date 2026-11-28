import { usersRepository } from "../../users/index.js";
import type { SettingsResponseDTO } from "../dto/index.js";
import { getBelopetsState } from "../state/belopetsStore.js";

/** Nombre visible (el elegido en Configuración o el del usuario) y su $belotag. */
export const getSettingsService = async (userId: string): Promise<SettingsResponseDTO> => {
    const { displayName } = getBelopetsState(userId);
    const name = displayName ?? (await usersRepository.findById(userId))?.displayName ?? userId;
    return { name, belotag: `$${userId}` };
};
