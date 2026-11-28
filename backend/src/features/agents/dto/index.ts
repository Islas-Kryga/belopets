/**
 * DTOs de respuesta de `agents`: un archivo por interfaz.
 *
 * Los schemas Zod de entrada se agrupan por endpoint en `agent.request.dto.ts`
 * (cada schema pertenece a una ruta concreta).
 */
export type { AvailableToolResponseDTO } from "./AvailableToolResponseDTO.js";
export type { ToolsCatalogResponseDTO } from "./ToolsCatalogResponseDTO.js";
export type { SubagentResponseDTO } from "./SubagentResponseDTO.js";
export type { ChatResponseDTO } from "./ChatResponseDTO.js";
export type { ChatActionResultDTO } from "./ChatActionResultDTO.js";
