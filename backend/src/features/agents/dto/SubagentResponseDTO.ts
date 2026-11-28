/** Subagente tal como lo consume el frontend. */
export interface SubagentResponseDTO {
    readonly id: string;
    readonly slug: string;
    readonly displayName: string;
    readonly description: string;
    readonly systemPrompt: string;
    readonly tools: string[];
    readonly img: string | null;
    readonly model: string;
    readonly isActive: boolean;
    readonly createdAt: string;
}
