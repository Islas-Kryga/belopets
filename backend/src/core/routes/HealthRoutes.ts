import { Router } from "express";
import type { Request, Response } from "express";
import { ApiResponse } from "../http/ApiResponse.js";
import { getDatabaseInfo, pingDatabase } from "../db/index.js";

/**
 * `GET /api/health`
 *
 * Sirve para el deploy y para el frontend: distingue "el servidor está vivo"
 * de "el servidor puede hablar con MySQL".
 */
export class HealthRoutes {
    public readonly router: Router;

    constructor() {
        this.router = Router();
        this.router.get("/", this.getHealth);
    }

    private getHealth = async (_req: Request, res: Response): Promise<void> => {
        try {
            const database = await getDatabaseInfo();

            ApiResponse.ok(
                res,
                {
                    status: database.ok ? "ok" : "degraded",
                    uptimeSeconds: Math.round(process.uptime()),
                    database: {
                        ok: database.ok,
                        name: database.database,
                        version: database.version,
                        ...(database.error === undefined
                            ? {}
                            : { error: database.error }),
                    },
                },
                database.ok
                    ? "Servicio saludable"
                    : "Servicio arriba, base de datos no disponible",
                database.ok ? 200 : 503,
            );
        } catch (error) {
            console.error("[health] getHealth", error);
            // `pingDatabase` no lanza, así que llegar aquí es un fallo inesperado.
            const alive = await pingDatabase();

            ApiResponse.error(
                res,
                alive
                    ? "No se pudo obtener el estado del servicio"
                    : "Base de datos no disponible",
                503,
            );
        }
    };
}
