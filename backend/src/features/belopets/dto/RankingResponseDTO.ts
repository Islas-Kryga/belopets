/** `GET /ranking`: por XP de hábitos. Todos menos tú son ficticios (demo). */
export interface RankingResponseDTO {
    readonly entries: readonly {
        readonly position: number;
        readonly name: string;
        readonly xp: number;
        readonly you: boolean;
        readonly demo: boolean;
    }[];
    readonly note: string;
}
