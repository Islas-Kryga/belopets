import type { SubagentResponseDTO } from "../dto/agent.response.dto.js";
import type { SubAgentConfig } from "../orchestrator.js";
import type { UserSubagent } from "../subagents/subagent.types.js";

export class SubagentMapper {
    /** Entidad de base de datos → respuesta HTTP. */
    public static toResponseDTO(entity: UserSubagent): SubagentResponseDTO {
        return {
            id: entity.id,
            slug: entity.slug,
            displayName: entity.displayName,
            description: entity.description,
            systemPrompt: entity.systemPrompt,
            tools: [...entity.tools],
            img: entity.img,
            model: entity.model,
            isActive: entity.isActive,
            createdAt: entity.createdAt.toISOString(),
        };
    }

    public static toResponseDTOList(
        entities: readonly UserSubagent[],
    ): SubagentResponseDTO[] {
        return entities.map((entity) => this.toResponseDTO(entity));
    }

    /** Entidad de base de datos → configuración del orquestador. */
    public static toSubAgentConfig(entity: UserSubagent): SubAgentConfig {
        return {
            slug: entity.slug,
            displayName: entity.displayName,
            description: entity.description,
            systemPrompt: entity.systemPrompt,
            tools: [...entity.tools],
            img: entity.img,
            model: entity.model,
        };
    }
}
