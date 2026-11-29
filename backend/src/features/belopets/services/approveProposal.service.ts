import { audit, auditContextOf } from "../engine/auditor.js";
import { movesMoney } from "../engine/rules.js";
import { AlreadyResolvedError, fromAuditIssue, PausedError } from "../errors/index.js";
import {
    addSpent,
    findProposal,
    getBelopetsState,
    lockProposal,
    replaceProposal,
    unlockProposal,
} from "../state/belopetsStore.js";
import type { Proposal } from "../types/index.js";
import { balancesOf, loadBoxAccounts } from "./loadBoxAccounts.service.js";
import type { BoxAccounts } from "./loadBoxAccounts.service.js";
import { executeProposal } from "./proposalEffects.service.js";

/** Propuesta resuelta + cajitas al día, para que la pantalla no espere otra lectura. */
export interface ProposalResult {
    readonly proposal: Proposal;
    readonly boxes: BoxAccounts;
}

/**
 * Ejecuta una propuesta aprobada por el usuario. Es el ÚNICO camino por el que
 * un pet mueve dinero: pausa, candado, Auditor otra vez y recién ahí el MCP.
 */
export const approveProposalService = async (userId: string, id: string, now = new Date()): Promise<ProposalResult> => {
    const state = getBelopetsState(userId);
    if (state.paused) throw new PausedError();

    const proposal = findProposal(state, id);
    if (proposal.status !== "pending" || !lockProposal(id)) throw new AlreadyResolvedError();

    try {
        const issue = audit(proposal, auditContextOf(state, balancesOf(await loadBoxAccounts(userId)), now));
        if (issue) throw fromAuditIssue(issue);

        const receipt = await executeProposal(userId, state, proposal);
        if (movesMoney(proposal.effect)) addSpent(state, proposal.petType, proposal.amount, now);

        const at = now.toISOString();
        const approved: Proposal = {
            ...proposal,
            status: "approved",
            approvedAt: at,
            updatedAt: at,
            movementId: receipt.transactionId,
            auditorBlocked: null,
        };
        replaceProposal(state, approved);
        return { proposal: approved, boxes: await loadBoxAccounts(userId) };
    } finally {
        unlockProposal(id);
    }
};
