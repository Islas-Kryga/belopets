import { z } from "zod";

/** Argumentos de `get_market_news`. */
export const getMarketNewsSchema = z.object({
    ticker: z
        .string()
        .trim()
        .min(1)
        .describe("Símbolo del instrumento, por ejemplo NVDA"),
    limit: z
        .number()
        .int()
        .min(1)
        .max(5)
        .default(2)
        .describe("Cantidad de titulares a devolver (1-5)"),
});

export type GetMarketNewsInput = z.infer<typeof getMarketNewsSchema>;
