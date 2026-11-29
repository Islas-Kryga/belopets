import { usersRepository } from "../../users/index.js";
import type { SettingsResponseDTO } from "../dto/index.js";
import { DEMO_STREAK, GLOBAL_CAPS } from "../engine/catalog.js";
import { getBelopetsState } from "../state/belopetsStore.js";

/** Nombre visible, $belotag y los candados del servidor (siempre pedir aprobación, topes globales). */
export const getSettingsService = async (userId: string): Promise<SettingsResponseDTO> => {
    const { displayName } = getBelopetsState(userId);
    const name = displayName ?? (await usersRepository.findById(userId))?.displayName ?? userId;
    return {
        name,
        belotag: `$${userId}`,
        requireApproval: true,
        maxPerMove: GLOBAL_CAPS.perMove,
        maxPerDay: GLOBAL_CAPS.perDay,
        ...DEMO_STREAK,
    };
};
