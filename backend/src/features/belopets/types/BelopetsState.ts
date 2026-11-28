import type { CustomPet } from "./CustomPet.js";
import type { PetConfig } from "./PetConfig.js";
import type { PetType } from "./PetType.js";
import type { Proposal } from "./Proposal.js";
import type { RuleSet } from "./RuleSet.js";
import type { Subscription } from "./Subscription.js";

/**
 * Estado Belopets de un usuario. Los campos no son `readonly` a propósito: es
 * el registro mutable del store; cada valor se reemplaza entero, no se muta.
 */
export interface BelopetsState {
    pets: Readonly<Record<PetType, PetConfig>>;
    rules: RuleSet;
    subscriptions: readonly Subscription[];
    proposals: readonly Proposal[];
    paused: boolean;
    customPets: readonly CustomPet[];
    /** Nombre elegido en Configuración; `null` = el del usuario. */
    displayName: string | null;
}
