import { Router } from "express";
import { AgentsRoutes } from "../../features/agents/routes/AgentsRoutes.js";
import { WelcomeRoute } from "../../features/welcome/routes/WelcomeRoutes.js";
import { HealthRoutes } from "./HealthRoutes.js";

export class ApiRouter {
  public readonly router: Router;

  constructor() {
    this.router = Router();
    this.registerRoutes();
  }

  private registerRoutes(): void {
    const welcomeRoute = new WelcomeRoute();
    const agentsRoutes = new AgentsRoutes();
    const healthRoutes = new HealthRoutes();

    this.router.use("/health", healthRoutes.router);
    this.router.use("/welcome", welcomeRoute.router);
    this.router.use("/agents", agentsRoutes.router);
  }
}
