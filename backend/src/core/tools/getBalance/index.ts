import { Tool } from "../decorators/Tool.js";
import { getDemoPortfolio } from "../fixtures/demoAccount.js";
import { getBalanceSchema } from "./schema.js";
import type { GetBalanceInput } from "./schema.js";

@Tool({
    id: "get_balance",
    displayName: "Saldo del portafolio",
    description:
        "Devuelve el valor total de la cuenta, el efectivo disponible y la utilidad o pérdida acumulada. No requiere parámetros.",
    category: "portafolio",
    schema: getBalanceSchema,
})
export class GetBalanceTool {
    public async execute(_input: GetBalanceInput): Promise<string> {
        const portfolio = getDemoPortfolio();

        return JSON.stringify({
            currency: portfolio.currency,
            asOf: portfolio.asOf,
            cash: portfolio.cash,
            invested: portfolio.invested,
            totalValue: portfolio.totalValue,
            unrealizedPnl: portfolio.unrealizedPnl,
            unrealizedPnlPct: portfolio.unrealizedPnlPct,
            positionCount: portfolio.positions.length,
        });
    }
}
