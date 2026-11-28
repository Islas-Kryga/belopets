/** Respuesta de `POST /voice/session`: lo único que el navegador necesita para el WebSocket. */
export interface VoiceSessionResponseDTO {
    /** Token de un solo uso; vence a los `expiresIn` segundos. */
    readonly token: string;
    readonly url: string;
    readonly expiresIn: number;
    readonly maxSeconds: number;
    /** El audio va en PCM16 little-endian, mono, a esta frecuencia. */
    readonly sampleRate: number;
}
