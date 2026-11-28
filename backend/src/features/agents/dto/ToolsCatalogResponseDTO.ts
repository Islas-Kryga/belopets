import type { AvailableToolResponseDTO } from "./AvailableToolResponseDTO.js";

export interface ToolsCatalogResponseDTO {
    readonly tools: AvailableToolResponseDTO[];
    readonly total: number;
}
