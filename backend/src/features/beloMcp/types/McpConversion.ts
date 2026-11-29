import type { McpReceipt } from "./McpReceipt.js";

/** Resultado de `convertCurrency`. */
export interface McpConversion extends McpReceipt {
    readonly to: string;
    readonly amountOut: number;
    readonly rate: number;
    readonly fee: number;
}
