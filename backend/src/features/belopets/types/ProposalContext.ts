import type { PetConfig } from "./PetConfig.js";
import type { PetType } from "./PetType.js";
import type { RuleSet } from "./RuleSet.js";
import type { Subscription } from "./Subscription.js";

/** Entrada del motor de reglas cuando llega un pago. */
export interface ProposalContext {
    readonly income: number;
    /** Saldo libre ya con el pago sumado. */
    readonly free: number;
    readonly yieldBalance: number;
    readonly rules: RuleSet;
    readonly pets: Readonly<Record<PetType, PetConfig>>;
    readonly subscriptions: readonly Subscription[];
}
