import express from "express";
import { BaseRoutes } from "../../../core/routes/BaseRoutes.js";
import { requireUser } from "../../users/middlewares/requireUser.js";
import { VoiceController } from "../controller/VoiceController.js";

/** El audio del plan B llega crudo (WebM/Opus); 5 min de voz caben de sobra en 10 MB. */
const rawAudio = express.raw({ type: ["audio/*", "video/webm", "application/octet-stream"], limit: "10mb" });

/** `/api/voice/*`: modo llamada con Belo Bot (voz con Buildsol). */
export class VoiceRoutes extends BaseRoutes<VoiceController> {
    constructor() {
        super(VoiceController);
    }

    protected initRoutes(): void {
        const c = this.controller;

        this.router.post("/session", requireUser, c.createSession);
        this.router.post("/transcribe", requireUser, rawAudio, c.transcribe);
        this.router.post("/turn", requireUser, c.turn);
        this.router.post("/speak", requireUser, c.speak);
    }
}
