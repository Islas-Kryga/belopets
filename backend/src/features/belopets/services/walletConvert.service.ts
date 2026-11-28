import type { Transaction } from "../../transactions/index.js";
import { USDT_TO_LOCAL } from "../engine/catalog.js";
import { round2 } from "../engine/money.js";
import { applyWalletMovement } from "./applyWalletMovement.service.js";

/** Conversión simulada a moneda local con tasa fija (dato simulado). */
export const walletConvertService = async (userId: string, amount: number): Promise<Transaction> => {
    const usd = round2(amount);
    const local = round2(usd * USDT_TO_LOCAL.rate).toLocaleString("es-MX", { minimumFractionDigits: 2 });
    return applyWalletMovement(userId, -usd, {
        type: "expense",
        description: `Convertiste a ${USDT_TO_LOCAL.currency}`,
        note: `Cambiaste ${usd} USD₮ por ${local} ${USDT_TO_LOCAL.currency} (tasa simulada ${USDT_TO_LOCAL.rate}).`,
    });
};
