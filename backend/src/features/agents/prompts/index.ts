/**
 * Prompts de `agents`: un archivo por prompt o builder, con este barril como
 * punto de import.
 *
 * Convención: el archivo se llama como el símbolo, en camelCase
 * (`ORCHESTRATOR_BASE_PROMPT` → `orchestratorBasePrompt.ts`).
 */
export { ORCHESTRATOR_BASE_PROMPT } from "./orchestratorBasePrompt.js";
export { SUBAGENT_GUARDRAILS } from "./subagentGuardrails.js";
export { buildFinancialOrchestratorPrompt } from "./buildFinancialOrchestratorPrompt.js";
export { buildSubagentSystemPrompt } from "./buildSubagentSystemPrompt.js";
