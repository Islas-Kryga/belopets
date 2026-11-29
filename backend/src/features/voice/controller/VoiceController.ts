import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { ReadableStream as WebReadableStream } from "node:stream/web";
import type { Request, Response } from "express";
import { BadRequestError } from "../../../core/http/errors/index.js";
import { ApiResponse } from "../../../core/http/ApiResponse.js";
import { BelopetsMapper } from "../../belopets/mappers/belopets.mapper.js";
import { getAuthenticatedUserId } from "../../users/middlewares/requireUser.js";
import { idempotencyKeySchema, voiceSpeakSchema, voiceTurnSchema } from "../dto/voice.request.dto.js";
import type { VoiceSessionResponseDTO, VoiceTranscriptResponseDTO, VoiceTurnResponseDTO } from "../dto/index.js";
import { createVoiceSessionService } from "../services/createVoiceSession.service.js";
import { speakTextService } from "../services/speakText.service.js";
import { transcribeTurnService } from "../services/transcribeTurn.service.js";
import { voiceTurnService } from "../services/voiceTurn.service.js";

/** Modo llamada con Belo Bot. Si Buildsol falla responde 503 y el frontend sigue en texto. */
export class VoiceController {
    public createSession = async (_req: Request, res: Response): Promise<void> => {
        const session = await createVoiceSessionService();
        ApiResponse.ok<VoiceSessionResponseDTO>(res, session, "Sesión de voz lista");
    };

    public transcribe = async (req: Request, res: Response): Promise<void> => {
        const audio = req.body as unknown;
        if (!Buffer.isBuffer(audio) || audio.length === 0) throw new BadRequestError("Falta el audio.");
        const idempotencyKey = idempotencyKeySchema.parse(req.header("Idempotency-Key"));
        const mimeType = req.header("Content-Type")?.split(";")[0] ?? "audio/webm";
        const text = await transcribeTurnService(audio, mimeType, idempotencyKey);
        ApiResponse.ok<VoiceTranscriptResponseDTO>(res, { text }, text ? "Transcrito" : "No se entendió nada");
    };

    public turn = async (req: Request, res: Response): Promise<void> => {
        const { text, approvedProposalId, sessionId, history } = voiceTurnSchema.parse(req.body);
        const result = await voiceTurnService(getAuthenticatedUserId(req), { text, approvedProposalId, sessionId, history });
        ApiResponse.ok<VoiceTurnResponseDTO>(
            res,
            { replyText: result.replyText, proposals: result.proposals.map(BelopetsMapper.toProposalDTO), intent: result.intent },
            "Respuesta de Pulpi",
        );
    };

    /**
     * Audio binario (audio/mpeg), no el sobre `ApiResponse`: se reproduce
     * mientras llega. Si el navegador corta (barge-in), se corta la generación.
     */
    public speak = async (req: Request, res: Response): Promise<void> => {
        const { text } = voiceSpeakSchema.parse(req.body);
        const abort = new AbortController();
        res.on("close", () => abort.abort());

        const audio = await speakTextService(text, abort.signal);
        res.status(200);
        res.setHeader("Content-Type", "audio/mpeg");
        res.setHeader("Cache-Control", "no-store");
        res.setHeader("X-AI-Generated", "true");
        // Un corte a mitad de audio (barge-in o red) no es un error que reportar:
        // las cabeceras ya salieron y el navegador ya decidió parar.
        await pipeline(Readable.fromWeb(audio as WebReadableStream<Uint8Array>), res).catch(() => undefined);
    };
}
