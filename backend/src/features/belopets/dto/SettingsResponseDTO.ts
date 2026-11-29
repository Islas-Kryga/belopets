/** `Settings` de `frontend/core/types.ts`. */
export interface SettingsResponseDTO {
    readonly name: string;
    readonly belotag: string;
    /** Siempre `true`: el servidor rechaza apagarlo. */
    readonly requireApproval: boolean;
    /** Topes del servidor para todos los pets juntos. */
    readonly maxPerMove: number;
    readonly maxPerDay: number;
}
