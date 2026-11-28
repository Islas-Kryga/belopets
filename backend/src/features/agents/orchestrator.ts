import { createDeepAgent } from "deepagents";
import type { DeepAgent, SubAgent } from "deepagents";
import { MemorySaver } from "@langchain/langgraph-checkpoint";
import { getChatModel } from "../../core/llm/index.js";
import {
    buildFinancialOrchestratorPrompt,
    buildSubagentSystemPrompt,
} from "./prompts/financial.prompt.js";
import {
    requiresApproval,
    resolveToolsByIds,
} from "../../core/tools/index.js";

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

/** Usuario de la sesión: aísla las tools y los datos que consultan. */
export interface OrchestratorContext {
    readonly userId: string;
}

/**
 * Construye el orquestador financiero y sus subagentes.
 *
 * Se crea una instancia por usuario y conjunto de subagentes (el cacheo vive en
 * `chatWithOrchestrator.service.ts`, que es lo que mantiene la memoria del
 * `threadId` entre mensajes).
 *
 * @throws {UnknownToolError} si algún subagente referencia herramientas que ya
 * no existen en el catálogo.
 * @throws {LlmConfigurationError} si falta configuración del modelo.
 */
export function createFinancialOrchestrator(
    userSubagents: readonly SubAgentConfig[],
    context: OrchestratorContext,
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

        // Las tools se construyen amarradas al usuario: el LLM nunca ve el
        // userId como argumento y no puede leer otra cuenta.
        const tools = resolveToolsByIds(config.tools, {
            userId: context.userId,
        });

        // Human-in-the-loop: si el subagente tiene tools que requieren
        // aprobación, el grafo se pausa antes de ejecutarlas y la API devuelve
        // la solicitud para que el usuario decida.
        const approvals = config.tools.filter((id) => requiresApproval(id));

        subagents.push({
            name: config.slug,
            description: config.description,
            systemPrompt: buildSubagentSystemPrompt(config),
            tools,
            model: getChatModel(config.model),
            ...(approvals.length > 0
                ? {
                      interruptOn: Object.fromEntries(
                          approvals.map((id) => [id, true]),
                      ),
                  }
                : {}),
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
