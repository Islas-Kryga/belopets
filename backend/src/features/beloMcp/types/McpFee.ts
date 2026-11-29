/** Comisión de un tramo de conversión, en fracción (0.01 = 1%). */
export interface McpFee {
    readonly from: string;
    readonly to: string;
    readonly fee: number;
}
