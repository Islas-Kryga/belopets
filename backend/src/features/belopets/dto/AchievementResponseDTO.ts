/** `GET /achievements`: una insignia por un hábito sano. */
export interface AchievementResponseDTO {
    readonly id: string;
    readonly title: string;
    readonly description: string;
    readonly unlocked: boolean;
    /** `null` si está bloqueada o si no sabemos cuándo se logró. */
    readonly unlockedAt: string | null;
    readonly progress: { readonly current: number; readonly target: number } | null;
}
