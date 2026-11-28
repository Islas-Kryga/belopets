import type { SettingsResponseDTO } from "../dto/index.js";
import { getBelopetsState } from "../state/belopetsStore.js";
import { getSettingsService } from "./getSettings.service.js";

export const updateSettingsService = async (userId: string, name: string | undefined): Promise<SettingsResponseDTO> => {
    if (name !== undefined) getBelopetsState(userId).displayName = name;
    return getSettingsService(userId);
};
