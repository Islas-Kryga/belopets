import { Router } from "express";
import { AccountsRoutes } from "../../features/accounts/routes/AccountsRoutes.js";
import { AgentsRoutes } from "../../features/agents/routes/AgentsRoutes.js";
import { BelopetsRoutes } from "../../features/belopets/routes/BelopetsRoutes.js";
import { cloudSession } from "../../features/cloud/cloudSession.js";
import { TransactionsRoutes } from "../../features/transactions/routes/TransactionsRoutes.js";
import { UsersRoutes } from "../../features/users/routes/UsersRoutes.js";
import { VoiceRoutes } from "../../features/voice/routes/VoiceRoutes.js";
import { WelcomeRoute } from "../../features/welcome/routes/WelcomeRoutes.js";
import { DocsRoutes } from "../docs/DocsRoutes.js";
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
    const usersRoutes = new UsersRoutes();
    const accountsRoutes = new AccountsRoutes();
    const transactionsRoutes = new TransactionsRoutes();
    const docsRoutes = new DocsRoutes();

    // Cuentas con Supabase: valida la sesión y carga los datos del usuario.
    this.router.use(cloudSession);
    this.router.use("/health", healthRoutes.router);
    this.router.use("/welcome", welcomeRoute.router);
    this.router.use("/agents", agentsRoutes.router);
    this.router.use("/voice", new VoiceRoutes().router);
    this.router.use("/users", usersRoutes.router);
    this.router.use("/accounts", accountsRoutes.router);
    this.router.use("/transactions", transactionsRoutes.router);
    // Documentación interactiva: /api/docs
    this.router.use("/docs", docsRoutes.router);
    // Contrato del frontend (/api/pets, /api/proposals, ...). Va al final: monta en la raíz.
    this.router.use("/", new BelopetsRoutes().router);
  }
}
