import { BaseRoutes } from "../../../core/routes/BaseRoutes.js";
import { requireUser } from "../../users/middlewares/requireUser.js";
import { BelopetsController } from "../controller/BelopetsController.js";

/**
 * Se monta en la raíz de `/api` porque esas son las rutas que llama el
 * frontend. `requireUser` va por ruta y no con `router.use`: así no intercepta
 * `/api/health` ni convierte un 404 en 401.
 */
export class BelopetsRoutes extends BaseRoutes<BelopetsController> {
    constructor() {
        super(BelopetsController);
    }

    protected initRoutes(): void {
        const c = this.controller;

        this.router.get("/pets", requireUser, c.listPets);
        this.router.post("/pets/:tipo/toggle", requireUser, c.togglePet);
        this.router.patch("/pets/:tipo", requireUser, c.updatePet);
        this.router.get("/pets/:tipo/permissions", requireUser, c.listPermissionLog);

        this.router.get("/tools", requireUser, c.listTools);
        this.router.get("/custom-pets", requireUser, c.listCustomPets);
        this.router.post("/custom-pets", requireUser, c.createCustomPet);
        this.router.patch("/custom-pets/:id", requireUser, c.updateCustomPet);
        this.router.post("/custom-pets/:id/toggle", requireUser, c.toggleCustomPet);
        this.router.delete("/custom-pets/:id", requireUser, c.deleteCustomPet);

        this.router.get("/rules", requireUser, c.getRules);
        this.router.post("/rules", requireUser, c.updateRules);
        this.router.post("/rules/parse", requireUser, c.parseRule);
        this.router.get("/rules/:petType/simulate", requireUser, c.simulateRule);
        this.router.get("/today", requireUser, c.getToday);
        this.router.get("/streak", requireUser, c.getStreak);
        this.router.get("/achievements", requireUser, c.listAchievements);
        this.router.get("/report/monthly", requireUser, c.getMonthlyReport);
        this.router.get("/report/weekly", requireUser, c.getWeeklyReport);
        this.router.get("/fx", requireUser, c.getFx);
        this.router.get("/missions", requireUser, c.getMissions);
        this.router.get("/moods", requireUser, c.listMoods);
        this.router.get("/ranking", requireUser, c.getRanking);
        this.router.get("/memory", requireUser, c.listMemory);
        this.router.delete("/memory/:id", requireUser, c.forgetMemory);
        this.router.get("/recommendations", requireUser, c.listRecommendations);
        this.router.get("/notifications", requireUser, c.listNotifications);
        this.router.post("/notifications/:id/read", requireUser, c.markNotificationRead);

        this.router.get("/proposals", requireUser, c.listProposals);
        this.router.post("/proposals/:id/approve", requireUser, c.approveProposal);
        this.router.post("/proposals/:id/reject", requireUser, c.rejectProposal);
        this.router.post("/proposals/:id/undo", requireUser, c.undoProposal);
        this.router.get("/decisions", requireUser, c.listDecisions);

        this.router.post("/pause-all", requireUser, c.pauseAll);
        this.router.get("/status", requireUser, c.getStatus);

        this.router.get("/movements", requireUser, c.listMovements);
        this.router.get("/boxes", requireUser, c.listBoxes);
        this.router.get("/subscriptions", requireUser, c.listSubscriptions);

        this.router.get("/settings", requireUser, c.getSettings);
        this.router.patch("/settings", requireUser, c.updateSettings);
        this.router.get("/referral", requireUser, c.getReferral);

        this.router.post("/wallet/deposit", requireUser, c.walletDeposit);
        this.router.post("/wallet/send", requireUser, c.walletSend);
        this.router.get("/wallet/convert/quote", requireUser, c.quoteConvert);
        this.router.post("/wallet/convert", requireUser, c.walletConvert);

        this.router.post("/simulate/income", requireUser, c.simulateIncome);
    }
}
