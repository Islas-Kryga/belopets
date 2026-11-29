import { loadBeloMcpTools } from "./core/mcp/belo-mcp.js";
import { Server } from "./core/server/Server.js";

// El MCP real de Belo es opcional: sin token, el backend arranca en modo
// simulado con las 7 herramientas locales. Ver backend/MCP-BELO.md.
await loadBeloMcpTools();

const server = new Server();
await server.start();