import type { VoiceSessionResponseDTO } from "../dto/index.js";
import { createLiveSession } from "../sol/solClient.js";

/**
 * Sesión de transcripción en vivo para el navegador. Solo sale el token de un
 * solo uso (vence a los 60 s) y la URL del WebSocket; la API key se queda aquí.
 */
export const createVoiceSessionService = async (): Promise<VoiceSessionResponseDTO> => {
    const session = await createLiveSession();
    return {
        token: session.token,
        url: session.url,
        expiresIn: session.expires_in,
        maxSeconds: session.max_seconds,
        sampleRate: session.audio_format.sample_rate,
    };
};
