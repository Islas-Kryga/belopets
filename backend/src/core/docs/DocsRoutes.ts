import { Router } from "express";
import type { Request, Response } from "express";
import { ApiResponse } from "../http/ApiResponse.js";

/**
 * `GET /api/docs`
 *
 * Índice simple de las rutas que el backend monta de verdad. Existe porque
 * `ApiRouter` importa este módulo: sin él, el servidor no arranca
 * (`ERR_MODULE_NOT_FOUND`). No inventa una especificación OpenAPI: si el
 * equipo quiere la referencia interactiva de Scalar, que agregue el spec y
 * la monte aquí.
 */
export class DocsRoutes {
    public readonly router: Router;

    constructor() {
        this.router = Router();
        this.router.get("/", this.getDocs);
    }

    private getDocs = (_req: Request, res: Response): void => {
        ApiResponse.ok(
            res,
            {
                routes: [
                    { method: "GET", path: "/api/health", description: "Estado del servicio y de MySQL" },
                    { method: "GET", path: "/api/welcome", description: "Bienvenida" },
                    { method: "GET", path: "/api/agents", description: "Agentes y herramientas (ver AgentsRoutes)" },
                    { method: "GET", path: "/api/users", description: "Usuarios" },
                    { method: "GET", path: "/api/accounts", description: "Cuentas" },
                    { method: "GET", path: "/api/transactions", description: "Transacciones" },
                ],
                note: "El frontend espera además /pets, /rules, /proposals, /boxes, /subscriptions, /settings, /pause-all, /status, /simulate/income, /wallet, /movements, /tools y /custom-pets, que todavía no están montadas. Ver backend/MCP-BELO.md.",
            },
            "Rutas del backend Belopets",
        );
    };
}
