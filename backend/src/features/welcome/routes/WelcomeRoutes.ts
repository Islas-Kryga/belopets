import { BaseRoutes } from "../../../core/routes/BaseRoutes.js";
import { WelcomerController } from "../controller/WelcomerController.js";

export class WelcomeRoute extends BaseRoutes<WelcomerController> {
  constructor() {
    super(WelcomerController);
  }

  protected initRoutes(): void {
    this.router.get("/", this.controller.getWelcome);
  }
}