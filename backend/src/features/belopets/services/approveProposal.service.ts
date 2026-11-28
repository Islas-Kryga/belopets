import { AccountNotFoundError } from "../../accounts/errors/index.js";
import { accountsRepository } from "../../accounts/index.js";
import { transactionsRepository } from "../../transactions/index.js";
import { audit } from "../engine/auditor.js";
import { PET_CATALOG, PET_LEDGER } from "../engine/catalog.js";
import {
    AuditorBlockedError,
    BelopetsPausedError,
    InsufficientBalanceError,
    PetDisabledError,
    ProposalNotPendingError,
} from "../errors/index.js";
import {
    findProposal,
    getBelopetsState,
    lockProposal,
    replaceProposal,
    unlockProposal,
} from "../state/belopetsStore.js";
import type { Proposal } from "../types/index.js";
import { balancesOf, loadBoxAccounts } from "./loadBoxAccounts.service.js";

/**
 * Ejecuta una propuesta aprobada por el usuario. Es el ÚNICO camino por el que
 * un pet mueve dinero, y el Auditor revisa otra vez justo antes.
 */
export const approveProposalService = async (userId: string, id: string): Promise<Proposal> => {
    const state = getBelopetsState(userId);
    if (state.paused) throw new BelopetsPausedError();

    const proposal = findProposal(state, id);
    if (proposal.status !== "pending" || !lockProposal(id)) throw new ProposalNotPendingError(id);

    try {
        if (!state.pets[proposal.petType].enabled) {
            throw new PetDisabledError(proposal.petType, PET_CATALOG[proposal.petType].name);
        }

        const boxes = await loadBoxAccounts(userId);
        const blocked = audit(proposal, state, balancesOf(boxes));
        if (blocked) throw new AuditorBlockedError(id, blocked);

        const { type, agent } = PET_LEDGER[proposal.petType];
        const effect = proposal.effect;
        let accountId: string | null = null;
        let currency = boxes.disponible?.currency ?? "USD";

        if (effect.kind === "move") {
            const from = boxes[effect.from];
            const to = boxes[effect.to];
            if (!from || !to) throw new AccountNotFoundError(!from ? effect.from : effect.to);

            const moved = await accountsRepository.applyDeltas(userId, [
                { accountId: from.id, delta: -effect.amount },
                { accountId: to.id, delta: effect.amount },
            ]);
            if (!moved) throw new InsufficientBalanceError();
            accountId = from.id;
            currency = from.currency;
        } else {
            state.subscriptions = state.subscriptions.map((s) =>
                s.id === effect.subscriptionId ? { ...s, duplicateFrozen: true, chargesThisMonth: 1 } : s,
            );
        }

        // Congelar no mueve saldo: el monto queda solo como referencia del cobro.
        const movement = await transactionsRepository.create({
            userId,
            accountId,
            type,
            description: proposal.doneTitle,
            category: null,
            amount: -proposal.amount,
            currency,
            occurredAt: new Date(),
            agent,
            note: proposal.doneWhy,
        });

        const approved: Proposal = {
            ...proposal,
            status: "approved",
            approvedAt: new Date().toISOString(),
            movementId: movement.id,
            auditorBlocked: null,
        };
        replaceProposal(state, approved);
        return approved;
    } finally {
        unlockProposal(id);
    }
};
