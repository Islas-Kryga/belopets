/**
 * Origen de cada dato financiero. Todo lo que hoy entrega Belopets viene del
 * cliente simulado; el día que Belo dé acceso real cambia a `belo-mcp`.
 */
export type McpSource = "belo-mcp-simulado" | "belo-mcp";

export const SIMULATED_SOURCE: McpSource = "belo-mcp-simulado";
