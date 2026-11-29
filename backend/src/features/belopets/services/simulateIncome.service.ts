import { beloMcp } from "../../beloMcp/index.js";
import { DEMO_INCOME, goalsOf } from "../engine/catalog.js";
import { explainProposals } from "../engine/explain.js";
import { buildPlan } from "../engine/rules.js";
import { getBelopetsState } from "../state/belopetsStore.js";
import type { BelopetsState, Proposal } from "../types/index.js";
import { approveProposalService } from "./approveProposal.service.js";
import { incomeMessage, sendWhatsApp } from "../../whatsapp/whatsapp.js";
import { balancesOf, loadBoxAccounts } from "./loadBoxAccounts.service.js";

/**
 * Simula que llega un pago (dato simulado) por el MCP y deja que cada pet
 * proponga según sus reglas fijas. Las propuestas se suman a las pendientes;
 * el Auditor las explica en simple. En pausa el pago entra, pero nadie propone.
 */
export const simulateIncomeService = async (userId: string): Promise<void> => {
    const state = getBelopetsState(userId);
    const income = DEMO_INCOME.amount;

    await beloMcp.executeApprovedOperation(
        userId,
        { kind: "deposit", toKind: "debito", amount: income },
        { by: "user" },
        {
            type: "income",
            agent: "Belo",
            description: `Pago de ${DEMO_INCOME.from} (simulado)`,
            note: state.paused
                ? `Llegó tu pago de ${DEMO_INCOME.from}. Tus pets están en pausa: no propusieron nada.`
                : `Llegó tu pago de ${DEMO_INCOME.from}. Belo Bot les pasó la tarea a tus pets.`,
        },
    );

    if (state.paused) return;

    const plan = buildPlan({
        income,
        balances: balancesOf(await loadBoxAccounts(userId)),
        rules: state.rules,
        pets: state.pets,
        subscriptions: state.subscriptions,
        bills: state.bills,
        goals: goalsOf(state.rules),
        pending: state.proposals,
        now: new Date(),
    });
    const proposals = await explainProposals(plan.proposals);
    state.proposals = [...state.proposals, ...proposals];
    state.skipped = [...plan.skipped, ...state.skipped].slice(0, 30);

    // Depósitos automáticos que tú encendiste: van por el mismo camino que tu
    // "Aprobar" (pausa, Auditor, topes $500/$1,000) y se pueden deshacer 30 s.
    // Si algo los frena, quedan esperando tu sí como cualquier otra propuesta.
    let applied = 0;
    for (const p of autoApproved(state, proposals)) {
        if (await approveProposalService(userId, p.id).then(() => true, () => false)) applied++;
    }

    // Aviso por WhatsApp (si lo pediste y dejaste tu número): solo cuenta, no decide.
    const phone = state.prefs.whatsappPhone;
    if (state.prefs.whatsappReports && phone) {
        const pending = state.proposals.filter((p) => p.status === "pending").length;
        await sendWhatsApp(phone, incomeMessage(income, pending, applied));
    }
};

/** Solo apartar a impuestos (Taxie) o a rendimiento (Piggie), y solo si lo encendiste. */
export const autoApproved = (state: BelopetsState, proposals: readonly Proposal[]): Proposal[] =>
    proposals.filter(
        (p) =>
            p.effect.kind === "move" &&
            ((p.effect.to === "impuestos" && state.prefs.autoDepositImpuestos === true) ||
                (p.effect.to === "rendimiento" && state.prefs.autoDepositRindiendo === true)),
    );
