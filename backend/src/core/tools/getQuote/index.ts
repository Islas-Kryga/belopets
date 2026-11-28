import { Tool } from "../decorators/Tool.js";
import { getDemoQuote, SUPPORTED_TICKERS } from "../fixtures/demoAccount.js";
import { getQuoteSchema } from "./schema.js";
import type { GetQuoteInput } from "./schema.js";

@Tool({
    id: "get_quote",
    displayName: "Cotización de mercado",
    description:
        "Cotización actual y variación de las últimas 24 horas de un instrumento financiero.",
    category: "mercado",
    schema: getQuoteSchema,
})
export class GetQuoteTool {
    public async execute(input: GetQuoteInput): Promise<string> {
        const normalized = input.ticker.toUpperCase();
        const quote = getDemoQuote(normalized);

        if (!quote) {
            return JSON.stringify({
                error: "ticker_no_soportado",
                ticker: normalized,
                supported: SUPPORTED_TICKERS,
            });
        }

        return JSON.stringify(quote);
    }
}
