import { randomUUID } from "node:crypto";
import type { AccountKind } from "../../../core/db/index.js";
import { AccountNotFoundError } from "../../accounts/errors/index.js";
import { accountsRepository } from "../../accounts/index.js";
import type { AccountDelta } from "../../accounts/index.js";
import { transactionsRepository } from "../../transactions/index.js";
import { OperationNotApprovedError } from "../errors/index.js";
import type {
    McpApproval,
    McpBalances,
    McpConversion,
    McpFees,
    McpLedgerEntry,
    McpOperation,
    McpRates,
    McpReceipt,
    McpYieldRate,
    VirtualCard,
} from "../types/index.js";
import { SIMULATED_SOURCE } from "../types/index.js";
import type { BeloMcpClient } from "./BeloMcpClient.js";

const round2 = (n: number): number => Math.round(n * 100) / 100;

/** Tasas simuladas (1 `from` = `rate` `to`). Datos simulados, no del mercado. */
const RATES = [
    { from: "USDT", to: "USD", rate: 1 },
    { from: "USDT", to: "MXN", rate: 18.2 },
    { from: "USD", to: "MXN", rate: 18.35 },
    { from: "USDT", to: "COP", rate: 3950 },
    { from: "USD", to: "COP", rate: 3990 },
] as const;

/** Comisiones simuladas por tramo. */
const FEES = [
    { from: "USDT", to: "USD", fee: 0.001 },
    { from: "USDT", to: "MXN", fee: 0.012 },
    { from: "USD", to: "MXN", fee: 0.004 },
    { from: "USDT", to: "COP", fee: 0.015 },
    { from: "USD", to: "COP", fee: 0.005 },
] as const;

/** Tasa real de Belo MEXt (4,50% anual). */
const MEXT_RATE = 0.045;

/**
 * MCP de Belo simulado sobre las cuentas y movimientos del seed. Cada
 * respuesta lleva `source: "belo-mcp-simulado"`.
 * ponytail: tarjetas en memoria; pasan a tabla cuando el estado deba sobrevivir reinicios.
 */
export class SimulatedBeloMcpClient implements BeloMcpClient {
    private readonly cards = new Map<string, VirtualCard[]>();

    public async getBalances(userId: string): Promise<McpBalances> {
        return { source: SIMULATED_SOURCE, accounts: await accountsRepository.findByUserId(userId) };
    }

    public async getRates(): Promise<McpRates> {
        return { source: SIMULATED_SOURCE, rates: RATES, updatedAt: new Date().toISOString() };
    }

    public async getFees(): Promise<McpFees> {
        return { source: SIMULATED_SOURCE, fees: FEES };
    }

    public async getYieldRate(): Promise<McpYieldRate> {
        return { source: SIMULATED_SOURCE, product: "MEXt", annualRate: MEXT_RATE, isRealRate: true };
    }

    public async convertCurrency(
        userId: string,
        input: { readonly fromKind: AccountKind; readonly amount: number; readonly to: string },
        approval: McpApproval,
        ledger: McpLedgerEntry,
    ): Promise<McpConversion | null> {
        const rate = RATES.find((r) => r.from === "USDT" && r.to === input.to)?.rate ?? 1;
        const fee = FEES.find((f) => f.from === "USDT" && f.to === input.to)?.fee ?? 0;
        const receipt = await this.executeApprovedOperation(
            userId,
            { kind: "pay", fromKind: input.fromKind, amount: input.amount, payee: input.to },
            approval,
            ledger,
        );
        if (!receipt) return null;
        return { ...receipt, to: input.to, rate, fee, amountOut: round2(input.amount * (1 - fee) * rate) };
    }

    public async moveToYield(
        userId: string,
        input: { readonly fromKind: AccountKind; readonly amount: number },
        approval: McpApproval,
        ledger: McpLedgerEntry,
    ): Promise<McpReceipt | null> {
        return this.executeApprovedOperation(
            userId,
            { kind: "transfer", fromKind: input.fromKind, toKind: "ahorro", amount: input.amount },
            approval,
            ledger,
        );
    }

    public async prepareVirtualCard(
        userId: string,
        input: { readonly label: string; readonly monthlyLimit: number },
    ): Promise<VirtualCard> {
        const card: VirtualCard = {
            source: SIMULATED_SOURCE,
            id: `card-${randomUUID().slice(0, 8)}`,
            label: input.label,
            last4: String(1000 + Math.floor(Math.random() * 9000)),
            monthlyLimit: input.monthlyLimit,
            frozen: false,
        };
        this.cards.set(userId, [...(this.cards.get(userId) ?? []), card]);
        return card;
    }

    public async executeApprovedOperation(
        userId: string,
        operation: McpOperation,
        approval: McpApproval,
        ledger: McpLedgerEntry | null,
    ): Promise<McpReceipt | null> {
        // Defensa en profundidad: TypeScript ya lo exige, esto cubre llamadas sin tipos.
        if (!approval?.by || (approval.by !== "user" && !approval.proposalId)) throw new OperationNotApprovedError();

        const accounts = await accountsRepository.findByUserId(userId);
        const byKind = (kind: AccountKind) => {
            const account = accounts.find((a) => a.kind === kind);
            if (!account) throw new AccountNotFoundError(kind);
            return account;
        };

        let deltas: AccountDelta[] = [];
        let accountId: string | null = null;
        let amount = 0;
        let currency = accounts.find((a) => a.kind === "debito")?.currency ?? "USD";

        switch (operation.kind) {
            case "transfer": {
                const from = byKind(operation.fromKind);
                const to = byKind(operation.toKind);
                deltas = [
                    { accountId: from.id, delta: -operation.amount },
                    { accountId: to.id, delta: operation.amount },
                ];
                accountId = from.id;
                amount = -operation.amount;
                currency = from.currency;
                break;
            }
            case "deposit": {
                const to = byKind(operation.toKind);
                deltas = [{ accountId: to.id, delta: operation.amount }];
                accountId = to.id;
                amount = operation.amount;
                currency = to.currency;
                break;
            }
            case "pay": {
                const from = byKind(operation.fromKind);
                deltas = [{ accountId: from.id, delta: -operation.amount }];
                accountId = from.id;
                amount = -operation.amount;
                currency = from.currency;
                break;
            }
            case "card-freeze":
                // Congelar un cobro no mueve saldo: el monto queda como referencia.
                amount = -operation.amount;
                break;
            case "card-cancel":
                amount = -operation.amount;
                break;
        }

        if (deltas.length > 0 && !(await accountsRepository.applyDeltas(userId, deltas))) return null;
        if (!ledger) return { source: SIMULATED_SOURCE, transactionId: null, currency };

        const tx = await transactionsRepository.create({
            userId,
            accountId,
            type: ledger.type,
            description: ledger.description,
            category: null,
            amount,
            currency,
            occurredAt: new Date(),
            agent: ledger.agent,
            note: ledger.note,
            ...(ledger.status ? { status: ledger.status } : {}),
        });
        return { source: SIMULATED_SOURCE, transactionId: tx.id, currency };
    }
}
