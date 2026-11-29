import type { AccountKind } from "../../../core/db/index.js";
import type {
    McpApproval,
    McpBalances,
    McpConversion,
    McpFees,
    McpLedgerEntry,
    McpOperation,
    McpRates,
    McpReceipt,
    McpYieldRate,
    VirtualCard,
} from "../types/index.js";

/**
 * Las "manos" de Belopets: las funciones del belo Agentic Banking MCP V1.0.
 * Todo el sistema lee y mueve dinero solo por aquí. Hoy la implementación es
 * `SimulatedBeloMcpClient`; para el MCP real se agrega `RealBeloMcpClient` sin
 * tocar reglas, orquestador ni frontend.
 *
 * Las operaciones que mueven dinero exigen una `McpApproval`: sin aprobación no
 * se ejecutan. Devuelven `null` si no alcanza el saldo. `ledger: null` mueve
 * el saldo sin crear un movimiento nuevo (deshacer marca el original).
 */
export interface BeloMcpClient {
    getBalances(userId: string): Promise<McpBalances>;
    getRates(): Promise<McpRates>;
    getFees(): Promise<McpFees>;
    getYieldRate(): Promise<McpYieldRate>;
    convertCurrency(
        userId: string,
        input: { readonly fromKind: AccountKind; readonly amount: number; readonly to: string },
        approval: McpApproval,
        ledger: McpLedgerEntry,
    ): Promise<McpConversion | null>;
    moveToYield(
        userId: string,
        input: { readonly fromKind: AccountKind; readonly amount: number },
        approval: McpApproval,
        ledger: McpLedgerEntry,
    ): Promise<McpReceipt | null>;
    prepareVirtualCard(
        userId: string,
        input: { readonly label: string; readonly monthlyLimit: number },
    ): Promise<VirtualCard>;
    executeApprovedOperation(
        userId: string,
        operation: McpOperation,
        approval: McpApproval,
        ledger: McpLedgerEntry | null,
    ): Promise<McpReceipt | null>;
}
