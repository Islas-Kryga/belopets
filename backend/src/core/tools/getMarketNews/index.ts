import { Tool } from "../decorators/Tool.js";
import { getDemoNews } from "../fixtures/demoAccount.js";
import { getMarketNewsSchema } from "./schema.js";
import type { GetMarketNewsInput } from "./schema.js";

@Tool({
    id: "get_market_news",
    displayName: "Noticias de mercado",
    description:
        "Titulares recientes de un instrumento con su sentimiento (positivo, neutral, negativo).",
    category: "mercado",
    schema: getMarketNewsSchema,
})
export class GetMarketNewsTool {
    public async execute(input: GetMarketNewsInput): Promise<string> {
        const normalized = input.ticker.toUpperCase();

        return JSON.stringify({
            ticker: normalized,
            headlines: getDemoNews(normalized, input.limit),
        });
    }
}
