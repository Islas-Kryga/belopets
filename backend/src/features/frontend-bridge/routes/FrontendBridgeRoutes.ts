import { Router } from "express";
import { FrontendBridgeController } from "../controller/FrontendBridgeController.js";

/**
 * Rutas que el frontend espera, con los paths SIN prefijo `/api`.
 *
 * El frontend llama `${NEXT_PUBLIC_API_URL}/pets`, `/proposals`, etc.
 * (`frontend/core/api.ts`), así que este router se monta en la RAÍZ en
 * `App.ts`, no dentro de `ApiRouter` (que vive bajo `/api/`).
 *
 * Cubiertas en este puente: pets, tools, proposals (+approve/reject/undo),
 * status y pause-all. Faltan: rules, boxes, subscriptions, movements,
 * settings, custom-pets, simulate/income y wallet — van en el siguiente
 * paso (Luis/Josias o Claude). Ver `backend/FRONTEND-BRIDGE.md`.
 */
export class FrontendBridgeRoutes {
    public readonly router: Router;
    private readonly controller = new FrontendBridgeController();

    constructor() {
        this.router = Router();
        this.initRoutes();
    }

    private initRoutes(): void {
        this.router.get("/pets", this.controller.getPets);
        this.router.post("/pets/:tipo/toggle", this.controller.togglePet);
        this.router.get("/tools", this.controller.getTools);
        this.router.get("/proposals", this.controller.getProposals);
        this.router.post("/proposals/:id/approve", this.controller.approveProposal);
        this.router.post("/proposals/:id/reject", this.controller.rejectProposal);
        this.router.post("/proposals/:id/undo", this.controller.undoProposal);
        this.router.get("/status", this.controller.getStatus);
        this.router.post("/pause-all", this.controller.pauseAll);
    }
}
