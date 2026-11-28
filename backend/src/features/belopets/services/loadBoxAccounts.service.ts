import { accountsRepository } from "../../accounts/index.js";
import type { Account } from "../../accounts/index.js";
import { BOX_BY_KIND } from "../engine/catalog.js";
import type { BoxId } from "../types/index.js";

/** Cuentas del usuario indexadas por cajita (`disponible`, `impuestos`, `rendimiento`). */
export const loadBoxAccounts = async (userId: string): Promise<Partial<Record<BoxId, Account>>> => {
    const accounts = await accountsRepository.findByUserId(userId);
    const byBox: Partial<Record<BoxId, Account>> = {};

    for (const account of accounts) {
        const box = BOX_BY_KIND[account.kind];
        if (box) byBox[box] = account;
    }

    return byBox;
};

export const balancesOf = (byBox: Partial<Record<BoxId, Account>>): Record<BoxId, number> => ({
    disponible: byBox.disponible?.balance ?? 0,
    impuestos: byBox.impuestos?.balance ?? 0,
    rendimiento: byBox.rendimiento?.balance ?? 0,
});
