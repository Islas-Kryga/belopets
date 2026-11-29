/** `Settings` de `frontend/core/types.ts`. */
export interface SettingsResponseDTO {
    readonly name: string;
    readonly belotag: string;
    /** Siempre `true`: el servidor rechaza apagarlo. */
    readonly requireApproval: boolean;
    /** Topes del servidor para todos los pets juntos. */
    readonly maxPerMove: number;
    readonly maxPerDay: number;
    /** Racha quincenal (gamificación sana). Datos simulados de la demo. */
    readonly streakQuincenas: number;
    readonly streakDaysLeft: number;
    readonly streakXp: number;
    readonly whatsappReports: boolean;
    readonly fxAlertEnabled: boolean;
    readonly fxAlertThreshold: number;
    readonly autoDepositImpuestos: boolean;
    readonly autoDepositRindiendo: boolean;
    readonly whatsappPhone: string;
}
