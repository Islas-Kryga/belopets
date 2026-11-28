/**
 * Barril del catálogo de herramientas (`core/tools/`).
 *
 * Para agregar una herramienta NO edites a mano la sección de imports:
 *
 *     npm run create:tool sendTransfer
 *
 * El generador crea `sendTransfer/schema.ts` + `sendTransfer/index.ts` y
 * registra el import en el bloque marcado de abajo.
 */

// === TOOLS:INICIO (generado por scripts/create-tool.mjs, no editar) ===
import "./getBalance/index.js";
import "./getMarketNews/index.js";
import "./getQuote/index.js";
import "./getRiskMetrics/index.js";
import "./listPositions/index.js";
import "./listTransactions/index.js";
import "./requestMoneyMove/index.js";
// === TOOLS:FIN ===

export { Tool } from "./decorators/Tool.js";
export type {
    ToolHandler,
    ToolInput,
    ToolOptions,
} from "./decorators/Tool.js";

export { UnknownToolError } from "./errors/index.js";

export {
    countRegisteredTools,
    findUnknownToolIds,
    getAvailableTools,
    registerTool,
    requiresApproval,
    RESERVED_TOOL_NAMES,
    resolveToolsByIds,
} from "./registry.js";

export type {
    AgentToolDefinition,
    AvailableToolDTO,
    ToolCategory,
    ToolContext,
} from "./types.js";
