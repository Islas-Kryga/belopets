import type { McpRate } from "./McpRate.js";
import type { McpSource } from "./McpSource.js";

/** Tipos de cambio (`getRates`). Simulados. */
export interface McpRates {
    readonly source: McpSource;
    readonly rates: readonly McpRate[];
    readonly updatedAt: string;
}
