/** Tasa de cambio de una moneda a otra (1 `from` = `rate` `to`). */
export interface McpRate {
    readonly from: string;
    readonly to: string;
    readonly rate: number;
}
