import type { PendingApproval } from "../pendingApprovals.js";
import type { ApprovalResponseDTO } from "../types/index.js";

/**
 * Traduce una aprobación pendiente a la vista del frontend.
 *
 * El `title` y el `summary` se construyen aquí (no con el LLM) para que sean
 * deterministas y no gasten otra llamada al modelo.
 */
export class ApprovalMapper {
    public static toResponseDTO(approval: PendingApproval): ApprovalResponseDTO {
        const { args } = approval;
        const who = approval.subagent ?? "Belo Bot";

        if (approval.tool === "request_money_move") {
            const rawAmount = args.amount;
            const value =
                typeof rawAmount === "number" ? rawAmount : Number(rawAmount);
            const currency = readString(args, "currency") ?? "MXN";
            const from = readString(args, "from") ?? "cuenta";
            const to = readString(args, "to") ?? "cuenta";

            return {
                id: approval.id,
                subagent: approval.subagent,
                tool: approval.tool,
                title:
                    to === "tarjeta"
                        ? `${who} quiere mover dinero a tu tarjeta`
                        : `${who} quiere mover dinero a ${to}`,
                summary: `${formatMoney(value, currency)} · ${from} → ${to}`,
                amount: { value, currency, text: formatMoney(value, currency) },
                action: { from, to },
                reason: readString(args, "reason"),
                args,
                createdAt: new Date(approval.createdAt).toISOString(),
                expiresAt: new Date(approval.expiresAt).toISOString(),
            };
        }

        // Genérico: cualquier tool futura que marque `requiresApproval`.
        return {
            id: approval.id,
            subagent: approval.subagent,
            tool: approval.tool,
            title: `${who} quiere ejecutar ${approval.tool}`,
            summary: JSON.stringify(args),
            amount: null,
            action: null,
            reason: readString(args, "reason"),
            args,
            createdAt: new Date(approval.createdAt).toISOString(),
            expiresAt: new Date(approval.expiresAt).toISOString(),
        };
    }
}

const currencySymbol = (currency: string): string =>
    currency === "MXN" ? "$" : "";

function formatMoney(value: number, currency: string): string {
    const amount = value.toLocaleString("es-MX", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });

    return `${currencySymbol(currency)}${amount} ${currency}`;
}

function readString(
    args: Record<string, unknown>,
    key: string,
): string | null {
    const value = args[key];

    return typeof value === "string" && value.trim() !== ""
        ? value.trim()
        : null;
}
