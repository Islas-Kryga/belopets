import { beloMcp } from "../../beloMcp/index.js";
import type { McpApproval, McpLedgerEntry, McpOperation, McpReceipt } from "../../beloMcp/index.js";
import { KIND_BY_BOX, PET_LEDGER } from "../engine/catalog.js";
import { round2 } from "../engine/money.js";
import { InsufficientBalanceError } from "../errors/index.js";
import type { BelopetsState, Proposal } from "../types/index.js";

const subscriptionName = (state: BelopetsState, id: string): string =>
    state.subscriptions.find((s) => s.id === id)?.name ?? "suscripción";

/**
 * Ejecuta en el MCP de Belo lo que promete una propuesta aprobada. Solo lo
 * llama `approveProposalService`, después del Auditor.
 *
 * @throws {InsufficientBalanceError} si el saldo cambió y ya no alcanza.
 */
export async function executeProposal(userId: string, state: BelopetsState, proposal: Proposal): Promise<McpReceipt> {
    const approval: McpApproval = { by: "proposal", proposalId: proposal.id };
    const { type, agent } = PET_LEDGER[proposal.petType];
    const ledger: McpLedgerEntry = { type, agent, description: proposal.doneTitle, note: proposal.doneWhy };
    const effect = proposal.effect;
    let receipt: McpReceipt | null;

    switch (effect.kind) {
        case "move":
            receipt =
                effect.to === "rendimiento"
                    ? await beloMcp.moveToYield(userId, { fromKind: KIND_BY_BOX[effect.from], amount: effect.amount }, approval, ledger)
                    : await beloMcp.executeApprovedOperation(
                          userId,
                          { kind: "transfer", fromKind: KIND_BY_BOX[effect.from], toKind: KIND_BY_BOX[effect.to], amount: effect.amount },
                          approval,
                          ledger,
                      );
            break;
        case "pay-bill": {
            const payee = state.bills.find((b) => b.id === effect.billId)?.name ?? "pago fijo";
            receipt = await beloMcp.executeApprovedOperation(
                userId,
                { kind: "pay", fromKind: KIND_BY_BOX[effect.from], amount: effect.amount, payee },
                approval,
                { ...ledger, type: "expense" },
            );
            if (receipt) state.bills = state.bills.map((b) => (b.id === effect.billId ? { ...b, paid: true } : b));
            break;
        }
        case "freeze-duplicate":
            receipt = await beloMcp.executeApprovedOperation(
                userId,
                { kind: "card-freeze", merchant: subscriptionName(state, effect.subscriptionId), amount: proposal.amount },
                approval,
                ledger,
            );
            state.subscriptions = state.subscriptions.map((s) =>
                s.id === effect.subscriptionId ? { ...s, duplicateFrozen: true, chargesThisMonth: 1 } : s,
            );
            break;
        case "cancel-subscription":
            receipt = await beloMcp.executeApprovedOperation(
                userId,
                { kind: "card-cancel", merchant: subscriptionName(state, effect.subscriptionId), amount: proposal.amount },
                approval,
                ledger,
            );
            state.subscriptions = state.subscriptions.map((s) => (s.id === effect.subscriptionId ? { ...s, cancelled: true } : s));
            break;
        case "convert":
            receipt = await beloMcp.convertCurrency(
                userId,
                { fromKind: KIND_BY_BOX[effect.from], amount: effect.amount, to: effect.to },
                approval,
                { ...ledger, type: "expense" },
            );
            // Se acredita lo cotizado al proponer (mejor ruta), que es lo que la persona vio y aprobó.
            if (receipt) state.localBalance = round2(state.localBalance + effect.amountLocal);
            break;
    }

    if (!receipt) throw new InsufficientBalanceError();
    return receipt;
}

/**
 * Deshace lo que hizo `executeProposal`. La plata vuelve por el MCP; el
 * movimiento original se marca `undone` (no se crea uno nuevo).
 * ponytail: descongelar o reactivar una suscripción no pasa por el MCP
 * simulado (no mueve saldo); con el MCP real, agregar la operación inversa.
 *
 * @throws {InsufficientBalanceError} si esa plata ya se usó.
 */
export async function revertProposal(userId: string, state: BelopetsState, proposal: Proposal): Promise<void> {
    const approval: McpApproval = { by: "undo", proposalId: proposal.id };
    const back = async (operation: McpOperation): Promise<void> => {
        if (!(await beloMcp.executeApprovedOperation(userId, operation, approval, null))) {
            throw new InsufficientBalanceError("Esa plata ya se usó; no se puede deshacer.");
        }
    };
    const effect = proposal.effect;

    switch (effect.kind) {
        case "move":
            await back({ kind: "transfer", fromKind: KIND_BY_BOX[effect.to], toKind: KIND_BY_BOX[effect.from], amount: effect.amount });
            break;
        case "pay-bill":
            await back({ kind: "deposit", toKind: KIND_BY_BOX[effect.from], amount: effect.amount });
            state.bills = state.bills.map((b) => (b.id === effect.billId ? { ...b, paid: false } : b));
            break;
        case "freeze-duplicate":
            state.subscriptions = state.subscriptions.map((s) =>
                s.id === effect.subscriptionId ? { ...s, duplicateFrozen: false, chargesThisMonth: proposal.before.value } : s,
            );
            break;
        case "cancel-subscription":
            state.subscriptions = state.subscriptions.map((s) => (s.id === effect.subscriptionId ? { ...s, cancelled: false } : s));
            break;
        case "convert":
            if (state.localBalance < effect.amountLocal) throw new InsufficientBalanceError("Esos pesos ya se usaron; no se puede deshacer.");
            await back({ kind: "deposit", toKind: KIND_BY_BOX[effect.from], amount: effect.amount });
            state.localBalance = round2(state.localBalance - effect.amountLocal);
            break;
    }
}
