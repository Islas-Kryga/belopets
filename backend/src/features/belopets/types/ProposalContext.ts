import type { Bill } from "./Bill.js";
import type { BoxId, GoalBoxId } from "./BoxId.js";
import type { PetConfig } from "./PetConfig.js";
import type { PetType } from "./PetType.js";
import type { Proposal } from "./Proposal.js";
import type { RuleSet } from "./RuleSet.js";
import type { Subscription } from "./Subscription.js";

/** Entrada del motor de reglas. Todo dato, nada de LLM. */
export interface ProposalContext {
    /** Pago que acaba de llegar (0 = sin pago nuevo). */
    readonly income: number;
    /** Saldos actuales, ya con el pago sumado. */
    readonly balances: Readonly<Record<BoxId, number>>;
    readonly rules: RuleSet;
    readonly pets: Readonly<Record<PetType, PetConfig>>;
    readonly subscriptions: readonly Subscription[];
    readonly bills: readonly Bill[];
    readonly goals: Readonly<Record<GoalBoxId, number>>;
    /** Propuestas existentes: las pendientes ya tienen plata apartada. */
    readonly pending: readonly Proposal[];
    readonly now: Date;
}
