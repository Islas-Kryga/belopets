import { AccountNotFoundError } from "../../accounts/errors/index.js";
import { accountsRepository } from "../../accounts/index.js";
import { transactionsRepository } from "../../transactions/index.js";
import { UNDO_GRACE_MS, UNDO_WINDOW_MS } from "../engine/catalog.js";
import {
    InsufficientBalanceError,
    ProposalNotApprovedError,
    ProposalNotPendingError,
    UndoWindowExpiredError,
} from "../errors/index.js";
import {
    findProposal,
    getBelopetsState,
    lockProposal,
    replaceProposal,
    unlockProposal,
} from "../state/belopetsStore.js";
import type { Proposal } from "../types/index.js";
import { loadBoxAccounts } from "./loadBoxAccounts.service.js";

/**
 * Revierte una propuesta aprobada dentro de la ventana de 30 s. Funciona
 * también en pausa: deshacer siempre protege al usuario.
 */
export const undoProposalService = async (userId: string, id: string, now = Date.now()): Promise<Proposal> => {
    const state = getBelopetsState(userId);
    const proposal = findProposal(state, id);

    if (proposal.status !== "approved" || proposal.approvedAt === null) throw new ProposalNotApprovedError(id);
    if (now - Date.parse(proposal.approvedAt) > UNDO_WINDOW_MS + UNDO_GRACE_MS) {
        throw new UndoWindowExpiredError(id, UNDO_WINDOW_MS / 1000);
    }
    if (!lockProposal(id)) throw new ProposalNotPendingError(id);

    try {
        const effect = proposal.effect;

        if (effect.kind === "move") {
            const boxes = await loadBoxAccounts(userId);
            const from = boxes[effect.from];
            const to = boxes[effect.to];
            if (!from || !to) throw new AccountNotFoundError(!from ? effect.from : effect.to);

            const reverted = await accountsRepository.applyDeltas(userId, [
                { accountId: to.id, delta: -effect.amount },
                { accountId: from.id, delta: effect.amount },
            ]);
            if (!reverted) throw new InsufficientBalanceError("Esa plata ya se usó; no se puede deshacer.");
        } else {
            state.subscriptions = state.subscriptions.map((s) =>
                s.id === effect.subscriptionId
                    ? { ...s, duplicateFrozen: false, chargesThisMonth: proposal.before.value }
                    : s,
            );
        }

        if (proposal.movementId) {
            await transactionsRepository.updateStatus(
                proposal.movementId,
                userId,
                "undone",
                "Lo deshiciste a tiempo. Todo volvió a como estaba.",
            );
        }

        const pending: Proposal = { ...proposal, status: "pending", approvedAt: null, movementId: null };
        replaceProposal(state, pending);
        return pending;
    } finally {
        unlockProposal(id);
    }
};
