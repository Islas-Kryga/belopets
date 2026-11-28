import { BaseRoutes } from "../../../core/routes/BaseRoutes.js";
import { UsersController } from "../controller/UsersController.js";
import { requireUser } from "../middlewares/requireUser.js";

export class UsersRoutes extends BaseRoutes<UsersController> {
    constructor() {
        super(UsersController);
    }

    protected initRoutes(): void {
        // Valida contra la base: un x-user-id inventado no pasa.
        this.router.use(requireUser);

        this.router.get("/", this.controller.listUsers);
        this.router.get("/me", this.controller.getMe);
    }
}
