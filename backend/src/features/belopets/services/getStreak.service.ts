import type { StreakResponseDTO } from "../dto/index.js";
import { DEMO_PAST_QUINCENAS, XP_PER_QUINCENA } from "../engine/catalog.js";
import { computeStreak, doneQuincenas } from "../engine/streak.js";
import { getBelopetsState } from "../state/belopetsStore.js";

/** Sube cada quincena con al menos una propuesta de ahorro o impuestos aprobada. */
export const getStreakService = async (userId: string, now = new Date()): Promise<StreakResponseDTO> => {
    const streak = computeStreak(doneQuincenas(getBelopetsState(userId).proposals, now, DEMO_PAST_QUINCENAS), now);
    return { ...streak, xp: streak.current * XP_PER_QUINCENA };
};
