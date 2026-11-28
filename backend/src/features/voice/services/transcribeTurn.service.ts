import { randomUUID } from "node:crypto";
import { transcribeAudio } from "../sol/solClient.js";

/**
 * Plan B (mantener presionado para hablar): el navegador graba WebM y lo manda
 * entero. `""` si no se entendió nada.
 */
export const transcribeTurnService = async (audio: Buffer, mimeType: string, idempotencyKey?: string): Promise<string> =>
    transcribeAudio(audio, mimeType, idempotencyKey ?? randomUUID());
