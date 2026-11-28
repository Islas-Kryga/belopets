import { randomUUID } from "node:crypto";
import type { BaseMessage } from "@langchain/core/messages";
import type { DeepAgent } from "deepagents";
import {
    AppError,
    BadGatewayError,
} from "../../../core/http/errors/index.js";
import type { ChatResponseDTO } from "../dto/agent.response.dto.js";
import { SubagentMapper } from "../mappers/subagent.mapper.js";
import { getDefaultModelName } from "../../../core/llm/index.js";
import { createFinancialOrchestrator } from "../orchestrator.js";
import type { SubAgentConfig } from "../orchestrator.js";
import { userSubagentRepository } from "../subagents/index.js";

/**
 * Caché de orquestadores instanciados.
 *
 * Sirve para dos cosas:
 *  1. no reconstruir el grafo (y el modelo) en cada mensaje;
 *  2. mantener la memoria conversacional: el checkpointer vive en la instancia,
 *     así que reutilizarla es lo que hace que `threadId` tenga sentido.
 *
 * La clave incluye un fingerprint de los subagentes, de modo que al crear o
 * cambiar un subagente se genera una instancia nueva automáticamente.
 */
const orchestratorCache = new Map<string, DeepAgent>();
const MAX_CACHED_ORCHESTRATORS = 50;

function buildCacheKey(
    userId: string,
    subagents: readonly SubAgentConfig[],
): string {
    const fingerprint = subagents
        .map(
            (subagent) =>
                `${subagent.slug}|${subagent.model}|${[...subagent.tools].sort().join(",")}|${subagent.systemPrompt.length}`,
        )
        .sort()
        .join(";");

    return `${userId}::${fingerprint}`;
}

function getOrchestrator(
    userId: string,
    subagents: readonly SubAgentConfig[],
): DeepAgent {
    const key = buildCacheKey(userId, subagents);
    const cached = orchestratorCache.get(key);

    if (cached) {
        return cached;
    }

    const agent = createFinancialOrchestrator(subagents);

    // Evita crecimiento sin límite de memoria en procesos de larga vida.
    if (orchestratorCache.size >= MAX_CACHED_ORCHESTRATORS) {
        const oldestKey = orchestratorCache.keys().next();

        if (!oldestKey.done) {
            orchestratorCache.delete(oldestKey.value);
        }
    }

    orchestratorCache.set(key, agent);

    return agent;
}

/** Aplana el contenido de un mensaje (string o bloques multimodales). */
function contentToText(content: BaseMessage["content"]): string {
    if (typeof content === "string") {
        return content.trim();
    }

    if (!Array.isArray(content)) {
        return "";
    }

    const parts: string[] = [];

    for (const block of content) {
        if (typeof block === "string") {
            parts.push(block);
            continue;
        }

        const text = (block as { text?: unknown }).text;

        if (typeof text === "string") {
            parts.push(text);
        }
    }

    return parts.join("\n").trim();
}

/**
 * Último mensaje del asistente que tenga texto.
 *
 * Se ignora el último mensaje si es un AIMessage vacío con tool_calls: eso no
 * es una respuesta para el usuario.
 */
function extractFinalReply(messages: readonly BaseMessage[]): string {
    for (let index = messages.length - 1; index >= 0; index -= 1) {
        const message = messages[index];

        if (!message || message.getType() !== "ai") {
            continue;
        }

        const text = contentToText(message.content);

        if (text !== "") {
            return text;
        }
    }

    return "";
}

/**
 * Ejecuta el orquestador financiero.
 *
 * El `thread_id` que ve el checkpointer se prefija con el `userId`, así que dos
 * clientes que elijan el mismo `threadId` nunca comparten historial (hoy casi
 * todos caen en "general", pero el aislamiento queda listo para cuando exista
 * autenticación).
 */
export const chatWithOrchestratorService = async (
    userId: string,
    message: string,
    threadId?: string,
): Promise<ChatResponseDTO> => {
    const entities = await userSubagentRepository.findActiveByUserId(userId);
    const subagents = entities.map((entity) =>
        SubagentMapper.toSubAgentConfig(entity),
    );

    const agent = getOrchestrator(userId, subagents);

    // El cliente recibe su propio id; el prefijo con el usuario es interno.
    const clientThreadId = threadId ?? randomUUID();
    const checkpointThreadId = `user:${userId}:${clientThreadId}`;

    const result = await agent
        .invoke(
            { messages: [{ role: "user", content: message }] },
            { configurable: { thread_id: checkpointThreadId } },
        )
        .catch((error: unknown) => {
            // Un error de configuración (sin API key) ya es `AppError` y debe
            // conservar su status; lo demás es el proveedor fallando -> 502.
            if (error instanceof AppError) {
                throw error;
            }

            throw new BadGatewayError(
                "No se pudo generar la respuesta del orquestador, intenta de nuevo",
                { code: "LLM_UNAVAILABLE", cause: error },
            );
        });

    const reply = extractFinalReply(result.messages);

    if (reply === "") {
        throw new BadGatewayError(
            "El modelo no devolvió una respuesta de texto",
            { code: "LLM_EMPTY_RESPONSE" },
        );
    }

    return {
        reply,
        threadId: clientThreadId,
        model: getDefaultModelName(),
        subagents: subagents.map((subagent) => subagent.slug),
    };
};
