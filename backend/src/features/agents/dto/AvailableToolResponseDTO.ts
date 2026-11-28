import type { ToolCategory } from "../../../core/tools/types.js";

/** Herramienta expuesta al frontend para construir el formulario de subagente. */
export interface AvailableToolResponseDTO {
    readonly id: string;
    readonly displayName: string;
    readonly description: string;
    readonly category: ToolCategory;
    /** `true` si la herramienta exige aprobación humana antes de ejecutarse. */
    readonly requiresApproval: boolean;
}
