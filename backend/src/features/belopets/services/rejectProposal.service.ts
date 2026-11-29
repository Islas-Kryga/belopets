import { transactionsRepository } from "../../transactions/index.js";
import { PET_LEDGER } from "../engine/catalog.js";
import { AlreadyResolvedError } from "../errors/index.js";
import {
    findProposal,
    getBelopetsState,
    lockProposal,
    replaceProposal,
    unlockProposal,
} from "../state/belopetsStore.js";
import type { Proposal } from "../types/index.js";

/** Rechazar no mueve nada; queda en el historial para explicar qué se propuso. */
export const rejectProposalService = async (userId: string, id: string): Promise<Proposal> => {
    const state = getBelopetsState(userId);
    const proposal = findProposal(state, id);
    if (proposal.status !== "pending" || !lockProposal(id)) throw new AlreadyResolvedError();

    try {
        const { type, agent } = PET_LEDGER[proposal.petType];
        await transactionsRepository.create({
            userId,
            accountId: null,
            type,
            description: `${proposal.title} · Rechazado por ti`,
            category: null,
            amount: -proposal.amount,
            currency: "USD",
            occurredAt: new Date(),
            agent,
            status: "rejected",
            note: "Lo rechazaste, así que no se movió nada.",
        });

        const rejected: Proposal = { ...proposal, status: "rejected", auditorBlocked: null, updatedAt: new Date().toISOString() };
        replaceProposal(state, rejected);
        return rejected;
    } finally {
        unlockProposal(id);
    }
};
