import type { RuleSimulationResponseDTO } from "../dto/index.js";
import { YIELD_RATE } from "../engine/catalog.js";
import { formatUSD as f, round2 } from "../engine/money.js";
import { taxieAmount } from "../engine/rules.js";
import { getBelopetsState } from "../state/belopetsStore.js";
import type { WorkerPetType } from "../types/index.js";
import { listMovementsService } from "./listMovements.service.js";

const MONTH_MS = 30 * 24 * 60 * 60 * 1000;

/**
 * Aplica la regla actual de un pet sobre los movimientos de los últimos 30 días:
 * "habrías separado $X". Solo cuentas, sin LLM; nada se mueve.
 */
export const simulateRuleService = async (userId: string, petType: WorkerPetType, now = new Date()): Promise<RuleSimulationResponseDTO> => {
    const { rules, pets } = getBelopetsState(userId);
    const recent = (await listMovementsService(userId)).filter((m) => now.getTime() - m.occurredAt.getTime() <= MONTH_MS);
    const incomes = recent.filter((m) => m.type === "income" && m.amount > 0);

    switch (petType) {
        case "taxie": {
            const { percent, maxPerMonth } = rules.taxie;
            const raw = round2(incomes.reduce((s, m) => s + taxieAmount(m.amount, percent), 0));
            const amount = maxPerMonth === undefined ? raw : Math.min(raw, maxPerMonth);
            return {
                petType,
                payments: incomes.length,
                amount,
                yearlyEarnings: null,
                text: `Con tu regla del ${percent}%, el último mes habrías separado ${f(amount)} de ${incomes.length} ${incomes.length === 1 ? "pago" : "pagos"} para impuestos. Es una estimación.`,
            };
        }
        case "piggie": {
            const { maxToYield } = rules.piggie;
            const perPayment = Math.min(maxToYield, pets.piggie.maxPerMove);
            const amount = round2(perPayment * incomes.length);
            const yearlyEarnings = round2(amount * YIELD_RATE);
            return {
                petType,
                payments: incomes.length,
                amount,
                yearlyEarnings,
                text: `El último mes Piggie habría movido hasta ${f(amount)} a rendimiento (MEXt 4.50% anual): ≈ ${f(yearlyEarnings)} al año. Estimación con saldo simulado.`,
            };
        }
        case "spike": {
            const seen = new Map<string, number>();
            let duplicates = 0;
            let amount = 0;
            for (const m of recent.filter((x) => x.type !== "income")) {
                const key = `${m.description.replace(/\s*·.*$/, "")}|${m.amount}`;
                const count = (seen.get(key) ?? 0) + 1;
                seen.set(key, count);
                if (count > 1) {
                    duplicates += 1;
                    amount = round2(amount + Math.abs(m.amount));
                }
            }
            return {
                petType,
                payments: duplicates,
                amount,
                yearlyEarnings: null,
                text: duplicates
                    ? `El último mes Spike habría frenado ${duplicates} ${duplicates === 1 ? "cobro repetido" : "cobros repetidos"} por ${f(amount)}.`
                    : "El último mes no hubo cobros repetidos que frenar.",
            };
        }
    }
};
