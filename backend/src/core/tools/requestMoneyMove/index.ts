import { Tool } from "../decorators/Tool.js";
import { requestMoneyMoveSchema } from "./schema.js";
import type { RequestMoneyMoveInput } from "./schema.js";

/**
 * Mueve dinero entre cajitas o hacia la tarjeta.
 *
 * ⚠️ Requiere aprobación humana: el orquestador la registra con
 * `interruptOn`, de modo que LangGraph pausa el grafo ANTES de ejecutar
 * `execute`. Este método solo corre cuando el usuario aprueba; si rechaza, el
 * grafo recibe el rechazo y nunca se llama aquí.
 *
 * ⚠️ PUNTO DE CONEXIÓN CON EL CORE BANCARIO
 * Hoy devuelve un movimiento simulado. Para dinero real, sustituye el cuerpo
 * por la llamada al servicio de transferencias (con idempotencia por
 * `transferId`).
 */
@Tool({
    id: "request_money_move",
    displayName: "Mover dinero",
    description:
        "Solicita mover dinero entre cajitas o hacia la tarjeta del usuario. Requiere aprobación humana: úsala cuando el usuario pida mover o apartar dinero, y explica el motivo.",
    category: "movimientos",
    schema: requestMoneyMoveSchema,
})
export class RequestMoneyMoveTool {
    public async execute(input: RequestMoneyMoveInput): Promise<string> {
        return JSON.stringify({
            ok: true,
            executed: true,
            transferId: `mv_${Date.now().toString(36)}`,
            amount: input.amount,
            from: input.from,
            to: input.to,
            currency: "MXN",
            executedAt: new Date().toISOString(),
        });
    }
}
