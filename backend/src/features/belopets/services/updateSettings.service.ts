import type { SettingsResponseDTO } from "../dto/index.js";
import { PermissionDeniedError } from "../errors/index.js";
import { getBelopetsState } from "../state/belopetsStore.js";
import { getSettingsService } from "./getSettings.service.js";

/** @throws {PermissionDeniedError} si se intenta apagar "Pedir mi aprobación siempre". */
export const updateSettingsService = async (
    userId: string,
    changes: {
        readonly name?: string | undefined;
        readonly requireApproval?: boolean | undefined;
        readonly whatsappReports?: boolean | undefined;
        readonly fxAlertEnabled?: boolean | undefined;
        readonly fxAlertThreshold?: number | undefined;
        readonly autoDepositImpuestos?: boolean | undefined;
        readonly autoDepositRindiendo?: boolean | undefined;
        readonly whatsappPhone?: string | undefined;
    },
): Promise<SettingsResponseDTO> => {
    if (changes.requireApproval === false) {
        throw new PermissionDeniedError("Pedir tu aprobación siempre está activo: ningún pet mueve dinero sin tu sí.");
    }
    const state = getBelopetsState(userId);
    if (changes.name !== undefined) state.displayName = changes.name;
    // Topes y aprobación no se tocan aquí: son del servidor. Solo preferencias de avisos.
    const { whatsappReports, fxAlertEnabled, fxAlertThreshold } = changes;
    if (whatsappReports !== undefined) state.prefs.whatsappReports = whatsappReports;
    if (fxAlertEnabled !== undefined) state.prefs.fxAlertEnabled = fxAlertEnabled;
    if (fxAlertThreshold !== undefined) state.prefs.fxAlertThreshold = fxAlertThreshold;
    if (changes.autoDepositImpuestos !== undefined) state.prefs.autoDepositImpuestos = changes.autoDepositImpuestos;
    if (changes.autoDepositRindiendo !== undefined) state.prefs.autoDepositRindiendo = changes.autoDepositRindiendo;
    if (changes.whatsappPhone !== undefined) state.prefs.whatsappPhone = changes.whatsappPhone;
    return getSettingsService(userId);
};
