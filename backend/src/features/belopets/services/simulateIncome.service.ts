import { AccountNotFoundError } from "../../accounts/errors/index.js";
import { accountsRepository } from "../../accounts/index.js";
import { transactionsRepository } from "../../transactions/index.js";
import { DEMO_INCOME } from "../engine/catalog.js";
import { round2 } from "../engine/money.js";
import { buildProposals } from "../engine/rules.js";
import { getBelopetsState } from "../state/belopetsStore.js";
import { loadBoxAccounts } from "./loadBoxAccounts.service.js";

/**
 * Simula que llega un pago (dato simulado) y deja que cada pet proponga según
 * sus reglas fijas. Si los pets están en pausa, el pago entra pero nadie propone.
 *
 * ponytail: cada pago reemplaza las propuestas anteriores (como el mock del
 * frontend); si se necesitan varias tandas abiertas, acumular por pago.
 */
export const simulateIncomeService = async (userId: string): Promise<void> => {
    const state = getBelopetsState(userId);
    const boxes = await loadBoxAccounts(userId);
    const free = boxes.disponible;
    if (!free) throw new AccountNotFoundError("debito");

    const income = DEMO_INCOME.amount;
    await accountsRepository.applyDeltas(userId, [{ accountId: free.id, delta: income }]);
    await transactionsRepository.create({
        userId,
        accountId: free.id,
        type: "income",
        description: "Pago recibido (simulado)",
        category: null,
        amount: income,
        currency: free.currency,
        occurredAt: new Date(),
        agent: "Belo",
        note: state.paused
            ? `Llegó tu pago de ${DEMO_INCOME.from}. Tus pets están en pausa: no propusieron nada.`
            : `Llegó tu pago de ${DEMO_INCOME.from}. Belo Bot les pasó la tarea a tus pets.`,
    });

    if (state.paused) return;

    state.proposals = buildProposals({
        income,
        free: round2(free.balance + income),
        yieldBalance: boxes.rendimiento?.balance ?? 0,
        rules: state.rules,
        pets: state.pets,
        subscriptions: state.subscriptions,
    });
};
