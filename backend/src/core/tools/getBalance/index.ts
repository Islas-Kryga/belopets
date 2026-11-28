import { Tool } from "../decorators/Tool.js";
import { loadBalances } from "../data/portfolio.js";
import { getBalanceSchema } from "./schema.js";
import type { GetBalanceInput } from "./schema.js";
import type { ToolContext } from "../types.js";

@Tool({
    id: "get_balance",
    displayName: "Saldo del portafolio",
    description:
        "Devuelve los saldos reales del usuario: disponible, ahorro, impuestos, emergencias y total. No requiere parámetros.",
    category: "portafolio",
    schema: getBalanceSchema,
})
export class GetBalanceTool {
    public async execute(
        _input: GetBalanceInput,
        context: ToolContext,
    ): Promise<string> {
        const balances = await loadBalances(context.userId);

        if (balances.accounts.length === 0) {
            return JSON.stringify({
                error: "sin_cuentas",
                message: "El usuario no tiene cuentas registradas.",
            });
        }

        return JSON.stringify({
            currency: balances.currency,
            asOf: new Date().toISOString(),
            available: balances.available,
            savings: balances.savings,
            taxes: balances.taxes,
            emergencies: balances.emergencies,
            card: balances.card,
            total: balances.total,
            accounts: balances.accounts.map((account) => ({
                kind: account.kind,
                alias: account.alias,
                balance: account.balance,
            })),
        });
    }
}
