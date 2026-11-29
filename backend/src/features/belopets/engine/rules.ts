import { randomUUID } from "node:crypto";
import type {
    Proposal,
    ProposalContext,
    ProposalEffect,
    RuleId,
    SkippedDecision,
    Subscription,
    WorkerPetType,
} from "../types/index.js";
import { BILL_DUE_SOON_DAYS, MODE_FACTOR, PROPOSAL_TTL_MS, RULE_PRIORITY, UNUSED_SUB_DAYS, YIELD_RATE } from "./catalog.js";
import { formatUSD as f, round2 } from "./money.js";

/**
 * Motor de reglas fijas. Funciones puras: mismos datos, mismas propuestas.
 * El LLM no participa: aquí se deciden todos los montos.
 */

/** Mes (AAAA-MM) en hora de Bogotá. */
const monthOf = (d: Date): string => d.toLocaleDateString("en-CA", { timeZone: "America/Bogota" }).slice(0, 7);

export const taxieAmount = (income: number, percent: number): number => round2((income * percent) / 100);

/** Lo que pasa de `minFree`, con techo `limit`. Nunca negativo. */
export const piggieAmount = (free: number, minFree: number, limit: number): number =>
    round2(Math.max(0, Math.min(limit, free - minFree)));

export const findDuplicate = (
    subscriptions: readonly Subscription[],
    busy: ReadonlySet<string> = new Set(),
): Subscription | undefined =>
    subscriptions.find((s) => s.chargesThisMonth > 1 && !s.duplicateFrozen && !s.cancelled && !busy.has(s.id));

/** Mueve plata (pasa por topes y saldo) o solo cambia algo de una suscripción. */
export const movesMoney = (effect: ProposalEffect): boolean =>
    effect.kind === "move" || effect.kind === "pay-bill" || effect.kind === "convert";

/** Plata que sale del saldo libre si se aprueba. */
export const outOfFree = (effect: ProposalEffect): number =>
    "from" in effect && effect.from === "disponible" ? effect.amount : 0;

/** Suscripción o pago fijo al que apunta (para no proponer dos veces lo mismo). */
export const targetOf = (effect: ProposalEffect): string | null => {
    switch (effect.kind) {
        case "freeze-duplicate":
        case "cancel-subscription":
            return effect.subscriptionId;
        case "pay-bill":
            return effect.billId;
        case "convert":
            return "fx-local";
        case "move":
            return null;
    }
};

const when = (days: number): string => (days <= 0 ? "hoy" : days === 1 ? "mañana" : `en ${days} días`);

type Draft = Pick<
    Proposal,
    "title" | "ruleTitle" | "explanation" | "amount" | "effect" | "before" | "after" | "doneTitle" | "doneWhy"
>;

export interface Plan {
    readonly proposals: Proposal[];
    readonly skipped: SkippedDecision[];
}

/**
 * Propuestas para el estado actual, en orden de prioridad: pagos fijos →
 * impuestos → emergencias → ahorro → suscripciones. Cada regla calcula sobre
 * lo que dejan las anteriores (y las pendientes); si una de menos prioridad
 * dejaría corta a otra, no propone y queda la razón en `skipped`.
 */
