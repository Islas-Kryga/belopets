import { Tool } from "../decorators/Tool.js";
import { getDemoTransactions } from "../fixtures/demoAccount.js";
import { listTransactionsSchema } from "./schema.js";
import type { ListTransactionsInput } from "./schema.js";

@Tool({
    id: "list_transactions",
    displayName: "Movimientos recientes",
    description:
        "Historial de compras, ventas, depósitos y retiros del usuario, ordenado del más reciente al más antiguo.",
    category: "movimientos",
    schema: listTransactionsSchema,
})
export class ListTransactionsTool {
    public async execute(input: ListTransactionsInput): Promise<string> {
        const transactions = getDemoTransactions(input.limit);

        return JSON.stringify({ total: transactions.length, transactions });
    }
}
