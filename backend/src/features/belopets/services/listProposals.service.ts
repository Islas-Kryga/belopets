import { auditContextOf, withAudit } from "../engine/auditor.js";
import { getBelopetsState } from "../state/belopetsStore.js";
import type { Proposal } from "../types/index.js";
import { ensureFxBudgetProposal } from "./ensureFxBudget.service.js";
import { balancesOf, loadBoxAccounts } from "./loadBoxAccounts.service.js";

/**
 * Propuestas revisadas por el Auditor contra el estado actual, en orden de
 * llegada y prioridad. `since` (ISO): solo las que cambiaron después.
 */
export const listProposalsService = async (userId: string, since?: string | undefined): Promise<Proposal[]> => {
    const state = getBelopetsState(userId);
    const balances = balancesOf(await loadBoxAccounts(userId));
    await ensureFxBudgetProposal(state, balances.disponible);
    const ctx = auditContextOf(state, balances);
    const from = since ? Date.parse(since) : Number.NEGATIVE_INFINITY;

    return state.proposals
        .filter((p) => Date.parse(p.updatedAt) > from)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.order - b.order)
        .map((p) => withAudit(p, ctx));
};
