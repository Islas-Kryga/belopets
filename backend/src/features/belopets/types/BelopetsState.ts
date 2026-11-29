import type { Bill } from "./Bill.js";
import type { CustomPet } from "./CustomPet.js";
import type { PermissionChange } from "./PermissionChange.js";
import type { PetConfig } from "./PetConfig.js";
import type { PetType } from "./PetType.js";
import type { Proposal } from "./Proposal.js";
import type { RuleSet } from "./RuleSet.js";
import type { SkippedDecision } from "./SkippedDecision.js";
import type { SpentToday } from "./SpentToday.js";
import type { Subscription } from "./Subscription.js";

/**
 * Estado Belopets de un usuario. Los campos no son `readonly` a propósito: es
 * el registro mutable del store; cada valor se reemplaza entero, no se muta.
 */
export interface BelopetsState {
    pets: Readonly<Record<PetType, PetConfig>>;
    rules: RuleSet;
    subscriptions: readonly Subscription[];
    bills: readonly Bill[];
    proposals: readonly Proposal[];
    /** Decisiones que una regla no tomó para no dejarte corta (más reciente primero). */
    skipped: readonly SkippedDecision[];
    spentToday: SpentToday;
    paused: boolean;
    customPets: readonly CustomPet[];
    /** Nombre elegido en Configuración; `null` = el del usuario. */
    displayName: string | null;
    /** Permisos otorgados o revocados (más reciente primero). */
    permissionLog: readonly PermissionChange[];
    /** Primera vez que la persona usó Pausar todos (insignia "Pausaste a tiempo"). */
    pausedAt: string | null;
}
