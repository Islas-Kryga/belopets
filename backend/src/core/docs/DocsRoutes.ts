import { apiReference } from "@scalar/express-api-reference";
import { Router } from "express";
import { OPENAPI_SPEC } from "./openapi.js";

/**
 * `GET /api/docs` (referencia interactiva) y `GET /api/docs/openapi.json`.
 */
export class DocsRoutes {
    public readonly router: Router;

    constructor() {
        this.router = Router();
        this.router.get("/openapi.json", (_req, res) => {
            res.json(OPENAPI_SPEC);
        });
        this.router.use("/", apiReference({ content: OPENAPI_SPEC }));
    }
}
