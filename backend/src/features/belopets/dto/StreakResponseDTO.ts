/** `GET /streak`: quincenas seguidas separando impuestos o ahorrando. */
export interface StreakResponseDTO {
    readonly current: number;
    readonly best: number;
    readonly nextDeadline: string;
    readonly daysLeft: number;
    readonly doneThisQuincena: boolean;
    /** XP por hábitos sanos (nunca por monto). */
    readonly xp: number;
}
