import { requireUser } from "../../users/middlewares/requireUser.js";
import { BaseRoutes } from "../../../core/routes/BaseRoutes.js";
import { AgentsController } from "../controller/AgentsController.js";

export class AgentsRoutes extends BaseRoutes<AgentsController> {
    constructor() {
        super(AgentsController);
    }

    protected initRoutes(): void {
        // Exige un usuario que exista en la base: los subagentes y las
        // conversaciones son privados y las tools leen datos de `accounts`.
        this.router.use(requireUser);

        this.router.get("/tools", this.controller.getTools);
        this.router.get("/subagents", this.controller.listSubagents);
        this.router.post("/subagents", this.controller.createSubagent);
        this.router.patch("/subagents/:id", this.controller.setSubagentActive);
        this.router.post("/chat", this.controller.chat);
        this.router.get("/approvals", this.controller.listApprovals);
        this.router.post("/approvals/:id", this.controller.resolveApproval);
    }
}
