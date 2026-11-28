import { withAudit } from "../engine/auditor.js";
import { getBelopetsState } from "../state/belopetsStore.js";
import type { Proposal } from "../types/index.js";
import { balancesOf, loadBoxAccounts } from "./loadBoxAccounts.service.js";

/** Propuestas del último pago, revisadas por el Auditor contra el estado actual. */
export const listProposalsService = async (userId: string): Promise<Proposal[]> => {
    const state = getBelopetsState(userId);
    const balances = balancesOf(await loadBoxAccounts(userId));

    return [...state.proposals]
        .sort((a, b) => a.order - b.order)
        .map((p) => withAudit(p, state, balances));
};
