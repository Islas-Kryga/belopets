import { createDeepAgent } from "deepagents";
import type { DeepAgent, SubAgent } from "deepagents";
import { MemorySaver } from "@langchain/langgraph-checkpoint";
import { getChatModel } from "../../core/llm/index.js";
import {
    buildFinancialOrchestratorPrompt,
    buildSubagentSystemPrompt,
} from "./prompts/financial.prompt.js";
import { resolveToolsByIds } from "../../core/tools/index.js";

/**
 * Configuración de un subagente creado por el usuario.
 *
 * Es la proyección de la fila de `user_subagents` que necesita el orquestador;
 * `img` se conserva porque el frontend la muestra, aunque no se envía al LLM.
 */
export interface SubAgentConfig {
    /** Identificador técnico que usa el LLM en la herramienta `task`. */
    slug: string;
    displayName: string;
    description: string;
    systemPrompt: string;
    /** Ids de herramientas del catálogo en `core/tools/`. */
    tools: string[];
    img: string | null;
    model: string;
}

export interface OrchestratorOptions {
    /**
     * Activa la memoria conversacional por `threadId` usando un checkpointer en
     * RAM. Se puede desactivar en pruebas para evitar estado compartido.
     */
    readonly memory?: boolean;
}

/**
 * Construye el orquestador financiero y sus subagentes.
 *
 * Se crea una instancia por conjunto de subagentes (el cacheo vive en
 * `chatWithOrchestrator.service.ts`, que es lo que mantiene la memoria del
 * `threadId` entre mensajes).
 *
 * @throws {UnknownToolError} si algún subagente referencia herramientas que ya
 * no existen en el catálogo.
 * @throws {LlmConfigurationError} si falta configuración del modelo.
 */
export function createFinancialOrchestrator(
    userSubagents: readonly SubAgentConfig[],
    options: OrchestratorOptions = {},
): DeepAgent {
    const seenSlugs = new Set<string>();
    const subagents: SubAgent[] = [];

    for (const config of userSubagents) {
        // Defensa: dos subagentes con el mismo `name` confunden al LLM y a la
        // herramienta `task`. La capa de persistencia ya lo impide por usuario.
        if (seenSlugs.has(config.slug)) {
            continue;
        }

        seenSlugs.add(config.slug);

        subagents.push({
            name: config.slug,
            description: config.description,
            systemPrompt: buildSubagentSystemPrompt(config),
            tools: resolveToolsByIds(config.tools),
            model: getChatModel(config.model),
        });
    }

    return createDeepAgent({
        name: "belo-financial-orchestrator",
        model: getChatModel(),
        systemPrompt: buildFinancialOrchestratorPrompt(userSubagents),
        subagents,
        // `checkpointer: true` solo es válido para subgrafos; en el grafo raíz
        // hace falta una instancia. Como el orquestador se cachea, este saver
        // mantiene la memoria de cada `threadId` entre mensajes.
        ...(options.memory === false ? {} : { checkpointer: new MemorySaver() }),
    });
}
