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

        this.router.get("/proposals", requireUser, c.listProposals);
        this.router.post("/proposals/:id/approve", requireUser, c.approveProposal);
        this.router.post("/proposals/:id/reject", requireUser, c.rejectProposal);
        this.router.post("/proposals/:id/undo", requireUser, c.undoProposal);

        this.router.post("/pause-all", requireUser, c.pauseAll);
        this.router.get("/status", requireUser, c.getStatus);

        this.router.get("/movements", requireUser, c.listMovements);
        this.router.get("/boxes", requireUser, c.listBoxes);
        this.router.post("/simulate/income", requireUser, c.simulateIncome);
    }
}
