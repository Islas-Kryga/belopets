import type { McpSource } from "./McpSource.js";

/** Comprobante de una operación ejecutada (registro para trazabilidad). */
export interface McpReceipt {
    readonly source: McpSource;
    /** Movimiento del historial que la registra; `null` si se pidió sin asiento (deshacer). */
    readonly transactionId: string | null;
    readonly currency: string;
}
