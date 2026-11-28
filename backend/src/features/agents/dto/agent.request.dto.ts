import { z } from "zod";
import { METACONFIG } from "../../../core/metaconfig/index.js";

/**
 * Esquemas de entrada de los endpoints de agentes.
 *
 * Se validan en el controller antes de tocar servicios o base de datos.
 */

export const createSubagentSchema = z.object({
    subagent: z.object({
        name: z
            .string()
            .trim()
            .min(2, "El nombre debe tener al menos 2 caracteres")
            .max(60, "El nombre no puede exceder 60 caracteres"),
        description: z
            .string()
            .trim()
            .min(10, "La descripción debe tener al menos 10 caracteres")
            .max(500, "La descripción no puede exceder 500 caracteres"),
        systemPrompt: z
            .string()
            .trim()
            .min(10, "El systemPrompt debe tener al menos 10 caracteres")
            .max(4000, "El systemPrompt no puede exceder 4000 caracteres"),
    }),
    tools: z
        .array(z.string().trim().min(1))
        .min(1, "Selecciona al menos una herramienta")
        .max(
            METACONFIG.ai.maxToolsPerSubagent,
            `No puedes asignar más de ${METACONFIG.ai.maxToolsPerSubagent} herramientas`,
        ),
    img: z
        .string()
        .trim()
        .max(500, "La imagen no puede exceder 500 caracteres")
        .optional(),
});

export type CreateSubagentRequest = z.infer<typeof createSubagentSchema>;

export const chatRequestSchema = z.object({
    message: z
        .string()
        .trim()
        .min(1, "El mensaje no puede estar vacío")
        .max(4000, "El mensaje no puede exceder 4000 caracteres"),
    threadId: z
        .string()
        .trim()
        .min(1)
        .max(100)
        .regex(
            /^[A-Za-z0-9_-]+$/,
            "threadId solo admite letras, números, guiones y guiones bajos",
        )
        .optional(),
});

export type ChatRequest = z.infer<typeof chatRequestSchema>;

/** Body de `PATCH /api/agents/subagents/:id`. */
export const updateSubagentStatusSchema = z.object({
    isActive: z.boolean(),
});

export type UpdateSubagentStatusRequest = z.infer<typeof updateSubagentStatusSchema>;

/** Params de las rutas con `:id`. */
export const subagentIdParamsSchema = z.object({
    id: z.string().trim().min(1).max(64),
});

/** Body de `POST /api/agents/approvals/:id` (human-in-the-loop). */
export const resolveApprovalSchema = z.object({
    decision: z.enum(["approve", "reject"]),
    comment: z.string().trim().max(200).optional(),
});

export type ResolveApprovalRequest = z.infer<typeof resolveApprovalSchema>;

/** Params de las rutas de aprobaciones. */
export const approvalIdParamsSchema = z.object({
    id: z.string().trim().min(1).max(64),
});

