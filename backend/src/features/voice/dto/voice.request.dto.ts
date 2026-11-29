import { z } from "zod";

/** Body de `POST /voice/turn`. */
export const voiceTurnSchema = z.object({
    text: z.string().trim().max(500).default(""),
    sessionId: z.string().trim().max(80).optional(),
    /** La persona tocó Aprobar en pantalla: Belo Bot confirma por voz. */
    approvedProposalId: z.string().trim().min(1).max(64).optional(),
    /** Lo último que hablaron en esta llamada: Pulpi sigue el hilo aunque el servidor se haya reiniciado. */
    history: z
        .array(z.object({ persona: z.string().trim().max(500), pupi: z.string().trim().max(600) }))
        .max(6)
        .optional(),
});

/** Body de `POST /voice/speak`. Las respuestas caben en ≈ 20 s hablados; 600 da margen. */
export const voiceSpeakSchema = z.object({
    text: z.string().trim().min(1).max(600),
});

/** Header opcional de `POST /voice/transcribe` para reintentar sin doble cobro. */
export const idempotencyKeySchema = z.string().trim().min(8).max(128).optional();

export type VoiceTurnRequest = z.infer<typeof voiceTurnSchema>;
