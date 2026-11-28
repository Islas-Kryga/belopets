import { Tool } from "../decorators/Tool.js";
import { getDemoPortfolio, round2 } from "../fixtures/demoAccount.js";
import { getRiskMetricsSchema } from "./schema.js";
import type { GetRiskMetricsInput } from "./schema.js";

@Tool({
    id: "get_risk_metrics",
    displayName: "Métricas de riesgo",
    description:
        "Métricas de riesgo de la cartera: volatilidad anualizada, VaR al 95% a un día y concentración por posición.",
    category: "riesgo",
    schema: getRiskMetricsSchema,
})
export class GetRiskMetricsTool {
    public async execute(_input: GetRiskMetricsInput): Promise<string> {
        const portfolio = getDemoPortfolio();
        const weights = portfolio.positions
            .map((position) => ({
                ticker: position.ticker,
                weightPct: round2((position.marketValue / portfolio.invested) * 100),
            }))
            .sort((a, b) => b.weightPct - a.weightPct);

        const volatility = 18.4;
        const topWeight = weights[0]?.weightPct ?? 0;
        const dailyVarPct = round2((volatility / Math.sqrt(252)) * 1.65);

        return JSON.stringify({
            asOf: new Date().toISOString(),
            currency: portfolio.currency,
            volatilityAnnualizedPct: volatility,
            var95OneDayPct: dailyVarPct,
            var95OneDayAmount: round2((portfolio.invested * dailyVarPct) / 100),
            topPositionWeightPct: topWeight,
            concentrationRisk:
                topWeight > 40 ? "alta" : topWeight > 25 ? "media" : "baja",
            weights,
        });
    }
}
