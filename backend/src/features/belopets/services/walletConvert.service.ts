import { beloMcp } from "../../beloMcp/index.js";
import type { Transaction } from "../../transactions/index.js";
import { round2 } from "../engine/money.js";
import { InsufficientBalanceError } from "../errors/index.js";
import { findMovement } from "./applyWalletMovement.service.js";
import { CONVERT_TO, quoteConvertService } from "./quoteConvert.service.js";

/** Conversión de USDC a moneda local por la mejor ruta del MCP (datos simulados). */
export const walletConvertService = async (userId: string, amount: number): Promise<Transaction> => {
    const usd = round2(amount);
    const quote = await quoteConvertService(usd);
    const out = (quote?.chosen.received ?? 0).toLocaleString("es-MX", { minimumFractionDigits: 2 });
    const route = quote
        ? `Ruta ${quote.chosen.label}: recibiste ${quote.saved.toLocaleString("es-MX")} ${CONVERT_TO} más que por ${quote.other.label}.`
        : "";

    const receipt = await beloMcp.convertCurrency(
        userId,
        { fromKind: "debito", amount: usd, to: CONVERT_TO },
        { by: "user" },
        {
            type: "expense",
            agent: null,
            description: `Convertiste a ${CONVERT_TO}`,
            note: `Cambiaste ${usd} USDC por ${out} ${CONVERT_TO}. ${route} Datos simulados.`,
        },
    );
    if (!receipt) throw new InsufficientBalanceError("No te alcanza el saldo libre para ese monto.");
    return findMovement(userId, receipt.transactionId);
};
