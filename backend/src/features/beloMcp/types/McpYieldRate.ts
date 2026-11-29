import type { McpSource } from "./McpSource.js";

/** Rendimiento anual del producto MEXt (`getYieldRate`). */
export interface McpYieldRate {
    readonly source: McpSource;
    readonly product: "MEXt";
    readonly annualRate: number;
    /** La tasa 4,50% es la real de Belo aunque llegue por el cliente simulado. */
    readonly isRealRate: boolean;
}
