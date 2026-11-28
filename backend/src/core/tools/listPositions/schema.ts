import { z } from "zod";

/** Argumentos de `list_positions`: opcionalmente filtra por ticker. */
export const listPositionsSchema = z.object({
    ticker: z
        .string()
        .trim()
        .min(1)
        .optional()
        .describe("Símbolo a filtrar, por ejemplo AAPL. Omítelo para ver todas."),
});

export type ListPositionsInput = z.infer<typeof listPositionsSchema>;
