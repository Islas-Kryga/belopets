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
        this.router.get("/rules", this.controller.getRules);
        this.router.post("/rules", this.controller.updateRules);
        this.router.get("/boxes", this.controller.getBoxes);
        this.router.get("/subscriptions", this.controller.getSubscriptions);
        this.router.get("/movements", this.controller.getMovements);
        this.router.get("/settings", this.controller.getSettings);
        this.router.patch("/settings", this.controller.updateSettings);
        this.router.get("/fx/quote", this.controller.getFxQuote);
        this.router.get("/referral", this.controller.getReferral);
        this.router.get("/daily-challenge", this.controller.getDailyChallenge);
        this.router.post("/daily-challenge/complete", this.controller.completeDailyChallenge);
        this.router.get("/missions", this.controller.getMissions);
        this.router.post("/missions/:id/complete", this.controller.completeMission);
        this.router.get("/custom-pets", this.controller.getCustomPets);
        this.router.post("/custom-pets", this.controller.createCustomPet);
        this.router.patch("/custom-pets/:id", this.controller.updateCustomPet);
        this.router.delete("/custom-pets/:id", this.controller.deleteCustomPet);
        this.router.post("/custom-pets/:id/toggle", this.controller.toggleCustomPet);
        this.router.post("/simulate/income", this.controller.simulateIncome);
        this.router.post("/wallet/deposit", this.controller.deposit);
        this.router.post("/wallet/send", this.controller.send);
        this.router.post("/wallet/convert", this.controller.convert);
    }
}