export function buildPlan(ctx: ProposalContext): Plan {
    const { income, balances, rules, pets, goals } = ctx;
    const now = ctx.now.toISOString();
    const expiresAt = new Date(ctx.now.getTime() + PROPOSAL_TTL_MS).toISOString();
    const pending = ctx.pending.filter((p) => p.status === "pending");
    // Pendiente, o rechazado hace menos de 24 h: no se vuelve a proponer lo mismo.
    const quiet = ctx.pending.filter(
        (p) => p.status === "pending" || (p.status === "rejected" && ctx.now.getTime() - Date.parse(p.updatedAt) < PROPOSAL_TTL_MS),
    );
    const busy = new Set(quiet.map((p) => targetOf(p.effect)).filter((t): t is string => t !== null));
    const proposals: Proposal[] = [];
    const skipped: SkippedDecision[] = [];
    let free = round2(balances.disponible - pending.reduce((sum, p) => sum + outOfFree(p.effect), 0));

    const add = (petType: WorkerPetType, rule: RuleId, draft: Draft): void => {
        proposals.push({
            id: `p-${petType}-${randomUUID().slice(0, 8)}`,
            petType,
            rule,
            order: RULE_PRIORITY[rule],
            reviewedByAuditor: true,
            auditorBlocked: null,
            status: "pending",
            approvedAt: null,
            movementId: null,
            createdAt: now,
            updatedAt: now,
            expiresAt,
            ...draft,
        });
        free = round2(free - outOfFree(draft.effect));
        const target = targetOf(draft.effect);
        if (target) busy.add(target);
    };
    const skip = (petType: WorkerPetType, rule: RuleId, reason: string): void => {
        skipped.push({ id: `d-${randomUUID().slice(0, 8)}`, petType, rule, reason, createdAt: now });
    };

    // 1. Pagos fijos que vencen pronto.
    const dueSoon = ctx.bills
        .filter((b) => !b.paid && b.dueInDays <= BILL_DUE_SOON_DAYS)
        .sort((a, b) => a.dueInDays - b.dueInDays);
    if (pets.spike.enabled) {
        for (const bill of dueSoon) {
            if (busy.has(bill.id)) continue;
            if (bill.amount > free) {
                skip("spike", "BILL_PAY", `Spike no propuso pagar ${bill.name} (${f(bill.amount)}): no te alcanza el saldo libre.`);
                continue;
            }
            const rose = bill.amount > bill.previousAmount;
            add("spike", "BILL_PAY", {
                title: `Pagar ${bill.name}: ${f(bill.amount)}`,
                ruleTitle: "Pagar mis gastos fijos antes de que venzan",
                explanation:
                    `${bill.name} vence ${when(bill.dueInDays)}. Lo pago con tu saldo libre para que no se te pase.` +
                    (rose ? ` Ojo: subió de ${f(bill.previousAmount)} a ${f(bill.amount)}.` : ""),
                amount: bill.amount,
                effect: { kind: "pay-bill", billId: bill.id, from: "disponible", amount: bill.amount },
                before: { label: "libres", value: free, unit: "usd" },
                after: [{ label: "libres", value: round2(free - bill.amount), unit: "usd" }],
                doneTitle: `Pagó ${bill.name}`,
                doneWhy: `Spike pagó ${bill.name} (${f(bill.amount)}) porque vencía ${when(bill.dueInDays)}.`,
            });
        }
    }

    // Plata apartada para pagos fijos: explica por qué Piggie espera.
    const billsReserved = round2(
        [...pending, ...proposals].reduce((sum, p) => sum + (p.effect.kind === "pay-bill" ? p.effect.amount : 0), 0),
    );
    const firstBill = dueSoon[0];
    const piggieWaits = (fallback: string): string =>
        firstBill && billsReserved > 0
            ? `Piggie esperó: ${when(firstBill.dueInDays)} pagas ${firstBill.name} (${f(firstBill.amount)}) y no quiso dejarte corta.`
            : fallback;

    // 2. Impuestos.
    if (pets.taxie.enabled && income > 0) {
        const { percent, maxPerMonth } = rules.taxie;
        const month = monthOf(ctx.now);
        const takenThisMonth = round2(
            ctx.pending
                .filter((p) => p.rule === "TAX_SPLIT" && (p.status === "pending" || p.status === "approved") && monthOf(new Date(p.createdAt)) === month)
                .reduce((sum, p) => sum + p.amount, 0),
        );
        const byPercent = taxieAmount(income, percent);
        const room = maxPerMonth === undefined ? byPercent : Math.max(0, round2(maxPerMonth - takenThisMonth));
        const amount = Math.min(byPercent, room);
        if (byPercent > 0 && amount === 0) {
            skip("taxie", "TAX_SPLIT", `Taxie esperó: este mes ya separaste ${f(takenThisMonth)} y tu tope mensual es ${f(maxPerMonth ?? 0)}.`);
        } else if (amount > free) {
            skip("taxie", "TAX_SPLIT", `Taxie esperó: tocaba separar ${f(amount)}, pero después de tus pagos fijos solo quedan ${f(free)} libres.`);
        } else if (amount > 0) {
            add("taxie", "TAX_SPLIT", {
                title: `Separar ${f(amount)} para impuestos`,
                ruleTitle: `${percent}% de cada pago a impuestos`,
                explanation: `Te pagaron ${f(income)}. Tu regla dice ${percent}% para impuestos: separo ${f(amount)}. Es una estimación, no asesoría fiscal.`,
                amount,
                effect: { kind: "move", from: "disponible", to: "impuestos", amount },
                before: { label: "libres", value: free, unit: "usd" },
                after: [{ label: "libres", value: round2(free - amount), unit: "usd" }],
                doneTitle: `Separó ${f(amount)} para impuestos`,
                doneWhy: `Taxie separó ${f(amount)} porque tu regla dice ${percent}% de cada pago. Es una estimación.`,
            });
        }
    }

    // 3 y 4. Piggie: primero el fondo de emergencias, después rendimiento.
    if (pets.piggie.enabled) {
        const { minFree, maxToYield, mode } = rules.piggie;
        const cap = pets.piggie.maxPerMove;
        const goal = goals.emergencias;
        const onTheWay = pending.reduce((sum, p) => sum + (p.effect.kind === "move" && p.effect.to === "emergencias" ? p.effect.amount : 0), 0);
        let gap = round2(goal - balances.emergencias - onTheWay);

        if (gap > 0) {
            const amount = round2(Math.min(gap, cap, Math.max(0, free - minFree)));
            if (amount > 0) {
                const has = balances.emergencias;
                add("piggie", "EMERGENCY_FIRST", {
                    title: `Separar ${f(amount)} para emergencias`,
                    ruleTitle: `Llenar mi fondo de emergencias (${f(goal)}) antes de ahorrar`,
                    explanation: `Tu fondo de emergencias tiene ${f(has)} de ${f(goal)}. Antes de poner plata a rendir, separo ${f(amount)} para completarlo.`,
                    amount,
                    effect: { kind: "move", from: "disponible", to: "emergencias", amount },
                    before: { label: "libres", value: free, unit: "usd" },
                    after: [
                        { label: "libres", value: round2(free - amount), unit: "usd" },
                        { label: "emergencias", value: round2(has + amount), unit: "usd" },
                    ],
                    doneTitle: `Separó ${f(amount)} para emergencias`,
                    doneWhy: `Piggie separó ${f(amount)} porque tu fondo de emergencias aún no llegaba a ${f(goal)}.`,
                });
                gap = round2(gap - amount);
            } else if (income > 0) {
                skip("piggie", "EMERGENCY_FIRST", piggieWaits(`Piggie esperó: tu saldo libre no pasa de ${f(minFree)} y no quiso dejarte corta.`));
            }
        }

        if (gap > 0) {
            if (free - minFree > 0) {
                skip("piggie", "IDLE_SWEEP", `Piggie esperó: primero llena tu fondo de emergencias (meta ${f(goal)}).`);
            }
        } else {
            const limit = round2(Math.min(maxToYield * MODE_FACTOR[mode], cap));
            const amount = piggieAmount(free, minFree, limit);
            if (amount > 0) {
                const yearly = round2(amount * YIELD_RATE);
                const afterTax = proposals.some((p) => p.rule === "TAX_SPLIT") ? "Después de separar impuestos te quedan" : "Tienes";
                add("piggie", "IDLE_SWEEP", {
                    title: `Mover ${f(amount)} a rendimiento`,
                    ruleTitle: `Dejar ${f(minFree)} libres y mover hasta ${f(limit)} a rendimiento`,
                    explanation: `${afterTax} ${f(free)} libres. Tu regla deja ${f(minFree)} libres, así que muevo ${f(amount)} a MEXt (4.50% anual): ≈ ${f(yearly)} al año.`,
                    amount,
                    effect: { kind: "move", from: "disponible", to: "rendimiento", amount },
                    before: { label: "libres", value: free, unit: "usd" },
                    after: [
                        { label: "libres", value: round2(free - amount), unit: "usd" },
                        { label: "rindiendo", value: round2(balances.rendimiento + amount), unit: "usd" },
                    ],
                    doneTitle: `Movió ${f(amount)} a rendimiento`,
                    doneWhy: `Piggie movió ${f(amount)} porque tu saldo libre pasaba de ${f(minFree)}.`,
                });
            } else if (piggieAmount(free + billsReserved, minFree, limit) > 0) {
                skip("piggie", "IDLE_SWEEP", piggieWaits(`Piggie esperó: tus pagos fijos van primero.`));
            }
        }
    }

    // 5. Cobros duplicados.
    if (pets.spike.enabled && rules.spike.duplicates) {
        const duplicate = findDuplicate(ctx.subscriptions, busy);
        if (duplicate) {
            add("spike", "DUPLICATE_SUB", {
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
    }

    // 6. Suscripciones sin uso.
    if (pets.spike.enabled && rules.spike.unused) {
        for (const s of ctx.subscriptions) {
            if (s.cancelled || busy.has(s.id) || s.daysSinceLastUse < UNUSED_SUB_DAYS) continue;
            add("spike", "UNUSED_SUB", {
                title: `Cancelar ${s.name}`,
                ruleTitle: `Avisarme de suscripciones sin uso en ${UNUSED_SUB_DAYS} días`,
                explanation: `No usas ${s.name} hace ${s.daysSinceLastUse} días y te cuesta ${f(s.amount)} al mes. ¿La cancelo?`,
                amount: s.amount,
                effect: { kind: "cancel-subscription", subscriptionId: s.id },
                before: { label: "al mes", value: s.amount, unit: "usd" },
                after: [{ label: "al mes", value: 0, unit: "usd" }],
                doneTitle: `Canceló ${s.name}`,
                doneWhy: `Spike canceló ${s.name} porque llevabas ${s.daysSinceLastUse} días sin usarla.`,
            });
        }
    }

    return { proposals, skipped };
}
