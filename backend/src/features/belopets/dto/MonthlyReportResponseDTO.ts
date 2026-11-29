import type { WorkerPetType } from "../types/index.js";

/** `GET /report/monthly`: cifras calculadas por código y un debate redactado sobre ellas. */
export interface MonthlyReportResponseDTO {
    readonly period: string;
    readonly totals: {
        readonly in: number;
        readonly out: number;
        readonly taxesSaved: number;
        readonly yieldMoved: number;
        /** Estimación del mes con MEXt 4.50% anual sobre lo que ya rinde. */
        readonly yieldEarnedEstimate: number;
        readonly subscriptionsSaved: number;
    };
    readonly debate: readonly { readonly petType: Exclude<WorkerPetType, "pulpi">; readonly line: string }[];
    readonly highlights: readonly string[];
    /** Quién redactó el debate: el LLM (validado) o las plantillas. */
    readonly source: "llm" | "plantilla";
}
