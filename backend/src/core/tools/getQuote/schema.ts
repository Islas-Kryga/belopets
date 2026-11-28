import { z } from "zod";

/** Argumentos de `get_quote`. */
export const getQuoteSchema = z.object({
    ticker: z
        .string()
        .trim()
        .min(1)
        .describe("Símbolo del instrumento en mayúsculas, por ejemplo AAPL o BTC-USD"),
});

export type GetQuoteInput = z.infer<typeof getQuoteSchema>;
