import type { PendingApproval } from "./pendingApprovals.js";

export interface ApprovalAmountDTO {
    readonly value: number;
    readonly currency: string;
    readonly text: string;
}

export interface ApprovalActionDTO {
    readonly from: string;
    readonly to: string;
}

/** Solicitud de aprobación tal como la consume el frontend. */
export interface ApprovalResponseDTO {
    readonly id: string;
    readonly subagent: string | null;
    readonly tool: string;
    readonly title: string;
    readonly summary: string;
    readonly amount: ApprovalAmountDTO | null;
    readonly action: ApprovalActionDTO | null;
    readonly reason: string | null;
    readonly args: Record<string, unknown>;
    readonly createdAt: string;
    readonly expiresAt: string;
}

const currencySymbol = (currency: string): string => (currency === "MXN" ? "$" : "");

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

    return typeof value === "string" && value.trim() !== "" ? value.trim() : null;
}

/**
 * Convierte una aprobación pendiente en la vista del frontend.
 *
 * El `title` y el `summary` se construyen aquí (no con el LLM) para que sean
 * deterministas y no gasten otra llamada al modelo.
 */
export function toApprovalDTO(approval: PendingApproval): ApprovalResponseDTO {
    const { args } = approval;
    const who = approval.subagent ?? "Belo Bot";

    if (approval.tool === "request_money_move") {
        const rawAmount = args.amount;
        const value = typeof rawAmount === "number" ? rawAmount : Number(rawAmount);
        const currency = readString(args, "currency") ?? "MXN";
        const from = readString(args, "from") ?? "cuenta";
        const to = readString(args, "to") ?? "cuenta";
        const reason = readString(args, "reason");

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
            reason,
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
