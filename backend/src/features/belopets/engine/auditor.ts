import type { BelopetsState, BoxId, Proposal } from "../types/index.js";
import { PET_CATALOG } from "./catalog.js";
import { formatUSD } from "./money.js";

/**
 * Auditor: revisa una propuesta pendiente contra el estado actual (topes,
 * saldo, pet encendido) y devuelve el motivo en simple si la detiene.
 * Determinista: corre en cada lectura y otra vez justo antes de ejecutar.
 */
export function audit(
    proposal: Proposal,
    state: Pick<BelopetsState, "pets" | "subscriptions">,
    balances: Readonly<Record<BoxId, number>>,
): string | null {
    if (proposal.status !== "pending") return null;

    const pet = state.pets[proposal.petType];
    if (!pet.enabled) return `${PET_CATALOG[proposal.petType].name} está apagado: enciéndelo para aprobar esto.`;

    if (proposal.effect.kind === "move") {
        if (proposal.amount <= 0) return "No hay plata quieta para mover según tu regla.";
        if (proposal.amount > pet.maxPerMove) return `Supera tu tope de ${formatUSD(pet.maxPerMove)} por movimiento.`;
        if (balances[proposal.effect.from] < proposal.amount) return "No hay saldo libre suficiente.";
        return null;
    }

    const { subscriptionId } = proposal.effect;
    const subscription = state.subscriptions.find((s) => s.id === subscriptionId);
    if (!subscription || subscription.duplicateFrozen) return "Ese cobro ya no está duplicado.";
    return null;
}

export const withAudit = (
    proposal: Proposal,
    state: Pick<BelopetsState, "pets" | "subscriptions">,
    balances: Readonly<Record<BoxId, number>>,
): Proposal => ({ ...proposal, auditorBlocked: audit(proposal, state, balances) });
