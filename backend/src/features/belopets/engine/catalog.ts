import type { AccountKind } from "../../../core/db/index.js";
import type { BoxId, GoalBoxId, PetConfig, PetMode, PetTool, PetType, RuleId, RuleSet, WorkerPetType } from "../types/index.js";

/** MEXt de Belo: 4,50% anual. La tasa es la real; los saldos de la demo son simulados. */
export const YIELD_RATE = 0.045;

/** Igual que `UNDO_WINDOW_MS` en `frontend/core/config.ts`. */
export const UNDO_WINDOW_MS = 30_000;
/** Margen por la latencia entre el clic y la llegada al servidor. */
export const UNDO_GRACE_MS = 2_000;

/** Una propuesta sin respuesta vence en 24 h: el Auditor ya no la deja aprobar. */
export const PROPOSAL_TTL_MS = 24 * 60 * 60 * 1000;

/** Topes del servidor para todos los pets juntos. Nadie los sube desde la app. */
export const GLOBAL_CAPS = { perMove: 500, perDay: 1000 } as const;

/** Spike propone pagar un gasto fijo cuando vence en estos días o menos. */
export const BILL_DUE_SOON_DAYS = 2;
/** Días sin usar una suscripción para proponer cancelarla. */
export const UNUSED_SUB_DAYS = 60;
/** Pagos fijos en moneda local que Spike mira para convertir a tiempo. */
export const LOCAL_DUE_DAYS = 7;
export const LOCAL_CURRENCY = "MXN";

/** Cuánto de `maxToYield` mueve Piggie según su modo. */
export const MODE_FACTOR: Record<PetMode, number> = { cauteloso: 0.5, equilibrado: 1, intenso: 1.5 };

/** Metas de las cajitas reservadas (datos de la demo). */
export const BOX_GOALS: Readonly<Record<GoalBoxId, number>> = { impuestos: 150, rendimiento: 300, emergencias: 300 };

/** Pago simulado del guion de la demo. */
export const DEMO_INCOME = { amount: 500, from: "Estudio Nube" } as const;
/** Metas con la del fondo de emergencias que eligió la persona. */
export const goalsOf = (rules: RuleSet): Readonly<Record<GoalBoxId, number>> => ({ ...BOX_GOALS, emergencias: rules.piggie.emergencyGoal });

// ponytail: historial de la demo antes de hoy (3 quincenas cumplidas, 2 con impuestos); con historial real, sale de las aprobaciones guardadas.
export const DEMO_PAST_QUINCENAS = 3;
export const DEMO_TAX_QUINCENAS = 2;
/** XP por quincena cumplida: premia el hábito, nunca el monto. */
export const XP_PER_QUINCENA = 50;

/** Las cajitas del frontend son cuentas existentes (sin tocar el schema). */
export const KIND_BY_BOX: Record<BoxId, AccountKind> = {
    disponible: "debito",
    impuestos: "impuestos",
    rendimiento: "ahorro",
    emergencias: "emergencias",
};

export const BOX_BY_KIND: Partial<Record<AccountKind, BoxId>> = {
    debito: "disponible",
    impuestos: "impuestos",
    ahorro: "rendimiento",
    emergencias: "emergencias",
};

/** Prioridad de cada regla (también el `order` de la propuesta). */
export const RULE_PRIORITY: Record<RuleId, number> = {
    BILL_PAY: 1,
    TAX_SPLIT: 2,
    EMERGENCY_FIRST: 3,
    IDLE_SWEEP: 4,
    DUPLICATE_SUB: 5,
    UNUSED_SUB: 6,
    FX_BUDGET: 7,
};

/** Tipo de movimiento y nombre con el que cada pet firma en `transactions.agent`. */
export const PET_LEDGER: Record<WorkerPetType, { readonly type: "tax" | "saving" | "security"; readonly agent: string }> = {
    taxie: { type: "tax", agent: "Taxie" },
    piggie: { type: "saving", agent: "Piggie" },
    spike: { type: "security", agent: "Spike" },
};

interface PetInfo {
    readonly name: string;
    readonly job: string;
    readonly description: string;
    readonly can: readonly string[];
    readonly cannot: readonly string[];
    readonly locked: boolean;
}

