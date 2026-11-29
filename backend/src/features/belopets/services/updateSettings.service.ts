import type { SettingsResponseDTO } from "../dto/index.js";
import { PermissionDeniedError } from "../errors/index.js";
import { getBelopetsState } from "../state/belopetsStore.js";
import { getSettingsService } from "./getSettings.service.js";

/** @throws {PermissionDeniedError} si se intenta apagar "Pedir mi aprobación siempre". */
export const updateSettingsService = async (
    userId: string,
    changes: { readonly name?: string | undefined; readonly requireApproval?: boolean | undefined },
): Promise<SettingsResponseDTO> => {
    if (changes.requireApproval === false) {
        throw new PermissionDeniedError("Pedir tu aprobación siempre está activo: ningún pet mueve dinero sin tu sí.");
    }
    if (changes.name !== undefined) getBelopetsState(userId).displayName = changes.name;
    return getSettingsService(userId);
};
