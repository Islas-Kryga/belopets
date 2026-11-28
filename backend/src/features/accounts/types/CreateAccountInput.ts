import type { AccountKind } from "../../../core/db/index.js";

/** Datos para crear una cuenta. */
export interface CreateAccountInput {
    readonly userId: string;
    readonly kind: AccountKind;
    readonly alias: string;
    readonly currency: string;
    readonly balance: number;
}
