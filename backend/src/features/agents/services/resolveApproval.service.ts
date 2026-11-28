import { Command } from "@langchain/langgraph";
import type { BaseMessage } from "@langchain/core/messages";
import {
    AppError,
    BadGatewayError,
} from "../../../core/http/errors/index.js";
import { getDefaultModelName } from "../../../core/llm/index.js";
import { takeLastExecution } from "../../../core/tools/data/executions.js";
import { ApprovalMapper } from "../approvals/mappers/approval.mapper.js";
import {
    lookupApproval,
    markResolving,
    registerApproval,
    removeApproval,
} from "../approvals/pendingApprovals.js";
import { readPendingAction } from "../approvals/readPendingAction.js";
import type { ChatResponseDTO } from "../dto/index.js";
import {
    ApprovalAlreadyResolvedError,
    ApprovalExpiredError,
    ApprovalNotFoundError,
} from "../errors/index.js";
import { extractFinalReply, findToolResult } from "../utils/messages.js";

export type ApprovalDecision = "approve" | "reject";

/**
 * Aplica la decisión del usuario y reanuda el grafo.
 *
 * El payload de reanudación lo define LangChain:
 *   { decisions: [{ type: "approve" }] }
 *   { decisions: [{ type: "reject", message }] }
 *
 * @throws {ApprovalNotFoundError} si el id no existe o es de otro usuario.
 * @throws {ApprovalExpiredError} si pasaron más de 10 minutos.
 * @throws {ApprovalAlreadyResolvedError} si ya se había resuelto.
 */
export const resolveApprovalService = async (
    userId: string,
    approvalId: string,
    decision: ApprovalDecision,
    comment?: string,
): Promise<ChatResponseDTO> => {
    const lookup = lookupApproval(approvalId, userId);

    if (lookup.kind === "not_found") {
        throw new ApprovalNotFoundError(approvalId);
    }

    if (lookup.kind === "expired") {
        throw new ApprovalExpiredError(approvalId);
    }

    if (lookup.kind === "already_resolved") {
        throw new ApprovalAlreadyResolvedError(approvalId);
    }

    const pending = lookup.approval;

    // Marca antes de await: un segundo clic recibe 409 y nunca ejecuta dos veces.
    markResolving(pending.id);

    const resume =
        decision === "approve"
            ? { decisions: [{ type: "approve" }] }
            : {
                  decisions: [
                      {
                          type: "reject",
                          message:
                              comment?.trim() ??
                              "El usuario rechazó la operación",
                      },
                  ],
              };

    let result: unknown;

    try {
        result = await pending.agent.invoke(new Command({ resume }), {
            configurable: { thread_id: pending.checkpointThreadId },
        });
    } catch (error) {
        removeApproval(pending.id);

        if (error instanceof AppError) {
            throw error;
        }

        throw new BadGatewayError(
            "No se pudo continuar la conversación, intenta de nuevo",
            { code: "AGENT_RESUME_FAILED", cause: error },
        );
    }

    removeApproval(pending.id);

    const messages =
        (result as { messages?: BaseMessage[] }).messages ?? [];

    const fallback =
        decision === "approve"
            ? "Listo, la operación se ejecutó."
            : "Entendido, no hice cambios.";

    const reply = extractFinalReply(messages) ?? "";
    const receipt =
        decision === "approve"
            ? takeLastExecution(userId) ?? findToolResult(messages, pending.tool)
            : null;

    // El agente puede encadenar otra acción: se registra y se devuelve.
    const next = readPendingAction(result);

    if (next) {
        const approval = registerApproval({
            id: `apr_${Math.random().toString(36).slice(2, 10)}`,
            userId,
            checkpointThreadId: pending.checkpointThreadId,
            threadId: pending.threadId,
            subagent: pending.subagent,
            tool: next.tool,
            args: next.args,
            agent: pending.agent,
        });

        const dto = ApprovalMapper.toResponseDTO(approval);

        return {
            reply: `${reply !== "" ? reply : ""} ${dto.title}: ${dto.summary}. ¿Autorizas?`.trim(),
            threadId: pending.threadId,
            model: getDefaultModelName(),
            subagents: pending.subagent ? [pending.subagent] : [],
            approval: dto,
        };
    }

    return {
        reply: reply !== "" ? reply : fallback,
        threadId: pending.threadId,
        model: getDefaultModelName(),
        subagents: pending.subagent ? [pending.subagent] : [],
        approval: null,
        result: {
            status: decision === "approve" ? "executed" : "rejected",
            tool: pending.tool,
            ...(receipt === null ? {} : { receipt }),
        },
    };
};
