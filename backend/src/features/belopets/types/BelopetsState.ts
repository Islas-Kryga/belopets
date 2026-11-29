import type { Bill } from "./Bill.js";
import type { CustomPet } from "./CustomPet.js";
import type { MemoryFact } from "./MemoryFact.js";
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
    /** Avisos de la persona. Solo avisan: nunca mueven dinero. */
    prefs: {
        whatsappReports: boolean;
        fxAlertEnabled: boolean;
        fxAlertThreshold: number;
        /** Taxie separa los impuestos de cada pago sin esperar tu sí (lo encendiste tú). */
        autoDepositImpuestos?: boolean;
        /** Piggie aparta para rendimiento de cada pago sin esperar tu sí (lo encendiste tú). */
        autoDepositRindiendo?: boolean;
        /** Tu número para los avisos por WhatsApp (+ y dígitos). Vacío = no se manda nada. */
        whatsappPhone?: string;
    };
    /** Permisos otorgados o revocados (más reciente primero). */
    permissionLog: readonly PermissionChange[];
    /** Primera vez que la persona usó Pausar todos (insignia "Pausaste a tiempo"). */
    pausedAt: string | null;
    /** Saldo simulado en moneda local (MXN), aparte de las cajitas en USD. */
    localBalance: number;
    /** Pagos fijos que se pagan en moneda local; `amount` en MXN. */
    localBills: readonly Bill[];
    /** Tabla `user_memory` (en memoria con PERSISTENCE=memory). */
    memory: readonly MemoryFact[];
    /** Claves de datos que la persona borró: no se vuelven a deducir. */
    forgottenMemory: readonly string[];
    notificationsRead: readonly string[];
    /** Última vez que la persona hizo cada hábito (decidir, avisos, coach, memoria). */
    habits: Readonly<Record<string, string>>;
    /** Días (AAAA-MM-DD, Bogotá) en que cumplió el reto diario. */
    dailyDone: readonly string[];
}
