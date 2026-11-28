import { BaseRoutes } from "../../../core/routes/BaseRoutes.js";
import { requireUser } from "../../users/middlewares/requireUser.js";
import { AccountsController } from "../controller/AccountsController.js";

export class AccountsRoutes extends BaseRoutes<AccountsController> {
    constructor() {
        super(AccountsController);
    }

    protected initRoutes(): void {
        // Sin usuario válido en la base no se puede listar ni leer cuentas.
        this.router.use(requireUser);

        this.router.get("/", this.controller.listAccounts);
        this.router.get("/:id", this.controller.getAccount);
    }
}
