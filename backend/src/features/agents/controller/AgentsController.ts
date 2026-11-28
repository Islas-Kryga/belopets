import type { Request, Response } from "express";
import { ApiResponse } from "../../../core/http/ApiResponse.js";
import { getAuthenticatedUserId } from "../../users/middlewares/requireUser.js";
import type {
    ChatResponseDTO,
    SubagentResponseDTO,
    ToolsCatalogResponseDTO,
} from "../dto/index.js";
import {
    chatRequestSchema,
    createSubagentSchema,
    approvalIdParamsSchema,
    resolveApprovalSchema,
    subagentIdParamsSchema,
    updateSubagentStatusSchema,
} from "../dto/agent.request.dto.js";
import { ApprovalMapper } from "../approvals/mappers/approval.mapper.js";
import { listApprovals } from "../approvals/pendingApprovals.js";
import { resolveApprovalService } from "../services/resolveApproval.service.js";
import { SubagentMapper } from "../mappers/subagent.mapper.js";
import { ToolsMapper } from "../mappers/tools.mapper.js";
import { chatWithOrchestratorService } from "../services/chatWithOrchestrator.service.js";
import { createSubagentService } from "../services/createSubagent.service.js";
import { listAvailableToolsService } from "../services/listAvailableTools.service.js";
import { listUserSubagentsService } from "../services/listUserSubagents.service.js";
import { setSubagentActiveService } from "../services/setSubagentActive.service.js";

/**
 * Controllers del feature de agentes.
 *
 * Aquí no hay `try/catch` ni mapeo de errores: los servicios lanzan `AppError`
 * (o el schema de Zod lanza `ZodError`) y el `errorHandler` central de
 * `core/http/errors` arma la respuesta. Express 5 reenvía sola la promesa
 * rechazada.
 */
export class AgentsController {
    /** GET /api/agents/tools */
    public getTools = (_req: Request, res: Response): void => {
        const tools = listAvailableToolsService();

        ApiResponse.ok<ToolsCatalogResponseDTO>(
            res,
            ToolsMapper.toCatalog(tools),
            "Catálogo de herramientas obtenido correctamente",
        );
    };

    /** GET /api/agents/subagents */
    public listSubagents = async (
        req: Request,
        res: Response,
    ): Promise<void> => {
        const subagents = await listUserSubagentsService(
            getAuthenticatedUserId(req),
        );

        ApiResponse.ok<SubagentResponseDTO[]>(
            res,
            SubagentMapper.toResponseDTOList(subagents),
            "Subagentes obtenidos correctamente",
        );
    };

    /** POST /api/agents/subagents */
    public createSubagent = async (
        req: Request,
        res: Response,
    ): Promise<void> => {
        const dto = createSubagentSchema.parse(req.body);

        const subagent = await createSubagentService(getAuthenticatedUserId(req), {
            name: dto.subagent.name,
            description: dto.subagent.description,
            systemPrompt: dto.subagent.systemPrompt,
            tools: dto.tools,
            img: dto.img,
        });

        ApiResponse.created<SubagentResponseDTO>(
            res,
            SubagentMapper.toResponseDTO(subagent),
            "Subagente creado correctamente",
        );
    };

    /** PATCH /api/agents/subagents/:id */
    public setSubagentActive = async (
        req: Request,
        res: Response,
    ): Promise<void> => {
        const { id } = subagentIdParamsSchema.parse(req.params);
        const { isActive } = updateSubagentStatusSchema.parse(req.body);

        const subagent = await setSubagentActiveService(
            getAuthenticatedUserId(req),
            id,
            isActive,
        );

        ApiResponse.ok<SubagentResponseDTO>(
            res,
            SubagentMapper.toResponseDTO(subagent),
            isActive
                ? "Subagente activado correctamente"
                : "Subagente pausado correctamente",
        );
    };

    /** POST /api/agents/chat */
    public chat = async (req: Request, res: Response): Promise<void> => {
        const dto = chatRequestSchema.parse(req.body);

        const result = await chatWithOrchestratorService(
            getAuthenticatedUserId(req),
            dto.message,
            dto.threadId,
        );

        ApiResponse.ok<ChatResponseDTO>(
            res,
            result,
            "Respuesta generada correctamente",
        );
    };

    /** GET /api/agents/approvals */
    public listApprovals = async (
        req: Request,
        res: Response,
    ): Promise<void> => {
        const approvals = listApprovals(getAuthenticatedUserId(req));

        ApiResponse.ok(
            res,
            {
                approvals: approvals.map((approval) =>
                    ApprovalMapper.toResponseDTO(approval),
                ),
            },
            "Solicitudes pendientes obtenidas correctamente",
        );
    };

    /** POST /api/agents/approvals/:id */
    public resolveApproval = async (
        req: Request,
        res: Response,
    ): Promise<void> => {
        const { id } = approvalIdParamsSchema.parse(req.params);
        const dto = resolveApprovalSchema.parse(req.body);

        const result = await resolveApprovalService(
            getAuthenticatedUserId(req),
            id,
            dto.decision,
            dto.comment,
        );

        ApiResponse.ok<ChatResponseDTO>(
            res,
            result,
            dto.decision === "approve"
                ? "Operación aprobada y ejecutada"
                : "Operación rechazada",
        );
    };
}
