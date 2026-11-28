import { Tool } from "../decorators/Tool.js";
import { loadRecentTransactions } from "../data/portfolio.js";
import { listTransactionsSchema } from "./schema.js";
import type { ListTransactionsInput } from "./schema.js";
import type { ToolContext } from "../types.js";

@Tool({
    id: "list_transactions",
    displayName: "Movimientos recientes",
    description:
        "Historial real de movimientos del usuario (ingresos, gastos, apartados, impuestos, seguridad), del más reciente al más antiguo.",
    category: "movimientos",
    schema: listTransactionsSchema,
})
export class ListTransactionsTool {
    public async execute(
        input: ListTransactionsInput,
        context: ToolContext,
    ): Promise<string> {
        const transactions = await loadRecentTransactions(
            context.userId,
            input.limit,
        );

        return JSON.stringify({
            total: transactions.length,
            transactions,
        });
    }
}
