import type { McpFee } from "./McpFee.js";
import type { McpSource } from "./McpSource.js";

/** Comisiones de conversión (`getFees`). Simuladas. */
export interface McpFees {
    readonly source: McpSource;
    readonly fees: readonly McpFee[];
}
