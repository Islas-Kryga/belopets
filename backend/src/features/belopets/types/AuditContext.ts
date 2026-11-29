import type { BelopetsState } from "./BelopetsState.js";
import type { BoxId } from "./BoxId.js";

/** Lo que el Auditor mira para revisar una propuesta. */
export interface AuditContext extends Pick<BelopetsState, "pets" | "subscriptions" | "bills" | "proposals" | "spentToday" | "localBalance" | "localBills"> {
    readonly balances: Readonly<Record<BoxId, number>>;
    readonly now: Date;
}
