import type { BeloMcpClient } from "./client/BeloMcpClient.js";
import { SimulatedBeloMcpClient } from "./client/SimulatedBeloMcpClient.js";

/**
 * Cliente único del MCP de Belo. Hoy simulado (no hay acceso real todavía):
 * cuando exista `RealBeloMcpClient`, se elige aquí y nada más cambia.
 */
export const beloMcp: BeloMcpClient = new SimulatedBeloMcpClient();

export type { BeloMcpClient } from "./client/BeloMcpClient.js";
export { SimulatedBeloMcpClient } from "./client/SimulatedBeloMcpClient.js";
export { OperationNotApprovedError } from "./errors/index.js";
export * from "./types/index.js";
