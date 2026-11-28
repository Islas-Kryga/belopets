import { randomUUID } from "node:crypto";
import type { Proposal, ProposalContext, Subscription, WorkerPetType } from "../types/index.js";
import { PET_ORDER, YIELD_RATE } from "./catalog.js";
import { formatUSD as f, round2 } from "./money.js";

/**
 * Motor de reglas fijas. Funciones puras: mismos datos, mismas propuestas.
 * El LLM no participa: aquí se deciden todos los montos.
 */

export const taxieAmount = (income: number, percent: number): number => round2((income * percent) / 100);

/** Lo que pasa de `minFree`, con techo `maxToYield`. Nunca negativo. */
export const piggieAmount = (free: number, minFree: number, maxToYield: number): number =>
    round2(Math.max(0, Math.min(maxToYield, free - minFree)));

export const findDuplicate = (subscriptions: readonly Subscription[]): Subscription | undefined =>
    subscriptions.find((s) => s.chargesThisMonth > 1 && !s.duplicateFrozen);

const base = (petType: WorkerPetType) => ({
    id: `p-${petType}-${randomUUID().slice(0, 8)}`,
    petType,
    order: PET_ORDER[petType],
    reviewedByAuditor: true,
    auditorBlocked: null,
    status: "pending" as const,
    approvedAt: null,
    movementId: null,
});

/**
 * Propuestas para un pago, en orden de prioridad: Taxie separa primero y
 * Piggie calcula sobre lo que queda. Un pet apagado no propone nada.
 */
export function buildProposals(ctx: ProposalContext): Proposal[] {
    const { income, rules, pets } = ctx;
    const proposals: Proposal[] = [];
    let free = round2(ctx.free);

    if (pets.taxie.enabled) {
        const { percent } = rules.taxie;
        const amount = taxieAmount(income, percent);
        if (amount > 0) {
            proposals.push({
                ...base("taxie"),
                title: `Separar ${f(amount)} para impuestos`,
                ruleTitle: `${percent}% de cada pago a impuestos`,
                explanation: `Te pagaron ${f(income)}. Tu regla dice ${percent}% para impuestos: separo ${f(amount)}. Es una estimación, no asesoría fiscal.`,
                amount,
                effect: { kind: "move", from: "disponible", to: "impuestos", amount },
                before: { label: "libres", value: free, unit: "usd" },
                after: [{ label: "libres", value: round2(free - amount), unit: "usd" }],
                doneTitle: `Separó ${f(amount)} para impuestos`,
                doneWhy: `Taxie separó ${f(amount)} porque tu regla dice ${percent}% de cada pago.`,
            });
            free = round2(free - amount);
        }
    }

    if (pets.piggie.enabled) {
        const { minFree, maxToYield } = rules.piggie;
        const amount = piggieAmount(free, minFree, maxToYield);
        if (amount > 0) {
            const yearly = round2(amount * YIELD_RATE);
            const afterTax = proposals.length > 0 ? "Después de separar impuestos te quedan" : "Tienes";
            proposals.push({
                ...base("piggie"),
                title: `Mover ${f(amount)} a rendimiento`,
                ruleTitle: `Dejar ${f(minFree)} libres y mover hasta ${f(maxToYield)} a rendimiento`,
                explanation: `${afterTax} ${f(free)} libres. Tu regla deja ${f(minFree)} libres, así que muevo ${f(amount)} a MEXt (simulado, 4.5% anual): ≈ ${f(yearly)} al año.`,
                amount,
                effect: { kind: "move", from: "disponible", to: "rendimiento", amount },
                before: { label: "libres", value: free, unit: "usd" },
                after: [
                    { label: "libres", value: round2(free - amount), unit: "usd" },
                    { label: "rindiendo", value: round2(ctx.yieldBalance + amount), unit: "usd" },
                ],
                doneTitle: `Movió ${f(amount)} a rendimiento`,
                doneWhy: `Piggie movió ${f(amount)} porque tu saldo libre pasaba de ${f(minFree)} al llegar un pago.`,
            });
        }
    }

    const duplicate = rules.spike.duplicates && pets.spike.enabled ? findDuplicate(ctx.subscriptions) : undefined;
    if (duplicate) {
        proposals.push({
            ...base("spike"),
            title: "Congelar el cobro duplicado",
            ruleTitle: "Avisarme de cobros duplicados",
            explanation: `Tu suscripción de ${duplicate.name} se cobró ${duplicate.chargesThisMonth} veces este mes (${f(duplicate.amount)} cada vez). ¿Congelo el duplicado?`,
            amount: duplicate.amount,
            effect: { kind: "freeze-duplicate", subscriptionId: duplicate.id },
            before: { label: "cobros", value: duplicate.chargesThisMonth, unit: "cobros" },
            after: [{ label: "cobro", value: 1, unit: "cobros" }],
            doneTitle: "Congeló el cobro duplicado",
            doneWhy: `Spike congeló el cobro repetido de ${duplicate.name} porque tu regla dice avisarte de cobros duplicados.`,
        });
    }

    return proposals;
}
