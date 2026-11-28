import { METACONFIG } from "../../../core/metaconfig/index.js";
import { getDefaultSubagentModelName } from "../../../core/llm/index.js";
import { UnknownToolError } from "../../../core/tools/errors/index.js";
import { findUnknownToolIds } from "../../../core/tools/index.js";
import {
    SubagentLimitReachedError,
    SubagentSlugConflictError,
} from "../errors/index.js";
import { userSubagentRepository } from "../subagents/index.js";
import type { UserSubagent } from "../subagents/subagent.types.js";
import { toSubagentSlug } from "../utils/slug.js";

export interface CreateSubagentCommand {
    /** Nombre visible elegido por el usuario. */
    readonly name: string;
    readonly description: string;
    readonly systemPrompt: string;
    readonly tools: readonly string[];
    readonly img?: string;
}

/**
 * Crea un subagente personalizado para el usuario autenticado.
 *
 * Pasos:
 *  1. validar que todas las herramientas existan en el registro central;
 *  2. respetar el límite de subagentes por usuario;
 *  3. derivar un `slug` seguro a partir del nombre (el nombre se conserva como
 *     `displayName`);
 *  4. impedir slugs duplicados por usuario (el LLM debe poder distinguirlos);
 *  5. persistir asociado al `userId`.
 *
 * @throws {UnknownToolError} si alguna herramienta no existe.
 * @throws {SubagentLimitReachedError} si se superó el límite por usuario.
 * @throws {SubagentSlugConflictError} si el slug ya existe para ese usuario.
 * @throws {InvalidSubagentNameError} si el nombre no produce un slug válido.
 */
export const createSubagentService = async (
    userId: string,
    command: CreateSubagentCommand,
): Promise<UserSubagent> => {
    const unknownToolIds = findUnknownToolIds(command.tools);

    if (unknownToolIds.length > 0) {
        throw new UnknownToolError(unknownToolIds);
    }

    const currentCount = await userSubagentRepository.countByUserId(userId);

    if (currentCount >= METACONFIG.ai.maxSubagentsPerUser) {
        throw new SubagentLimitReachedError(METACONFIG.ai.maxSubagentsPerUser);
    }

    const slug = toSubagentSlug(command.name);

    if (await userSubagentRepository.existsBySlug(userId, slug)) {
        throw new SubagentSlugConflictError(slug);
    }

    return userSubagentRepository.create({
        userId,
        slug,
        displayName: command.name,
        description: command.description,
        systemPrompt: command.systemPrompt,
        // Deduplicado: el mismo id dos veces generaría dos tools idénticas y el
        // LLM vería herramientas repetidas.
        tools: [...new Set(command.tools)],
        img: command.img ?? null,
        model: getDefaultSubagentModelName(),
    });
};
