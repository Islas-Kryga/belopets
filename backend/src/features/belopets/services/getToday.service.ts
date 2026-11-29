import type { TodayResponseDTO } from "../dto/index.js";
import { round2 } from "../engine/money.js";
import { getBelopetsState } from "../state/belopetsStore.js";
import { balancesOf, loadBoxAccounts } from "./loadBoxAccounts.service.js";

/** Días hasta el próximo pago quincenal (15 o fin de mes, hora de Bogotá). Mínimo 1. */
export const daysToNextIncome = (now: Date): number => {
    const [y, m, d] = now.toLocaleDateString("en-CA", { timeZone: "America/Bogota" }).split("-").map(Number) as [number, number, number];
    const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const next = d < 15 ? 15 : d < lastDay ? lastDay : lastDay + 15;
    return Math.max(1, next - d);
};

/**
 * "Hoy puedes gastar $X": saldo libre menos los pagos fijos que vencen antes del
 * próximo pago, dividido entre los días que faltan. Solo cuentas.
 */
export const getTodayService = async (userId: string, now = new Date()): Promise<TodayResponseDTO> => {
    const { bills } = getBelopetsState(userId);
    const { disponible } = balancesOf(await loadBoxAccounts(userId));
    const days = daysToNextIncome(now);
    const pendingBills = bills
        .filter((b) => !b.paid && b.dueInDays <= days)
        .map((b) => ({ id: b.id, name: b.name, amount: b.amount, dueInDays: b.dueInDays }));
    const reserved = pendingBills.reduce((s, b) => s + b.amount, 0);
    return {
        canSpendToday: Math.max(0, round2((disponible - reserved) / days)),
        daysToNextIncome: days,
        free: disponible,
        pendingBills,
    };
};
