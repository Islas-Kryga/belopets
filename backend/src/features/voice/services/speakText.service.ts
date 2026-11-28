import { speechStream } from "../sol/solClient.js";

/**
 * "$272.22" → "272 dólares con 22 centavos". El texto en pantalla conserva el
 * formato con símbolo; a la voz le llega en palabras para que no lo lea raro.
 */
export function toSpokenText(text: string): string {
    return text.replace(/\$(\d{1,3}(?:,\d{3})*|\d+)(?:\.(\d{2}))?/g, (_match, whole: string, cents?: string) => {
        const dollars = Number(whole.replace(/,/g, ""));
        const base = `${dollars} ${dollars === 1 ? "dólar" : "dólares"}`;
        return cents && cents !== "00" ? `${base} con ${Number(cents)} centavos` : base;
    });
}

/** Voz de Belo Bot (generada por IA) en streaming mp3. */
export const speakTextService = async (text: string, signal: AbortSignal): Promise<ReadableStream<Uint8Array>> =>
    speechStream(toSpokenText(text), signal);
