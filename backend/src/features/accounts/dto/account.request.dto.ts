import { z } from "zod";

/** Params de `GET /api/accounts/:id`. */
export const accountIdParamsSchema = z.object({
    id: z.string().trim().min(1).max(64),
});
