// Entrada del backend en Vercel: la misma app Express, sin `listen`.
// Usa lo compilado por `npm run build` (dist/), así Vercel no recompila TypeScript.
import { loadBeloMcpTools } from "../dist/core/mcp/belo-mcp.js";
import { App } from "../dist/core/server/App.js";

await loadBeloMcpTools();

export default new App().instance;
