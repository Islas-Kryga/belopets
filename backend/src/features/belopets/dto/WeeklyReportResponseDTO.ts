import type { MonthlyReportResponseDTO } from "./MonthlyReportResponseDTO.js";
import type { RecommendationResponseDTO } from "./RecommendationResponseDTO.js";

/** `GET /report/weekly`: el reporte de 7 días más 3 recomendaciones (coach semanal). */
export interface WeeklyReportResponseDTO extends MonthlyReportResponseDTO {
    readonly recommendations: readonly RecommendationResponseDTO[];
}
