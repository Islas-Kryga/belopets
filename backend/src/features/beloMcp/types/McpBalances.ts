import type { Account } from "../../accounts/index.js";
import type { McpSource } from "./McpSource.js";

/** Cuentas y cajitas del usuario según el MCP (`getBalances`). */
export interface McpBalances {
    readonly source: McpSource;
    readonly accounts: readonly Account[];
}
