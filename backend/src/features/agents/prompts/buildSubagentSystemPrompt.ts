import type { SubAgentConfig } from "../orchestrator.js";
import { SUBAGENT_GUARDRAILS } from "./subagentGuardrails.js";

/** Prompt final de un subagente: reglas del sistema + prompt del usuario. */
export function buildSubagentSystemPrompt(subagent: SubAgentConfig): string {
    return `${SUBAGENT_GUARDRAILS}

## Tu especialidad
${subagent.displayName}: ${subagent.description}

## Instrucciones del usuario para ti
${subagent.systemPrompt}`;
}