/** Textos fijos de cada pet (los mismos que el mock del frontend). */
export const PET_CATALOG: Record<PetType, PetInfo> = {
    piggie: {
        name: "Piggie",
        job: "Ahorro y rendimiento",
        description: "Llena tu fondo de emergencias y pone a rendir la plata quieta.",
        can: ["Llena tu fondo de emergencias primero", "Te propone mover plata quieta a rendimiento"],
        cannot: ["Nunca mueve dinero sin tu aprobación", "No envía plata a otras cuentas"],
        locked: false,
    },
    spike: {
        name: "Spike",
        job: "Suscripciones y pagos fijos",
        description: "Vigila cobros duplicados, suscripciones sin uso y tus pagos fijos.",
        can: ["Detecta cobros duplicados o sin uso", "Te propone pagar tus gastos fijos a tiempo"],
        cannot: ["Nunca cancela ni paga nada sin tu aprobación", "No ve tus claves ni datos de acceso"],
        locked: false,
    },
    taxie: {
        name: "Taxie",
        job: "Impuestos de freelancer",
        description: "Separa el porcentaje de impuestos cada vez que te pagan.",
        can: ["Separa tu % de impuestos al llegar un pago", "Te muestra cuánto llevas guardado (estimación)"],
        cannot: ["Nunca mueve dinero sin tu aprobación", "No paga impuestos ni da asesoría fiscal"],
        locked: false,
    },
    auditor: {
        name: "Auditor",
        job: "Revisa todo antes que tú",
        description: "Revisa cada propuesta contra tus topes y la explica en simple. Si algo no cuadra, la detiene.",
        can: ["Revisa cada propuesta contra tus topes", "Escribe la explicación en simple"],
        cannot: ["No mueve dinero", "No aprueba nada por ti"],
        locked: true,
    },
    pulpi: {
        name: "Pulpi",
        job: "Contabilidad",
        description: "Organiza tus movimientos y te hace resúmenes contables. Solo lee: nunca mueve dinero.",
        can: ["Organiza tus movimientos", "Te hace resúmenes contables"],
        cannot: ["No mueve dinero", "No propone movimientos"],
        locked: false,
    },
};

/** Ids del catálogo de herramientas (tupla para validar con Zod). */
export const TOOL_IDS = [
    "leer_saldo",
    "leer_movimientos",
    "detectar_suscripciones",
    "enviar_aviso",
    "mover_alcancia",
    "mover_rendimiento",
    "convertir_moneda",
    "pagar_servicio",
    "congelar_cobro",
    "cancelar_suscripcion",
    "enviar_belotag",
    "recordatorio_saldo",
    "programar_pago",
    "pagar_trabajador",
] as const;

/**
 * Catálogo que combinan los Belopets propios (igual que `frontend/core/tools.ts`).
 * Los usuarios solo eligen de aquí; nunca crean herramientas.
 */
export const PET_TOOLS: readonly PetTool[] = [
    { id: "leer_saldo", name: "Leer saldo", description: "Ve cuánto tienes libre y reservado.", movesMoney: false },
    { id: "leer_movimientos", name: "Leer movimientos", description: "Revisa tus ingresos y gastos recientes.", movesMoney: false },
    { id: "detectar_suscripciones", name: "Detectar suscripciones", description: "Encuentra cobros recurrentes, duplicados o sin uso.", movesMoney: false },
    { id: "enviar_aviso", name: "Enviarte un aviso", description: "Te escribe cuando algo merece tu atención.", movesMoney: false },
    { id: "mover_alcancia", name: "Mover a una alcancía", description: "Propone separar plata en una alcancía.", movesMoney: true },
    { id: "mover_rendimiento", name: "Mover a rendimiento", description: "Propone poner plata quieta a rendir.", movesMoney: true },
    { id: "convertir_moneda", name: "Convertir moneda", description: "Propone cambiar entre USDT y tu moneda local.", movesMoney: true },
    { id: "pagar_servicio", name: "Pagar un servicio", description: "Propone pagar un gasto fijo dentro de tu presupuesto.", movesMoney: true },
    { id: "congelar_cobro", name: "Congelar un cobro", description: "Propone congelar un cobro duplicado o raro.", movesMoney: false },
    { id: "cancelar_suscripcion", name: "Cancelar una suscripción", description: "Propone cancelar una suscripción que no usas.", movesMoney: false },
    { id: "enviar_belotag", name: "Enviar a un belotag", description: "Paloma: propone enviar plata a un $belotag. Siempre con tu aprobación.", movesMoney: true },
    { id: "recordatorio_saldo", name: "Recordatorio de saldo", description: "Recordador: te avisa cuando tu saldo baja. Nunca mueve dinero.", movesMoney: false },
    { id: "programar_pago", name: "Programar un pago", description: "Pagos programados: propone un pago para una fecha.", movesMoney: true },
    { id: "pagar_trabajador", name: "Pagar a un trabajador", description: "Pagos programados: propone pagarle a quien trabaja contigo.", movesMoney: true },
];

/** Topes y permisos de fábrica. El Auditor no mueve dinero: tope 0. */
export const PET_DEFAULTS: Record<PetType, Pick<PetConfig, "maxPerMove" | "dailyCap" | "tools">> = {
    taxie: { maxPerMove: 200, dailyCap: 300, tools: ["leer_saldo", "mover_alcancia"] },
    piggie: { maxPerMove: 100, dailyCap: 200, tools: ["leer_saldo", "mover_alcancia", "mover_rendimiento"] },
    spike: {
        maxPerMove: 400,
        dailyCap: 400,
        tools: ["leer_movimientos", "detectar_suscripciones", "congelar_cobro", "cancelar_suscripcion", "pagar_servicio", "convertir_moneda"],
    },
    auditor: { maxPerMove: 0, dailyCap: 0, tools: ["leer_saldo", "leer_movimientos"] },
    pulpi: { maxPerMove: 0, dailyCap: 0, tools: ["leer_movimientos"] },
};
