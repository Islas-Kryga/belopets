/** Una misión o el reto del día. XP fijo por hábito: nunca depende de montos. */
export interface MissionDTO {
    readonly id: string;
    readonly title: string;
    readonly description: string;
    readonly xp: number;
    readonly done: boolean;
    readonly cta: { readonly label: string; readonly href: string };
}

/** `GET /missions`: XP por hábitos, nivel, reto diario y misiones. */
export interface MissionsResponseDTO {
    readonly xp: {
        readonly total: number;
        readonly streak: number;
        readonly missions: number;
        readonly daily: number;
        readonly level: number;
        readonly levelFloor: number;
        readonly nextLevelAt: number;
    };
    readonly daily: MissionDTO;
    readonly missions: readonly MissionDTO[];
}
