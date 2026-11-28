import type { ToolsCatalogResponseDTO } from "../dto/agent.response.dto.js";
import type { AvailableToolDTO } from "../../../core/tools/types.js";

export class ToolsMapper {
    /** Catálogo del registro central → respuesta HTTP. */
    public static toCatalog(tools: readonly AvailableToolDTO[]): ToolsCatalogResponseDTO {
        return {
            tools: tools.map((tool) => ({
                id: tool.id,
                displayName: tool.displayName,
                description: tool.description,
                category: tool.category,
                requiresApproval: tool.requiresApproval,
            })),
            total: tools.length,
        };
    }
}
