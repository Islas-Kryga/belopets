/** Respuesta de `POST /voice/transcribe`. `text` vacío = no se entendió nada. */
export interface VoiceTranscriptResponseDTO {
    readonly text: string;
}
