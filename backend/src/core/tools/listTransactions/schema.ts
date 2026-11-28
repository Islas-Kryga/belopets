import { z } from "zod";

/** Argumentos de `list_transactions`. */
export const listTransactionsSchema = z.object({
    limit: z
        .number()
        .int()
        .min(1)
        .max(50)
        .default(10)
        .describe("Cantidad de movimientos a devolver (1-50)"),
});

export type ListTransactionsInput = z.infer<typeof listTransactionsSchema>;
