import { transactionsRepository } from "../../transactions/index.js";
import { UNDO_GRACE_MS, UNDO_WINDOW_MS } from "../engine/catalog.js";
import { movesMoney } from "../engine/rules.js";
import { AlreadyResolvedError, ProposalExpiredError } from "../errors/index.js";
import {
    addSpent,
    findProposal,
    getBelopetsState,
    lockProposal,
    replaceProposal,
    unlockProposal,
} from "../state/belopetsStore.js";
import type { Proposal } from "../types/index.js";
import type { ProposalResult } from "./approveProposal.service.js";
import { loadBoxAccounts } from "./loadBoxAccounts.service.js";
import { revertProposal } from "./proposalEffects.service.js";

/**
 * Revierte una propuesta aprobada dentro de la ventana de 30 s. Funciona
 * también en pausa: deshacer siempre protege al usuario.
 */
export const undoProposalService = async (userId: string, id: string, now = Date.now()): Promise<ProposalResult> => {
    const state = getBelopetsState(userId);
    const proposal = findProposal(state, id);

    if (proposal.status !== "approved" || proposal.approvedAt === null) throw new AlreadyResolvedError("No hay nada que deshacer.");
    if (now - Date.parse(proposal.approvedAt) > UNDO_WINDOW_MS + UNDO_GRACE_MS) {
        throw new ProposalExpiredError(`Pasaron más de ${UNDO_WINDOW_MS / 1000} segundos; ya no se puede deshacer.`);
    }
    if (!lockProposal(id)) throw new AlreadyResolvedError();

    try {
        await revertProposal(userId, state, proposal);
        if (movesMoney(proposal.effect)) addSpent(state, proposal.petType, -proposal.amount);

        if (proposal.movementId) {
            await transactionsRepository.updateStatus(
                proposal.movementId,
                userId,
                "undone",
                "Lo deshiciste a tiempo. Todo volvió a como estaba.",
            );
        }

        const pending: Proposal = {
            ...proposal,
            status: "pending",
            approvedAt: null,
            movementId: null,
            updatedAt: new Date(now).toISOString(),
        };
        replaceProposal(state, pending);
        return { proposal: pending, boxes: await loadBoxAccounts(userId) };
    } finally {
        unlockProposal(id);
    }
};
