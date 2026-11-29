import type { RankingResponseDTO } from "../dto/index.js";
import { getMissionsService } from "./missions.service.js";
import { getSettingsService } from "./getSettings.service.js";

/** Usuarios ficticios de la demo: se compite por hábitos, nunca por cuánta plata tienes. */
const DEMO_USERS: readonly (readonly [string, number])[] = [
    ["Camila R.", 420],
    ["Mateo G.", 310],
    ["Lucía P.", 240],
    ["Andrés T.", 170],
    ["Sofía M.", 90],
];

/** `GET /ranking`: tu XP de hábitos contra usuarios ficticios, marcados como demo. */
export const getRankingService = async (userId: string, now = new Date()): Promise<RankingResponseDTO> => {
    const [{ xp }, settings] = await Promise.all([getMissionsService(userId, now), getSettingsService(userId)]);
    const rows = [
        ...DEMO_USERS.map(([name, points]) => ({ name, xp: points, you: false, demo: true })),
        { name: settings.name, xp: xp.total, you: true, demo: false },
    ].sort((a, b) => b.xp - a.xp || Number(b.you) - Number(a.you));
    return {
        entries: rows.map((r, i) => ({ position: i + 1, ...r })),
        note: "Ranking de demostración: los demás usuarios son ficticios. Se compite por hábitos, nunca por cuánta plata tienes.",
    };
};
