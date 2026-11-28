import type { Transaction } from "../../transactions/index.js";
import { round2 } from "../engine/money.js";
import { applyWalletMovement } from "./applyWalletMovement.service.js";

/** Envío simulado a otro $belotag: solo descuenta tu saldo libre. */
export const walletSendService = async (userId: string, to: string, amount: number): Promise<Transaction> =>
    applyWalletMovement(userId, -round2(amount), {
        type: "transfer",
        description: `Envío a ${to}`,
        note: "Lo enviaste tú. Los pets nunca envían dinero a otras cuentas.",
    });
