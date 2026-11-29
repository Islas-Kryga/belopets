import type { Account } from "../../accounts/index.js";
import { beloMcp } from "../../beloMcp/index.js";
import { BOX_BY_KIND } from "../engine/catalog.js";
import type { BoxId } from "../types/index.js";

export type BoxAccounts = Partial<Record<BoxId, Account>>;

/** Cuentas del usuario (leídas por el MCP de Belo) indexadas por cajita. */
export const loadBoxAccounts = async (userId: string): Promise<BoxAccounts> => {
    const { accounts } = await beloMcp.getBalances(userId);
    const byBox: BoxAccounts = {};

    for (const account of accounts) {
        const box = BOX_BY_KIND[account.kind];
        if (box) byBox[box] = account;
    }

    return byBox;
};

export const balancesOf = (byBox: BoxAccounts): Record<BoxId, number> => ({
    disponible: byBox.disponible?.balance ?? 0,
    impuestos: byBox.impuestos?.balance ?? 0,
    rendimiento: byBox.rendimiento?.balance ?? 0,
    emergencias: byBox.emergencias?.balance ?? 0,
});
