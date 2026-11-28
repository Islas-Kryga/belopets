import { BaseRoutes } from "../../../core/routes/BaseRoutes.js";
import { requireUser } from "../../users/middlewares/requireUser.js";
import { TransactionsController } from "../controller/TransactionsController.js";

export class TransactionsRoutes extends BaseRoutes<TransactionsController> {
    constructor() {
        super(TransactionsController);
    }

    protected initRoutes(): void {
        this.router.use(requireUser);

        this.router.get("/", this.controller.listTransactions);
    }
}
