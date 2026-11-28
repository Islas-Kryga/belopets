import { z } from "zod";

/** Query de `GET /api/transactions?limit=20`. */
export const listTransactionsQuerySchema = z.object({
    limit: z.coerce.number().int().min(1).max(50).default(20),
});
