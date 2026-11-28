import type { Transaction } from "../../transactions/index.js";
import { round2 } from "../engine/money.js";
import { applyWalletMovement } from "./applyWalletMovement.service.js";

export const walletDepositService = async (userId: string, amount: number): Promise<Transaction> =>
    applyWalletMovement(userId, round2(amount), {
        type: "income",
        description: "Ingreso a tu cuenta",
        note: "Ingresaste dinero. Tus pets lo revisarán y te propondrán qué hacer, sin mover nada sin tu sí.",
    });
