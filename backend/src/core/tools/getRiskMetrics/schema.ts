import { z } from "zod";

/** Argumentos de `get_risk_metrics`. */
export const getRiskMetricsSchema = z.object({});

export type GetRiskMetricsInput = z.infer<typeof getRiskMetricsSchema>;
