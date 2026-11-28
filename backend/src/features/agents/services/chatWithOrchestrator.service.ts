import { randomUUID } from "node:crypto";
import type { DeepAgent } from "deepagents";
import {
    AppError,
    BadGatewayError,
} from "../../../core/http/errors/index.js";
import { ApprovalMapper } from "../approvals/mappers/approval.mapper.js";
import {
    listApprovals,
    registerApproval,
} from "../approvals/pendingApprovals.js";
import { readPendingAction } from "../approvals/readPendingAction.js";
import type { ChatResponseDTO } from "../dto/index.js";
import { ApprovalPendingError } from "../errors/index.js";
import { SubagentMapper } from "../mappers/subagent.mapper.js";
import { getDefaultModelName } from "../../../core/llm/index.js";
import { createFinancialOrchestrator } from "../orchestrator.js";
import type { SubAgentConfig } from "../orchestrator.js";
import { userSubagentRepository } from "../subagents/index.js";
import { extractFinalReply } from "../utils/messages.js";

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

    const agent = createFinancialOrchestrator(subagents, { userId });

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

/**
 * Ejecuta el orquestador financiero.
 *
 * El `thread_id` que ve el checkpointer se prefija con el `userId`, así que dos
 * clientes que elijan el mismo `threadId` nunca comparten historial.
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

    // El cliente recibe su propio id; el prefijo con el usuario es interno.
    const clientThreadId = threadId ?? randomUUID();
    const checkpointThreadId = `user:${userId}:${clientThreadId}`;

    // Una aprobación abierta bloquea el hilo: evita dos interrupts a la vez y
    // que el usuario "se salte" la decisión escribiendo otra cosa.
    const openApproval = listApprovals(userId).find(
        (approval) => approval.checkpointThreadId === checkpointThreadId,
    );

    if (openApproval) {
        throw new ApprovalPendingError(openApproval.id);
    }

    const agent = getOrchestrator(userId, subagents);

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

    // Human-in-the-loop: el grafo se pausó esperando que el usuario decida.
    const pendingAction = readPendingAction(result);

    if (pendingAction) {
        const owner =
            subagents.find((subagent) =>
                subagent.tools.includes(pendingAction.tool),
            )?.slug ?? null;

        const approval = registerApproval({
            id: `apr_${randomUUID().slice(0, 8)}`,
            userId,
            checkpointThreadId,
            threadId: clientThreadId,
            subagent: owner,
            tool: pendingAction.tool,
            args: pendingAction.args,
            agent,
        });

        const dto = ApprovalMapper.toResponseDTO(approval);

        return {
            reply: `${dto.title}: ${dto.summary}. ¿Autorizas?`,
            threadId: clientThreadId,
            model: getDefaultModelName(),
            subagents: subagents.map((subagent) => subagent.slug),
            approval: dto,
        };
    }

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
        approval: null,
    };
};
