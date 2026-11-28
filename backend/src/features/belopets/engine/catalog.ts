import type { AccountKind } from "../../../core/db/index.js";
import type { BoxId, PetTool, PetType, WorkerPetType } from "../types/index.js";

/** Rendimiento anual simulado (MEXt). Dato simulado, no una tasa real. */
export const YIELD_RATE = 0.045;

/** Igual que `UNDO_WINDOW_MS` en `frontend/core/config.ts`. */
export const UNDO_WINDOW_MS = 30_000;
/** Margen por la latencia entre el clic y la llegada al servidor. */
export const UNDO_GRACE_MS = 2_000;

/** Pago simulado del guion de la demo. */
export const DEMO_INCOME = { amount: 500, from: "tu cliente" } as const;

/** Las cajitas del frontend son cuentas existentes (sin tocar el schema). */
export const BOX_BY_KIND: Partial<Record<AccountKind, BoxId>> = {
    debito: "disponible",
    impuestos: "impuestos",
    ahorro: "rendimiento",
};

export const PET_ORDER: Record<WorkerPetType, number> = { taxie: 1, piggie: 2, spike: 3 };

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
        description: "Encuentra plata quieta y te propone ponerla a rendir.",
        can: ["Encuentra plata quieta en tu cuenta", "Te propone moverla a rendimiento"],
        cannot: ["Nunca mueve dinero sin tu aprobación", "No envía plata a otras cuentas"],
        locked: false,
    },
    spike: {
        name: "Spike",
        job: "Suscripciones y cobros raros",
        description: "Vigila cobros duplicados, suscripciones sin uso y gastos raros.",
        can: ["Detecta cobros duplicados o raros", "Te propone congelar o cancelar"],
        cannot: ["Nunca cancela nada sin tu aprobación", "No ve tus claves ni datos de acceso"],
        locked: false,
    },
    taxie: {
        name: "Taxie",
        job: "Impuestos de freelancer",
        description: "Separa el porcentaje de impuestos cada vez que te pagan.",
        can: ["Separa tu % de impuestos al llegar un pago", "Te muestra cuánto llevas guardado"],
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
    { id: "convertir_moneda", name: "Convertir moneda", description: "Propone cambiar entre USD₮ y tu moneda local.", movesMoney: true },
    { id: "pagar_servicio", name: "Pagar un servicio", description: "Propone pagar un gasto fijo dentro de tu presupuesto.", movesMoney: true },
];

/** Tasa simulada de "Convertir" (1 USD₮ en moneda local). Dato simulado. */
export const USDT_TO_LOCAL = { currency: "MXN", rate: 18.2 } as const;
