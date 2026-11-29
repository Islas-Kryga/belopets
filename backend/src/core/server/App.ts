import express, {
  type Application,
} from "express";
import { errorHandler, notFoundHandler } from "../http/errors/index.js";
import { cors } from "../http/middlewares/cors.js";
import { ApiRouter } from "../routes/ApiRouter.js";

export class App {
  public readonly instance: Application;

  constructor() {
    this.instance = express();

    this.configureMiddlewares();
    this.configureRoutes();
    this.configureErrorHandling();
  }

  private configureMiddlewares(): void {
    // Sin este header, se filtra innecesariamente que el backend es Express.
    this.instance.disable("x-powered-by");
    // CORS primero: el preflight debe responderse antes de tocar el body.
    this.instance.use(cors);
    this.instance.use(express.json({ limit: "2mb" }));
    this.instance.use(express.urlencoded({ extended: true, limit: "100kb" }));
  }

  private configureRoutes(): void {
    this.instance.use("/api/", new ApiRouter().router);
    // El puente de demo (features/frontend-bridge) NO se monta: duplicaba el
    // estado y no aplicaba los candados del servidor (topes $500/$1,000,
    // aprobación fija, 30 s para deshacer). El frontend usa /api (BelopetsRoutes).
  }

  /**
   * ORDEN CRÍTICO: rutas -> 404 -> manejador de errores.
   *
   * Si el `errorHandler` se registra antes de las rutas, nunca se ejecuta; y el
   * 404 debe ir después de todas las rutas para que Express llegue a él solo
   * cuando nada coincidió.
   */
  private configureErrorHandling(): void {
    this.instance.use(notFoundHandler);
    this.instance.use(errorHandler);
  }

}
