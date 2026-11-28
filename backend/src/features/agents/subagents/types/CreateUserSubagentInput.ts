/** Datos necesarios para crear un subagente (el `id` lo genera el repositorio). */
export interface CreateUserSubagentInput {
    readonly userId: string;
    readonly slug: string;
    readonly displayName: string;
    readonly description: string;
    readonly systemPrompt: string;
    readonly tools: readonly string[];
    readonly img: string | null;
    readonly model: string;
}
