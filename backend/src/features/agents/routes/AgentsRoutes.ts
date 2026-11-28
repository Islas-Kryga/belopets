import { identifyUser } from "../../../core/http/middlewares/identifyUser.js";
import { BaseRoutes } from "../../../core/routes/BaseRoutes.js";
import { AgentsController } from "../controller/AgentsController.js";

export class AgentsRoutes extends BaseRoutes<AgentsController> {
    constructor() {
        super(AgentsController);
    }

    protected initRoutes(): void {
        // MVP abierto: no se exige autenticación. Este middleware solo resuelve
        // el identificador (header opcional `x-user-id` o el usuario "general").
        this.router.use(identifyUser);

        this.router.get("/tools", this.controller.getTools);
        this.router.get("/subagents", this.controller.listSubagents);
        this.router.post("/subagents", this.controller.createSubagent);
        this.router.patch("/subagents/:id", this.controller.setSubagentActive);
        this.router.post("/chat", this.controller.chat);
    }
}
