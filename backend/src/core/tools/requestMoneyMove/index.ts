import { randomUUID } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { getDb, schema, withTransaction } from "../../db/index.js";
import { Tool } from "../decorators/Tool.js";
import { recordExecution } from "../data/executions.js";
import { loadAccounts } from "../data/portfolio.js";
import { requestMoneyMoveSchema } from "./schema.js";
import type { RequestMoneyMoveInput } from "./schema.js";
import type { ToolContext } from "../types.js";

@Tool({
    id: "request_money_move",
    displayName: "Mover dinero",
    description:
        "Solicita mover dinero entre cajitas o hacia la tarjeta del usuario. Requiere aprobación humana: úsala cuando el usuario pida mover o apartar dinero, y explica el motivo.",
    category: "movimientos",
    schema: requestMoneyMoveSchema,
    requiresApproval: true,
})
export class RequestMoneyMoveTool {
    /**
     * Este método solo corre cuando el humano aprobó: el orquestador marca la
     * tool con `requiresApproval`, el grafo se pausa antes y la API devuelve la
     * solicitud.
     *
     * ⚠️ PUNTO DE CONEXIÓN CON EL CORE BANCARIO
     * Hoy mueve saldo entre las cuentas de MySQL. Para dinero real hay que
     * cambiarlo por la llamada al servicio de transferencias, manteniendo el
     * `transferId` como llave de idempotencia.
     */
    public async execute(
        input: RequestMoneyMoveInput,
        context: ToolContext,
    ): Promise<string> {
        const accounts = await loadAccounts(context.userId);
        const source = accounts.find((account) => account.kind === input.from);
        const target = accounts.find((account) => account.kind === input.to);

        if (!source) {
            return JSON.stringify({
                ok: false,
                error: "cuenta_origen_no_existe",
                from: input.from,
            });
        }

        if (!target) {
            return JSON.stringify({
                ok: false,
                error: "cuenta_destino_no_existe",
                to: input.to,
            });
        }

        if (source.id === target.id) {
            return JSON.stringify({
                ok: false,
                error: "mismo_origen_y_destino",
            });
        }

        if (source.balance < input.amount) {
            return JSON.stringify({
                ok: false,
                error: "saldo_insuficiente",
                available: source.balance,
                requested: input.amount,
            });
        }

        const transferId = `mv_${randomUUID().slice(0, 8)}`;
        const currency = source.currency;

        // Los dos UPDATE y el asiento van juntos: si algo falla, no queda saldo
        // descuadrado entre cuentas.
        await withTransaction(async (tx) => {
            await tx
                .update(schema.accounts)
                .set({ balance: sql`${schema.accounts.balance} - ${input.amount}` })
                .where(eq(schema.accounts.id, source.id));

            await tx
                .update(schema.accounts)
                .set({ balance: sql`${schema.accounts.balance} + ${input.amount}` })
                .where(eq(schema.accounts.id, target.id));

            await tx.insert(schema.transactions).values({
                id: randomUUID(),
                userId: context.userId,
                accountId: source.id,
                type: "transfer",
                description: `Movimiento a ${target.alias}${input.reason === undefined ? "" : ` · ${input.reason}`}`,
                category: "Transferencia interna",
                amount: (-input.amount).toFixed(2),
                currency,
                occurredAt: new Date(),
                agent: null,
                createdAt: new Date(),
            });
        });

        const receipt = {
            ok: true,
            executed: true,
            transferId,
            amount: input.amount,
            from: input.from,
            to: input.to,
            currency,
            executedAt: new Date().toISOString(),
        };

        // El subagente corre aislado: su ToolMessage no llega al grafo padre,
        // así que el comprobante se entrega por este canal.
        recordExecution(context.userId, receipt);

        return JSON.stringify(receipt);
    }
}
