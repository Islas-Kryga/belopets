import { usersRepository } from "../../users/index.js";
import type { SettingsResponseDTO } from "../dto/index.js";
import { GLOBAL_CAPS } from "../engine/catalog.js";
import { getStreakService } from "./getStreak.service.js";
import { getBelopetsState } from "../state/belopetsStore.js";

/** Nombre visible, $belotag y los candados del servidor (siempre pedir aprobación, topes globales). */
export const getSettingsService = async (userId: string): Promise<SettingsResponseDTO> => {
    const { displayName, prefs } = getBelopetsState(userId);
    const streak = await getStreakService(userId);
    const name = displayName ?? (await usersRepository.findById(userId))?.displayName ?? userId;
    return {
        name,
        // Cuentas de Supabase tienen id UUID: el $belotag sale del nombre.
        belotag: `$${/^[0-9a-f-]{36}$/i.test(userId) ? name.toLowerCase().replace(/[^a-z0-9]/g, "") || "tu" : userId}`,
        requireApproval: true,
        maxPerMove: GLOBAL_CAPS.perMove,
        maxPerDay: GLOBAL_CAPS.perDay,
        streakQuincenas: streak.current,
        streakDaysLeft: streak.daysLeft,
        streakXp: streak.xp,
        ...prefs,
        autoDepositImpuestos: prefs.autoDepositImpuestos ?? false,
        autoDepositRindiendo: prefs.autoDepositRindiendo ?? false,
        whatsappPhone: prefs.whatsappPhone ?? "",
    };
};
