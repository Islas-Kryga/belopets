import { beloMcp } from "../../beloMcp/index.js";
import type { Transaction } from "../../transactions/index.js";
import { round2 } from "../engine/money.js";
import { InsufficientBalanceError } from "../errors/index.js";
import { findMovement } from "./applyWalletMovement.service.js";

const TO = "MXN";

/** Conversión de USDC a moneda local con la tasa y comisión del MCP (datos simulados). */
export const walletConvertService = async (userId: string, amount: number): Promise<Transaction> => {
    const usd = round2(amount);
    const [{ rates }, { fees }] = await Promise.all([beloMcp.getRates(), beloMcp.getFees()]);
    const rate = rates.find((r) => r.from === "USDC" && r.to === TO)?.rate ?? 1;
    const fee = fees.find((x) => x.from === "USDC" && x.to === TO)?.fee ?? 0;
    const out = round2(usd * (1 - fee) * rate).toLocaleString("es-MX", { minimumFractionDigits: 2 });

    const receipt = await beloMcp.convertCurrency(
        userId,
        { fromKind: "debito", amount: usd, to: TO },
        { by: "user" },
        {
            type: "expense",
            agent: null,
            description: `Convertiste a ${TO}`,
            note: `Cambiaste ${usd} USDC por ${out} ${TO} (tasa ${rate}, comisión ${round2(fee * 100)}%). Datos simulados.`,
        },
    );
    if (!receipt) throw new InsufficientBalanceError("No te alcanza el saldo libre para ese monto.");
    return findMovement(userId, receipt.transactionId);
};
