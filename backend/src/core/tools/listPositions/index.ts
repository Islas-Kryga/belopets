import { Tool } from "../decorators/Tool.js";
import { getDemoPortfolio } from "../fixtures/demoAccount.js";
import { listPositionsSchema } from "./schema.js";
import type { ListPositionsInput } from "./schema.js";

@Tool({
    id: "list_positions",
    displayName: "Posiciones abiertas",
    description:
        "Lista las posiciones abiertas del usuario con cantidad, precio promedio, precio actual y P&L por posición. Puede filtrarse por ticker.",
    category: "portafolio",
    schema: listPositionsSchema,
})
export class ListPositionsTool {
    public async execute(input: ListPositionsInput): Promise<string> {
        const portfolio = getDemoPortfolio();
        const filter = input.ticker?.toUpperCase();
        const positions = filter
            ? portfolio.positions.filter((position) => position.ticker === filter)
            : portfolio.positions;

        return JSON.stringify({
            currency: portfolio.currency,
            asOf: portfolio.asOf,
            total: positions.length,
            positions,
        });
    }
}
