import { randomUUID } from "node:crypto";
import { LOCAL_CURRENCY, PROPOSAL_TTL_MS, RULE_PRIORITY } from "../engine/catalog.js";
import { formatLocal as l, localDueSoon, localShortfall, usdcFor } from "../engine/fxBudget.js";
import { round2 } from "../engine/money.js";
import { outOfFree, targetOf } from "../engine/rules.js";
import type { BelopetsState, Proposal } from "../types/index.js";
import { quoteConvertService } from "./quoteConvert.service.js";

const when = (days: number): string => (days <= 0 ? "hoy" : days === 1 ? "mañana" : `en ${days} días`);
const names = (xs: readonly string[]): string => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} y ${xs.at(-1)}` : (xs[0] ?? ""));
const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * Presupuesto proactivo: si los pesos no cubren los pagos fijos en moneda
 * local de esta semana, Spike propone convertir desde USDT SOLO lo que falta.
 * Es una propuesta normal: Auditor, topes y aprobación. Montos y tasa salen
 * del código y del MCP (simulado); ningún LLM.
 */
export async function ensureFxBudgetProposal(state: BelopetsState, free: number, now = new Date()): Promise<void> {
    if (state.paused || !state.pets.spike.enabled) return;
    const shortfall = localShortfall(state.localBalance, state.localBills);
    if (shortfall <= 0) return;
    const quiet = state.proposals.some(
        (p) =>
            targetOf(p.effect) === "fx-local" &&
            (p.status === "pending" || (p.status === "rejected" && now.getTime() - Date.parse(p.updatedAt) < PROPOSAL_TTL_MS)),
    );
    if (quiet) return;

    const unit = await quoteConvertService(100, LOCAL_CURRENCY);
    if (!unit) return;
    const amount = usdcFor(shortfall, unit.chosen.received / 100);
    const quote = await quoteConvertService(amount, LOCAL_CURRENCY);
    if (!quote) return;

    const bills = localDueSoon(state.localBills);
    const billNames = names(bills.map((b) => b.name));
    const due = round2(bills.reduce((s, b) => s + b.amount, 0));
    const got = quote.chosen.received;
    const freeNow = round2(free - state.proposals.filter((p) => p.status === "pending").reduce((s, p) => s + outOfFree(p.effect), 0));
    const at = now.toISOString();
    state.proposals = [
        ...state.proposals,
        {
            id: `p-spike-${randomUUID().slice(0, 8)}`,
            petType: "spike",
            rule: "FX_BUDGET",
            order: RULE_PRIORITY.FX_BUDGET,
            title: `Convertir ${amount} USDT a pesos para tus pagos fijos`,
            ruleTitle: "Tener pesos para mis pagos fijos",
            explanation:
                `${cap(when(bills[0]?.dueInDays ?? 0))} vence${bills.length > 1 ? "n" : ""} ${billNames} (${l(due)}) y en pesos tienes ${l(state.localBalance)}. ` +
                `Convierto solo lo que falta: ${amount} USDT → ${l(got)} por ${quote.chosen.label}. Tasa simulada.`,
            amount,
            reviewedByAuditor: true,
            auditorBlocked: null,
            status: "pending",
            approvedAt: null,
            effect: { kind: "convert", from: "disponible", amount, to: LOCAL_CURRENCY, amountLocal: got },
            before: { label: "en pesos", value: state.localBalance, unit: "mxn" },
            after: [
                { label: "en pesos", value: round2(state.localBalance + got), unit: "mxn" },
                { label: "libres", value: round2(freeNow - amount), unit: "usd" },
            ],
            doneTitle: `Convirtió ${amount} USDT a pesos`,
            doneWhy: `Spike convirtió solo lo que faltaba para ${billNames}: ${l(got)}. Tasa simulada.`,
            createdAt: at,
            updatedAt: at,
            expiresAt: new Date(now.getTime() + PROPOSAL_TTL_MS).toISOString(),
            movementId: null,
        } satisfies Proposal,
    ];
}
