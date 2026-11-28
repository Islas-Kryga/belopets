import { ServiceUnavailableError } from "../../../core/http/errors/index.js";

/**
 * Buildsol no respondió o rechazó la petición. El frontend lo toma como señal
 * para seguir la llamada en texto: la demo nunca se cae por la voz.
 */
export class VoiceUnavailableError extends ServiceUnavailableError {
    /** Código de error de Buildsol (`no_speech`, `rate_limited`...), si lo hubo. */
    public readonly solCode: string | null;

    constructor(
        message = "La voz no está disponible ahora. Sigamos por texto.",
        upstream: { readonly status: number | null; readonly solCode: string | null } = { status: null, solCode: null },
    ) {
        super(message, { code: "VOICE_UNAVAILABLE", details: upstream });
        this.solCode = upstream.solCode;
    }
}
