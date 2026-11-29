import { METACONFIG } from "../../../core/metaconfig/index.js";
import { VoiceUnavailableError } from "../errors/index.js";

/**
 * Cliente mínimo de la API de Buildsol (https://www.buildsol.ai/docs).
 *
 * Sin el SDK `buildsol`: son tres llamadas HTTP y el SDK no corre en el
 * navegador de todos modos. La API key vive solo aquí, en el servidor.
 * Cualquier falla se convierte en `VoiceUnavailableError` (503) para que el
 * frontend siga la llamada por texto.
 */
const { solApiKey, solBaseUrl, solVoiceId } = METACONFIG.voice;

async function solFetch(path: string, init: RequestInit & { timeoutMs: number }): Promise<Response> {
    if (!solApiKey) throw new VoiceUnavailableError("Falta SOL_API_KEY en el servidor.");

    const timeout = AbortSignal.timeout(init.timeoutMs);
    let response: Response;
    try {
        response = await fetch(`${solBaseUrl}${path}`, {
            ...init,
            headers: { Authorization: `Bearer ${solApiKey}`, ...init.headers },
            signal: init.signal ? AbortSignal.any([init.signal, timeout]) : timeout,
        });
    } catch {
        throw new VoiceUnavailableError();
    }

    if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: { code?: string } } | null;
        throw new VoiceUnavailableError(undefined, { status: response.status, solCode: body?.error?.code ?? null });
    }
    return response;
}

/** Sesión de transcripción en vivo: token de un solo uso que vence a los 60 s. */
export interface SolLiveSession {
    readonly token: string;
    readonly url: string;
    readonly expires_in: number;
    readonly max_seconds: number;
    readonly audio_format: { readonly sample_rate: number };
}

export async function createLiveSession(): Promise<SolLiveSession> {
    const response = await solFetch("/v1/audio/transcription-sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language: "es", model: "sol-transcribe-v1" }),
        timeoutMs: 10_000,
    });
    return (await response.json()) as SolLiveSession;
}

/**
 * Transcribe un audio grabado (WebM/Opus del MediaRecorder). Devuelve `""` si
 * Buildsol no reconoció voz (`no_speech`): no es un error, es silencio.
 */
export async function transcribeAudio(audio: Buffer, mimeType: string, idempotencyKey: string): Promise<string> {
    const form = new FormData();
    form.append("file", new Blob([new Uint8Array(audio)], { type: mimeType }), "turno.webm");
    form.append("model", "sol-transcribe-v1");
    form.append("language", "es");
    form.append("transcription_style", "clean");

    try {
        const response = await solFetch("/v1/audio/transcriptions", {
            method: "POST",
            headers: { "Idempotency-Key": idempotencyKey },
            body: form,
            timeoutMs: 20_000,
        });
        const body = (await response.json()) as { text?: string };
        return body.text?.trim() ?? "";
    } catch (error) {
        if (error instanceof VoiceUnavailableError && error.solCode === "no_speech") return "";
        throw error;
    }
}

/** Voz generada en streaming (audio/mpeg). El `signal` corta la generación en un barge-in. */
export async function speechStream(text: string, signal: AbortSignal): Promise<ReadableStream<Uint8Array>> {
    const response = await solFetch("/v1/text-to-speech", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // speed 1.1: respuestas ágiles, dentro de ≈ 20 s.
        body: JSON.stringify({ text, voice_id: solVoiceId || undefined, output_format: "mp3", speed: 1.1 }),
        signal,
        timeoutMs: 30_000,
    });
    if (!response.body) throw new VoiceUnavailableError();
    return response.body;
}
