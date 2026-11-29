import type { AuditContext, AuditIssue, BelopetsState, BoxId, Proposal, ProposalEffect, SpentToday, ToolId } from "../types/index.js";
import { GLOBAL_CAPS, PET_CATALOG, PET_TOOLS } from "./catalog.js";
import { localShortfall } from "./fxBudget.js";
import { formatUSD as f, round2 } from "./money.js";
import { movesMoney, targetOf } from "./rules.js";

/** Herramienta que necesita cada efecto: un pet sin ella no puede ejecutarlo. */
export const toolFor = (effect: ProposalEffect): ToolId => {
    switch (effect.kind) {
        case "move":
            return effect.to === "rendimiento" ? "mover_rendimiento" : "mover_alcancia";
        case "pay-bill":
            return "pagar_servicio";
        case "freeze-duplicate":
            return "congelar_cobro";
        case "cancel-subscription":
            return "cancelar_suscripcion";
        case "convert":
            return "convertir_moneda";
    }
};

/** Día en Bogotá (`YYYY-MM-DD`): los topes diarios se reinician a medianoche de la demo. */
export const dayOf = (now: Date): string => now.toLocaleDateString("en-CA", { timeZone: "America/Bogota" });

export const spentOn = (spent: SpentToday, now: Date): SpentToday =>
    spent.date === dayOf(now) ? spent : { date: dayOf(now), total: 0, byPet: {} };

export const auditContextOf = (
    state: BelopetsState,
    balances: Readonly<Record<BoxId, number>>,
    now = new Date(),
): AuditContext => ({
    pets: state.pets,
    subscriptions: state.subscriptions,
    bills: state.bills,
    proposals: state.proposals,
    spentToday: state.spentToday,
    localBalance: state.localBalance,
    localBills: state.localBills,
    balances,
    now,
});

const issue = (code: AuditIssue["code"], reason: string): AuditIssue => ({ code, reason });

const alreadyResolved = (effect: ProposalEffect, ctx: AuditContext): string | null => {
    switch (effect.kind) {
        case "freeze-duplicate": {
            const s = ctx.subscriptions.find((x) => x.id === effect.subscriptionId);
            return !s || s.duplicateFrozen || s.cancelled ? "Ese cobro ya no está duplicado." : null;
        }
        case "cancel-subscription": {
            const s = ctx.subscriptions.find((x) => x.id === effect.subscriptionId);
            return !s || s.cancelled ? "Esa suscripción ya está cancelada." : null;
        }
        case "pay-bill": {
            const bill = ctx.bills.find((b) => b.id === effect.billId);
            return !bill || bill.paid ? "Ese pago ya se hizo." : null;
        }
        case "convert":
            return localShortfall(ctx.localBalance, ctx.localBills) <= 0 ? "Tus pesos ya alcanzan para tus pagos fijos." : null;
        case "move":
            return null;
    }
};

/**
 * Auditor: revisa una propuesta pendiente contra el estado actual y devuelve
 * el código y el motivo en simple si la detiene. Determinista: corre en cada
 * lectura y otra vez justo antes de ejecutar. La pausa la revisa `approve`.
 */
export function audit(proposal: Proposal, ctx: AuditContext): AuditIssue | null {
    if (proposal.status !== "pending") return null;

    const pet = ctx.pets[proposal.petType];
    const name = PET_CATALOG[proposal.petType].name;
    if (!pet.enabled) return issue("PET_DISABLED", `${name} está apagado: enciéndelo para aprobar esto.`);

    const tool = toolFor(proposal.effect);
    if (!pet.tools.includes(tool)) {
        const label = PET_TOOLS.find((t) => t.id === tool)?.name ?? tool;
        return issue("PERMISSION_DENIED", `${name} no tiene permiso para "${label}".`);
    }

    if (Date.parse(proposal.expiresAt) < ctx.now.getTime()) {
        return issue("PROPOSAL_EXPIRED", "Esta propuesta venció (duran 24 horas). Tus pets te harán una nueva.");
    }

    const resolved = alreadyResolved(proposal.effect, ctx);
    if (resolved) return issue("ALREADY_RESOLVED", resolved);
    const target = targetOf(proposal.effect);
    const twin =
        target !== null &&
        ctx.proposals.some(
            (o) => o.id !== proposal.id && o.status === "pending" && targetOf(o.effect) === target && o.createdAt < proposal.createdAt,
        );
    if (twin) return issue("ALREADY_RESOLVED", "Ya hay otra propuesta pendiente para esto.");

    if (!movesMoney(proposal.effect)) return null;
    const { amount } = proposal;
    if (!(amount > 0)) return issue("VALIDATION_ERROR", "El monto de esta propuesta no es válido.");
    if (amount > pet.maxPerMove) return issue("CAP_EXCEEDED", `Supera el tope de ${name}: ${f(pet.maxPerMove)} por movimiento.`);
    if (amount > GLOBAL_CAPS.perMove) return issue("CAP_EXCEEDED", `Supera el tope general de ${f(GLOBAL_CAPS.perMove)} por movimiento.`);

    const spent = spentOn(ctx.spentToday, ctx.now);
    const byPet = spent.byPet[proposal.petType] ?? 0;
    if (round2(byPet + amount) > pet.dailyCap) {
        return issue("DAILY_CAP_EXCEEDED", `${name} ya movió ${f(byPet)} hoy; con esto pasaría su tope de ${f(pet.dailyCap)} por día.`);
    }
    if (round2(spent.total + amount) > GLOBAL_CAPS.perDay) {
        return issue("DAILY_CAP_EXCEEDED", `Con esto tus pets pasarían el tope de ${f(GLOBAL_CAPS.perDay)} por día entre todos.`);
    }

    const from = "from" in proposal.effect ? proposal.effect.from : "disponible";
    if (ctx.balances[from] < amount) return issue("INSUFFICIENT_BALANCE", "No hay saldo libre suficiente.");
    return null;
}

export const withAudit = (proposal: Proposal, ctx: AuditContext): Proposal => ({
    ...proposal,
    auditorBlocked: audit(proposal, ctx)?.reason ?? null,
});
