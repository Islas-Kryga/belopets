import type { SubAgentConfig } from "../orchestrator.js";
import { ORCHESTRATOR_BASE_PROMPT } from "./orchestratorBasePrompt.js";

/**
 * Arma el prompt final del orquestador incluyendo el catálogo de subagentes
 * activos del usuario (redundante con lo que inyecta `deepagents`, pero mejora
 * la selección del subagente correcto).
 */
export function buildFinancialOrchestratorPrompt(
    userSubagents: readonly SubAgentConfig[],
): string {
    if (userSubagents.length === 0) {
        return `${ORCHESTRATOR_BASE_PROMPT}

## Subagentes disponibles
El usuario todavía no ha creado subagentes. Responde con tu conocimiento general y, si la petición requiere datos de su cuenta, explícale que primero debe crear un subagente con acceso a las herramientas necesarias.`;
    }

    const roster = userSubagents
        .map(
            (subagent) =>
                `- \`${subagent.slug}\` (${subagent.displayName}): ${subagent.description}`,
        )
        .join("\n");

    return `${ORCHESTRATOR_BASE_PROMPT}

## Subagentes disponibles
${roster}`;
}
