import { METACONFIG } from "../metaconfig/index.js";

/**
 * Una llamada a Gemini que responde JSON con esquema. Devuelve `null` si no
 * hay clave, tarda más de `timeoutMs` o responde algo raro: quien llama usa su
 * respaldo. Úsalo para entender o redactar, nunca para calcular montos.
 */
export async function geminiJson<T>(input: {
    readonly system: string;
    readonly user: string;
    readonly schema: Record<string, unknown>;
    readonly timeoutMs?: number | undefined;
    /** 0 para clasificar; más alto para que un texto no salga siempre igual. */
    readonly temperature?: number | undefined;
}): Promise<T | null> {
    const { geminiApiKey, intentModel, intentTimeoutMs } = METACONFIG.voice;
    if (!geminiApiKey) return null;

    try {
        const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${intentModel}:generateContent`,
            {
                method: "POST",
                headers: { "Content-Type": "application/json", "x-goog-api-key": geminiApiKey },
                signal: AbortSignal.timeout(input.timeoutMs ?? intentTimeoutMs),
                body: JSON.stringify({
                    systemInstruction: { parts: [{ text: input.system }] },
                    contents: [{ role: "user", parts: [{ text: input.user }] }],
                    generationConfig: { temperature: input.temperature ?? 0, responseMimeType: "application/json", responseSchema: input.schema },
                }),
            },
        );
        if (!response.ok) return null;
        const body = (await response.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
        return JSON.parse(body.candidates?.[0]?.content?.parts?.[0]?.text ?? "") as T;
    } catch {
        // Timeout, red o JSON raro: el que llama usa su respaldo.
        return null;
    }
}
